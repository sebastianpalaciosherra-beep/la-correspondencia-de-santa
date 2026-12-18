import { createHash } from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  computeBackoffMs,
  isTransientAiError,
  sanitizeUserString,
} from '@/lib/rate-limit';

export const GEMINI_TTS_MODEL =
  process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts';
export const GEMINI_TTS_VOICE =
  process.env.GEMINI_TTS_VOICE || 'es-419-concierge-2';
export const GEMINI_TTS_LOCATION =
  process.env.GEMINI_TTS_LOCATION || 'global';

const GEMINI_TTS_TIMEOUT_MS = 22000;
const GEMINI_TTS_MAX_TOTAL_DURATION_MS = 45000;
const SANTA_SPEECH_STYLE =
  'warm, cheerful, jolly, kind-hearted Santa Claus narration';

const TTS_LRU_MAX_ENTRIES = 15;
const TTS_LRU_MAX_TOTAL_BYTES = 20 * 1024 * 1024; // 20 MB

export const santaVozInputSchema = z.object({
  texto: z.preprocess(
    (v) => sanitizeUserString(v, true),
    z
      .string()
      .min(5, 'El mensaje de Santa es demasiado corto para leerlo en voz alta.')
      .max(1400, 'El mensaje excede la longitud máxima permitida para lectura.')
  ),
  idioma: z.enum(['es', 'en']).optional(),
});

export type SantaVozInput = z.infer<typeof santaVozInputSchema>;

export interface SantaVozAudioResult {
  buffer: Buffer;
  contentType: string;
  rawMimeType: string;
  model: string;
  voice: string;
  speechMetadataStyleApplied: boolean;
  cacheHit: boolean;
}

interface TtsCacheEntry {
  buffer: Buffer;
  contentType: string;
  rawMimeType: string;
  model: string;
  voice: string;
  speechMetadataStyleApplied: boolean;
}

interface TtsCacheState {
  entries: Map<string, TtsCacheEntry>;
  totalBytes: number;
}

declare global {
  var __santaTtsLruCache: TtsCacheState | undefined;
  var __santaTtsInFlight: Map<string, Promise<SantaVozAudioResult>> | undefined;
}

function getTtsLruCache(): TtsCacheState {
  if (!globalThis.__santaTtsLruCache) {
    globalThis.__santaTtsLruCache = {
      entries: new Map(),
      totalBytes: 0,
    };
  }
  return globalThis.__santaTtsLruCache;
}

function getTtsInFlightMap(): Map<string, Promise<SantaVozAudioResult>> {
  if (!globalThis.__santaTtsInFlight) {
    globalThis.__santaTtsInFlight = new Map();
  }
  return globalThis.__santaTtsInFlight;
}

function buildTtsCacheKey(texto: string, idioma: 'es' | 'en'): string {
  return createHash('sha256')
    .update(`${GEMINI_TTS_MODEL}:${GEMINI_TTS_VOICE}:${idioma}\0${texto}`)
    .digest('hex');
}

function getFromTtsCache(key: string): TtsCacheEntry | null {
  const cache = getTtsLruCache();
  const found = cache.entries.get(key);
  if (!found) return null;
  // Mover al final para mantener orden LRU
  cache.entries.delete(key);
  cache.entries.set(key, found);
  return found;
}

function setInTtsCache(key: string, entry: TtsCacheEntry) {
  if (entry.buffer.length > TTS_LRU_MAX_TOTAL_BYTES) return;
  const cache = getTtsLruCache();

  const prev = cache.entries.get(key);
  if (prev) {
    cache.totalBytes -= prev.buffer.length;
    cache.entries.delete(key);
  }

  while (
    cache.entries.size >= TTS_LRU_MAX_ENTRIES ||
    cache.totalBytes + entry.buffer.length > TTS_LRU_MAX_TOTAL_BYTES
  ) {
    const oldestKey = cache.entries.keys().next().value;
    if (!oldestKey) break;
    const oldest = cache.entries.get(oldestKey);
    if (oldest) {
      cache.totalBytes -= oldest.buffer.length;
    }
    cache.entries.delete(oldestKey);
  }

  cache.entries.set(key, entry);
  cache.totalBytes += entry.buffer.length;
}

function createWavHeader(
  dataLength: number,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  const header = Buffer.alloc(44);
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataLength, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataLength, 40);

  return header;
}

function hasRiffHeader(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WAVE'
  );
}

function normalizeAudioForBrowsers(
  rawBuffer: Buffer,
  rawMimeType: string
): { buffer: Buffer; contentType: string } {
  const lower = rawMimeType.toLowerCase();

  if (hasRiffHeader(rawBuffer)) {
    return { buffer: rawBuffer, contentType: 'audio/wav' };
  }

  if (lower.includes('audio/l16') || lower.includes('audio/pcm')) {
    const rateMatch = lower.match(/rate=(\d+)/);
    const channelsMatch = lower.match(/channels=(\d+)/);
    const sampleRate = rateMatch
      ? Math.min(96000, Math.max(8000, Number(rateMatch[1])))
      : 24000;
    const channels = channelsMatch
      ? Math.min(2, Math.max(1, Number(channelsMatch[1])))
      : 1;

    let pcmData = rawBuffer;
    if (lower.includes('endianness=big')) {
      pcmData = Buffer.from(rawBuffer);
      for (let i = 0; i + 1 < pcmData.length; i += 2) {
        const b0 = pcmData[i];
        pcmData[i] = pcmData[i + 1];
        pcmData[i + 1] = b0;
      }
    }

    const wavHeader = createWavHeader(pcmData.length, sampleRate, channels, 16);
    return {
      buffer: Buffer.concat([wavHeader, pcmData]),
      contentType: 'audio/wav',
    };
  }

  if (
    lower.includes('audio/wav') ||
    lower.includes('audio/wave') ||
    lower.includes('audio/x-wav')
  ) {
    return { buffer: rawBuffer, contentType: 'audio/wav' };
  }

  if (lower.includes('audio/mpeg') || lower.includes('audio/mp3')) {
    return { buffer: rawBuffer, contentType: 'audio/mpeg' };
  }

  if (lower.includes('audio/ogg')) {
    return { buffer: rawBuffer, contentType: 'audio/ogg' };
  }

  const baseMime = rawMimeType.split(';')[0]?.trim();
  if (baseMime && baseMime.startsWith('audio/')) {
    return { buffer: rawBuffer, contentType: baseMime };
  }

  const wavHeader = createWavHeader(rawBuffer.length, 24000, 1, 16);
  return {
    buffer: Buffer.concat([wavHeader, rawBuffer]),
    contentType: 'audio/wav',
  };
}

function isSpeechMetadataRejectedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const maybeErr = err as { status?: number; code?: number | string; message?: string };
  const msg = String(maybeErr.message ?? err);
  if (/speech_?metadata|Unknown name|cannot find field/i.test(msg)) {
    return true;
  }
  return maybeErr.status === 400 || maybeErr.code === 400;
}

async function generateAudioWithTimeout(
  ai: GoogleGenAI,
  cleanLetterText: string,
  useSpeechMetadata: boolean,
  timeoutMs: number
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      ai.models.generateContent({
        model: GEMINI_TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanLetterText,
                ...(useSpeechMetadata
                  ? { speechMetadata: { style: SANTA_SPEECH_STYLE } }
                  : {}),
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: GEMINI_TTS_VOICE,
              },
            },
          },
        },
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Gemini TTS request timeout')),
          timeoutMs
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function synthesizeFreshSantaVoice(
  cleanLetterText: string,
  projectId: string
): Promise<Omit<SantaVozAudioResult, 'cacheHit'>> {
  const ai = new GoogleGenAI({
    vertexai: true,
    project: projectId,
    location: GEMINI_TTS_LOCATION,
  });

  const startedAt = Date.now();
  let useSpeechMetadata = true;
  let lastError: unknown;
  let transientRetryCount = 0;

  for (let attempt = 0; attempt < 4; attempt++) {
    const remainingMs = GEMINI_TTS_MAX_TOTAL_DURATION_MS - (Date.now() - startedAt);
    if (remainingMs < 3500) break;

    try {
      const response = await generateAudioWithTimeout(
        ai,
        cleanLetterText,
        useSpeechMetadata,
        Math.min(GEMINI_TTS_TIMEOUT_MS, remainingMs)
      );

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioChunks: Buffer[] = [];
      let detectedMimeType = '';

      for (const part of parts) {
        const inline = part.inlineData;
        if (inline?.data) {
          if (!detectedMimeType && inline.mimeType) {
            detectedMimeType = inline.mimeType;
          }
          audioChunks.push(Buffer.from(inline.data, 'base64'));
        }
      }

      if (audioChunks.length === 0) {
        throw new Error('Gemini TTS no devolvió datos de audio.');
      }

      const rawBuffer = Buffer.concat(audioChunks);
      if (rawBuffer.length === 0) {
        throw new Error('Gemini TTS devolvió un búfer de audio vacío.');
      }

      const rawMimeType = detectedMimeType || 'audio/L16;rate=24000';
      const normalized = normalizeAudioForBrowsers(rawBuffer, rawMimeType);

      return {
        buffer: normalized.buffer,
        contentType: normalized.contentType,
        rawMimeType,
        model: GEMINI_TTS_MODEL,
        voice: GEMINI_TTS_VOICE,
        speechMetadataStyleApplied: useSpeechMetadata,
      };
    } catch (err) {
      lastError = err;
      if (useSpeechMetadata && isSpeechMetadataRejectedError(err)) {
        console.warn(
          '[santa-tts] speechMetadata.style rechazado; reintentando solo con texto limpio:',
          err instanceof Error ? err.message : err
        );
        useSpeechMetadata = false;
        continue;
      }
      if (transientRetryCount < 2 && isTransientAiError(err)) {
        const delayMs = computeBackoffMs(transientRetryCount);
        transientRetryCount += 1;
        if (Date.now() - startedAt + delayMs + 3500 >= GEMINI_TTS_MAX_TOTAL_DURATION_MS) {
          throw err;
        }
        console.warn(
          `[santa-tts] Error transitorio en Gemini TTS (reintento ${transientRetryCount}/2 en ${delayMs}ms):`,
          err instanceof Error ? err.message : err
        );
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('No se pudo sintetizar la voz de Santa.');
}

export async function generarVozSanta(
  input: SantaVozInput
): Promise<SantaVozAudioResult> {
  const projectId = process.env.GOOGLE_CLOUD_PROJECT;
  if (!projectId) {
    throw new Error('GOOGLE_CLOUD_PROJECT no configurado para Vertex AI TTS.');
  }

  const cleanLetterText = input.texto;
  const idioma = input.idioma ?? 'es';
  const cacheKey = buildTtsCacheKey(cleanLetterText, idioma);

  const cached = getFromTtsCache(cacheKey);
  if (cached) {
    return { ...cached, cacheHit: true };
  }

  const inFlight = getTtsInFlightMap();
  const existingPromise = inFlight.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async (): Promise<SantaVozAudioResult> => {
    const fresh = await synthesizeFreshSantaVoice(cleanLetterText, projectId);
    setInTtsCache(cacheKey, fresh);
    return { ...fresh, cacheHit: false };
  })();

  inFlight.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlight.delete(cacheKey);
  }
}

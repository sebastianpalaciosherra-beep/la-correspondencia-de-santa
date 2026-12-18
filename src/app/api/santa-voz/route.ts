import { NextResponse } from 'next/server';
import {
  applySessionCookie,
  checkDualRateLimit,
  isTransientAiError,
} from '@/lib/rate-limit';
import { looksLikeEnglishText } from '@/lib/santa';
import { generarVozSanta, santaVozInputSchema } from '@/lib/santa-tts';

function preferEnglish(request: Request, body?: unknown): boolean {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const idioma = (body as { idioma?: unknown }).idioma;
    if (idioma === 'en') return true;
    if (idioma === 'es') return false;
    const texto = (body as { texto?: unknown }).texto;
    if (typeof texto === 'string' && texto.trim()) {
      return looksLikeEnglishText(texto);
    }
  }
  const acceptLang = request.headers.get('accept-language') ?? '';
  return /^en\b/i.test(acceptLang.trim());
}

export async function POST(request: Request) {
  const rate = checkDualRateLimit(request, {
    namespace: 'santa-voz',
    maxPerSession: 8,
    maxPerIp: 50,
  });
  if (!rate.allowed) {
    const isEn = preferEnglish(request);
    return applySessionCookie(
      NextResponse.json(
        {
          error: isEn
            ? `Santa is resting his voice for a moment. Please wait ${rate.retryAfterSec}s before trying again.`
            : `Santa está descansando la voz un momento. Espera ${rate.retryAfterSec}s antes de volver a intentarlo.`,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(rate.retryAfterSec),
            'Cache-Control': 'no-store',
          },
        }
      ),
      rate.setCookieHeader
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    const isEn = preferEnglish(request);
    return applySessionCookie(
      NextResponse.json(
        {
          error: isEn
            ? 'The request body must be valid JSON.'
            : 'El cuerpo de la petición debe ser JSON válido.',
        },
        { status: 400 }
      ),
      rate.setCookieHeader
    );
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const isEn = preferEnglish(request);
    return applySessionCookie(
      NextResponse.json(
        {
          error: isEn
            ? 'Invalid voice request payload.'
            : 'Formato inválido para generar la voz de Santa.',
        },
        { status: 400 }
      ),
      rate.setCookieHeader
    );
  }

  const parsed = santaVozInputSchema.safeParse(body);
  if (!parsed.success) {
    const isEn = preferEnglish(request, body);
    return applySessionCookie(
      NextResponse.json(
        {
          error: isEn
            ? 'Please send a valid Santa message (5 to 1400 characters).'
            : 'Envía un mensaje válido de Santa (entre 5 y 1400 caracteres).',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      ),
      rate.setCookieHeader
    );
  }

  try {
    const audio = await generarVozSanta(parsed.data);
    return applySessionCookie(
      new NextResponse(new Uint8Array(audio.buffer), {
        status: 200,
        headers: {
          'Content-Type': audio.contentType,
          'Content-Length': String(audio.buffer.length),
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-store',
          'X-Santa-Audio-Source-Mime': audio.rawMimeType,
          'X-Santa-Audio-Model': audio.model,
          'X-Santa-Audio-Voice': audio.voice,
          'X-Santa-Speech-Metadata': audio.speechMetadataStyleApplied
            ? 'accepted'
            : 'fallback-plain-text',
          'X-Santa-Audio-Cache': audio.cacheHit ? 'HIT' : 'MISS',
        },
      }),
      rate.setCookieHeader
    );
  } catch (err) {
    const isEn = preferEnglish(request, body);
    const transient = isTransientAiError(err);
    console.error('[api/santa-voz] Error al generar audio:', err);
    return applySessionCookie(
      NextResponse.json(
        {
          error: isEn
            ? 'Santa could not clear his throat right now. Please try again in a moment.'
            : 'Santa no pudo afinar la voz en este momento. Inténtalo de nuevo en unos segundos.',
        },
        {
          status: transient ? 503 : 502,
          headers: {
            'Cache-Control': 'no-store',
            ...(transient ? { 'Retry-After': '4' } : {}),
          },
        }
      ),
      rate.setCookieHeader
    );
  }
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  Check,
  Download,
  Loader2,
  Mail,
  MailPlus,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import type { RegistroCarta } from '@/lib/santa';
import {
  STICKER_OPTIONS,
  UI_COPY,
  WAX_SEAL_OPTIONS,
  formatApiSaturationMessage,
  type Locale,
} from '@/lib/i18n';
import {
  createPostcardPngFile,
  downloadPostcardPng,
} from '@/lib/postcard-canvas';
import {
  createCertificatePngFile,
  downloadCertificatePng,
} from '@/lib/certificate-canvas';
import { StampIllustration } from '@/components/ui/StampIllustration';
import { StickerVector } from '@/components/ui/StickerVector';
import { CottonPaperTexture } from '@/components/ui/CottonPaperTexture';
import { santaAudio } from '@/lib/audio';
import { santaSfx } from '@/lib/sfx';

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

type SantaVoiceStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'ended'
  | 'ready_tap'
  | 'error';

function formatAudioSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const whole = Math.floor(sec);
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface PostcardViewProps {
  registro: RegistroCarta | null;
  locale: Locale;
  onGoWrite?: () => void;
}

export function PostcardView({
  registro,
  locale,
  onGoWrite,
}: PostcardViewProps) {
  const t = UI_COPY[locale];
  const [innerTab, setInnerTab] = useState<'postcard' | 'certificate'>('postcard');
  const [shareStatus, setShareStatus] = useState<'idle' | 'sharing' | 'copied' | 'shared'>('idle');

  const [voiceStatus, setVoiceStatus] = useState<SantaVoiceStatus>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceCurrentSec, setVoiceCurrentSec] = useState(0);
  const [voiceDurationSec, setVoiceDurationSec] = useState(0);

  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceCacheRef = useRef<Map<string, string>>(new Map());
  const voiceAbortRef = useRef<AbortController | null>(null);
  const isPrimingRef = useRef(false);
  const mountedRef = useRef(true);
  const errorFallbackRef = useRef(t.santaVoice.errorFallback);
  errorFallbackRef.current = t.santaVoice.errorFallback;

  const voiceCacheKey = registro
    ? `${registro.id}:${registro.respuesta.codigoPostal}`
    : null;

  const stopVoicePlayback = useCallback((shouldResumeMusic = true) => {
    voiceAbortRef.current?.abort();
    voiceAbortRef.current = null;
    isPrimingRef.current = false;

    const el = voiceAudioRef.current;
    if (el) {
      el.pause();
      try {
        el.currentTime = 0;
      } catch {
        // Ignorar si aún no hay metadata
      }
    }
    if (mountedRef.current) {
      setVoiceStatus('idle');
      setVoiceError(null);
      setVoiceCurrentSec(0);
      setVoiceDurationSec(0);
    }
    if (shouldResumeMusic) {
      void santaAudio.resumeAfterVoice();
    }
  }, []);

  const cleanupVoiceCache = useCallback(() => {
    stopVoicePlayback(true);
    for (const blobUrl of voiceCacheRef.current.values()) {
      URL.revokeObjectURL(blobUrl);
    }
    voiceCacheRef.current.clear();
    if (voiceAudioRef.current) {
      voiceAudioRef.current.removeAttribute('src');
      voiceAudioRef.current.load();
    }
  }, [stopVoicePlayback]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupVoiceCache();
    };
  }, [cleanupVoiceCache]);

  useEffect(() => {
    stopVoicePlayback(true);
  }, [registro?.id, stopVoicePlayback]);

  useEffect(() => {
    if (innerTab !== 'postcard') {
      stopVoicePlayback(true);
    }
  }, [innerTab, stopVoicePlayback]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && voiceAudioRef.current && !voiceAudioRef.current.paused) {
        voiceAudioRef.current.pause();
        setVoiceStatus('paused');
        void santaAudio.resumeAfterVoice();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const ensureVoiceAudioElement = useCallback((): HTMLAudioElement => {
    if (voiceAudioRef.current) return voiceAudioRef.current;
    const el = new Audio();
    el.preload = 'auto';
    el.setAttribute('playsinline', 'true');

    el.addEventListener('loadedmetadata', () => {
      if (!mountedRef.current || isPrimingRef.current) return;
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setVoiceDurationSec(el.duration);
      }
    });
    el.addEventListener('timeupdate', () => {
      if (!mountedRef.current || isPrimingRef.current) return;
      setVoiceCurrentSec(el.currentTime || 0);
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setVoiceDurationSec(el.duration);
      }
    });
    el.addEventListener('ended', () => {
      if (!mountedRef.current || isPrimingRef.current) return;
      setVoiceStatus('ended');
      setVoiceCurrentSec(Number.isFinite(el.duration) ? el.duration : 0);
      void santaAudio.resumeAfterVoice();
    });
    el.addEventListener('error', () => {
      if (!mountedRef.current || isPrimingRef.current) return;
      setVoiceStatus('error');
      setVoiceError(errorFallbackRef.current);
      void santaAudio.resumeAfterVoice();
    });

    voiceAudioRef.current = el;
    return el;
  }, []);

  const playCachedBlob = useCallback(
    async (el: HTMLAudioElement, blobUrl: string, restart = false) => {
      isPrimingRef.current = false;
      if (el.src !== blobUrl) {
        el.src = blobUrl;
      }
      if (restart) {
        try {
          el.currentTime = 0;
        } catch {
          // Ignorar
        }
      }
      santaAudio.pauseForVoice();
      try {
        await el.play();
        if (mountedRef.current) {
          setVoiceStatus('playing');
          setVoiceError(null);
        }
      } catch (err) {
        void santaAudio.resumeAfterVoice();
        if (!mountedRef.current) return;
        if (err instanceof Error && err.name === 'NotAllowedError') {
          setVoiceStatus('ready_tap');
          setVoiceError(null);
        } else {
          setVoiceStatus('error');
          setVoiceError(t.santaVoice.errorFallback);
        }
      }
    },
    [t.santaVoice.errorFallback]
  );

  const handleSantaVoiceAction = async (forceReplay = false) => {
    if (!registro || !voiceCacheKey || voiceStatus === 'loading') return;

    const el = ensureVoiceAudioElement();

    if (!forceReplay && voiceStatus === 'playing') {
      el.pause();
      setVoiceStatus('paused');
      void santaAudio.resumeAfterVoice();
      return;
    }

    if (!forceReplay && voiceStatus === 'paused') {
      await playCachedBlob(el, el.src, false);
      return;
    }

    const cachedUrl = voiceCacheRef.current.get(voiceCacheKey);
    if (cachedUrl) {
      await playCachedBlob(
        el,
        cachedUrl,
        forceReplay || voiceStatus === 'ended'
      );
      return;
    }

    // Desbloqueo síncrono del elemento <audio> dentro del gesto para iOS Safari
    isPrimingRef.current = true;
    el.src = SILENT_WAV_DATA_URI;
    void el.play().catch(() => {});

    setVoiceStatus('loading');
    setVoiceError(null);
    setVoiceCurrentSec(0);
    setVoiceDurationSec(0);

    voiceAbortRef.current?.abort();
    const controller = new AbortController();
    voiceAbortRef.current = controller;

    try {
      const response = await fetch('/api/santa-voz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          texto: registro.respuesta.mensaje,
          idioma: locale,
        }),
      });

      if (!response.ok) {
        const errJson = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          formatApiSaturationMessage(
            response,
            locale,
            'voice',
            errJson?.error
          )
        );
      }

      const audioBlob = await response.blob();
      if (!audioBlob || audioBlob.size === 0) {
        throw new Error(t.santaVoice.errorFallback);
      }

      const blobUrl = URL.createObjectURL(audioBlob);
      voiceCacheRef.current.set(voiceCacheKey, blobUrl);

      if (!mountedRef.current || controller.signal.aborted) return;
      await playCachedBlob(el, blobUrl, true);
    } catch (err) {
      isPrimingRef.current = false;
      if (!mountedRef.current) return;
      if (err instanceof Error && err.name === 'AbortError') return;
      setVoiceStatus('error');
      setVoiceError(
        err instanceof Error && err.message ? err.message : t.santaVoice.errorFallback
      );
      void santaAudio.resumeAfterVoice();
    }
  };

  const handleGoWriteWithCleanup = () => {
    cleanupVoiceCache();
    onGoWrite?.();
  };

  const handleShare = async (kind: 'postcard' | 'certificate') => {
    if (!registro || shareStatus === 'sharing') return;
    santaSfx.playTabClick();
    setShareStatus('sharing');

    const title =
      kind === 'postcard'
        ? locale === 'es'
          ? `Postal de Santa para ${registro.nombre}`
          : `Santa's Postcard for ${registro.nombre}`
        : locale === 'es'
          ? `Certificado Oficial de Santa · ${registro.nombre}`
          : `Santa's Official Certificate · ${registro.nombre}`;

    const shareText =
      kind === 'postcard'
        ? `${registro.respuesta.mensaje}\n\n— ${registro.respuesta.firma} (${registro.respuesta.codigoPostal})`
        : `${title} · ${registro.respuesta.nivelBondad} (${registro.respuesta.codigoPostal})`;

    const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';

    try {
      const file =
        kind === 'postcard'
          ? await createPostcardPngFile(registro, locale)
          : await createCertificatePngFile(registro, locale);

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function'
      ) {
        if (
          file &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share({ title, text: shareText, files: [file] });
          setShareStatus('shared');
          window.setTimeout(() => setShareStatus('idle'), 2400);
          return;
        }
        await navigator.share({
          title,
          text: shareText,
          ...(shareUrl ? { url: shareUrl } : {}),
        });
        setShareStatus('shared');
        window.setTimeout(() => setShareStatus('idle'), 2400);
        return;
      }

      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard?.writeText
      ) {
        await navigator.clipboard.writeText(
          shareUrl ? `${shareText}\n${shareUrl}` : shareText
        );
        setShareStatus('copied');
        window.setTimeout(() => setShareStatus('idle'), 2400);
        return;
      }

      const ta = document.createElement('textarea');
      ta.value = shareUrl ? `${shareText}\n${shareUrl}` : shareText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setShareStatus('copied');
      window.setTimeout(() => setShareStatus('idle'), 2400);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setShareStatus('idle');
        return;
      }
      if (kind === 'postcard') {
        await downloadPostcardPng(registro, locale);
      } else {
        await downloadCertificatePng(registro, locale);
      }
      setShareStatus('idle');
    }
  };

  if (!registro) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D99B26]/40 bg-[#FFFDF7] p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#F5B731]/50 bg-[#FFE8E6] text-[#E03A2F] shadow-inner">
          <Mail className="h-8 w-8" />
        </div>
        <h3 className="font-display mt-4 text-xl font-bold text-[#2D1B18]">
          {t.postcardEmptyTitle}
        </h3>
        <p className="mt-2 max-w-sm text-sm text-[#6D544E]">
          {t.postcardEmptyBody}
        </p>
        {onGoWrite && (
          <button
            type="button"
            onClick={onGoWrite}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#E03A2F] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#C62828]"
          >
            <MailPlus className="h-4 w-4" />
            {t.postcardGoWrite}
          </button>
        )}
      </div>
    );
  }

  const seal =
    WAX_SEAL_OPTIONS.find((w) => w.id === registro.lacre) ?? WAX_SEAL_OPTIONS[0];
  const stickers = registro.stickers
    .map((id) => STICKER_OPTIONS.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const formattedDate = new Date(
    registro.respuesta.fechaRespuesta
  ).toLocaleDateString(locale === 'es' ? 'es-MX' : 'en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const medalTitle =
    registro.comportamiento >= 80
      ? t.certificate.medals.gold
      : registro.comportamiento >= 45
        ? t.certificate.medals.kind
        : t.certificate.medals.playful;

  return (
    <div className="space-y-4">
      {/* Conmutador elegante Postal de Santa / Certificado Oficial */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E8DCC6] bg-[#F6ECDA]/75 p-1">
        <button
          type="button"
          onClick={() => {
            santaSfx.playTabClick();
            setInnerTab('postcard');
          }}
          className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            innerTab === 'postcard'
              ? 'bg-white text-[#E03A2F] shadow-sm'
              : 'text-[#6D544E] hover:text-[#2D1B18]'
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          <span>{t.replyViewTabs.postcard}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            santaSfx.playTabClick();
            setInnerTab('certificate');
          }}
          className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            innerTab === 'certificate'
              ? 'bg-white text-[#D99B26] shadow-sm'
              : 'text-[#6D544E] hover:text-[#2D1B18]'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>{t.replyViewTabs.certificate}</span>
        </button>
      </div>

      {innerTab === 'postcard' ? (
        <>
          <div className="airmail-frame rounded-2xl p-2 shadow-lg">
            <div className="relative overflow-hidden rounded-xl border border-[#E8DCC6] bg-[#FFFDF7] p-4 sm:p-5">
              <CottonPaperTexture />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D99B26]/40 bg-[#FFF3D6] px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#92400E] uppercase">
                      <Sparkles className="h-3 w-3 text-[#D99B26]" />
                      {registro.respuesta.nivelBondad}
                    </span>
                    {registro.respuesta.origen === 'gemini' && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#1E7F4B]/30 bg-[#E4F5E8] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#1E7F4B]">
                        <Sparkles className="h-2.5 w-2.5" />
                        {t.postcardAiBadge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-[#6D544E]">
                    {t.postcardReceivedFrom}{' '}
                    <span className="text-[#2D1B18]">{registro.nombre}</span> (
                    {registro.ciudad})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="hidden h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-[#2A8CE2]/55 text-center text-[7px] leading-tight font-extrabold text-[#2A8CE2]/85 sm:flex">
                    <span>{locale === 'es' ? 'POLO NORTE' : 'NORTH POLE'}</span>
                    <span className="text-[6px]">{formattedDate}</span>
                    <span>{locale === 'es' ? 'OF. CENTRAL' : 'CENTRAL OFF.'}</span>
                  </div>
                  <StampIllustration id={registro.estampilla} size="sm" />
                </div>
              </div>

              <div className="ruled-paper mt-3 rounded-lg border border-[#EFE3CE] px-3.5 py-2">
                <p className="font-handwriting whitespace-pre-line break-words text-xl leading-[32px] font-semibold text-[#2D1B18] sm:text-2xl">
                  {registro.respuesta.mensaje}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#D99B26]/45 pt-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white shadow-md ring-2"
                    style={{
                      backgroundColor: seal.color,
                      boxShadow: `inset 0 0 0 3px ${seal.ring}`,
                    }}
                    title={locale === 'es' ? seal.labelEs : seal.labelEn}
                  >
                    S.C.
                  </span>
                  <div>
                    <p className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
                      {t.postcardTracking}:{' '}
                      <span className="font-mono text-[#2D1B18]">
                        {registro.respuesta.codigoPostal}
                      </span>
                    </p>
                    {stickers.length > 0 && (
                      <div
                        aria-label="Stickers aplicados"
                        className="mt-1.5 flex flex-wrap gap-1.5"
                      >
                        {stickers.map((s) => (
                          <span
                            key={s.id}
                            title={locale === 'es' ? s.labelEs : s.labelEn}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8DCC6] bg-white shadow-sm"
                          >
                            <StickerVector id={s.id} className="h-5 w-5" />
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <p className="font-handwriting text-2xl font-bold text-[#E03A2F] sm:text-3xl">
                  {registro.respuesta.firma}
                </p>
              </div>
            </div>
          </div>

          {/* Reproductor inmersivo de voz de Santa (excluido del PNG descargado) */}
          <div className="rounded-2xl border border-[#D99B26]/45 bg-gradient-to-r from-[#FFF8E1] via-[#FFFDF7] to-[#E4F5E8]/70 p-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                disabled={voiceStatus === 'loading'}
                onClick={() => void handleSantaVoiceAction(false)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#D99B26] bg-gradient-to-r from-[#1E7F4B] to-[#2E945B] px-4 py-2 text-sm font-extrabold text-white shadow-md transition hover:brightness-105 active:scale-[0.98] disabled:opacity-75"
              >
                {voiceStatus === 'loading' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#FFF3C4]" />
                    <span>{t.santaVoice.loading}</span>
                  </>
                ) : voiceStatus === 'playing' ? (
                  <>
                    <Pause className="h-4 w-4 fill-white" />
                    <span>{t.santaVoice.pause}</span>
                  </>
                ) : voiceStatus === 'paused' ? (
                  <>
                    <Play className="h-4 w-4 fill-white" />
                    <span>{t.santaVoice.resume}</span>
                  </>
                ) : voiceStatus === 'ended' ? (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    <span>{t.santaVoice.replay}</span>
                  </>
                ) : voiceStatus === 'ready_tap' ? (
                  <>
                    <Volume2 className="h-4 w-4 animate-pulse text-[#FFF3C4]" />
                    <span>{t.santaVoice.tapToPlay}</span>
                  </>
                ) : voiceStatus === 'error' ? (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    <span>{t.santaVoice.retry}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 text-[#FFF3C4]" />
                    <span>{t.santaVoice.listen}</span>
                  </>
                )}
              </button>

              {(voiceStatus === 'playing' || voiceStatus === 'paused') && (
                <button
                  type="button"
                  onClick={() => void handleSantaVoiceAction(true)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#D99B26]/50 bg-white px-3.5 py-2 text-xs font-bold text-[#92400E] transition hover:bg-[#FFF8E1]"
                  title={t.santaVoice.replay}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.santaVoice.replay}</span>
                </button>
              )}
            </div>

            {(voiceStatus === 'playing' ||
              voiceStatus === 'paused' ||
              voiceStatus === 'ended') && (
              <div className="mt-2.5 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#1E7F4B]">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-[#D99B26]" />
                    <span>{t.santaVoice.playingSub}</span>
                  </span>
                  <span className="font-mono text-[#6D544E]">
                    {formatAudioSeconds(voiceCurrentSec)} /{' '}
                    {formatAudioSeconds(voiceDurationSec)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8DCC6]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1E7F4B] via-[#D99B26] to-[#E03A2F] transition-[width] duration-150"
                    style={{
                      width: `${
                        voiceDurationSec > 0
                          ? Math.min(
                              100,
                              Math.round((voiceCurrentSec / voiceDurationSec) * 100)
                            )
                          : voiceStatus === 'ended'
                            ? 100
                            : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            {voiceStatus === 'error' && voiceError && (
              <p
                role="alert"
                className="mt-2 rounded-xl bg-[#FFEBEE] px-3 py-1.5 text-[11px] font-bold text-[#C62828]"
              >
                {voiceError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                santaSfx.playCameraShutter();
                void downloadPostcardPng(registro, locale);
              }}
              className="btn-santa-3d inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#F5B731] px-5 py-2.5 text-sm font-extrabold text-white transition"
            >
              <Download className="h-4 w-4" />
              {t.postcardDownload}
            </button>

            <button
              type="button"
              disabled={shareStatus === 'sharing'}
              onClick={() => void handleShare('postcard')}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#D99B26]/60 bg-[#FFF8E1] px-4 py-2.5 text-sm font-bold text-[#92400E] transition hover:bg-[#FFECB3] disabled:opacity-60"
            >
              {shareStatus === 'copied' || shareStatus === 'shared' ? (
                <>
                  <Check className="h-4 w-4 text-[#1E7F4B]" />
                  <span>
                    {shareStatus === 'copied'
                      ? locale === 'es'
                        ? '¡Copiado!'
                        : 'Copied!'
                      : locale === 'es'
                        ? '¡Compartido!'
                        : 'Shared!'}
                  </span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  <span>{locale === 'es' ? 'Compartir' : 'Share'}</span>
                </>
              )}
            </button>

            {onGoWrite && (
              <button
                type="button"
                onClick={handleGoWriteWithCleanup}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#E8DCC6] bg-white px-4 py-2.5 text-sm font-bold text-[#2D1B18] transition hover:bg-[#F6ECDA]"
              >
                <MailPlus className="h-4 w-4" />
                {t.postcardWriteAnother}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Diploma / Certificado Oficial de la Lista de Santa */}
          <div className="rounded-3xl border-4 border-[#D99B26] bg-[#FFFDF7] p-1.5 shadow-xl">
            <div className="relative overflow-hidden rounded-2xl border-2 border-[#F5B731]/70 bg-gradient-to-b from-[#FFFDF7] to-[#FFF6E4] p-5 text-center sm:p-6">
              <CottonPaperTexture />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E03A2F] px-3.5 py-1 text-[10px] font-extrabold tracking-wider text-white uppercase shadow-xs">
                <Award className="h-3.5 w-3.5 text-[#F5B731]" />
                {t.certificate.eyebrow}
              </span>

              <h3 className="font-display mt-3 text-2xl font-bold text-[#2D1B18]">
                {t.certificate.title}
              </h3>

              <div className="mx-auto my-2.5 flex w-44 items-center gap-2">
                <span className="h-px flex-1 bg-[#D99B26]/50" />
                <Star className="h-4 w-4 fill-[#F5B731] text-[#D99B26]" />
                <span className="h-px flex-1 bg-[#D99B26]/50" />
              </div>

              <p className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
                {t.certificate.awardedTo}
              </p>
              <p className="font-handwriting mt-1 text-4xl font-bold text-[#E03A2F]">
                {registro.nombre}
              </p>
              <p className="text-xs font-semibold text-[#2D1B18]">
                {t.certificate.fromCity} {registro.ciudad}
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-[#D99B26]/50 bg-white px-4 py-2 shadow-sm">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#F5B731] to-[#D99B26] text-white shadow">
                  <Star className="h-4 w-4 fill-white" />
                </span>
                <div className="text-left">
                  <p className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                    {t.certificate.medalLabel}
                  </p>
                  <p className="text-sm font-extrabold text-[#92400E]">
                    {medalTitle}
                  </p>
                </div>
              </div>

              <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#6D544E]">
                {t.certificate.bodyText}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D99B26]/35 pt-3 text-left">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-extrabold text-white shadow ring-2"
                    style={{
                      backgroundColor: seal.color,
                      boxShadow: `inset 0 0 0 2px ${seal.ring}`,
                    }}
                  >
                    S.C.
                  </span>
                  <div>
                    <p className="font-mono text-xs font-bold text-[#2D1B18]">
                      {registro.respuesta.codigoPostal}
                    </p>
                    <p className="text-[10px] font-semibold text-[#6D544E]">
                      {formattedDate}
                    </p>
                  </div>
                </div>
                <p className="font-handwriting text-2xl font-bold text-[#E03A2F]">
                  {registro.respuesta.firma}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                santaSfx.playCameraShutter();
                void downloadCertificatePng(registro, locale);
              }}
              className="btn-santa-3d inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#F5B731] px-5 py-2.5 text-sm font-extrabold text-white transition"
            >
              <Download className="h-4 w-4" />
              {t.certificate.download}
            </button>

            <button
              type="button"
              disabled={shareStatus === 'sharing'}
              onClick={() => void handleShare('certificate')}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#D99B26]/60 bg-[#FFF8E1] px-4 py-2.5 text-sm font-bold text-[#92400E] transition hover:bg-[#FFECB3] disabled:opacity-60"
            >
              {shareStatus === 'copied' || shareStatus === 'shared' ? (
                <>
                  <Check className="h-4 w-4 text-[#1E7F4B]" />
                  <span>
                    {shareStatus === 'copied'
                      ? locale === 'es'
                        ? '¡Copiado!'
                        : 'Copied!'
                      : locale === 'es'
                        ? '¡Compartido!'
                        : 'Shared!'}
                  </span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  <span>{locale === 'es' ? 'Compartir' : 'Share'}</span>
                </>
              )}
            </button>

            {onGoWrite && (
              <button
                type="button"
                onClick={handleGoWriteWithCleanup}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#E8DCC6] bg-white px-4 py-2.5 text-sm font-bold text-[#2D1B18] transition hover:bg-[#F6ECDA]"
              >
                <MailPlus className="h-4 w-4" />
                {t.postcardWriteAnother}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

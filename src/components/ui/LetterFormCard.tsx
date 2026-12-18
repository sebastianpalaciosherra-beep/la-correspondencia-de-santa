'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Info,
  Mail,
  MapPin,
  Pencil,
  RefreshCw,
  Send,
  Sparkles,
  Star,
  Trees,
} from 'lucide-react';
import type {
  EstampillaId,
  LacreId,
  RegistroCarta,
} from '@/lib/santa';
import {
  AGE_CATEGORIES,
  GOLDEN_STAMP_META,
  STAMP_OPTIONS,
  STICKER_OPTIONS,
  SUGGESTION_CHIPS,
  UI_COPY,
  WAX_SEAL_OPTIONS,
  formatApiSaturationMessage,
  type Locale,
} from '@/lib/i18n';
import { StampIllustration } from '@/components/ui/StampIllustration';
import { PostcardView } from '@/components/ui/PostcardView';
import { StickerVector } from '@/components/ui/StickerVector';
import { CottonPaperTexture } from '@/components/ui/CottonPaperTexture';
import { santaSfx } from '@/lib/sfx';

export type CardSubTab = 'write' | 'postcard' | 'recent';

interface PublicMailboxLetter {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string | null;
}

function formatMailboxDate(iso: string | null, locale: Locale): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(locale === 'es' ? 'es-MX' : 'en-US', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface LetterFormCardProps {
  locale: Locale;
  activeSubTab: CardSubTab;
  onChangeSubTab: (tab: CardSubTab) => void;
  latestReply: RegistroCarta | null;
  onUserInteract: () => void;
  onSendingStateChange: (sending: boolean) => void;
  onLetterDelivered: (registro: RegistroCarta, totalHoy: number) => void;
  goldenStampUnlocked?: boolean;
  requestedStamp?: EstampillaId | null;
  onConsumeRequestedStamp?: () => void;
  onGoToGame?: () => void;
}

export function LetterFormCard({
  locale,
  activeSubTab,
  onChangeSubTab,
  latestReply,
  onUserInteract,
  onSendingStateChange,
  onLetterDelivered,
  goldenStampUnlocked = false,
  requestedStamp = null,
  onConsumeRequestedStamp,
  onGoToGame,
}: LetterFormCardProps) {
  const t = UI_COPY[locale];

  const [nombre, setNombre] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [edadCategoria, setEdadCategoria] = useState(AGE_CATEGORIES[locale][3]);
  const [carta, setCarta] = useState('');
  const [comportamiento, setComportamiento] = useState(90);
  const [estampilla, setEstampilla] = useState<EstampillaId>('santa');
  const [stickers, setStickers] = useState<string[]>(['baston', 'regalo']);
  const [lacre, setLacre] = useState<LacreId>('rojo-santa');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [progressPct, setProgressPct] = useState(0);
  const [selectedChipLabel, setSelectedChipLabel] = useState<string | null>(null);
  const [mailboxLetters, setMailboxLetters] = useState<PublicMailboxLetter[]>([]);
  const [isLoadingMailbox, setIsLoadingMailbox] = useState(false);
  const [mailboxError, setMailboxError] = useState(false);

  const cardRootRef = useRef<HTMLDivElement>(null);
  const envelopeFlyRef = useRef<HTMLDivElement>(null);
  const waxFlyRef = useRef<HTMLDivElement>(null);
  const submitInFlightRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const hasMountedFetchRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const fetchMailboxLetters = useCallback(async () => {
    setIsLoadingMailbox(true);
    setMailboxError(false);
    try {
      const res = await fetch('/api/cartas', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { cartas?: PublicMailboxLetter[] };
      if (!mountedRef.current) return;
      setMailboxLetters(Array.isArray(data.cartas) ? data.cartas : []);
    } catch {
      if (!mountedRef.current) return;
      setMailboxError(true);
    } finally {
      if (mountedRef.current) {
        setIsLoadingMailbox(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!hasMountedFetchRef.current) {
      hasMountedFetchRef.current = true;
      void fetchMailboxLetters();
      return;
    }
    if (activeSubTab === 'recent') {
      void fetchMailboxLetters();
    }
  }, [activeSubTab, fetchMailboxLetters]);

  useEffect(() => {
    setEdadCategoria(AGE_CATEGORIES[locale][3]);
  }, [locale]);

  useEffect(() => {
    if (requestedStamp) {
      setEstampilla(requestedStamp);
      onConsumeRequestedStamp?.();
    }
  }, [requestedStamp, onConsumeRequestedStamp]);

  const toggleSticker = (id: string) => {
    onUserInteract();
    santaSfx.playPaperPop();
    setStickers((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length >= 6
          ? [...prev.slice(1), id]
          : [...prev, id]
    );
  };

  const handleSuggestion = (label: string, text: string) => {
    onUserInteract();
    santaSfx.playPaperPop();
    setSelectedChipLabel(label);
    setCarta(text.slice(0, 500));
    setErrorMsg(null);
  };

  const fireFestiveConfetti = () => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    confetti({
      particleCount: 75,
      spread: 75,
      origin: { y: 0.62 },
      colors: ['#E03A2F', '#F5B731', '#FFFDF7', '#1E7F4B'],
    });
  };

  const runSendingChoreography = (): Promise<void> => {
    return new Promise((resolve) => {
      const ctx = gsap.context(() => {
        const mm = gsap.matchMedia();

        mm.add('(prefers-reduced-motion: reduce)', () => {
          if (envelopeFlyRef.current) {
            gsap.fromTo(
              envelopeFlyRef.current,
              { opacity: 0 },
              { opacity: 1, duration: 0.15 }
            );
          }
          window.setTimeout(resolve, 650);
        });

        mm.add('(prefers-reduced-motion: no-preference)', () => {
          const tl = gsap.timeline({ onComplete: resolve });
          if (envelopeFlyRef.current && waxFlyRef.current) {
            tl.fromTo(
              envelopeFlyRef.current,
              { opacity: 0, scale: 0.92, y: 18 },
              { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'power3.out' }
            )
              .fromTo(
                waxFlyRef.current,
                { opacity: 0, scale: 2.1, rotation: -18 },
                {
                  opacity: 1,
                  scale: 1,
                  rotation: 0,
                  duration: 0.42,
                  ease: 'back.out(1.8)',
                }
              )
              .to(envelopeFlyRef.current, {
                x: -110,
                y: -36,
                rotation: -8,
                scale: 0.86,
                duration: 0.72,
                ease: 'power2.inOut',
              });
          } else {
            window.setTimeout(resolve, 1200);
          }
        });
      }, cardRootRef);

      window.setTimeout(() => ctx.revert(), 2400);
    });
  };

  const submitLetter = async () => {
    if (submitInFlightRef.current) return;
    setErrorMsg(null);

    const trimmedName = nombre.trim();
    const trimmedCity = ciudad.trim();
    const trimmedLetter = carta.trim();

    if (!trimmedName || !trimmedCity || trimmedLetter.length < 5) {
      setErrorMsg(
        locale === 'es'
          ? 'Completa tu nombre, tu ciudad y escribe al menos 5 caracteres para Santa.'
          : 'Please fill in your name, city, and at least 5 characters for Santa.'
      );
      return;
    }

    submitInFlightRef.current = true;
    setIsSubmitting(true);
    setProgressPct(8);
    onSendingStateChange(true);
    santaSfx.playWaxSeal();
    const sfxTimer = window.setTimeout(() => santaSfx.playMagicSend(), 180);

    const startedAt = performance.now();
    // Curva fluida sincronizada a ~7.2s reales (Step 0: 0-1s, Step 1: 1-2.8s, Step 2: 2.8-7.2s+)
    const progressTimer = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      let nextPct = 8;
      if (elapsed < 1000) {
        nextPct = 8 + (elapsed / 1000) * 28; // 8 -> 36 (Sellando con lacre)
      } else if (elapsed < 2800) {
        nextPct = 36 + ((elapsed - 1000) / 1800) * 30; // 36 -> 66 (Verificando en el Taller)
      } else if (elapsed < 7200) {
        nextPct = 66 + ((elapsed - 2800) / 4400) * 26; // 66 -> 92 (Entregando a Santa)
      } else {
        const extra = Math.min(4.5, ((elapsed - 7200) / 8000) * 4.5);
        nextPct = 92 + extra; // Hasta 96.5% sin congelarse si tarda >7.2s
      }
      setProgressPct(Math.round(nextPct));
    }, 80);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let didTimeout = false;
    const timeoutId = window.setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, 36000);

    try {
      const apiPromise = fetch('/api/carta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          nombre: trimmedName,
          ciudad: trimmedCity,
          carta: trimmedLetter,
          edadCategoria,
          comportamiento,
          estampilla,
          stickers,
          lacre,
        }),
      });

      const [, response] = await Promise.all([
        runSendingChoreography(),
        apiPromise,
      ]);

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          formatApiSaturationMessage(
            response,
            locale,
            'letter',
            errPayload?.error
          )
        );
      }

      const data = (await response.json()) as {
        carta: RegistroCarta;
        totalHoy: number;
      };

      window.clearInterval(progressTimer);
      setProgressPct(100);
      await new Promise((r) => window.setTimeout(r, 320));
      if (!mountedRef.current) return;

      santaSfx.playMagicSend();
      fireFestiveConfetti();
      onLetterDelivered(data.carta, data.totalHoy);
      void fetchMailboxLetters();
      onChangeSubTab('postcard');
    } catch (err) {
      if (!mountedRef.current) return;
      if (didTimeout) {
        setErrorMsg(
          locale === 'es'
            ? 'Santa está tardando un poquito más de lo normal. Tu carta sigue intacta: pulsa Reintentar.'
            : 'Santa is taking a little longer than usual. Your letter is safe—tap Retry.'
        );
      } else if (err instanceof Error && err.name === 'AbortError') {
        return;
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : locale === 'es'
              ? 'Ocurrió un error de conexión al enviar tu carta. Tu texto está a salvo.'
              : 'A connection error occurred while sending your letter. Your text is safe.'
        );
      }
    } finally {
      window.clearTimeout(sfxTimer);
      window.clearTimeout(timeoutId);
      window.clearInterval(progressTimer);
      submitInFlightRef.current = false;
      if (mountedRef.current) {
        setIsSubmitting(false);
        onSendingStateChange(false);
        setProgressPct(0);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitLetter();
  };

  const activeSeal =
    WAX_SEAL_OPTIONS.find((w) => w.id === lacre) ?? WAX_SEAL_OPTIONS[0];
  const currentStepIndex =
    progressPct >= 95 ? 3 : progressPct >= 66 ? 2 : progressPct >= 36 ? 1 : 0;

  return (
    <div ref={cardRootRef} className="relative mx-auto w-full max-w-[600px]">
      <div
        aria-hidden="true"
        className="absolute inset-0 translate-x-1 translate-y-1.5 rotate-[1deg] rounded-[30px] border border-white/60 bg-[#F6ECDA] shadow-lg sm:translate-x-2 sm:translate-y-2 sm:rotate-[2deg]"
      />

      <div className="airmail-frame relative rounded-[30px] p-2 shadow-[0_24px_60px_rgba(13,71,161,0.28)] sm:p-3">
        <div className="relative overflow-hidden rounded-[22px] border border-[#E8DCC6] bg-[#FFFDF7] p-4 sm:p-6">
          <CottonPaperTexture />
          {/* Matasellos circular boutique */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 right-3.5 hidden h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#D99B26]/55 bg-[#FFFDF7]/90 text-center text-[7px] leading-tight font-extrabold text-[#2A8CE2]/85 shadow-xs sm:flex"
          >
            <span>{t.postmarkTop}</span>
            <Trees className="my-0.5 h-3.5 w-3.5 text-[#1E7F4B]" />
            <span>{t.postmarkBottom}</span>
          </div>

          <div className="pr-0 sm:pr-18">
            <h2 className="font-display flex items-center gap-2 text-2xl font-bold text-[#E03A2F] sm:text-[28px]">
              <Sparkles className="h-5 w-5 text-[#D99B26]" />
              <span>{t.cardTitle}</span>
            </h2>

            <div className="mt-3 flex flex-wrap gap-1.5 rounded-2xl border border-[#E8DCC6]/80 bg-[#F6ECDA]/80 p-1">
              {(
                [
                  { id: 'write', label: t.cardTabs.write },
                  { id: 'postcard', label: t.cardTabs.postcard },
                  { id: 'recent', label: t.cardTabs.recent },
                ] as const
              ).map((tab) => {
                const isActive = activeSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      santaSfx.playTabClick();
                      onChangeSubTab(tab.id);
                    }}
                    className={`min-h-[36px] flex-1 rounded-xl px-3 py-1.5 text-xs font-bold transition disabled:pointer-events-none disabled:opacity-50 sm:text-sm ${
                      isActive
                        ? 'bg-white text-[#E03A2F] shadow-sm'
                        : 'text-[#6D544E] hover:text-[#2D1B18]'
                    }`}
                  >
                    {tab.label}
                    {tab.id === 'postcard' && latestReply && (
                      <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-[#1E7F4B]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Overlay GSAP + Tracker de 4 pasos */}
          {isSubmitting && (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-[22px] bg-[#FFFDF7]/98 p-6 text-center md:backdrop-blur-md"
            >
              <div
                ref={envelopeFlyRef}
                className="relative flex h-36 w-56 flex-col items-center justify-center rounded-2xl border-2 border-[#E03A2F] bg-white shadow-2xl"
              >
                <div className="airmail-frame absolute inset-x-0 top-0 h-2.5 rounded-t-xl" />
                <p className="font-handwriting text-xl font-bold text-[#2D1B18]">
                  {locale === 'es' ? 'Para: Santa Claus' : 'To: Santa Claus'}
                </p>
                <p className="text-[11px] font-bold tracking-wider text-[#6D544E] uppercase">
                  {locale === 'es' ? 'Polo Norte · Km 0' : 'North Pole · Km 0'}
                </p>
                <div
                  ref={waxFlyRef}
                  className="mt-2 flex h-11 w-11 items-center justify-center rounded-full text-xs font-extrabold text-white shadow-lg"
                  style={{
                    backgroundColor: activeSeal.color,
                    boxShadow: `0 0 0 3px ${activeSeal.ring}, 0 0 18px #F5B731`,
                  }}
                >
                  S.C.
                </div>
              </div>

              <p className="font-display mt-5 text-xl font-bold text-[#E03A2F]">
                {t.sendingStatus}
              </p>
              <p className="mt-1 text-xs font-semibold tracking-wider text-[#6D544E] uppercase">
                {t.sendingSub}
              </p>

              {/* Tracker de 4 pasos */}
              <div className="mt-4 grid w-full max-w-md grid-cols-2 gap-2 text-left sm:grid-cols-4">
                {t.sendingSteps.map((stepLabel, idx) => {
                  const done = idx < currentStepIndex;
                  const active = idx === currentStepIndex;
                  return (
                    <div
                      key={stepLabel}
                      className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                        done
                          ? 'border-[#1E7F4B]/40 bg-[#E4F5E8] text-[#1E7F4B]'
                          : active
                            ? 'border-[#D99B26] bg-[#FFF8E1] text-[#92400E] shadow-xs'
                            : 'border-[#E8DCC6] bg-white text-[#8D736B]'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          done
                            ? 'text-[#1E7F4B]'
                            : active
                              ? 'animate-pulse text-[#D99B26]'
                              : 'text-[#D7C4A3]'
                        }`}
                      />
                      <span className="leading-tight">{stepLabel}</span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 h-2.5 w-full max-w-sm overflow-hidden rounded-full bg-[#E8DCC6]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#E03A2F] via-[#F5B731] to-[#1E7F4B] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-4">
            {activeSubTab === 'write' && (
              <form onSubmit={handleSubmit}>
                <fieldset disabled={isSubmitting} className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
                      {t.fieldName} *
                    </span>
                    <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-[#E8DCC6] bg-white px-2.5 py-2 focus-within:border-[#E03A2F] focus-within:ring-2 focus-within:ring-[#E03A2F]/20">
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={nombre}
                        onChange={(e) => {
                          onUserInteract();
                          setNombre(e.target.value);
                        }}
                        placeholder={t.placeholderName}
                        className="w-full bg-transparent text-base font-semibold text-[#2D1B18] outline-none placeholder:text-[#A1887F] sm:text-sm"
                      />
                      <Pencil className="h-3.5 w-3.5 shrink-0 text-[#D99B26]" />
                    </div>
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
                      {t.fieldCity} *
                    </span>
                    <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-[#E8DCC6] bg-white px-2.5 py-2 focus-within:border-[#E03A2F] focus-within:ring-2 focus-within:ring-[#E03A2F]/20">
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={ciudad}
                        onChange={(e) => {
                          onUserInteract();
                          setCiudad(e.target.value);
                        }}
                        placeholder={t.placeholderCity}
                        className="w-full bg-transparent text-base font-semibold text-[#2D1B18] outline-none placeholder:text-[#A1887F] sm:text-sm"
                      />
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E03A2F]" />
                    </div>
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
                      {t.fieldAge}
                    </span>
                    <select
                      value={edadCategoria}
                      onChange={(e) => {
                        onUserInteract();
                        setEdadCategoria(e.target.value);
                      }}
                      className="mt-1 w-full rounded-xl border border-[#E8DCC6] bg-white px-2.5 py-2 text-base font-semibold text-[#2D1B18] outline-none focus:border-[#E03A2F] sm:text-sm"
                    >
                      {AGE_CATEGORIES[locale].map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <p className="flex items-start gap-1.5 rounded-xl border border-[#E8DCC6]/80 bg-[#FFF8E1]/70 px-3 py-2 text-[11px] font-semibold leading-snug text-[#7D5810]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D99B26]" />
                  <span>{t.publicDemoNote}</span>
                </p>

                {/* Chips de sugerencias rápidas */}
                <div>
                  <span className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
                    {t.suggestionsLabel}
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {SUGGESTION_CHIPS[locale].map((chip) => {
                      const isSelected = selectedChipLabel === chip.label;
                      return (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => handleSuggestion(chip.label, chip.text)}
                          aria-pressed={isSelected}
                          className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold transition active:scale-95 ${
                            isSelected
                              ? 'border-[#C62828] bg-[#E03A2F] text-white shadow-sm'
                              : 'border-[#F5B731] bg-[#FFF8E1] text-[#92400E] hover:bg-[#FFECB3]'
                          }`}
                        >
                          <Sparkles
                            className={`h-3 w-3 ${
                              isSelected ? 'text-[#F5B731]' : 'text-[#D99B26]'
                            }`}
                          />
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hoja rayada manuscrita + stickers vectoriales pegados */}
                <div className="relative rounded-2xl border-2 border-[#E8DCC6] bg-[#FFFCF6] p-3.5 shadow-inner">
                  {stickers.length > 0 && (
                    <div
                      aria-label="Stickers en tu carta"
                      className="mb-1.5 flex flex-wrap justify-end gap-1.5"
                    >
                      {stickers.map((sId) => {
                        const found = STICKER_OPTIONS.find((s) => s.id === sId);
                        if (!found) return null;
                        return (
                          <span
                            key={sId}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E8DCC6] bg-white shadow-sm"
                            title={locale === 'es' ? found.labelEs : found.labelEn}
                          >
                            <StickerVector id={sId} className="h-4.5 w-4.5" />
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <textarea
                    required
                    rows={4}
                    maxLength={500}
                    value={carta}
                    onChange={(e) => {
                      onUserInteract();
                      setSelectedChipLabel(null);
                      setCarta(e.target.value.slice(0, 500));
                    }}
                    placeholder={t.letterPlaceholder}
                    className="ruled-paper font-handwriting w-full resize-none bg-transparent text-xl font-semibold text-[#2D1B18] outline-none placeholder:text-[#A1887F]/80 sm:text-2xl"
                  />

                  <div className="mt-1 flex items-center justify-between text-[11px] font-bold">
                    <span className="tracking-wider text-[#6D544E] uppercase">
                      {locale === 'es' ? 'Máximo 500 caracteres' : 'Max 500 characters'}
                    </span>
                    <span
                      className={`font-mono ${
                        carta.length >= 470 ? 'text-[#E03A2F]' : 'text-[#6D544E]'
                      }`}
                    >
                      {carta.length}/500
                    </span>
                  </div>
                </div>

                {/* Slider de comportamiento */}
                <div className="rounded-2xl border border-[#E8DCC6]/80 bg-[#F6ECDA]/60 px-3.5 py-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="behavior-slider"
                      className="text-xs font-bold tracking-wider text-[#2D1B18] uppercase"
                    >
                      {t.behaviorLabel}
                    </label>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#D99B26]/40 bg-white px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#92400E] shadow-xs">
                      <Star className="h-3.5 w-3.5 fill-[#F5B731] text-[#D99B26]" />
                      <span>{comportamiento}%</span>
                    </span>
                  </div>

                  <div className="relative mt-2.5 flex items-center">
                    <input
                      id="behavior-slider"
                      type="range"
                      min={0}
                      max={100}
                      value={comportamiento}
                      onChange={(e) => {
                        onUserInteract();
                        setComportamiento(Number(e.target.value));
                      }}
                      className="h-3 w-full cursor-pointer appearance-none rounded-full bg-gradient-to-r from-[#E03A2F] via-[#F5B731] to-[#1E7F4B] accent-[#F5B731]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1.5 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-[#F5B731] shadow ring-2 ring-white transition-all"
                      style={{ left: `${comportamiento}%` }}
                    >
                      <Star className="h-3.5 w-3.5 fill-[#FFFDF7] text-[#92400E]" />
                    </span>
                  </div>

                  <div className="mt-1 flex justify-between text-[11px] font-bold text-[#6D544E]">
                    <span>{t.behaviorLeft}</span>
                    <span>{t.behaviorRight}</span>
                  </div>
                </div>

                {/* Estampillas + 4 Stickers Vectoriales */}
                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold tracking-wider text-[#2D1B18] uppercase">
                      {t.stampsTitle}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {STAMP_OPTIONS.map((stamp) => {
                        const selected = estampilla === stamp.id;
                        return (
                          <button
                            key={stamp.id}
                            type="button"
                            onClick={() => {
                              onUserInteract();
                              santaSfx.playPaperPop();
                              setEstampilla(stamp.id);
                            }}
                            aria-pressed={selected}
                            title={locale === 'es' ? stamp.labelEs : stamp.labelEn}
                            className={`rounded-lg p-0.5 transition ${
                              selected
                                ? 'scale-105 ring-3 ring-[#E03A2F] shadow-md'
                                : 'opacity-85 hover:opacity-100'
                            }`}
                          >
                            <StampIllustration id={stamp.id} size="sm" />
                          </button>
                        );
                      })}

                      {goldenStampUnlocked && (
                        <button
                          type="button"
                          onClick={() => {
                            onUserInteract();
                            santaSfx.playCatchStar();
                            setEstampilla(GOLDEN_STAMP_META.id);
                          }}
                          aria-pressed={estampilla === GOLDEN_STAMP_META.id}
                          title={
                            locale === 'es'
                              ? GOLDEN_STAMP_META.labelEs
                              : GOLDEN_STAMP_META.labelEn
                          }
                          className={`relative rounded-lg p-0.5 transition ${
                            estampilla === GOLDEN_STAMP_META.id
                              ? 'scale-105 ring-3 ring-[#D99B26] shadow-[0_0_16px_rgba(245,183,49,0.55)]'
                              : 'opacity-95 hover:scale-[1.03] hover:opacity-100'
                          }`}
                        >
                          <StampIllustration id="trineo-oro" size="sm" />
                        </button>
                      )}
                    </div>

                    {!goldenStampUnlocked ? (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-dashed border-[#D99B26]/55 bg-[#FFF8E1]/70 px-2.5 py-1.5 text-[11px] font-semibold text-[#7D5810]">
                        <span>{t.stampSecretLocked}</span>
                        {onGoToGame && (
                          <button
                            type="button"
                            onClick={() => {
                              santaSfx.playTabClick();
                              onGoToGame();
                            }}
                            className="shrink-0 rounded-full bg-[#F5B731] px-2.5 py-0.5 text-[10px] font-extrabold text-[#2D1B18] transition hover:brightness-105"
                          >
                            {t.stampPlayToUnlock}
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#92400E]">
                        <Sparkles className="h-3 w-3 text-[#D99B26]" />
                        <span>{t.stampSecretUnlocked}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-bold tracking-wider text-[#2D1B18] uppercase">
                      {t.stickersTitle}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {STICKER_OPTIONS.map((st) => {
                        const selected = stickers.includes(st.id);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => toggleSticker(st.id)}
                            aria-pressed={selected}
                            title={locale === 'es' ? st.labelEs : st.labelEn}
                            className={`flex h-11 w-11 items-center justify-center rounded-2xl border-2 transition active:scale-90 ${
                              selected
                                ? 'border-[#D99B26] bg-[#FFF8E1] shadow-md'
                                : 'border-[#E8DCC6] bg-white hover:bg-[#F6ECDA]'
                            }`}
                          >
                            <StickerVector id={st.id} className="h-6 w-6" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 3 Sellos de Lacre con mayor respiro vertical */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#E8DCC6] bg-white/90 px-4 py-3.5 shadow-xs">
                  <span className="text-xs font-bold tracking-wider text-[#2D1B18] uppercase">
                    {t.sealTitle}:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {WAX_SEAL_OPTIONS.map((seal) => {
                      const selected = lacre === seal.id;
                      return (
                        <button
                          key={seal.id}
                          type="button"
                          onClick={() => {
                            onUserInteract();
                            santaSfx.playWaxSeal();
                            setLacre(seal.id);
                          }}
                          aria-pressed={selected}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition active:scale-95 ${
                            selected
                              ? 'bg-[#2D1B18] text-white shadow-md'
                              : 'bg-[#F6ECDA] text-[#2D1B18] hover:bg-[#EADBC0]'
                          }`}
                        >
                          <span
                            className="inline-block h-4 w-4 rounded-full ring-2 ring-white/80"
                            style={{ backgroundColor: seal.color }}
                          />
                          {locale === 'es' ? seal.labelEs : seal.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#E03A2F]/30 bg-[#FFEBEE] px-3.5 py-2.5 text-xs font-bold text-[#C62828]"
                  >
                    <span className="flex-1 leading-snug">{errorMsg}</span>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void submitLetter()}
                      className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full bg-[#E03A2F] px-3 py-1 text-[11px] font-extrabold text-white shadow-xs transition hover:bg-[#C62828] disabled:opacity-60"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>{locale === 'es' ? 'Reintentar' : 'Retry'}</span>
                    </button>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-santa-3d flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full border-2 border-[#F5B731] px-6 py-3 text-base font-extrabold text-white transition disabled:opacity-60 sm:text-lg"
                  >
                    <Sparkles className="h-5 w-5 text-[#F5B731]" />
                    <span>{t.submitCta}</span>
                    <Send className="h-4 w-4" />
                  </button>
                </div>
                </fieldset>
              </form>
            )}

            {activeSubTab === 'postcard' && (
              <PostcardView
                registro={latestReply}
                locale={locale}
                onGoWrite={() => onChangeSubTab('write')}
              />
            )}

            {activeSubTab === 'recent' && (
              <div className="flex min-h-[520px] flex-col space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#2D1B18]">
                    {t.recentTitle}
                  </h3>
                  <button
                    type="button"
                    disabled={isLoadingMailbox}
                    onClick={() => {
                      santaSfx.playTabClick();
                      void fetchMailboxLetters();
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#E1F5FE] px-3 py-1 text-xs font-bold text-[#2A8CE2] transition hover:bg-[#B3E5FC] disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        isLoadingMailbox ? 'animate-spin' : ''
                      }`}
                    />
                    {t.recentMailboxRefresh}
                  </button>
                </div>

                <p className="flex items-start gap-1.5 rounded-xl border border-[#E8DCC6]/80 bg-[#FFF8E1]/70 px-3 py-2 text-[11px] font-semibold leading-snug text-[#7D5810]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D99B26]" />
                  <span>{t.publicDemoNote}</span>
                </p>

                <div className="santa-scroll max-h-[430px] flex-1 space-y-2.5 overflow-y-auto pr-1.5">
                  {isLoadingMailbox && mailboxLetters.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#E8DCC6] bg-white/80 px-4 py-12 text-center">
                      <RefreshCw className="h-5 w-5 animate-spin text-[#2A8CE2]" />
                      <p className="text-xs font-bold text-[#6D544E]">
                        {t.recentMailboxLoading}
                      </p>
                    </div>
                  ) : mailboxError && mailboxLetters.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#E03A2F]/35 bg-[#FFEBEE]/50 px-4 py-10 text-center">
                      <p className="text-xs font-bold text-[#C62828]">
                        {t.recentMailboxError}
                      </p>
                    </div>
                  ) : mailboxLetters.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#E8DCC6] bg-white/80 px-4 py-12 text-center">
                      <Mail className="h-6 w-6 text-[#D99B26]" />
                      <p className="max-w-xs text-xs font-semibold text-[#6D544E]">
                        {t.recentMailboxEmpty}
                      </p>
                    </div>
                  ) : (
                    mailboxLetters.map((item) => {
                      const formattedDate = formatMailboxDate(
                        item.createdAt,
                        locale
                      );
                      return (
                        <article
                          key={item.id}
                          className="rounded-2xl border border-[#E8DCC6] bg-white p-3.5 shadow-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-extrabold text-[#E03A2F]">
                              {item.nombre}{' '}
                              <span className="font-semibold text-[#6D544E]">
                                · {item.ciudad}
                              </span>
                            </p>
                            {formattedDate && (
                              <span className="rounded-full border border-[#D99B26]/30 bg-[#FFF3D6] px-2 py-0.5 font-mono text-[10px] font-bold text-[#92400E]">
                                {formattedDate}
                              </span>
                            )}
                          </div>
                          <p className="mt-2 rounded-xl bg-[#FFFDF7] px-2.5 py-2 text-xs leading-relaxed text-[#6D544E]">
                            <strong className="text-[#1E7F4B]">Santa:</strong>{' '}
                            {item.respuesta}
                          </p>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

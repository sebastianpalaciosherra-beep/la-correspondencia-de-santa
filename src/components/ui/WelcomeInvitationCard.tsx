'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Music } from 'lucide-react';
import { UI_COPY, type Locale } from '@/lib/i18n';
import { santaSfx } from '@/lib/sfx';
import { CottonPaperTexture } from '@/components/ui/CottonPaperTexture';
import { HolidayGarland } from '@/components/ui/HolidayGarland';

interface WelcomeInvitationCardProps {
  locale: Locale;
  onToggleLocale: () => void;
  onEnter: (withMusic: boolean) => void;
  lightsEnabled?: boolean;
}

export function WelcomeInvitationCard({
  locale,
  onToggleLocale,
  onEnter,
  lightsEnabled = true,
}: WelcomeInvitationCardProps) {
  const t = UI_COPY[locale].welcome;
  const [enterWithMusic, setEnterWithMusic] = useState(true);
  const [isOpening, setIsOpening] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<SVGSVGElement>(null);
  const sealRef = useRef<HTMLButtonElement>(null);

  const todayFormatted = useMemo(() => {
    return new Intl.DateTimeFormat(locale === 'es' ? 'es-MX' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
      .format(new Date())
      .toUpperCase();
  }, [locale]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (cardRef.current) {
          gsap.fromTo(
            cardRef.current,
            { opacity: 0, y: 20, scale: 0.97 },
            { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: 'power3.out' }
          );
        }
      });
    }, overlayRef);
    return () => ctx.revert();
  }, []);

  const handleBreakSeal = () => {
    if (isOpening) return;
    setIsOpening(true);

    santaSfx.playWaxSeal();
    window.setTimeout(() => santaSfx.playMagicSend(), 120);

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: reduce)', () => {
        if (overlayRef.current) {
          gsap.to(overlayRef.current, {
            opacity: 0,
            duration: 0.18,
            onComplete: () => onEnter(enterWithMusic),
          });
        } else {
          onEnter(enterWithMusic);
        }
      });

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          onComplete: () => onEnter(enterWithMusic),
        });

        if (sealRef.current) {
          tl.to(sealRef.current, {
            scale: 1.12,
            boxShadow: '0 0 36px rgba(245, 183, 49, 0.78)',
            duration: 0.24,
            ease: 'back.out(2)',
          });
        }
        if (flapRef.current) {
          tl.to(
            flapRef.current,
            {
              scaleY: -0.35,
              opacity: 0.35,
              duration: 0.34,
              ease: 'power2.inOut',
            },
            '-=0.06'
          );
        }
        if (overlayRef.current) {
          tl.to(
            overlayRef.current,
            {
              opacity: 0,
              scale: 1.025,
              duration: 0.36,
              ease: 'power2.in',
            },
            '-=0.08'
          );
        }
      });
    }, overlayRef);

    window.setTimeout(() => ctx.revert(), 2000);
  };

  const handleSkip = () => {
    if (isOpening) return;
    santaSfx.playTabClick();
    onEnter(false);
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={t.badge}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gradient-to-b from-[#0C2F66] via-[#1B5EB8] to-[#52B0F7] p-4 sm:p-6"
    >
      {/* Guirnalda interactiva real en el borde superior */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30">
        <HolidayGarland enabled={lightsEnabled} variant="page" />
      </div>

      {/* Halo cálido detrás de la invitación */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[480px] w-[480px] rounded-full bg-[#F5B731]/20 blur-3xl"
      />

      {/* Invitación postal física de colección */}
      <div
        ref={cardRef}
        className="relative z-20 my-auto w-full max-w-[660px]"
      >
        <div className="airmail-frame rounded-[28px] p-[7px] shadow-[0_32px_90px_rgba(9,27,58,0.48)] sm:p-[9px]">
          <div className="relative overflow-hidden rounded-[22px] border border-[#D99B26]/50 bg-[#FFFBF2] px-6 pt-7 pb-6 sm:px-10 sm:pt-9 sm:pb-8">
            <CottonPaperTexture />

            {/* Pliegue superior sutil de sobre postal */}
            <svg
              ref={flapRef}
              viewBox="0 0 640 58"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-11 w-full origin-top opacity-75"
            >
              <path
                d="M0 0 L320 46 L640 0"
                fill="#F6ECDA"
                fillOpacity="0.48"
                stroke="#DFCBB0"
                strokeWidth="1.2"
              />
              <path
                d="M0 1.5 L320 47.5 L640 1.5"
                fill="none"
                stroke="rgba(255,255,255,0.8)"
                strokeWidth="1"
              />
            </svg>

            {/* Cabecera de papelería: Membrete + ES/EN a la izquierda | Matasellos + Estampilla a la derecha */}
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="space-y-2.5 pt-1">
                <p className="text-[10px] font-extrabold tracking-[0.18em] text-[#7D635A] uppercase sm:text-[11px]">
                  {t.badge}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    santaSfx.playTabClick();
                    onToggleLocale();
                  }}
                  aria-label="Cambiar idioma"
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[#DFCBB0] bg-white/90 px-2.5 text-[11px] font-extrabold tracking-wider text-[#2D1B18] shadow-2xs transition hover:border-[#D99B26] hover:bg-[#FFF8E1]"
                >
                  <span className={locale === 'es' ? 'text-[#C62828]' : 'text-[#8D736B]'}>
                    ES
                  </span>
                  <span className="text-[#CBB89D]">/</span>
                  <span className={locale === 'en' ? 'text-[#C62828]' : 'text-[#8D736B]'}>
                    EN
                  </span>
                </button>
              </div>

              {/* Matasellos circular inclinado real + estampilla vectorial */}
              <div className="flex shrink-0 items-center gap-2.5">
                <div
                  aria-hidden="true"
                  className="hidden h-[72px] w-[72px] -rotate-12 flex-col items-center justify-center rounded-full border-2 border-[#1E5AA8]/55 p-1 text-center text-[#1E5AA8]/80 sm:flex"
                >
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-dashed border-[#1E5AA8]/45 px-1">
                    <span className="text-[6.5px] leading-tight font-extrabold tracking-wider uppercase">
                      {t.postmarkTop}
                    </span>
                    <span className="my-0.5 text-[6px] font-bold tracking-tight">
                      {todayFormatted}
                    </span>
                    <span className="text-[6px] leading-tight font-extrabold tracking-wider uppercase">
                      {t.postmarkBottom}
                    </span>
                  </div>
                </div>

                {/* Estampilla decorativa vectorial dentada */}
                <div
                  aria-hidden="true"
                  className="relative flex h-[68px] w-[56px] rotate-2 flex-col items-center justify-between rounded-[4px] border-2 border-dashed border-[#D7C4A3] bg-white p-1.5 shadow-sm"
                >
                  <div className="flex h-full w-full items-center justify-center rounded-[2px] bg-gradient-to-b from-[#FCE4E1] to-[#FFF6E4]">
                    <svg viewBox="0 0 36 36" className="h-7 w-7">
                      <circle cx="18" cy="18" r="13" fill="#C62828" />
                      <circle
                        cx="18"
                        cy="18"
                        r="10.5"
                        fill="none"
                        stroke="#F5B731"
                        strokeWidth="1.2"
                      />
                      <polygon
                        points="18,9.5 20.2,14.8 25.8,15.2 21.5,18.9 22.8,24.4 18,21.4 13.2,24.4 14.5,18.9 10.2,15.2 15.8,14.8"
                        fill="#FFF3C4"
                      />
                    </svg>
                  </div>
                  <span className="mt-0.5 whitespace-nowrap text-[7.5px] leading-none font-extrabold tracking-[0.14em] text-[#6D544E] uppercase">
                    25¢
                  </span>
                </div>
              </div>
            </div>

            {/* Cuerpo editorial minimalista y cálido */}
            <div className="relative z-10 mt-6 text-center sm:mt-7">
              <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-[#2D1B18] sm:text-[34px]">
                {t.titleStart}
              </h1>
              <p className="font-handwriting mt-1.5 text-3xl leading-none font-bold text-[#C62828] sm:text-[40px]">
                {t.titleHighlight}
              </p>
              <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed font-medium text-[#6D544E] sm:text-[15px]">
                {t.subtitle}
              </p>
            </div>

            {/* Línea divisoria + Toggle de música + Sello de Lacre 3D protagonista */}
            <div className="relative z-10 mt-7 border-t border-[#E8DCC6] pt-5 text-center">
              <div className="flex justify-center">
                <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#E8DCC6] bg-white/85 px-4 py-1.5 text-xs font-bold text-[#2D1B18] shadow-2xs transition hover:border-[#D99B26]/60">
                  <Music className="h-3.5 w-3.5 text-[#D99B26]" />
                  <span>
                    {t.musicToggle}{' '}
                    <span className="font-medium text-[#8D736B]">
                      · {t.musicTrackNote}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={enterWithMusic}
                    onChange={(e) => {
                      santaSfx.playTabClick();
                      setEnterWithMusic(e.target.checked);
                    }}
                    className="h-3.5 w-3.5 accent-[#C62828]"
                  />
                </label>
              </div>

              <div className="mt-5 flex flex-col items-center">
                <button
                  ref={sealRef}
                  type="button"
                  disabled={isOpening}
                  onClick={handleBreakSeal}
                  className="group relative inline-flex min-h-[60px] items-center gap-3.5 rounded-full border-2 border-[#F5B731] bg-gradient-to-b from-[#D32F2F] via-[#B71C1C] to-[#7F1D1D] pr-7 pl-3 py-2 text-base font-extrabold tracking-wide text-[#FFFDF7] shadow-[0_12px_28px_rgba(142,27,22,0.38),inset_0_1px_1px_rgba(255,255,255,0.35)] transition hover:scale-[1.02] hover:brightness-105 active:scale-95 disabled:opacity-75 sm:text-[17px]"
                >
                  {/* Medallón de lacre 3D */}
                  <span
                    aria-hidden="true"
                    className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#F5B731]/90 bg-[radial-gradient(circle_at_30%_30%,#EF5350,#B71C1C_60%,#6D1414)] shadow-[inset_0_2px_4px_rgba(255,255,255,0.3),0_2px_6px_rgba(0,0,0,0.35)]"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F5B731]/65 font-display text-xs font-extrabold tracking-wider text-[#FFF3C4]">
                      S.C.
                    </span>
                  </span>
                  <span>{t.ctaSeal}</span>
                </button>

                <button
                  type="button"
                  disabled={isOpening}
                  onClick={handleSkip}
                  className="mt-3.5 text-xs font-bold tracking-[0.12em] text-[#7D635A] uppercase underline-offset-4 transition hover:text-[#2D1B18] hover:underline"
                >
                  {t.skip}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Camera,
  Clock,
  Compass,
  Gift,
  Globe2,
  MapPin,
  Moon,
  Play,
  RefreshCw,
  Search,
  Snowflake,
  Sparkles,
  Sun,
  Sunset,
  Trees,
  Wand2,
} from 'lucide-react';
import type { RegistroCarta } from '@/lib/santa';
import {
  CHARACTER_MODELS,
  type AnimationRole,
  type CharacterId,
} from '@/lib/models';
import { RADAR_CITIES, UI_COPY, type Locale } from '@/lib/i18n';
import type {
  LightingMode,
  SnowIntensity,
} from '@/components/3d/WorkshopStudioScene';
import { PostcardView } from '@/components/ui/PostcardView';
import { NorthPoleLoader } from '@/components/ui/NorthPoleLoader';
import { downloadWorkshopPhotoPng } from '@/lib/workshop-frame-canvas';
import { santaSfx } from '@/lib/sfx';

const RadarScene = dynamic(
  () => import('@/components/3d/RadarScene').then((m) => m.RadarScene),
  { ssr: false, loading: () => <NorthPoleLoader /> }
);
const PolarWallScene = dynamic(
  () => import('@/components/3d/PolarWallScene').then((m) => m.PolarWallScene),
  { ssr: false, loading: () => <NorthPoleLoader /> }
);
const WorkshopStudioScene = dynamic(
  () =>
    import('@/components/3d/WorkshopStudioScene').then(
      (m) => m.WorkshopStudioScene
    ),
  { ssr: false, loading: () => <NorthPoleLoader /> }
);
const SantaDeliveryScene = dynamic(
  () =>
    import('@/components/3d/SantaDeliveryScene').then(
      (m) => m.SantaDeliveryScene
    ),
  { ssr: false, loading: () => <NorthPoleLoader /> }
);

function getCountdownParts() {
  const now = new Date();
  let targetYear = now.getFullYear();
  let christmas = new Date(targetYear, 11, 25, 0, 0, 0);
  if (now.getTime() > christmas.getTime()) {
    targetYear += 1;
    christmas = new Date(targetYear, 11, 25, 0, 0, 0);
  }
  const diff = Math.max(0, christmas.getTime() - now.getTime());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function formatCityTime(timeZone: string, locale: Locale): string {
  try {
    return new Intl.DateTimeFormat(locale === 'es' ? 'es-MX' : 'en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return '--:--';
  }
}

export function RadarView({
  locale,
  totalHoy,
}: {
  locale: Locale;
  totalHoy: number;
}) {
  const t = UI_COPY[locale];
  const [selectedPose, setSelectedPose] = useState<AnimationRole>('celebrate');
  const [pulseReacting, setPulseReacting] = useState(false);
  const [reindeerReplayTrigger, setReindeerReplayTrigger] = useState(0);
  const [isRadarReady, setIsRadarReady] = useState(false);
  const [selectedCityId, setSelectedCityId] = useState<string>('polo-norte');
  const [pulseTrigger, setPulseTrigger] = useState(0);
  const [countdown, setCountdown] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  const hasManualChoiceRef = useRef<boolean>(false);
  const autoIntervalRef = useRef<number | null>(null);
  const autoWelcomeTimerRef = useRef<number | null>(null);
  const pulseReactionTimerRef = useRef<number | null>(null);
  const stepRef = useRef<number>(0);

  useEffect(() => {
    setCountdown(getCountdownParts());
    const id = window.setInterval(() => {
      setCountdown(getCountdownParts());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Coreografía autónoma inicial únicamente mientras el usuario NO haya elegido pose manual;
  // mantiene el botón activo sincronizado con la pose real de Rodolfo.
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reducedMotion) {
      setSelectedPose('idle');
      return;
    }

    setSelectedPose('celebrate');
    autoWelcomeTimerRef.current = window.setTimeout(() => {
      if (!hasManualChoiceRef.current) {
        setSelectedPose('interact');
      }
    }, 2400);

    autoIntervalRef.current = window.setInterval(() => {
      if (hasManualChoiceRef.current) return;
      const cycle: AnimationRole[] = ['interact', 'idle', 'celebrate'];
      stepRef.current = (stepRef.current + 1) % cycle.length;
      const next = cycle[stepRef.current];
      setSelectedPose(next);
      if (next === 'celebrate') {
        setReindeerReplayTrigger((n) => n + 1);
      }
    }, 9000);

    return () => {
      if (autoIntervalRef.current) window.clearInterval(autoIntervalRef.current);
      if (autoWelcomeTimerRef.current) window.clearTimeout(autoWelcomeTimerRef.current);
      if (pulseReactionTimerRef.current) window.clearTimeout(pulseReactionTimerRef.current);
    };
  }, []);

  const selectedCity =
    RADAR_CITIES.find((c) => c.id === selectedCityId) ?? RADAR_CITIES[0];

  const handleSelectManualPose = (nextPose: AnimationRole) => {
    santaSfx.playTabClick();
    hasManualChoiceRef.current = true;
    if (autoIntervalRef.current) {
      window.clearInterval(autoIntervalRef.current);
      autoIntervalRef.current = null;
    }
    if (autoWelcomeTimerRef.current) {
      window.clearTimeout(autoWelcomeTimerRef.current);
      autoWelcomeTimerRef.current = null;
    }
    if (pulseReactionTimerRef.current) {
      window.clearTimeout(pulseReactionTimerRef.current);
      pulseReactionTimerRef.current = null;
    }
    setPulseReacting(false);
    setSelectedPose(nextPose);
    // Permite re-disparar ¡Salto mágico! desde t=0 aunque ya estuviera seleccionado
    if (nextPose === 'celebrate') {
      setReindeerReplayTrigger((n) => n + 1);
    }
  };

  const triggerTemporaryReaction = useCallback(() => {
    santaSfx.playSparkle();
    setPulseReacting(true);
    setReindeerReplayTrigger((n) => n + 1);
    if (pulseReactionTimerRef.current) {
      window.clearTimeout(pulseReactionTimerRef.current);
    }
    pulseReactionTimerRef.current = window.setTimeout(() => {
      setPulseReacting(false);
    }, 2200);
  }, []);

  const handleReindeerClick = useCallback(() => {
    triggerTemporaryReaction();
  }, [triggerTemporaryReaction]);

  const handleSendPulse = () => {
    setPulseTrigger((n) => n + 1);
    triggerTemporaryReaction();
  };

  const handleReady = useCallback(() => {
    setIsRadarReady(true);
  }, []);

  const effectiveReindeerRole: AnimationRole = pulseReacting
    ? 'celebrate'
    : selectedPose;

  return (
    <section className="mx-auto grid w-full max-w-[1340px] grid-cols-1 items-stretch gap-5 px-3 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-12">
      <div className="flex flex-col justify-between space-y-3.5 sm:space-y-4 lg:col-span-5">
        <div className="space-y-2.5 sm:space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/95 px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#2A8CE2] uppercase shadow md:backdrop-blur-md">
            <Compass className="h-3.5 w-3.5" />
            NORAD · Polo Norte 3D
          </span>
          <h1 className="font-display text-3xl font-bold text-white drop-shadow sm:text-4xl">
            {t.radarTitle}
          </h1>
          <p className="text-sm text-white/95 sm:text-base">{t.radarSubtitle}</p>
        </div>

        {/* Cuenta regresiva en vivo */}
        <div className="rounded-3xl border border-white/60 bg-[#FFFDF7]/96 p-3.5 shadow-xl md:backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-[#E03A2F] uppercase">
            <Clock className="h-3.5 w-3.5" />
            <span>{t.radarCountdownTitle}</span>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2 text-center">
            {[
              {
                val: countdown ? String(countdown.days).padStart(2, '0') : '--',
                label: t.radarCountdownLabels.days,
              },
              {
                val: countdown ? String(countdown.hours).padStart(2, '0') : '--',
                label: t.radarCountdownLabels.hours,
              },
              {
                val: countdown ? String(countdown.minutes).padStart(2, '0') : '--',
                label: t.radarCountdownLabels.min,
              },
              {
                val: countdown ? String(countdown.seconds).padStart(2, '0') : '--',
                label: t.radarCountdownLabels.sec,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#E8DCC6] bg-white py-2 shadow-xs"
              >
                <p className="font-display font-mono text-xl font-bold text-[#2D1B18] sm:text-2xl">
                  {item.val}
                </p>
                <p className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Destinos interactivos en el Globo 3D */}
        <div className="rounded-3xl border border-white/60 bg-[#FFFDF7]/96 p-4 shadow-xl md:backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#2D1B18] uppercase">
              <Globe2 className="h-3.5 w-3.5 text-[#2A8CE2]" />
              <span>{t.radarDestinationsTitle}</span>
            </p>
            <span className="font-mono text-xs font-bold text-[#D99B26]">
              {totalHoy.toLocaleString()} {locale === 'es' ? 'cartas' : 'letters'}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {RADAR_CITIES.map((city) => {
              const active = city.id === selectedCity.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    santaSfx.playTabClick();
                    setSelectedCityId(city.id);
                  }}
                  className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#2A8CE2] text-white shadow-sm'
                      : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6] hover:bg-[#E1F5FE]'
                  }`}
                >
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">
                    {locale === 'es' ? city.nameEs : city.nameEn}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E8DCC6] bg-white px-3 py-2 text-xs">
            <div>
              <p className="font-bold text-[#2D1B18]">
                {locale === 'es' ? selectedCity.statusEs : selectedCity.statusEn}
              </p>
              <p className="text-[11px] text-[#6D544E]">
                {t.radarDistanceLabel}:{' '}
                <strong className="font-mono text-[#E03A2F]">
                  {selectedCity.distanceKm.toLocaleString()} km
                </strong>
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                {t.radarLocalTimeLabel}
              </p>
              <p className="font-mono text-sm font-extrabold text-[#2A8CE2]">
                {formatCityTime(selectedCity.timeZone, locale)}
              </p>
            </div>
          </div>
        </div>

        {/* Pose de Rodolfo + Enviar destello */}
        <div className="rounded-3xl border border-white/60 bg-[#FFFDF7]/96 p-4 shadow-xl md:backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold tracking-wider text-[#2D1B18] uppercase">
              {t.radarPosesLabel}
            </p>
            <button
              type="button"
              onClick={handleSendPulse}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D99B26] bg-gradient-to-b from-[#F5B731] to-[#D99B26] px-3 py-1 text-[11px] font-extrabold text-[#2D1B18] shadow-sm transition hover:brightness-105 active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.radarPulseBtn}</span>
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {(['idle', 'interact', 'celebrate'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleSelectManualPose(r)}
                className={`min-h-[42px] rounded-2xl px-2 py-2 text-[11px] font-bold whitespace-nowrap transition sm:text-xs ${
                  selectedPose === r
                    ? 'bg-[#E03A2F] text-white shadow-md ring-2 ring-[#F5B731]'
                    : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6] hover:bg-[#F6ECDA]'
                }`}
              >
                {t.radarPoses[r]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative h-[310px] w-full touch-pan-y overflow-hidden rounded-[28px] border-4 border-white/90 bg-[#0F2B5B] shadow-2xl sm:h-[430px] sm:rounded-[32px] lg:col-span-7 lg:h-full lg:min-h-[560px]">
        {!isRadarReady && (
          <div className="pointer-events-none absolute inset-0 z-10 bg-[#0F2B5B]/90">
            <NorthPoleLoader label={t.loaderMagic} />
          </div>
        )}
        <RadarScene
          reindeerRole={effectiveReindeerRole}
          reindeerReplayTrigger={reindeerReplayTrigger}
          selectedCity={selectedCity}
          pulseTrigger={pulseTrigger}
          onSelectCity={setSelectedCityId}
          onReindeerClick={handleReindeerClick}
          onReady={handleReady}
        />
      </div>
    </section>
  );
}

const SPARKLES_SESSION_KEY = 'correspondencia-santa:sparkled-ids:v1';

export function MuroView({
  locale,
  cartas,
  totalHoy,
  onRefresh,
  onSparkleIncremented,
}: {
  locale: Locale;
  cartas: RegistroCarta[];
  totalHoy: number;
  onRefresh: () => void;
  onSparkleIncremented: (id: string, nextCount: number) => void;
}) {
  const t = UI_COPY[locale];
  const [isReady, setIsReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sparkledIds, setSparkledIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(SPARKLES_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) setSparkledIds(parsed);
      }
    } catch {
      // Ignorar sessionStorage bloqueado
    }
  }, []);

  const filteredLetters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return cartas;
    return cartas.filter(
      (c) =>
        c.nombre.toLowerCase().includes(q) ||
        c.ciudad.toLowerCase().includes(q)
    );
  }, [cartas, searchQuery]);

  const handleSendSparkle = async (letter: RegistroCarta) => {
    if (sparkledIds.includes(letter.id)) return;

    const nextSparkled = [...sparkledIds, letter.id];
    setSparkledIds(nextSparkled);
    try {
      window.sessionStorage.setItem(
        SPARKLES_SESSION_KEY,
        JSON.stringify(nextSparkled)
      );
    } catch {
      // Ignorar
    }

    // Actualización optimista inmediata + sonido destello
    santaSfx.playSparkle();
    onSparkleIncremented(letter.id, (letter.destellos ?? 0) + 1);

    try {
      const res = await fetch('/api/carta', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: letter.id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { id: string; destellos: number };
        onSparkleIncremented(data.id, data.destellos);
      }
    } catch {
      // Mantener optimista en fallo temporal
    }
  };

  const handleReady = useCallback(() => {
    setIsReady(true);
  }, []);

  return (
    <section className="mx-auto grid w-full max-w-[1340px] grid-cols-1 items-stretch gap-5 px-3 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-12">
      <div className="flex flex-col space-y-3.5 sm:space-y-4 lg:col-span-5">
        <h1 className="font-display text-3xl font-bold text-white drop-shadow sm:text-4xl">
          {t.muroTitle}
        </h1>
        <p className="text-sm text-white/95 sm:text-base">{t.muroSubtitle}</p>
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/95 px-4 py-1.5 text-sm font-extrabold text-[#2D1B18] shadow md:backdrop-blur-md">
            <Sparkles className="h-4 w-4 text-[#D99B26]" />
            <span className="font-mono text-[#E03A2F]">
              {totalHoy.toLocaleString()}
            </span>
            <span>{t.lettersToday}</span>
          </div>
        </div>
        <div className="relative h-[300px] w-full flex-1 touch-pan-y overflow-hidden rounded-[28px] border-4 border-white/90 bg-[#52B0F7] shadow-2xl sm:min-h-[430px] sm:rounded-[32px]">
          {!isReady && (
            <div className="pointer-events-none absolute inset-0 z-10">
              <NorthPoleLoader label={t.loaderMagic} />
            </div>
          )}
          <PolarWallScene onReady={handleReady} />
        </div>
      </div>

      <div className="flex flex-col rounded-[30px] border border-white/60 bg-[#FFFDF7]/96 p-4 shadow-2xl md:backdrop-blur-md sm:p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DCC6] pb-3.5">
          <h2 className="font-display text-xl font-bold text-[#E03A2F]">
            {t.recentTitle}
          </h2>
          <button
            type="button"
            onClick={() => {
              santaSfx.playTabClick();
              onRefresh();
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#E1F5FE] px-3.5 py-1.5 text-xs font-bold text-[#2A8CE2] transition hover:bg-[#B3E5FC]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t.recentRefresh}
          </button>
        </div>

        {/* Buscador discreto por nombre o ciudad */}
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-[#E8DCC6] bg-white px-3.5 py-2 focus-within:border-[#2A8CE2] focus-within:ring-2 focus-within:ring-[#2A8CE2]/20">
          <Search className="h-4 w-4 shrink-0 text-[#6D544E]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.muroSearchPlaceholder}
            className="w-full bg-transparent text-base font-semibold text-[#2D1B18] outline-none placeholder:text-[#A1887F] sm:text-sm"
          />
        </div>

        <div className="santa-scroll mt-4 grid max-h-[500px] flex-1 grid-cols-1 gap-3 overflow-y-auto pr-1.5 sm:grid-cols-2">
          {filteredLetters.length === 0 ? (
            <p className="col-span-full py-12 text-center text-sm font-semibold text-[#6D544E]">
              {t.muroEmptySearch}
            </p>
          ) : (
            filteredLetters.map((c) => {
              const alreadySparkled = sparkledIds.includes(c.id);
              return (
                <article
                  key={c.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E8DCC6] bg-white p-4 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-[#2D1B18]">
                        {c.nombre}
                      </p>
                      <span className="rounded-full border border-[#D99B26]/30 bg-[#FFF3D6] px-2 py-0.5 font-mono text-[10px] font-bold text-[#92400E]">
                        {c.respuesta.codigoPostal}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#2A8CE2]">
                      {c.ciudad}
                    </p>
                    <p className="font-handwriting mt-2 text-lg leading-snug text-[#2D1B18]">
                      “{c.carta}”
                    </p>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    <p className="rounded-xl bg-[#FFFDF7] px-2.5 py-2 text-xs text-[#6D544E]">
                      <strong className="text-[#1E7F4B]">Santa:</strong>{' '}
                      {c.respuesta.mensaje}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                        {c.respuesta.nivelBondad}
                      </span>
                      <button
                        type="button"
                        disabled={alreadySparkled}
                        onClick={() => void handleSendSparkle(c)}
                        className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                          alreadySparkled
                            ? 'border border-[#F5B731] bg-[#FFF8E1] text-[#92400E]'
                            : 'border border-[#E8DCC6] bg-[#FFFDF7] text-[#2D1B18] hover:border-[#F5B731] hover:bg-[#FFF8E1]'
                        }`}
                      >
                        <Sparkles
                          className={`h-3.5 w-3.5 ${
                            alreadySparkled ? 'text-[#D99B26]' : 'text-[#F5B731]'
                          }`}
                        />
                        <span>
                          {alreadySparkled
                            ? t.muroSparkleSent
                            : t.muroSparkleBtn}
                        </span>
                        <span className="font-mono text-[11px] font-extrabold text-[#E03A2F]">
                          {c.destellos ?? 0}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

const WORKSHOP_CHARACTERS: Array<{
  id: CharacterId;
  labelEs: string;
  labelEn: string;
  icon: React.ReactNode;
}> = [
  { id: 'duende', labelEs: 'Duende', labelEn: 'Elf', icon: <Wand2 className="h-3.5 w-3.5" /> },
  { id: 'santa', labelEs: 'Santa', labelEn: 'Santa', icon: <Gift className="h-3.5 w-3.5" /> },
  { id: 'oso-polar', labelEs: 'Oso Polar', labelEn: 'Polar Bear', icon: <Snowflake className="h-3.5 w-3.5" /> },
  { id: 'reno', labelEs: 'Rodolfo', labelEn: 'Rudolph', icon: <Compass className="h-3.5 w-3.5" /> },
];

export function TallerView({ locale }: { locale: Locale }) {
  const t = UI_COPY[locale];
  const [selectedChar, setSelectedChar] = useState<CharacterId>('duende');
  const [loadedChar, setLoadedChar] = useState<CharacterId | null>(null);
  const [activeRole, setActiveRole] = useState<AnimationRole>('celebrate');
  const [replayTrigger, setReplayTrigger] = useState(0);
  const [autoAnimate, setAutoAnimate] = useState(false);
  const [lighting, setLighting] = useState<LightingMode>('day');
  const [snowIntensity, setSnowIntensity] = useState<SnowIntensity>('gentle');
  const [includeFrame, setIncludeFrame] = useState(true);
  const captureFnRef = useRef<(() => string | null) | null>(null);
  const introTimerRef = useRef<number | null>(null);

  const charConfig = CHARACTER_MODELS[selectedChar];
  const availableRoles = charConfig.availableRoles;

  // Presentación breve automática al elegir personaje y luego respeta la pose elegida
  useEffect(() => {
    if (loadedChar !== selectedChar) return;
    if (introTimerRef.current) window.clearTimeout(introTimerRef.current);

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reducedMotion) {
      setActiveRole('idle');
      return;
    }

    setActiveRole('celebrate');
    introTimerRef.current = window.setTimeout(() => {
      setActiveRole('idle');
    }, 2400);

    return () => {
      if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
    };
  }, [loadedChar, selectedChar]);

  // Switch opcional Auto-animar para rotar poses suavemente
  useEffect(() => {
    if (!autoAnimate || loadedChar !== selectedChar) return;
    const interval = window.setInterval(() => {
      setActiveRole((prev) => {
        const idx = availableRoles.indexOf(prev as never);
        const nextIdx = idx === -1 ? 0 : (idx + 1) % availableRoles.length;
        return availableRoles[nextIdx];
      });
    }, 4800);
    return () => window.clearInterval(interval);
  }, [autoAnimate, loadedChar, selectedChar, availableRoles]);

  const handleSelectChar = (id: CharacterId) => {
    santaSfx.playTabClick();
    if (id !== selectedChar) {
      if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
      setLoadedChar(null);
      setSelectedChar(id);
      setActiveRole('celebrate');
    }
  };

  const handleSelectManualPose = (r: AnimationRole) => {
    santaSfx.playTabClick();
    if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
    setAutoAnimate(false);
    setActiveRole(r);
    if (r === 'celebrate') {
      setReplayTrigger((n) => n + 1);
    }
  };

  const handleCharacterLoaded = useCallback((id: CharacterId) => {
    setLoadedChar(id);
  }, []);

  const handleBindCapture = useCallback((fn: () => string | null) => {
    captureFnRef.current = fn;
  }, []);

  const handleTakePhoto = async () => {
    const dataUrl = captureFnRef.current?.();
    if (!dataUrl) return;
    santaSfx.playCameraShutter();
    await downloadWorkshopPhotoPng({
      rawDataUrl: dataUrl,
      characterId: selectedChar,
      characterName: charConfig.name,
      includeFrame,
    });
  };

  const friendlyRoles: Record<Locale, Record<AnimationRole, string>> = {
    es: { idle: 'En reposo', interact: 'Interactuar', celebrate: '¡Celebrar!' },
    en: { idle: 'Idle', interact: 'Interact', celebrate: 'Celebrate!' },
  };

  const isSwitching = loadedChar !== selectedChar;

  return (
    <section className="mx-auto grid w-full max-w-[1340px] grid-cols-1 items-stretch gap-5 px-3 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-12">
      <div className="flex flex-col justify-between space-y-3.5 sm:space-y-4 lg:col-span-5">
        <div className="space-y-2.5 sm:space-y-3">
          <h1 className="font-display text-3xl font-bold text-white drop-shadow sm:text-4xl">
            {t.tallerTitle}
          </h1>
          <p className="text-sm text-white/95 sm:text-base">{t.tallerSubtitle}</p>
        </div>

        <div className="space-y-4 rounded-[30px] border border-white/60 bg-[#FFFDF7]/96 p-4 shadow-2xl md:backdrop-blur-md sm:p-5">
          {/* Cuadrícula simétrica 2x2 para los 4 personajes */}
          <div>
            <p className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
              {t.tallerCharLabel}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {WORKSHOP_CHARACTERS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectChar(ch.id)}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold whitespace-nowrap transition ${
                    selectedChar === ch.id
                      ? 'bg-[#E03A2F] text-white shadow-md ring-2 ring-[#F5B731]'
                      : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6] hover:bg-[#F6ECDA]'
                  }`}
                >
                  {ch.icon}
                  <span>{locale === 'es' ? ch.labelEs : ch.labelEn}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Clips disponibles (2 para Duende, 3 para los demás) + switch Auto-animar */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
                {t.tallerAnimLabel}
              </p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E8DCC6] bg-white px-2.5 py-1 text-[11px] font-bold text-[#2D1B18]">
                <span>{t.tallerAutoAnimate}</span>
                <input
                  type="checkbox"
                  checked={autoAnimate}
                  onChange={(e) => {
                    santaSfx.playTabClick();
                    if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
                    setAutoAnimate(e.target.checked);
                  }}
                  className="h-3.5 w-3.5 accent-[#2A8CE2]"
                />
              </label>
            </div>
            <div
              className={`mt-2 grid gap-2 ${
                availableRoles.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
              }`}
            >
              {availableRoles.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleSelectManualPose(r)}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs font-bold whitespace-nowrap transition ${
                    activeRole === r
                      ? 'bg-[#2A8CE2] text-white shadow-md'
                      : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6] hover:bg-[#E1F5FE]'
                  }`}
                >
                  <Play className="h-3 w-3 shrink-0" />
                  {friendlyRoles[locale][r]}
                </button>
              ))}
            </div>
          </div>

          {/* 3 ambientes de iluminación */}
          <div>
            <p className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
              {t.tallerLighting}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  santaSfx.playTabClick();
                  setLighting('day');
                }}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-bold transition ${
                  lighting === 'day'
                    ? 'bg-[#F5B731] text-[#2D1B18] shadow-md'
                    : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6]'
                }`}
              >
                <Sun className="h-3.5 w-3.5 shrink-0" />
                <span>{t.tallerDay}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  santaSfx.playTabClick();
                  setLighting('sunset');
                }}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-bold transition ${
                  lighting === 'sunset'
                    ? 'bg-[#E03A2F] text-white shadow-md'
                    : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6]'
                }`}
              >
                <Sunset className="h-3.5 w-3.5 shrink-0" />
                <span>{t.tallerSunset}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  santaSfx.playTabClick();
                  setLighting('night');
                }}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-bold transition ${
                  lighting === 'night'
                    ? 'bg-[#0F2B5B] text-white shadow-md'
                    : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6]'
                }`}
              >
                <Moon className="h-3.5 w-3.5 shrink-0" />
                <span>{t.tallerNight}</span>
              </button>
            </div>
          </div>

          {/* Intensidad de nieve + Switch marco postal */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-[#6D544E] uppercase">
                {t.tallerSnowLabel}
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    santaSfx.playTabClick();
                    setSnowIntensity('gentle');
                  }}
                  className={`min-h-[36px] rounded-xl px-2 text-[11px] font-bold transition ${
                    snowIntensity === 'gentle'
                      ? 'bg-[#2A8CE2] text-white shadow-xs'
                      : 'bg-white text-[#6D544E] ring-1 ring-[#E8DCC6]'
                  }`}
                >
                  {t.tallerSnowGentle}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    santaSfx.playTabClick();
                    setSnowIntensity('magic');
                  }}
                  className={`min-h-[36px] rounded-xl px-2 text-[11px] font-bold transition ${
                    snowIntensity === 'magic'
                      ? 'bg-[#2A8CE2] text-white shadow-xs'
                      : 'bg-white text-[#6D544E] ring-1 ring-[#E8DCC6]'
                  }`}
                >
                  {t.tallerSnowMagic}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#E8DCC6] bg-white px-3 py-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#2D1B18]">
                <Trees className="h-3.5 w-3.5 text-[#1E7F4B]" />
                <span>{t.tallerFrameSwitch}</span>
              </span>
              <input
                type="checkbox"
                checked={includeFrame}
                onChange={(e) => setIncludeFrame(e.target.checked)}
                className="h-4 w-4 accent-[#E03A2F]"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => void handleTakePhoto()}
            className="btn-santa-3d flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border-2 border-[#F5B731] px-5 py-2.5 text-sm font-extrabold text-white transition"
          >
            <Camera className="h-4 w-4" />
            {t.tallerPhoto}
          </button>
        </div>
      </div>

      <div className="relative h-[310px] w-full touch-pan-y overflow-hidden rounded-[28px] border-4 border-white/90 bg-[#52B0F7] shadow-2xl sm:h-[430px] sm:rounded-[32px] lg:col-span-7 lg:h-full lg:min-h-[560px]">
        {isSwitching && (
          <div className="pointer-events-none absolute inset-0 z-10 bg-[#2A8CE2]/35 md:backdrop-blur-[2px]">
            <NorthPoleLoader label={`${t.loaderMagic} (${charConfig.name})`} />
          </div>
        )}
        <WorkshopStudioScene
          characterId={selectedChar}
          activeRole={activeRole}
          replayTrigger={replayTrigger}
          lighting={lighting}
          snowIntensity={snowIntensity}
          onBindCapture={handleBindCapture}
          onCharacterLoaded={handleCharacterLoaded}
        />
      </div>
    </section>
  );
}

export function RespuestasView({
  locale,
  savedReplies,
  selectedReplyId,
  onSelectReplyId,
  onGoWrite,
}: {
  locale: Locale;
  savedReplies: RegistroCarta[];
  selectedReplyId?: string | null;
  onSelectReplyId?: (id: string) => void;
  onGoWrite: () => void;
}) {
  const t = UI_COPY[locale];
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(
    selectedReplyId ?? savedReplies[0]?.id ?? null
  );
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (selectedReplyId) {
      setLocalSelectedId(selectedReplyId);
    }
  }, [selectedReplyId]);

  const handleReady = useCallback(() => {
    setIsReady(true);
  }, []);

  const activeId = selectedReplyId ?? localSelectedId;
  const selected =
    savedReplies.find((r) => r.id === activeId) ?? savedReplies[0] ?? null;

  return (
    <section className="mx-auto grid w-full max-w-[1340px] grid-cols-1 items-stretch gap-5 px-3 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-12">
      <div className="flex flex-col space-y-3.5 sm:space-y-4 lg:col-span-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/95 px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#E03A2F] uppercase shadow md:backdrop-blur-md">
            <Award className="h-3.5 w-3.5 text-[#D99B26]" />
            <span className="font-mono">{savedReplies.length}</span>{' '}
            {locale === 'es' ? 'postales' : 'postcards'}
          </span>
        </div>
        <h1 className="font-display text-3xl font-bold text-white drop-shadow sm:text-4xl">
          {t.respuestasTitle}
        </h1>
        <p className="text-sm text-white/95 sm:text-base">
          {t.respuestasSubtitle}
        </p>

        <div className="relative h-[300px] w-full flex-1 touch-pan-y overflow-hidden rounded-[28px] border-4 border-white/90 bg-[#FFEAD2] shadow-2xl sm:min-h-[480px] sm:rounded-[32px]">
          {!isReady && (
            <div className="pointer-events-none absolute inset-0 z-10">
              <NorthPoleLoader label={t.loaderMagic} />
            </div>
          )}
          <SantaDeliveryScene
            role={selected ? 'celebrate' : 'idle'}
            onReady={handleReady}
          />
        </div>
      </div>

      <div className="flex flex-col justify-between space-y-4 rounded-[30px] border border-white/60 bg-[#FFFDF7]/96 p-4 shadow-2xl md:backdrop-blur-md sm:p-5 lg:col-span-7">
        {savedReplies.length === 0 ? (
          <div className="my-auto flex flex-col items-center py-4 text-center sm:py-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D99B26]/40 bg-[#FFF8E1] px-3.5 py-1 text-[10px] font-extrabold tracking-[0.16em] text-[#92400E] uppercase">
              {t.respuestasAlbum.eyebrow}
            </span>
            <h2 className="font-display mt-3 text-2xl font-bold text-[#2D1B18]">
              {t.respuestasAlbum.title}
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed font-medium text-[#6D544E] sm:text-sm">
              {t.respuestasEmpty}
            </p>

            {/* Hoja de álbum postal de colección con dos espacios punteados elegantes */}
            <div className="mt-6 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Espacio 1: Tu primera Postal de Santa */}
              <div className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D7C4A3] bg-[#FFFBF2] p-5 text-center shadow-inner">
                <span aria-hidden="true" className="absolute top-2 left-2 h-3 w-3 border-t-2 border-l-2 border-[#D99B26]/65" />
                <span aria-hidden="true" className="absolute top-2 right-2 h-3 w-3 border-t-2 border-r-2 border-[#D99B26]/65" />
                <span aria-hidden="true" className="absolute bottom-2 left-2 h-3 w-3 border-b-2 border-l-2 border-[#D99B26]/65" />
                <span aria-hidden="true" className="absolute right-2 bottom-2 h-3 w-3 border-r-2 border-b-2 border-[#D99B26]/65" />

                <svg
                  viewBox="0 0 140 94"
                  aria-hidden="true"
                  className="h-20 w-32 text-[#CBB89D]"
                >
                  <rect
                    x="6"
                    y="8"
                    width="128"
                    height="78"
                    rx="8"
                    fill="#FFFDF7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <rect
                    x="104"
                    y="16"
                    width="20"
                    height="24"
                    rx="2"
                    fill="#F6ECDA"
                    stroke="#D99B26"
                    strokeWidth="1.4"
                  />
                  <circle cx="88" cy="28" r="10" fill="none" stroke="#2A8CE2" strokeWidth="1.2" strokeOpacity="0.45" />
                  <line x1="18" y1="50" x2="90" y2="50" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <line x1="18" y1="62" x2="112" y2="62" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <line x1="18" y1="74" x2="72" y2="74" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>

                <p className="font-display mt-3 text-sm font-bold text-[#2D1B18]">
                  {t.respuestasAlbum.slotPostcardTitle}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#6D544E]">
                  {t.respuestasAlbum.slotPostcardSub}
                </p>
              </div>

              {/* Espacio 2: Tu Certificado Oficial */}
              <div className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D7C4A3] bg-[#FFFBF2] p-5 text-center shadow-inner">
                <span aria-hidden="true" className="absolute top-2 left-2 h-3 w-3 border-t-2 border-l-2 border-[#D99B26]/65" />
                <span aria-hidden="true" className="absolute top-2 right-2 h-3 w-3 border-t-2 border-r-2 border-[#D99B26]/65" />
                <span aria-hidden="true" className="absolute bottom-2 left-2 h-3 w-3 border-b-2 border-l-2 border-[#D99B26]/65" />
                <span aria-hidden="true" className="absolute right-2 bottom-2 h-3 w-3 border-r-2 border-b-2 border-[#D99B26]/65" />

                <svg
                  viewBox="0 0 140 94"
                  aria-hidden="true"
                  className="h-20 w-32 text-[#CBB89D]"
                >
                  <rect
                    x="12"
                    y="8"
                    width="116"
                    height="78"
                    rx="8"
                    fill="#FFFDF7"
                    stroke="#D99B26"
                    strokeOpacity="0.65"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <line x1="36" y1="26" x2="104" y2="26" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="28" y1="39" x2="112" y2="39" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="70" cy="62" r="13" fill="#FFF3C4" stroke="#D99B26" strokeWidth="1.6" />
                  <polygon
                    points="70,54 72.3,59.2 78,59.7 73.6,63.4 75,69 70,66 65,69 66.4,63.4 62,59.7 67.7,59.2"
                    fill="#D99B26"
                  />
                </svg>

                <p className="font-display mt-3 text-sm font-bold text-[#2D1B18]">
                  {t.respuestasAlbum.slotCertTitle}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#6D544E]">
                  {t.respuestasAlbum.slotCertSub}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onGoWrite}
              className="btn-santa-3d mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-[#F5B731] px-6 py-2.5 text-sm font-extrabold text-white"
            >
              {t.postcardGoWrite}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Barra horizontal deslizable estilizada de postales guardadas */}
            <div
              aria-label={t.respuestasTitle}
              className="santa-scroll flex gap-2.5 overflow-x-auto pb-2"
            >
              {savedReplies.map((item) => {
                const isSelected = selected?.id === item.id;
                const d = new Date(
                  item.respuesta.fechaRespuesta
                ).toLocaleDateString(locale === 'es' ? 'es-MX' : 'en-US', {
                  day: '2-digit',
                  month: 'short',
                });

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      santaSfx.playTabClick();
                      setLocalSelectedId(item.id);
                      onSelectReplyId?.(item.id);
                    }}
                    className={`flex min-w-[165px] shrink-0 flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? 'border-[#D99B26] bg-[#E03A2F] text-white shadow-md'
                        : 'border-[#E8DCC6] bg-white text-[#2D1B18] hover:border-[#D99B26]/60 hover:bg-[#FFF8E1]'
                    }`}
                  >
                    <span className="w-full truncate text-xs font-extrabold">
                      {item.nombre}
                    </span>
                    <div className="mt-1 flex w-full items-center justify-between gap-2 text-[10px]">
                      <span className="font-mono font-bold opacity-90">
                        {item.respuesta.codigoPostal}
                      </span>
                      <span className="opacity-80">{d}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <PostcardView
              registro={selected}
              locale={locale}
              onGoWrite={onGoWrite}
            />
          </div>
        )}
      </div>
    </section>
  );
}

'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gift, Sparkles, Wand2 } from 'lucide-react';
import type { EstampillaId, RegistroCarta } from '@/lib/santa';
import type { AnimationRole } from '@/lib/models';
import { UI_COPY, type Locale } from '@/lib/i18n';
import {
  type AudioStateSnapshot,
  type TrackId,
  santaAudio,
} from '@/lib/audio';
import { santaSfx } from '@/lib/sfx';
import {
  Navbar,
  type NavTabId,
  type PostalNotificationItem,
} from '@/components/ui/Navbar';
import {
  LetterFormCard,
  type CardSubTab,
} from '@/components/ui/LetterFormCard';
import {
  MuroView,
  RadarView,
  RespuestasView,
  TallerView,
} from '@/components/ui/SecondaryViews';
import { NorthPoleLoader } from '@/components/ui/NorthPoleLoader';
import { WelcomeInvitationCard } from '@/components/ui/WelcomeInvitationCard';
import { HolidayGarland } from '@/components/ui/HolidayGarland';
import { AmbientSnow } from '@/components/ui/AmbientSnow';
import {
  GOLDEN_STAMP_STORAGE_KEY,
  SleighExpressGame,
} from '@/components/game/SleighExpressGame';

const HeroMailboxScene = dynamic(
  () =>
    import('@/components/3d/HeroMailboxScene').then((m) => m.HeroMailboxScene),
  { ssr: false, loading: () => <NorthPoleLoader /> }
);

const SantaDeliveryScene = dynamic(
  () =>
    import('@/components/3d/SantaDeliveryScene').then(
      (m) => m.SantaDeliveryScene
    ),
  { ssr: false, loading: () => <NorthPoleLoader /> }
);

const REPLIES_STORAGE_KEY = 'correspondencia-santa:replies:v1';
const ACTIVE_POSTCARD_STORAGE_KEY = 'correspondencia-santa:active-postcard:v1';
const AUDIO_STORAGE_KEY = 'correspondencia-santa:audio:v1';
const WELCOME_SESSION_KEY = 'correspondencia-santa:welcome-seen:v1';
const LIGHTS_STORAGE_KEY = 'correspondencia-santa:lights:v1';
const SNOW_STORAGE_KEY = 'correspondencia-santa:snow:v1';
const READ_NOTIFS_STORAGE_KEY = 'correspondencia-santa:read-notifs:v1';

interface CorreoDeSantaAppProps {
  initialLetters: RegistroCarta[];
  initialTotal: number;
}

export function CorreoDeSantaApp({
  initialLetters,
  initialTotal,
}: CorreoDeSantaAppProps) {
  const [welcomeState, setWelcomeState] = useState<'checking' | 'open' | 'closed'>('checking');
  const [activeTab, setActiveTab] = useState<NavTabId>('carta');
  const [cardSubTab, setCardSubTab] = useState<CardSubTab>('write');
  const [locale, setLocale] = useState<Locale>('es');

  const [audioState, setAudioState] = useState<AudioStateSnapshot>(() =>
    santaAudio.getSnapshot()
  );
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [lightsEnabled, setLightsEnabled] = useState(true);
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [isAudioPanelOpen, setIsAudioPanelOpen] = useState(false);
  const [isNotifPanelOpen, setIsNotifPanelOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);

  const [goldenStampUnlocked, setGoldenStampUnlocked] = useState(false);
  const [requestedStamp, setRequestedStamp] = useState<EstampillaId | null>(null);
  const [selectedReplyId, setSelectedReplyId] = useState<string | null>(null);

  const [recentLetters, setRecentLetters] =
    useState<RegistroCarta[]>(initialLetters);
  const [totalHoy, setTotalHoy] = useState<number>(initialTotal);
  const [savedReplies, setSavedReplies] = useState<RegistroCarta[]>([]);
  const [latestReply, setLatestReply] = useState<RegistroCarta | null>(null);

  const [elfRole, setElfRole] = useState<AnimationRole>('idle');
  const [isSending, setIsSending] = useState(false);
  const [isHeroReady, setIsHeroReady] = useState(false);
  const [isSantaHeroReady, setIsSantaHeroReady] = useState(false);
  const interactTimeoutRef = useRef<number | null>(null);

  const t = UI_COPY[locale];

  useEffect(() => {
    const unsubAudio = santaAudio.subscribe(setAudioState);
    const unsubSfx = santaSfx.subscribe(setSfxEnabled);

    try {
      const seen = window.sessionStorage.getItem(WELCOME_SESSION_KEY);
      setWelcomeState(seen === '1' ? 'closed' : 'open');

      const rawAudio = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      if (rawAudio) {
        const parsed = JSON.parse(rawAudio) as {
          trackId?: TrackId;
          volume?: number;
        };
        santaAudio.setInitialPreferences(parsed.trackId, parsed.volume);
      }
      void santaAudio.ensureTracksLoaded();

      const rawReplies = window.localStorage.getItem(REPLIES_STORAGE_KEY);
      if (rawReplies) {
        const parsed = JSON.parse(rawReplies) as RegistroCarta[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validReplies = parsed.filter(
            (item) =>
              item &&
              typeof item.id === 'string' &&
              item.respuesta &&
              typeof item.respuesta.mensaje === 'string'
          );
          if (validReplies.length > 0) {
            setSavedReplies(validReplies);
            const activePostcardId = window.localStorage.getItem(
              ACTIVE_POSTCARD_STORAGE_KEY
            );
            const restoredActive = activePostcardId
              ? validReplies.find((r) => r.id === activePostcardId)
              : null;
            setLatestReply(restoredActive ?? validReplies[0]);
            if (restoredActive) {
              setCardSubTab('postcard');
            }
          }
        }
      }

      const rawLights = window.localStorage.getItem(LIGHTS_STORAGE_KEY);
      if (rawLights !== null) {
        setLightsEnabled(rawLights === 'true');
      }

      const rawSnow = window.localStorage.getItem(SNOW_STORAGE_KEY);
      if (rawSnow !== null) {
        setSnowEnabled(rawSnow === 'true');
      }

      const rawGoldenStamp = window.localStorage.getItem(GOLDEN_STAMP_STORAGE_KEY);
      if (rawGoldenStamp === 'true') {
        setGoldenStampUnlocked(true);
      }

      const rawReadNotifs = window.localStorage.getItem(READ_NOTIFS_STORAGE_KEY);
      if (rawReadNotifs) {
        const parsed = JSON.parse(rawReadNotifs) as string[];
        if (Array.isArray(parsed)) {
          setReadNotifIds(parsed);
        }
      }
    } catch {
      setWelcomeState('open');
    }

    return () => {
      unsubAudio();
      unsubSfx();
      santaAudio.stop();
      if (interactTimeoutRef.current) {
        window.clearTimeout(interactTimeoutRef.current);
      }
    };
  }, []);

  const persistAudioPrefs = useCallback((trackId: TrackId, volume: number) => {
    try {
      window.localStorage.setItem(
        AUDIO_STORAGE_KEY,
        JSON.stringify({ trackId, volume })
      );
    } catch {
      // Ignorar storage bloqueado
    }
  }, []);

  const refreshRecent = useCallback(async () => {
    try {
      const res = await fetch('/api/carta', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        cartas: RegistroCarta[];
        totalHoy: number;
      };
      setRecentLetters(data.cartas);
      setTotalHoy(data.totalHoy);
    } catch {
      // Silencioso en fallo de red
    }
  }, []);

  const handleEnterFromWelcome = async (withMusic: boolean) => {
    try {
      window.sessionStorage.setItem(WELCOME_SESSION_KEY, '1');
    } catch {
      // Ignorar
    }
    setWelcomeState('closed');
    if (withMusic) {
      persistAudioPrefs('suave', audioState.volume);
      await santaAudio.selectTrack('suave', true);
    }
  };

  const handleSparkleIncremented = useCallback(
    (id: string, nextCount: number) => {
      setRecentLetters((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, destellos: nextCount } : item
        )
      );
    },
    []
  );

  const handleTogglePlayPause = async () => {
    santaSfx.playTabClick();
    const res = await santaAudio.toggle();
    if (res.missingFiles) {
      setIsAudioPanelOpen(true);
    }
  };

  const handleSelectTrack = async (id: TrackId) => {
    santaSfx.playTabClick();
    persistAudioPrefs(id, audioState.volume);
    await santaAudio.selectTrack(id, true);
  };

  const handleVolumeChange = (val: number) => {
    santaAudio.setVolume(val);
    persistAudioPrefs(audioState.currentTrackId, val);
  };

  const handleHeroReady = useCallback(() => {
    setIsHeroReady(true);
  }, []);

  const handleSantaHeroReady = useCallback(() => {
    setIsSantaHeroReady(true);
  }, []);

  const handleUserInteract = useCallback(() => {
    if (isSending) return;
    setElfRole('interact');
    if (interactTimeoutRef.current) {
      window.clearTimeout(interactTimeoutRef.current);
    }
    interactTimeoutRef.current = window.setTimeout(() => {
      setElfRole('idle');
    }, 2400);
  }, [isSending]);

  const handleSendingStateChange = useCallback((sending: boolean) => {
    setIsSending(sending);
    if (sending) {
      setElfRole('celebrate');
    } else {
      setElfRole('idle');
    }
  }, []);

  const handleLetterDelivered = useCallback(
    (registro: RegistroCarta, newTotal: number) => {
      setIsSantaHeroReady(false);
      setLatestReply(registro);
      setTotalHoy(newTotal);
      setRecentLetters((prev) => [registro, ...prev].slice(0, 24));

      try {
        window.localStorage.setItem(ACTIVE_POSTCARD_STORAGE_KEY, registro.id);
      } catch {
        // Ignorar
      }

      setSavedReplies((prev) => {
        const next = [registro, ...prev.filter((r) => r.id !== registro.id)].slice(
          0,
          20
        );
        try {
          window.localStorage.setItem(REPLIES_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignorar límite de storage
        }
        return next;
      });
    },
    []
  );

  const handleSubTabChange = useCallback((tab: CardSubTab) => {
    if (tab === 'postcard') {
      setIsSantaHeroReady(false);
    } else {
      setIsHeroReady(false);
      if (tab === 'write') {
        try {
          window.localStorage.removeItem(ACTIVE_POSTCARD_STORAGE_KEY);
        } catch {
          // Ignorar
        }
      }
    }
    setCardSubTab(tab);
  }, []);

  const handleToggleLights = useCallback(() => {
    santaSfx.playTabClick();
    setLightsEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LIGHTS_STORAGE_KEY, String(next));
      } catch {
        // Ignorar
      }
      return next;
    });
  }, []);

  const handleToggleSnow = useCallback(() => {
    santaSfx.playTabClick();
    setSnowEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SNOW_STORAGE_KEY, String(next));
      } catch {
        // Ignorar
      }
      return next;
    });
  }, []);

  const handleUnlockGoldenStamp = useCallback(() => {
    setGoldenStampUnlocked(true);
    try {
      window.localStorage.setItem(GOLDEN_STAMP_STORAGE_KEY, 'true');
    } catch {
      // Ignorar
    }
  }, []);

  const handleUseGoldenStamp = useCallback(() => {
    setRequestedStamp('trineo-oro');
    setActiveTab('carta');
    setCardSubTab('write');
    setIsHeroReady(false);
  }, []);

  const markNotifRead = useCallback((id: string) => {
    setReadNotifIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        window.localStorage.setItem(READ_NOTIFS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignorar
      }
      return next;
    });
  }, []);

  const notifications = useMemo<PostalNotificationItem[]>(() => {
    const list: PostalNotificationItem[] = [];

    // 1. Postales guardadas recibidas de Santa
    for (const r of savedReplies) {
      const notifId = `reply-${r.id}`;
      const formattedDate = new Date(
        r.respuesta.fechaRespuesta
      ).toLocaleDateString(locale === 'es' ? 'es-MX' : 'en-US', {
        day: '2-digit',
        month: 'short',
      });
      list.push({
        id: notifId,
        kind: 'reply',
        title: t.notifications.replyTitle,
        subtitle: `${r.nombre} · ${formattedDate}`,
        badgeText: r.respuesta.codigoPostal,
        isUnread: !readNotifIds.includes(notifId),
        onSelect: () => {
          santaSfx.playTabClick();
          markNotifRead(notifId);
          setIsNotifPanelOpen(false);
          setSelectedReplyId(r.id);
          setActiveTab('respuestas');
        },
      });
    }

    // 2. Logro de Trineo Express
    if (goldenStampUnlocked) {
      const notifId = 'achievement-golden-stamp-unlocked';
      list.push({
        id: notifId,
        kind: 'achievement',
        title: t.notifications.goldenUnlockedTitle,
        subtitle: t.notifications.goldenUnlockedSub,
        badgeText: locale === 'es' ? 'TRINEO DE ORO' : 'GOLDEN SLEIGH',
        isUnread: !readNotifIds.includes(notifId),
        onSelect: () => {
          santaSfx.playTabClick();
          markNotifRead(notifId);
          setIsNotifPanelOpen(false);
          handleUseGoldenStamp();
        },
      });
    } else {
      const notifId = 'achievement-golden-stamp-invite';
      list.push({
        id: notifId,
        kind: 'achievement',
        title: t.notifications.goldenLockedTitle,
        subtitle: t.notifications.goldenLockedSub,
        badgeText: '150 PTS',
        isUnread: !readNotifIds.includes(notifId),
        onSelect: () => {
          santaSfx.playTabClick();
          markNotifRead(notifId);
          setIsNotifPanelOpen(false);
          setActiveTab('trineo');
        },
      });
    }

    // 3. Aviso del Polo Norte con cuenta regresiva navideña
    const now = new Date();
    let targetYear = now.getFullYear();
    let christmas = new Date(targetYear, 11, 25, 0, 0, 0);
    if (now.getTime() > christmas.getTime()) {
      targetYear += 1;
      christmas = new Date(targetYear, 11, 25, 0, 0, 0);
    }
    const daysLeft = Math.max(
      0,
      Math.ceil((christmas.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    );
    const workshopId = 'notice-north-pole-workshop';
    list.push({
      id: workshopId,
      kind: 'notice',
      title: t.notifications.workshopTitle,
      subtitle:
        daysLeft === 0
          ? t.notifications.workshopSubToday
          : t.notifications.workshopSubDays.replace('{days}', String(daysLeft)),
      isUnread: !readNotifIds.includes(workshopId),
      onSelect: () => {
        santaSfx.playTabClick();
        markNotifRead(workshopId);
        setIsNotifPanelOpen(false);
        setActiveTab('radar');
      },
    });

    return list;
  }, [
    savedReplies,
    goldenStampUnlocked,
    readNotifIds,
    locale,
    t,
    markNotifRead,
    handleUseGoldenStamp,
  ]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.isUnread).length,
    [notifications]
  );

  const handleMarkAllRead = useCallback(() => {
    santaSfx.playTabClick();
    setReadNotifIds((prev) => {
      const merged = Array.from(
        new Set([...prev, ...notifications.map((n) => n.id)])
      );
      try {
        window.localStorage.setItem(
          READ_NOTIFS_STORAGE_KEY,
          JSON.stringify(merged)
        );
      } catch {
        // Ignorar
      }
      return merged;
    });
  }, [notifications]);

  const showSantaHero =
    activeTab === 'carta' && cardSubTab === 'postcard' && latestReply !== null;
  const activeHeroLoaded = showSantaHero ? isSantaHeroReady : isHeroReady;

  return (
    <div className="relative min-h-screen overflow-x-clip pb-[calc(3rem+env(safe-area-inset-bottom))]">
      {welcomeState === 'checking' && (
        <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#0C2F66] via-[#1B5EB8] to-[#52B0F7]">
          <NorthPoleLoader label={t.loaderMagic} />
        </div>
      )}

      {welcomeState === 'open' && (
        <WelcomeInvitationCard
          locale={locale}
          onToggleLocale={() => setLocale((l) => (l === 'es' ? 'en' : 'es'))}
          onEnter={(withMusic) => void handleEnterFromWelcome(withMusic)}
          lightsEnabled={lightsEnabled}
        />
      )}

      <AmbientSnow enabled={snowEnabled} />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-40">
        <HolidayGarland enabled={lightsEnabled} variant="page" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-20 -left-16 h-24 w-56 rounded-full bg-white/35 blur-xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-28 right-8 h-20 w-44 rounded-full bg-white/30 blur-xl"
      />

      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          santaSfx.playTabClick();
          setIsAudioPanelOpen(false);
          setIsNotifPanelOpen(false);
          setActiveTab(tab);
          if (tab === 'muro') void refreshRecent();
        }}
        onOpenWelcome={() => {
          santaSfx.playTabClick();
          setIsAudioPanelOpen(false);
          setIsNotifPanelOpen(false);
          setWelcomeState('open');
        }}
        replyCount={savedReplies.length}
        unreadCount={unreadCount}
        notifications={notifications}
        isNotifPanelOpen={isNotifPanelOpen}
        onToggleNotifPanel={() => {
          santaSfx.playTabClick();
          setIsAudioPanelOpen(false);
          setIsNotifPanelOpen((o) => !o);
        }}
        onCloseNotifPanel={() => setIsNotifPanelOpen(false)}
        onMarkAllRead={handleMarkAllRead}
        audioState={audioState}
        isAudioPanelOpen={isAudioPanelOpen}
        onToggleAudioPanel={() => {
          santaSfx.playTabClick();
          setIsNotifPanelOpen(false);
          setIsAudioPanelOpen((o) => !o);
        }}
        onCloseAudioPanel={() => setIsAudioPanelOpen(false)}
        onTogglePlayPause={handleTogglePlayPause}
        onSelectTrack={handleSelectTrack}
        onVolumeChange={handleVolumeChange}
        onToggleMute={() => {
          santaSfx.playTabClick();
          santaAudio.toggleMute();
        }}
        sfxEnabled={sfxEnabled}
        onToggleSfx={() => santaSfx.toggle()}
        lightsEnabled={lightsEnabled}
        onToggleLights={handleToggleLights}
        snowEnabled={snowEnabled}
        onToggleSnow={handleToggleSnow}
        locale={locale}
        onToggleLocale={() => {
          santaSfx.playTabClick();
          setLocale((l) => (l === 'es' ? 'en' : 'es'));
        }}
      />

      <main className="relative z-10 pt-4 sm:pt-6">
        {activeTab === 'carta' && (
          <section className="mx-auto grid w-full max-w-[1380px] grid-cols-1 items-start gap-6 px-3 sm:px-6 lg:grid-cols-12 lg:gap-8">
            <div className="flex flex-col space-y-4 lg:sticky lg:top-8 lg:col-span-6 lg:self-start">
              <div className="space-y-3 text-center lg:text-left">
                <h1 className="font-display text-4xl leading-[1.06] font-bold tracking-tight text-white drop-shadow-[0_4px_10px_rgba(13,71,161,0.35)] sm:text-5xl xl:text-[54px]">
                  {t.heroTitle}
                </h1>
                <p className="mx-auto max-w-lg text-base font-medium text-white/95 drop-shadow-xs lg:mx-0 sm:text-lg">
                  {t.heroSubtitle}
                </p>
                <div className="flex justify-center lg:justify-start">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/95 px-4 py-1.5 text-sm font-extrabold text-[#2D1B18] shadow-lg md:backdrop-blur-md">
                    <Sparkles className="h-4 w-4 text-[#D99B26]" />
                    <span className="font-mono text-[#E03A2F]">
                      {totalHoy.toLocaleString()}
                    </span>
                    <span>{t.lettersToday}</span>
                  </div>
                </div>
              </div>

              <div
                className={`relative h-[300px] w-full touch-pan-y overflow-hidden rounded-[28px] border-4 border-white/85 shadow-[0_20px_50px_rgba(13,71,161,0.3)] sm:h-[420px] sm:rounded-[32px] lg:h-[480px] ${
                  showSantaHero ? 'bg-[#FFEAD2]' : 'bg-[#52B0F7]'
                }`}
              >
                {!activeHeroLoaded && (
                  <div className="pointer-events-none absolute inset-0 z-10">
                    <NorthPoleLoader label={t.loaderMagic} />
                  </div>
                )}

                {showSantaHero ? (
                  <SantaDeliveryScene
                    role="celebrate"
                    onReady={handleSantaHeroReady}
                  />
                ) : (
                  <HeroMailboxScene
                    elfRole={elfRole}
                    isSending={isSending}
                    onReady={handleHeroReady}
                  />
                )}

                <div className="pointer-events-none absolute bottom-3 left-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full border border-white/60 bg-white/92 px-3 py-1 text-[11px] font-bold text-[#2D1B18] shadow sm:px-3.5 sm:text-xs md:backdrop-blur-md">
                  {showSantaHero ? (
                    <>
                      <Gift className="h-3.5 w-3.5 text-[#E03A2F]" />
                      <span>{t.santaHeroHint}</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3.5 w-3.5 text-[#1E7F4B]" />
                      <span>{t.heroHint}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <LetterFormCard
                locale={locale}
                activeSubTab={cardSubTab}
                onChangeSubTab={handleSubTabChange}
                latestReply={latestReply}
                onUserInteract={handleUserInteract}
                onSendingStateChange={handleSendingStateChange}
                onLetterDelivered={handleLetterDelivered}
                goldenStampUnlocked={goldenStampUnlocked}
                requestedStamp={requestedStamp}
                onConsumeRequestedStamp={() => setRequestedStamp(null)}
                onGoToGame={() => {
                  setActiveTab('trineo');
                }}
              />
            </div>
          </section>
        )}

        {activeTab === 'radar' && (
          <RadarView locale={locale} totalHoy={totalHoy} />
        )}

        {activeTab === 'muro' && (
          <MuroView
            locale={locale}
            cartas={recentLetters}
            totalHoy={totalHoy}
            onRefresh={refreshRecent}
            onSparkleIncremented={handleSparkleIncremented}
          />
        )}

        {activeTab === 'taller' && <TallerView locale={locale} />}

        {activeTab === 'trineo' && (
          <SleighExpressGame
            locale={locale}
            goldenStampUnlocked={goldenStampUnlocked}
            onUnlockGoldenStamp={handleUnlockGoldenStamp}
            onUseGoldenStamp={handleUseGoldenStamp}
          />
        )}

        {activeTab === 'respuestas' && (
          <RespuestasView
            locale={locale}
            savedReplies={savedReplies}
            selectedReplyId={selectedReplyId}
            onSelectReplyId={setSelectedReplyId}
            onGoWrite={() => {
              santaSfx.playTabClick();
              setActiveTab('carta');
              handleSubTabChange('write');
            }}
          />
        )}
      </main>

      <footer className="relative z-10 mx-auto mt-8 flex max-w-[1380px] justify-center px-4">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/80 px-4 py-1 text-[11px] font-semibold text-[#2D1B18]/80 shadow-xs md:backdrop-blur-sm">
          <span>{t.footerCredit}</span>
        </p>
      </footer>
    </div>
  );
}

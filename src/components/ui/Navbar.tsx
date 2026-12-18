'use client';

import { useEffect, useRef } from 'react';
import {
  Award,
  Bell,
  CheckCheck,
  ChevronDown,
  Compass,
  Disc3,
  Gamepad2,
  Gift,
  Lightbulb,
  Mail,
  Music,
  Pause,
  Play,
  Snowflake,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { UI_COPY, type Locale } from '@/lib/i18n';
import type { AudioStateSnapshot, TrackId } from '@/lib/audio';
import { BoutiqueCrest } from '@/components/ui/StickerVector';

export type NavTabId =
  | 'carta'
  | 'radar'
  | 'muro'
  | 'taller'
  | 'trineo'
  | 'respuestas';

export interface PostalNotificationItem {
  id: string;
  kind: 'reply' | 'achievement' | 'notice';
  title: string;
  subtitle: string;
  badgeText?: string;
  isUnread: boolean;
  onSelect: () => void;
}

interface NavbarProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onOpenWelcome: () => void;
  replyCount: number;
  unreadCount: number;
  notifications: PostalNotificationItem[];
  isNotifPanelOpen: boolean;
  onToggleNotifPanel: () => void;
  onCloseNotifPanel: () => void;
  onMarkAllRead: () => void;
  audioState: AudioStateSnapshot;
  isAudioPanelOpen: boolean;
  onToggleAudioPanel: () => void;
  onCloseAudioPanel: () => void;
  onTogglePlayPause: () => void;
  onSelectTrack: (id: TrackId) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  lightsEnabled: boolean;
  onToggleLights: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  locale: Locale;
  onToggleLocale: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  onOpenWelcome,
  replyCount,
  unreadCount,
  notifications,
  isNotifPanelOpen,
  onToggleNotifPanel,
  onCloseNotifPanel,
  onMarkAllRead,
  audioState,
  isAudioPanelOpen,
  onToggleAudioPanel,
  onCloseAudioPanel,
  onTogglePlayPause,
  onSelectTrack,
  onVolumeChange,
  onToggleMute,
  sfxEnabled,
  onToggleSfx,
  lightsEnabled,
  onToggleLights,
  snowEnabled,
  onToggleSnow,
  locale,
  onToggleLocale,
}: NavbarProps) {
  const t = UI_COPY[locale];
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isAudioPanelOpen && !isNotifPanelOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        onCloseAudioPanel();
        onCloseNotifPanel();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseAudioPanel();
        onCloseNotifPanel();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAudioPanelOpen, isNotifPanelOpen, onCloseAudioPanel, onCloseNotifPanel]);

  const tabs: Array<{
    id: NavTabId;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'carta', label: t.nav.carta, icon: <Mail className="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" /> },
    { id: 'radar', label: t.nav.radar, icon: <Compass className="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" /> },
    { id: 'muro', label: t.nav.muro, icon: <Sparkles className="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" /> },
    { id: 'taller', label: t.nav.taller, icon: <Wrench className="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" /> },
    { id: 'trineo', label: t.nav.trineo, icon: <Gamepad2 className="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" /> },
    {
      id: 'respuestas',
      label: t.nav.respuestas,
      icon: <Gift className="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" />,
    },
  ];

  const volPct = Math.round((audioState.isMuted ? 0 : audioState.volume) * 100);

  return (
    <header
      ref={headerRef}
      className="relative z-40 mx-auto w-full max-w-[1380px] px-3 pt-7 sm:px-6 sm:pt-8"
    >
      <div className="relative flex flex-col items-center justify-between gap-2.5 lg:flex-row lg:gap-3">
        <div className="flex w-full items-center justify-between gap-2 lg:w-auto lg:shrink-0">
          <button
            type="button"
            onClick={onOpenWelcome}
            title={locale === 'es' ? 'Ver invitación de bienvenida' : 'View welcome invitation'}
            className="group flex min-w-0 items-center gap-2 rounded-2xl px-1 py-1 text-left transition hover:scale-[1.02] sm:gap-2.5 sm:px-1.5"
          >
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-white/60 bg-gradient-to-br from-[#E03A2F] to-[#B71C1C] shadow-lg sm:h-11 sm:w-11">
              <BoutiqueCrest className="h-6 w-6 sm:h-8 sm:w-8" />
            </div>
            <div className="min-w-0">
              <span className="font-display block truncate text-[15px] leading-none font-bold text-white drop-shadow-[0_2px_4px_rgba(13,71,161,0.45)] sm:text-xl">
                {t.brandTop}{' '}
                <span className="text-[#F5B731]">{t.brandBottom}</span>
              </span>
              <span className="mt-0.5 block truncate text-[8.5px] font-bold tracking-[0.08em] text-white/90 uppercase sm:text-[10px] sm:tracking-[0.14em]">
                {t.brandSub}
              </span>
            </div>
          </button>

          {/* Controles derechos móvil */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={onToggleNotifPanel}
              aria-expanded={isNotifPanelOpen}
              aria-label={t.notifications.title}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/95 text-[#E03A2F] shadow-md transition hover:bg-white md:backdrop-blur-md"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-white bg-[#E03A2F] px-1 text-[10px] font-extrabold text-white shadow">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="inline-flex items-center rounded-full border border-white/60 bg-gradient-to-b from-[#F5B731] to-[#D99B26] shadow-md">
              <button
                type="button"
                onClick={onTogglePlayPause}
                aria-pressed={audioState.isPlaying}
                className="inline-flex min-h-[40px] items-center gap-1 px-2.5 py-1.5 text-[11px] font-extrabold whitespace-nowrap text-[#2D1B18] sm:gap-1.5 sm:px-3 sm:text-xs"
              >
                <Music className="h-3.5 w-3.5 shrink-0" />
                <span>{audioState.isPlaying ? t.musicOn : t.musicOff}</span>
              </button>
              <button
                type="button"
                onClick={onToggleAudioPanel}
                aria-label="Abrir controles de música, luces y nieve"
                className="flex min-h-[40px] items-center border-l border-[#2D1B18]/15 px-2 text-[#2D1B18]"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={onToggleLocale}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-white/60 bg-white/95 px-2 text-xs font-extrabold text-[#2D1B18] shadow-md transition hover:bg-white md:backdrop-blur-md"
            >
              {locale.toUpperCase()}
            </button>
          </div>
        </div>

        <nav
          aria-label="Navegación principal"
          className="scrollbar-none flex w-full items-center gap-1 overflow-x-auto rounded-full border border-white/60 bg-white/94 p-1 shadow-[0_12px_32px_rgba(13,71,161,0.2)] md:bg-white/88 md:backdrop-blur-md lg:w-auto lg:overflow-visible lg:gap-0.5 lg:p-1.5 xl:gap-1"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap transition lg:px-2.5 xl:px-3.5 xl:text-[13px] ${
                  isActive
                    ? 'bg-gradient-to-b from-[#E03A2F] to-[#C62828] text-white shadow-md'
                    : 'text-[#2D1B18] hover:bg-[#E1F5FE]/80 hover:text-[#2A8CE2]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {isActive && (
                  <Star className="ml-0.5 h-3 w-3 shrink-0 fill-[#F5B731] text-[#F5B731]" />
                )}
                {tab.id === 'respuestas' && replyCount > 0 && !isActive && (
                  <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E03A2F] px-1 text-[10px] font-extrabold text-white">
                    {replyCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Controles derechos desktop */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-2.5">
          <button
            type="button"
            onClick={onToggleNotifPanel}
            aria-expanded={isNotifPanelOpen}
            aria-label={t.notifications.title}
            title={t.notifications.title}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/90 text-[#E03A2F] shadow-md backdrop-blur-md transition hover:scale-105 xl:h-11 xl:w-11"
          >
            <Bell className="h-4 w-4 xl:h-5 xl:w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-[#E03A2F] px-1 text-[11px] font-extrabold text-white shadow">
                {unreadCount}
              </span>
            )}
          </button>

          <div className="inline-flex items-center rounded-full border border-white/60 bg-gradient-to-b from-[#F5B731] to-[#D99B26] shadow-md">
            <button
              type="button"
              onClick={onTogglePlayPause}
              aria-pressed={audioState.isPlaying}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-l-full px-3 py-1.5 text-xs font-extrabold whitespace-nowrap text-[#2D1B18] transition hover:brightness-105 active:scale-95 xl:min-h-[40px] xl:gap-2 xl:px-3.5 xl:text-sm"
            >
              <Music className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
              <span>{audioState.isPlaying ? t.musicOn : t.musicOff}</span>
              {audioState.isPlaying && (
                <span className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
                  <span className="animate-eq-1 h-full w-0.5 origin-bottom rounded bg-[#2D1B18]" />
                  <span className="animate-eq-2 h-full w-0.5 origin-bottom rounded bg-[#2D1B18]" />
                  <span className="animate-eq-3 h-full w-0.5 origin-bottom rounded bg-[#2D1B18]" />
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleAudioPanel}
              aria-expanded={isAudioPanelOpen}
              aria-label="Configurar música, volumen, luces y nieve"
              className="flex min-h-[38px] items-center rounded-r-full border-l border-[#2D1B18]/15 px-2 text-[#2D1B18] transition hover:bg-black/5 xl:min-h-[40px] xl:px-2.5"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  isAudioPanelOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleLocale}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/95 text-xs font-extrabold text-[#2D1B18] shadow-md backdrop-blur-md transition hover:scale-105 xl:h-11 xl:w-11"
          >
            {locale.toUpperCase()}
          </button>
        </div>

        {/* Panel flotante compacto de Notificaciones Boutique Postal */}
        {isNotifPanelOpen && (
          <div
            role="dialog"
            aria-label={t.notifications.title}
            className="santa-scroll absolute top-13 right-0 z-50 max-h-[82vh] w-[calc(100vw-1.5rem)] max-w-[360px] overflow-y-auto rounded-3xl border border-white/60 bg-[#FFFDF7]/98 p-4 shadow-2xl md:backdrop-blur-md sm:top-16 lg:top-14"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#E8DCC6] pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#FFE8E6] text-[#E03A2F]">
                  <Bell className="h-4 w-4" />
                </span>
                <span className="font-display text-sm font-bold text-[#2D1B18]">
                  {t.notifications.title}
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseNotifPanel}
                aria-label="Cerrar notificaciones"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6D544E] hover:bg-[#F6ECDA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#6D544E]">
                {unreadCount > 0
                  ? `${unreadCount} ${locale === 'es' ? 'sin leer' : 'unread'}`
                  : t.notifications.allCaughtUp}
              </span>
              <button
                type="button"
                disabled={unreadCount === 0}
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 rounded-full border border-[#E8DCC6] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1E7F4B] transition hover:bg-[#E4F5E8] disabled:cursor-default disabled:opacity-45"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>{t.notifications.markAllRead}</span>
              </button>
            </div>

            <div className="santa-scroll mt-3 max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <p className="py-8 text-center text-xs font-semibold text-[#6D544E]">
                  {t.notifications.empty}
                </p>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onSelect}
                    className={`flex w-full items-start gap-2.5 rounded-2xl border p-3 text-left transition ${
                      item.isUnread
                        ? 'border-[#F5B731]/80 bg-[#FFF8E1]/90 shadow-xs hover:bg-[#FFF3D6]'
                        : 'border-[#E8DCC6] bg-white hover:bg-[#F6ECDA]/55'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        item.kind === 'reply'
                          ? 'bg-[#FFE8E6] text-[#E03A2F]'
                          : item.kind === 'achievement'
                            ? 'bg-[#FFF3D6] text-[#D99B26]'
                            : 'bg-[#E1F5FE] text-[#2A8CE2]'
                      }`}
                    >
                      {item.kind === 'reply' ? (
                        <Mail className="h-4 w-4" />
                      ) : item.kind === 'achievement' ? (
                        <Award className="h-4 w-4" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="truncate text-xs font-extrabold text-[#2D1B18]">
                          {item.title}
                        </p>
                        {item.isUnread && (
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full bg-[#E03A2F]"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#6D544E]">
                        {item.subtitle}
                      </p>
                      {item.badgeText && (
                        <span className="mt-1.5 inline-block rounded-full border border-[#D99B26]/35 bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#92400E]">
                          {item.badgeText}
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Panel flotante compacto de Música + SFX + Luces + Nieve */}
        {isAudioPanelOpen && (
          <div
            role="dialog"
            aria-label={t.musicPanel.title}
            className="santa-scroll absolute top-13 right-0 z-50 max-h-[82vh] w-[calc(100vw-1.5rem)] max-w-[340px] overflow-y-auto rounded-3xl border border-white/60 bg-[#FFFDF7]/98 p-4 shadow-2xl md:backdrop-blur-md sm:top-16 lg:top-14"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#E8DCC6] pb-2.5">
              <div className="flex items-center gap-2">
                <Disc3
                  className={`h-5 w-5 text-[#E03A2F] ${
                    audioState.isPlaying ? 'animate-spin' : ''
                  }`}
                />
                <span className="font-display text-sm font-bold text-[#2D1B18]">
                  {t.musicPanel.title}
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseAudioPanel}
                aria-label="Cerrar reproductor"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6D544E] hover:bg-[#F6ECDA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {audioState.missingFiles ? (
              <p className="mt-3 rounded-2xl bg-[#FFF3D6] p-3 text-xs font-bold text-[#92400E]">
                {t.musicPanel.missing}
              </p>
            ) : (
              <div className="mt-3 space-y-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onTogglePlayPause}
                    className="btn-santa-3d inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#F5B731] px-3 py-1.5 text-xs font-extrabold text-white"
                  >
                    {audioState.isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>{t.musicPanel.pause}</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>{t.musicPanel.play}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-pressed={audioState.isMuted}
                    className={`inline-flex min-h-[40px] items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      audioState.isMuted
                        ? 'bg-[#2D1B18] text-white'
                        : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6] hover:bg-[#F6ECDA]'
                    }`}
                  >
                    {audioState.isMuted ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {audioState.isMuted ? t.musicPanel.unmute : t.musicPanel.mute}
                    </span>
                  </button>
                </div>

                <div>
                  <p className="text-xs font-bold tracking-wider text-[#6D544E] uppercase">
                    {t.musicPanel.tracks}
                  </p>
                  <div className="mt-1.5 space-y-1.5">
                    {audioState.tracks.map((track) => {
                      const active = audioState.currentTrackId === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => onSelectTrack(track.id)}
                          className={`flex min-h-[38px] w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-bold transition ${
                            active
                              ? 'bg-[#E03A2F] text-white shadow-sm'
                              : 'bg-white text-[#2D1B18] ring-1 ring-[#E8DCC6] hover:bg-[#F6ECDA]'
                          }`}
                        >
                          <span>
                            {locale === 'es' ? track.labelEs : track.labelEn}
                          </span>
                          {active && <Music className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold tracking-wider text-[#6D544E] uppercase">
                    <span>{t.musicPanel.volume}</span>
                    <span className="font-mono text-[#2D1B18]">{volPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={volPct}
                    onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                    aria-label={t.musicPanel.volume}
                    className="mt-1.5 h-2.5 w-full cursor-pointer accent-[#E03A2F]"
                  />
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {[
                      { label: t.musicPanel.low, val: 0.25 },
                      { label: t.musicPanel.med, val: 0.6 },
                      { label: t.musicPanel.high, val: 1.0 },
                    ].map((preset) => {
                      const isPreset =
                        !audioState.isMuted &&
                        Math.abs(audioState.volume - preset.val) < 0.04;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => onVolumeChange(preset.val)}
                          className={`min-h-[32px] rounded-xl text-[11px] font-bold transition ${
                            isPreset
                              ? 'bg-[#F5B731] text-[#2D1B18] shadow-xs'
                              : 'bg-white text-[#6D544E] ring-1 ring-[#E8DCC6] hover:bg-[#F6ECDA]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Switches independientes: SFX, Luces navideñas y Nieve ambiental */}
                <div className="space-y-2 border-t border-[#E8DCC6] pt-3">
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E8DCC6] bg-white px-3 py-2">
                    <span className="flex items-center gap-2 text-xs font-bold text-[#2D1B18]">
                      <Sparkles className="h-3.5 w-3.5 text-[#D99B26]" />
                      <span>{t.musicPanel.sfxLabel}</span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sfxEnabled}
                      onClick={onToggleSfx}
                      className={`inline-flex min-w-[74px] items-center justify-center rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                        sfxEnabled
                          ? 'bg-[#1E7F4B] text-white'
                          : 'bg-[#F6ECDA] text-[#6D544E]'
                      }`}
                    >
                      {sfxEnabled ? t.musicPanel.sfxOn : t.musicPanel.sfxOff}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E8DCC6] bg-white px-3 py-2">
                    <span className="flex items-center gap-2 text-xs font-bold text-[#2D1B18]">
                      <Lightbulb className="h-3.5 w-3.5 text-[#F5B731]" />
                      <span>{t.musicPanel.lightsLabel}</span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={lightsEnabled}
                      onClick={onToggleLights}
                      className={`inline-flex min-w-[74px] items-center justify-center rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                        lightsEnabled
                          ? 'bg-[#1E7F4B] text-white'
                          : 'bg-[#F6ECDA] text-[#6D544E]'
                      }`}
                    >
                      {lightsEnabled ? t.musicPanel.lightsOn : t.musicPanel.lightsOff}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E8DCC6] bg-white px-3 py-2">
                    <span className="flex items-center gap-2 text-xs font-bold text-[#2D1B18]">
                      <Snowflake className="h-3.5 w-3.5 text-[#2A8CE2]" />
                      <span>{t.musicPanel.snowLabel}</span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={snowEnabled}
                      onClick={onToggleSnow}
                      className={`inline-flex min-w-[74px] items-center justify-center rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                        snowEnabled
                          ? 'bg-[#1E7F4B] text-white'
                          : 'bg-[#F6ECDA] text-[#6D544E]'
                      }`}
                    >
                      {snowEnabled ? t.musicPanel.snowOn : t.musicPanel.snowOff}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

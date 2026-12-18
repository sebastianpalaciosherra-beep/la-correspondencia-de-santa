'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  CheckCircle2,
  Clock,
  Gamepad2,
  Gift,
  Heart,
  Medal,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { UI_COPY, type Locale } from '@/lib/i18n';
import { santaSfx } from '@/lib/sfx';
import { StampIllustration } from '@/components/ui/StampIllustration';
import {
  BASE_MAX_LIVES,
  GOLDEN_STAMP_STORAGE_KEY,
  LEGACY_SLEIGH_HIGHSCORE_KEY,
  SLEIGH_CHARACTER_KEY,
  SLEIGH_CHARACTERS,
  SLEIGH_HIGHSCORE_SURVIVAL_KEY,
  SLEIGH_HIGHSCORE_TIMETRIAL_KEY,
  SLEIGH_MISSIONS_KEY,
  TIMETRIAL_INITIAL_SEC,
  UNLOCK_THRESHOLD,
  getPostalRank,
  pickRunMissions,
  type ActiveMission,
  type CoalWarning,
  type FallingItem,
  type FloatingPopup,
  type GameMode,
  type GamePhase,
  type ItemKind,
  type MissionPersistence,
  type Particle,
  type SleighCharacterId,
} from '@/components/game/sleigh-types';
import {
  drawCanvasHudOverlay,
  drawCharacterSleigh,
  drawCoalTelegraphs,
  drawFallingItem,
  drawMagnetTethers,
  drawParallaxArcticSky,
} from '@/components/game/sleigh-renderer';

export { GOLDEN_STAMP_STORAGE_KEY };

interface SleighExpressGameProps {
  locale: Locale;
  goldenStampUnlocked: boolean;
  onUnlockGoldenStamp: () => void;
  onUseGoldenStamp: () => void;
}

function formatElapsed(sec: number): string {
  const whole = Math.max(0, Math.floor(sec));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
}

function CharacterPortrait({ id }: { id: SleighCharacterId }) {
  if (id === 'santa') {
    return (
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
        <circle cx="20" cy="22" r="10" fill="#FCD5B5" />
        <path d="M10 18 C10 8, 30 8, 30 18 Z" fill="#E03A2F" />
        <rect x="9" y="16" width="22" height="4.5" rx="2" fill="#FFFFFF" />
        <circle cx="29" cy="10" r="3" fill="#FFFFFF" />
        <path d="M10 23 C10 34, 30 34, 30 23 Z" fill="#FFFFFF" />
        <circle cx="20" cy="24" r="2" fill="#E03A2F" />
      </svg>
    );
  }
  if (id === 'duende') {
    return (
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
        <circle cx="20" cy="24" r="9.5" fill="#FCD5B5" />
        <path d="M10 20 L20 4 L30 20 Z" fill="#1E7F4B" />
        <circle cx="20" cy="4" r="2.8" fill="#F5B731" />
        <rect x="10" y="18" width="20" height="4" rx="2" fill="#F5B731" />
        <circle cx="17" cy="24" r="1.4" fill="#2D1B18" />
        <circle cx="23" cy="24" r="1.4" fill="#2D1B18" />
      </svg>
    );
  }
  if (id === 'rodolfo') {
    return (
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
        <path
          d="M14 14 L10 6 M26 14 L30 6"
          stroke="#6D4C41"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <ellipse cx="20" cy="24" rx="9.5" ry="10.5" fill="#A16A43" />
        <circle cx="17" cy="21" r="1.4" fill="#2D1B18" />
        <circle cx="23" cy="21" r="1.4" fill="#2D1B18" />
        <circle cx="20" cy="27" r="3.4" fill="#E03A2F" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
      <circle cx="13" cy="12" r="4" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
      <circle cx="27" cy="12" r="4" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
      <circle cx="20" cy="22" r="10.5" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
      <circle cx="16.5" cy="21" r="1.4" fill="#2D1B18" />
      <circle cx="23.5" cy="21" r="1.4" fill="#2D1B18" />
      <circle cx="20" cy="24.5" r="2.2" fill="#2D1B18" />
      <rect x="11" y="29" width="18" height="4.5" rx="2" fill="#E03A2F" />
    </svg>
  );
}

export function SleighExpressGame({
  locale,
  goldenStampUnlocked,
  onUnlockGoldenStamp,
  onUseGoldenStamp,
}: SleighExpressGameProps) {
  const t = UI_COPY[locale].game;

  const [mode, setMode] = useState<GameMode>('survival');
  const [character, setCharacter] = useState<SleighCharacterId>('santa');
  const [phase, setPhase] = useState<GamePhase>('ready');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(BASE_MAX_LIVES);
  const [maxLives, setMaxLives] = useState(BASE_MAX_LIVES);
  const [shieldActive, setShieldActive] = useState(false);
  const [level, setLevel] = useState(1);
  const [timeLeft, setTimeLeft] = useState(TIMETRIAL_INITIAL_SEC);
  const [timePct, setTimePct] = useState(100);
  const [timeBonusFlash, setTimeBonusFlash] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [comboMultiplier, setComboMultiplier] = useState<1 | 2 | 3>(1);
  const [streakCount, setStreakCount] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [highScores, setHighScores] = useState<{ survival: number; timetrial: number }>({
    survival: 0,
    timetrial: 0,
  });
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [showUnlockToast, setShowUnlockToast] = useState(false);
  const [missionToastBonus, setMissionToastBonus] = useState<number | null>(null);
  const [activeMissions, setActiveMissions] = useState<ActiveMission[]>(() =>
    pickRunMissions('survival')
  );
  const [missionStats, setMissionStats] = useState<MissionPersistence>({
    totalCompleted: 0,
    completedIds: [],
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const missionToastTimerRef = useRef<number | null>(null);
  const bonusFlashTimerRef = useRef<number | null>(null);
  const goldenUnlockedRef = useRef(goldenStampUnlocked);
  const missionStatsRef = useRef<MissionPersistence>(missionStats);
  const onUnlockGoldenStampRef = useRef(onUnlockGoldenStamp);

  const copyRef = useRef({
    streakBonus: t.streakBonusPopup,
    levelShort: t.levelShort,
    shieldBroken: t.shieldBroken,
    feverLabel: t.feverLabel,
    powerUpLabels: {
      magnet: t.powerUps.magnet,
      slowmo: t.powerUps.slowmo,
      double: t.powerUps.double,
    },
  });

  useEffect(() => {
    goldenUnlockedRef.current = goldenStampUnlocked;
  }, [goldenStampUnlocked]);

  useEffect(() => {
    missionStatsRef.current = missionStats;
  }, [missionStats]);

  useEffect(() => {
    onUnlockGoldenStampRef.current = onUnlockGoldenStamp;
  }, [onUnlockGoldenStamp]);

  useEffect(() => {
    copyRef.current = {
      streakBonus: t.streakBonusPopup,
      levelShort: t.levelShort,
      shieldBroken: t.shieldBroken,
      feverLabel: t.feverLabel,
      powerUpLabels: {
        magnet: t.powerUps.magnet,
        slowmo: t.powerUps.slowmo,
        double: t.powerUps.double,
      },
    };
  }, [t]);

  const stateRef = useRef({
    mode: 'survival' as GameMode,
    character: 'santa' as SleighCharacterId,
    phase: 'ready' as GamePhase,
    width: 720,
    height: 460,
    sleighX: 360,
    prevSleighX: 360,
    sleighTilt: 0,
    targetX: null as number | null,
    keys: { left: false, right: false },
    items: [] as FallingItem[],
    warnings: [] as CoalWarning[],
    particles: [] as Particle[],
    popups: [] as FloatingPopup[],
    nextId: 1,
    spawnTimer: 0,
    remainingSec: TIMETRIAL_INITIAL_SEC,
    maxTimeSeen: TIMETRIAL_INITIAL_SEC,
    timeBonusFlash: 0,
    timeBonusLabel: '',
    elapsedSec: 0,
    cleanSec: 0,
    lives: BASE_MAX_LIVES,
    maxLives: BASE_MAX_LIVES,
    shieldActive: false,
    invulnerableTimer: 0,
    happyTimer: 0,
    level: 1,
    score: 0,
    streak: 0,
    maxStreak: 0,
    multiplier: 1 as 1 | 2 | 3,
    envelopesCaught: 0,
    giftsCaught: 0,
    starsCaught: 0,
    magnetTimer: 0,
    slowmoTimer: 0,
    doubleTimer: 0,
    missions: [] as ActiveMission[],
    shakeTime: 0,
    unlockedToastShown: false,
    reducedMotion: false,
  });

  useEffect(() => {
    try {
      const legacyBest = Number(
        window.localStorage.getItem(LEGACY_SLEIGH_HIGHSCORE_KEY) || '0'
      );
      const rawSurvival = window.localStorage.getItem(SLEIGH_HIGHSCORE_SURVIVAL_KEY);
      const rawTimeTrial = window.localStorage.getItem(SLEIGH_HIGHSCORE_TIMETRIAL_KEY);

      const survivalBest = Number(rawSurvival || '0');
      let timetrialBest = Number(rawTimeTrial || '0');

      if (!rawTimeTrial && Number.isFinite(legacyBest) && legacyBest > 0) {
        timetrialBest = legacyBest;
        window.localStorage.setItem(SLEIGH_HIGHSCORE_TIMETRIAL_KEY, String(legacyBest));
      }

      setHighScores({
        survival: Number.isFinite(survivalBest) ? survivalBest : 0,
        timetrial: Number.isFinite(timetrialBest) ? timetrialBest : 0,
      });

      const savedChar = window.localStorage.getItem(SLEIGH_CHARACTER_KEY) as SleighCharacterId | null;
      if (savedChar && SLEIGH_CHARACTERS.some((c) => c.id === savedChar)) {
        setCharacter(savedChar);
        stateRef.current.character = savedChar;
        const charMaxLives = savedChar === 'oso' ? 4 : BASE_MAX_LIVES;
        setMaxLives(charMaxLives);
        setLives(charMaxLives);
        setShieldActive(savedChar === 'oso');
        stateRef.current.maxLives = charMaxLives;
        stateRef.current.lives = charMaxLives;
        stateRef.current.shieldActive = savedChar === 'oso';
      }

      const rawMissions = window.localStorage.getItem(SLEIGH_MISSIONS_KEY);
      if (rawMissions) {
        const parsed = JSON.parse(rawMissions) as MissionPersistence;
        if (parsed && typeof parsed.totalCompleted === 'number') {
          setMissionStats({
            totalCompleted: parsed.totalCompleted,
            completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
          });
          missionStatsRef.current = {
            totalCompleted: parsed.totalCompleted,
            completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
          };
        }
      }
    } catch {
      // Ignorar storage bloqueado
    }
    stateRef.current.reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (missionToastTimerRef.current) window.clearTimeout(missionToastTimerRef.current);
      if (bonusFlashTimerRef.current) window.clearTimeout(bonusFlashTimerRef.current);
    };
  }, []);

  const triggerConfetti = useCallback(() => {
    if (stateRef.current.reducedMotion) return;
    confetti({
      particleCount: 70,
      spread: 72,
      origin: { y: 0.45 },
      colors: ['#F5B731', '#FFF3C4', '#E03A2F', '#1E7F4B'],
    });
  }, []);

  const finishGame = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === 'ended') return;
    s.phase = 'ended';
    s.keys.left = false;
    s.keys.right = false;
    setPhase('ended');
    setScore(s.score);
    setLives(s.lives);
    setShieldActive(s.shieldActive);
    setLevel(s.level);
    setMaxStreak(s.maxStreak);
    setElapsedSec(s.elapsedSec);
    setTimeLeft(Math.ceil(s.remainingSec));
    setTimePct(0);
    setTimeBonusFlash(null);
    setActiveMissions([...s.missions]);
    santaSfx.playVictory();

    const activeMode = s.mode;
    setHighScores((prev) => {
      const currentBest = prev[activeMode];
      const beatRecord = s.score > currentBest && s.score > 0;
      setIsNewRecord(beatRecord);
      const nextBest = Math.max(currentBest, s.score);
      try {
        window.localStorage.setItem(
          activeMode === 'survival'
            ? SLEIGH_HIGHSCORE_SURVIVAL_KEY
            : SLEIGH_HIGHSCORE_TIMETRIAL_KEY,
          String(nextBest)
        );
      } catch {
        // Ignorar
      }
      return { ...prev, [activeMode]: nextBest };
    });
  }, []);

  const startGame = useCallback((overrideMode?: GameMode, overrideChar?: SleighCharacterId) => {
    santaSfx.playMagicSend();
    const s = stateRef.current;
    const activeMode = overrideMode ?? s.mode;
    const activeChar = overrideChar ?? s.character;
    if (overrideMode) {
      setMode(overrideMode);
      s.mode = overrideMode;
    }
    if (overrideChar) {
      setCharacter(overrideChar);
      s.character = overrideChar;
    }

    const charMaxLives = activeChar === 'oso' ? 4 : BASE_MAX_LIVES;
    const hasShield = activeChar === 'oso';
    const nextMissions = pickRunMissions(
      activeMode,
      missionStatsRef.current.completedIds
    );

    s.phase = 'playing';
    s.items = [];
    s.warnings = [];
    s.particles = [];
    s.popups = [];
    s.spawnTimer = 0.22;
    s.remainingSec = TIMETRIAL_INITIAL_SEC;
    s.maxTimeSeen = TIMETRIAL_INITIAL_SEC;
    s.timeBonusFlash = 0;
    s.timeBonusLabel = '';
    s.elapsedSec = 0;
    s.cleanSec = 0;
    s.lives = charMaxLives;
    s.maxLives = charMaxLives;
    s.shieldActive = hasShield;
    s.invulnerableTimer = 0;
    s.happyTimer = 0;
    s.level = 1;
    s.score = 0;
    s.streak = 0;
    s.maxStreak = 0;
    s.multiplier = 1;
    s.envelopesCaught = 0;
    s.giftsCaught = 0;
    s.starsCaught = 0;
    s.magnetTimer = 0;
    s.slowmoTimer = 0;
    s.doubleTimer = 0;
    s.missions = nextMissions;
    s.shakeTime = 0;
    s.unlockedToastShown = goldenUnlockedRef.current;
    s.sleighX = s.width / 2;
    s.prevSleighX = s.width / 2;
    s.sleighTilt = 0;
    s.targetX = null;
    s.keys.left = false;
    s.keys.right = false;

    setScore(0);
    setMaxLives(charMaxLives);
    setLives(charMaxLives);
    setShieldActive(hasShield);
    setLevel(1);
    setTimeLeft(TIMETRIAL_INITIAL_SEC);
    setTimePct(100);
    setTimeBonusFlash(null);
    setElapsedSec(0);
    setStreakCount(0);
    setMaxStreak(0);
    setComboMultiplier(1);
    setIsNewRecord(false);
    setShowUnlockToast(false);
    setMissionToastBonus(null);
    setActiveMissions(nextMissions);
    setPhase('playing');
  }, []);

  const handleSelectMode = (nextMode: GameMode) => {
    santaSfx.playTabClick();
    const s = stateRef.current;
    setMode(nextMode);
    s.mode = nextMode;
    if (s.phase !== 'playing' && s.phase !== 'paused') {
      const charMaxLives = s.character === 'oso' ? 4 : BASE_MAX_LIVES;
      const freshMissions = pickRunMissions(nextMode, missionStatsRef.current.completedIds);
      s.remainingSec = TIMETRIAL_INITIAL_SEC;
      s.maxTimeSeen = TIMETRIAL_INITIAL_SEC;
      s.lives = charMaxLives;
      s.maxLives = charMaxLives;
      s.shieldActive = s.character === 'oso';
      s.level = 1;
      s.missions = freshMissions;
      setTimeLeft(TIMETRIAL_INITIAL_SEC);
      setTimePct(100);
      setTimeBonusFlash(null);
      setMaxLives(charMaxLives);
      setLives(charMaxLives);
      setShieldActive(s.character === 'oso');
      setLevel(1);
      setScore(0);
      setElapsedSec(0);
      setStreakCount(0);
      setComboMultiplier(1);
      setActiveMissions(freshMissions);
    }
  };

  const handleSelectCharacter = (nextChar: SleighCharacterId) => {
    santaSfx.playTabClick();
    const s = stateRef.current;
    setCharacter(nextChar);
    s.character = nextChar;
    try {
      window.localStorage.setItem(SLEIGH_CHARACTER_KEY, nextChar);
    } catch {
      // Ignorar
    }
    if (s.phase !== 'playing' && s.phase !== 'paused') {
      const charMaxLives = nextChar === 'oso' ? 4 : BASE_MAX_LIVES;
      s.maxLives = charMaxLives;
      s.lives = charMaxLives;
      s.shieldActive = nextChar === 'oso';
      setMaxLives(charMaxLives);
      setLives(charMaxLives);
      setShieldActive(nextChar === 'oso');
    }
  };

  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === 'playing') {
      santaSfx.playTabClick();
      s.phase = 'paused';
      s.keys.left = false;
      s.keys.right = false;
      setPhase('paused');
    } else if (s.phase === 'paused') {
      santaSfx.playTabClick();
      s.phase = 'playing';
      setPhase('playing');
    }
  }, []);

  const switchToReady = useCallback((nextMode?: GameMode) => {
    santaSfx.playTabClick();
    const s = stateRef.current;
    const targetMode = nextMode ?? (s.mode === 'survival' ? 'timetrial' : 'survival');
    const charMaxLives = s.character === 'oso' ? 4 : BASE_MAX_LIVES;
    const freshMissions = pickRunMissions(targetMode, missionStatsRef.current.completedIds);

    setMode(targetMode);
    s.mode = targetMode;
    s.phase = 'ready';
    s.remainingSec = TIMETRIAL_INITIAL_SEC;
    s.maxTimeSeen = TIMETRIAL_INITIAL_SEC;
    s.elapsedSec = 0;
    s.cleanSec = 0;
    s.lives = charMaxLives;
    s.maxLives = charMaxLives;
    s.shieldActive = s.character === 'oso';
    s.invulnerableTimer = 0;
    s.happyTimer = 0;
    s.level = 1;
    s.score = 0;
    s.streak = 0;
    s.maxStreak = 0;
    s.multiplier = 1;
    s.envelopesCaught = 0;
    s.giftsCaught = 0;
    s.starsCaught = 0;
    s.magnetTimer = 0;
    s.slowmoTimer = 0;
    s.doubleTimer = 0;
    s.shakeTime = 0;
    s.keys.left = false;
    s.keys.right = false;
    s.targetX = null;
    s.sleighX = s.width / 2;
    s.prevSleighX = s.width / 2;
    s.sleighTilt = 0;
    s.items = [];
    s.warnings = [];
    s.particles = [];
    s.popups = [];
    s.missions = freshMissions;

    setTimeLeft(TIMETRIAL_INITIAL_SEC);
    setTimePct(100);
    setTimeBonusFlash(null);
    setElapsedSec(0);
    setStreakCount(0);
    setMaxStreak(0);
    setComboMultiplier(1);
    setMaxLives(charMaxLives);
    setLives(charMaxLives);
    setShieldActive(s.character === 'oso');
    setLevel(1);
    setScore(0);
    setIsNewRecord(false);
    setActiveMissions(freshMissions);
    setPhase('ready');
    setShowUnlockToast(false);
    setMissionToastBonus(null);
  }, []);

  // Controles de teclado ← / → / A / D + P / Escape para Pausa + reset en blur
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === 'p' || e.key === 'P' || e.key === 'Escape') &&
        (stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused')
      ) {
        e.preventDefault();
        togglePause();
        return;
      }

      if (stateRef.current.phase !== 'playing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        stateRef.current.keys.left = true;
        stateRef.current.targetX = null;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        stateRef.current.keys.right = true;
        stateRef.current.targetX = null;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        stateRef.current.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        stateRef.current.keys.right = false;
      }
    };
    const onBlur = () => {
      stateRef.current.keys.left = false;
      stateRef.current.keys.right = false;
      stateRef.current.targetX = null;
    };
    const onVisibilityChange = () => {
      if (document.hidden && stateRef.current.phase === 'playing') {
        stateRef.current.phase = 'paused';
        stateRef.current.keys.left = false;
        stateRef.current.keys.right = false;
        stateRef.current.targetX = null;
        setPhase('paused');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [togglePause]);

  // Loop 60fps + ResizeObserver con devicePixelRatio
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(380, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stateRef.current.width = w;
      stateRef.current.height = h;
      stateRef.current.sleighX = Math.min(
        Math.max(46, stateRef.current.sleighX),
        w - 46
      );
      if (stateRef.current.targetX !== null) {
        stateRef.current.targetX = Math.min(
          Math.max(46, stateRef.current.targetX),
          w - 46
        );
      }
      for (const item of stateRef.current.items) {
        item.x = Math.min(Math.max(22, item.x), w - 22);
      }
      for (const warn of stateRef.current.warnings) {
        warn.x = Math.min(Math.max(28, warn.x), w - 28);
      }
    };

    const onOrientationResize = () => {
      window.requestAnimationFrame(updateSize);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    window.addEventListener('orientationchange', onOrientationResize);
    window.addEventListener('resize', onOrientationResize);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAcc = 0;
    let trailAcc = 0;

    const emitParticles = (x: number, y: number, color: string, count: number) => {
      const s = stateRef.current;
      if (s.reducedMotion) return;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const speed = 55 + Math.random() * 115;
        const life = 0.42 + Math.random() * 0.28;
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life,
          maxLife: life,
          color,
          size: 2.2 + Math.random() * 2.5,
        });
      }
    };

    const checkGoldenStampUnlock = () => {
      const s = stateRef.current;
      if (
        s.score >= UNLOCK_THRESHOLD &&
        !goldenUnlockedRef.current &&
        !s.unlockedToastShown
      ) {
        s.unlockedToastShown = true;
        goldenUnlockedRef.current = true;
        onUnlockGoldenStampRef.current();
        santaSfx.playVictory();
        triggerConfetti();
        setShowUnlockToast(true);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
          setShowUnlockToast(false);
        }, 5200);
      }
    };

    const evaluateMissions = () => {
      const s = stateRef.current;
      let changed = false;

      for (const m of s.missions) {
        if (m.completed) continue;
        let nextProgress = m.progress;
        if (m.id === 'envelopes_15') nextProgress = Math.min(m.target, s.envelopesCaught);
        else if (m.id === 'gifts_8') nextProgress = Math.min(m.target, s.giftsCaught);
        else if (m.id === 'stars_3') nextProgress = Math.min(m.target, s.starsCaught);
        else if (m.id === 'streak_12') nextProgress = Math.min(m.target, s.maxStreak);
        else if (m.id === 'score_250') nextProgress = Math.min(m.target, s.score);
        else if (m.id === 'clean_20s') nextProgress = Math.min(m.target, Math.floor(s.cleanSec));
        else if (m.id === 'survival_lvl3') nextProgress = Math.min(m.target, s.level);

        if (nextProgress !== m.progress) {
          m.progress = nextProgress;
          changed = true;
        }

        if (m.progress >= m.target && !m.completed) {
          m.completed = true;
          changed = true;
          s.score += m.bonus;
          setScore(s.score);
          santaSfx.playMissionComplete();

          setMissionToastBonus(m.bonus);
          if (missionToastTimerRef.current) window.clearTimeout(missionToastTimerRef.current);
          missionToastTimerRef.current = window.setTimeout(() => {
            setMissionToastBonus(null);
          }, 3600);

          const prevStats = missionStatsRef.current;
          const nextStats: MissionPersistence = {
            totalCompleted: prevStats.totalCompleted + 1,
            completedIds: prevStats.completedIds.includes(m.id)
              ? prevStats.completedIds
              : [...prevStats.completedIds, m.id],
          };
          missionStatsRef.current = nextStats;
          setMissionStats(nextStats);
          try {
            window.localStorage.setItem(SLEIGH_MISSIONS_KEY, JSON.stringify(nextStats));
          } catch {
            // Ignorar
          }

          checkGoldenStampUnlock();
        }
      }

      if (changed) {
        setActiveMissions(s.missions.map((m) => ({ ...m })));
      }
    };

    const spawnConcreteItem = (
      kind: ItemKind,
      x: number,
      speedBoost: number
    ) => {
      const s = stateRef.current;
      const radius =
        kind === 'star'
          ? 18
          : kind === 'gift'
            ? 19
            : kind === 'coal'
              ? 18
              : kind.startsWith('pu_')
                ? 17
                : 17;

      const baseVy =
        kind === 'star'
          ? 235
          : kind === 'coal'
            ? 215
            : kind === 'gift'
              ? 195
              : kind === 'cookie'
                ? 185
                : kind.startsWith('pu_')
                  ? 180
                  : 175;

      s.items.push({
        id: s.nextId++,
        kind,
        x,
        y: -26,
        vx: kind === 'coal' ? (Math.random() - 0.5) * 26 : (Math.random() - 0.5) * 34,
        vy: baseVy * speedBoost,
        radius,
        rot: (Math.random() - 0.5) * 0.4,
        vRot: (Math.random() - 0.5) * 1.6,
        trail: [],
      });
    };

    const spawnItem = () => {
      const s = stateRef.current;
      const hasCookieFalling = s.items.some((it) => it.kind === 'cookie');
      const canSpawnCookie =
        s.mode === 'survival' && s.lives < s.maxLives && !hasCookieFalling;
      const hasPowerUpFalling = s.items.some((it) => it.kind.startsWith('pu_'));

      const obstacleChance =
        s.mode === 'survival'
          ? Math.min(0.3, 0.16 + (s.level - 1) * 0.022)
          : Math.min(0.24, 0.16 + s.elapsedSec * 0.0015);

      const starWeight = s.character === 'rodolfo' ? 0.22 : 0.14;
      const roll = Math.random();
      let kind: ItemKind = 'envelope';

      if (canSpawnCookie && roll < 0.065) {
        kind = 'cookie';
      } else if (!hasPowerUpFalling && roll >= 0.065 && roll < 0.13) {
        const puRoll = Math.random();
        kind = puRoll < 0.36 ? 'pu_magnet' : puRoll < 0.68 ? 'pu_slowmo' : 'pu_double';
      } else if (roll > 1 - obstacleChance) {
        kind = 'coal';
      } else if (roll > 1 - obstacleChance - starWeight) {
        kind = 'star';
      } else if (roll < 0.52) {
        kind = 'envelope';
      } else {
        kind = 'gift';
      }

      const speedBoost =
        s.mode === 'survival'
          ? Math.min(2.25, 1 + (s.level - 1) * 0.14)
          : Math.min(1.65, 1 + s.elapsedSec * 0.008);

      const margin = 32;
      const x = margin + Math.random() * Math.max(40, s.width - margin * 2);

      // Aviso anticipado sutil antes de que caiga carbón rápido en niveles altos
      const needsTelegraph =
        kind === 'coal' &&
        ((s.mode === 'survival' && s.level >= 3) ||
          (s.mode === 'timetrial' && s.elapsedSec >= 18));

      if (needsTelegraph) {
        s.warnings.push({ x, timer: 0.44, vy: 215 * speedBoost });
      } else {
        spawnConcreteItem(kind, x, speedBoost);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const w = s.width;
      const h = s.height;
      const sleighY = h - 38;
      let endedThisFrame = false;

      if (s.phase === 'playing') {
        s.elapsedSec += dt;
        s.cleanSec += dt;

        if (s.invulnerableTimer > 0) s.invulnerableTimer = Math.max(0, s.invulnerableTimer - dt);
        if (s.happyTimer > 0) s.happyTimer = Math.max(0, s.happyTimer - dt);
        if (s.magnetTimer > 0) s.magnetTimer = Math.max(0, s.magnetTimer - dt);
        if (s.slowmoTimer > 0) s.slowmoTimer = Math.max(0, s.slowmoTimer - dt);
        if (s.doubleTimer > 0) s.doubleTimer = Math.max(0, s.doubleTimer - dt);
        if (s.timeBonusFlash > 0) s.timeBonusFlash = Math.max(0, s.timeBonusFlash - dt * 1.1);

        if (s.mode === 'timetrial') {
          s.remainingSec = Math.max(0, s.remainingSec - dt);
          if (s.remainingSec <= 0) {
            finishGame();
            endedThisFrame = true;
          }
        } else {
          const computedLevel =
            Math.max(Math.floor(s.elapsedSec / 15), Math.floor(s.score / 120)) + 1;
          if (computedLevel > s.level) {
            s.level = computedLevel;
            setLevel(computedLevel);
            santaSfx.playLevelUp();
            s.popups.push({
              x: w / 2,
              y: h * 0.34,
              text: `${copyRef.current.levelShort} ${computedLevel}!`,
              color: '#FFD54F',
              life: 1.35,
            });
          }
        }

        if (!endedThisFrame) {
          // Velocidad según personaje (Duende +20%)
          const speedMult = s.character === 'duende' ? 1.2 : 1;
          const moveSpeed = 480 * speedMult;
          const followDamp = s.character === 'duende' ? 20 : 16;

          s.prevSleighX = s.sleighX;
          if (s.keys.left) s.sleighX -= moveSpeed * dt;
          if (s.keys.right) s.sleighX += moveSpeed * dt;
          if (s.targetX !== null) {
            const diff = s.targetX - s.sleighX;
            s.sleighX += diff * Math.min(1, dt * followDamp);
          }
          s.sleighX = Math.min(Math.max(46, s.sleighX), w - 46);

          // Inclinación suave (tilt) según dirección/velocidad horizontal
          const vxEst = (s.sleighX - s.prevSleighX) / Math.max(0.001, dt);
          const targetTilt = Math.max(-0.15, Math.min(0.15, vxEst * 0.00032));
          s.sleighTilt += (targetTilt - s.sleighTilt) * Math.min(1, dt * 14);

          // Estela de color propia del personaje (más intensa en Fiebre Navideña)
          trailAcc += dt;
          const feverActive = s.streak >= 10;
          const trailInterval = feverActive ? 0.032 : 0.065;
          if (!s.reducedMotion && trailAcc >= trailInterval) {
            trailAcc = 0;
            const charMeta =
              SLEIGH_CHARACTERS.find((c) => c.id === s.character) ?? SLEIGH_CHARACTERS[0];
            s.particles.push({
              x: s.sleighX - 24,
              y: sleighY + 14 + (Math.random() - 0.5) * 6,
              vx: -25 + (Math.random() - 0.5) * 20,
              vy: (Math.random() - 0.5) * 18,
              life: feverActive ? 0.45 : 0.3,
              maxLife: feverActive ? 0.45 : 0.3,
              color: feverActive ? '#FFD54F' : charMeta.trailColor,
              size: feverActive ? 3.2 : 2.1,
            });
          }

          // Advertencias de carbón rápido
          for (let i = s.warnings.length - 1; i >= 0; i--) {
            const warn = s.warnings[i];
            warn.timer -= dt;
            if (warn.timer <= 0) {
              s.items.push({
                id: s.nextId++,
                kind: 'coal',
                x: warn.x,
                y: -26,
                vx: (Math.random() - 0.5) * 26,
                vy: warn.vy,
                radius: 18,
                rot: (Math.random() - 0.5) * 0.4,
                vRot: (Math.random() - 0.5) * 1.6,
                trail: [],
              });
              s.warnings.splice(i, 1);
            }
          }

          // Aparición de objetos
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            spawnItem();
            const baseInterval =
              s.mode === 'survival'
                ? Math.max(0.26, 0.72 - (s.level - 1) * 0.055)
                : Math.max(0.32, 0.7 - Math.min(0.32, s.elapsedSec * 0.005));
            s.spawnTimer = s.slowmoTimer > 0 ? baseInterval * 1.35 : baseInterval;
          }

          // Física, imán y colisiones
          const catchHalfW = s.character === 'duende' ? 54 : 46;
          const catchTop = sleighY - 26;
          const catchBottom = sleighY + 22;
          const fallMult = s.slowmoTimer > 0 ? 0.52 : 1;

          for (let i = s.items.length - 1; i >= 0; i--) {
            const item = s.items[i];
            item.trail.push({ x: item.x, y: item.y });
            if (item.trail.length > 5) item.trail.shift();

            const isGoodCatchable =
              item.kind === 'envelope' ||
              item.kind === 'gift' ||
              item.kind === 'star' ||
              item.kind === 'cookie';

            // Atracción magnética (Power-Up Imán 6s o mini-imán nasal de Rodolfo)
            item.magnetPulling = false;
            if (isGoodCatchable) {
              const pullRadius =
                s.magnetTimer > 0 ? 250 : s.character === 'rodolfo' ? 140 : 0;
              const pullStrength = s.magnetTimer > 0 ? 440 : 195;
              if (pullRadius > 0) {
                const dx = s.sleighX - item.x;
                const dy = sleighY - 8 - item.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 8 && dist < pullRadius) {
                  item.magnetPulling = true;
                  item.x += (dx / dist) * pullStrength * dt;
                  item.y += (dy / dist) * (pullStrength * 0.45) * dt;
                }
              }
            }

            item.x += item.vx * dt * fallMult;
            item.y += item.vy * dt * fallMult;
            item.rot += item.vRot * dt;

            if (item.x < 22 || item.x > w - 22) {
              item.vx *= -1;
              item.x = Math.min(Math.max(22, item.x), w - 22);
            }

            const coalMargin = item.kind === 'coal' ? 0.28 : 0.52;
            const hitX =
              Math.abs(item.x - s.sleighX) < catchHalfW + item.radius * coalMargin;
            const hitY =
              item.y + item.radius * 0.55 >= catchTop &&
              item.y - item.radius * 0.5 <= catchBottom;

            if (hitX && hitY) {
              if (item.kind === 'coal') {
                // Escudo Ártico de Bimbo bloquea el primer impacto sin perder vida ni combo
                if (s.shieldActive) {
                  s.shieldActive = false;
                  s.invulnerableTimer = 1.1;
                  s.cleanSec = 0;
                  setShieldActive(false);
                  santaSfx.playShieldBlock();
                  emitParticles(s.sleighX, sleighY - 8, '#BAE6FD', 18);
                  s.popups.push({
                    x: s.sleighX,
                    y: sleighY - 36,
                    text: copyRef.current.shieldBroken,
                    color: '#BAE6FD',
                    life: 1.2,
                  });
                  s.items.splice(i, 1);
                  continue;
                }

                s.cleanSec = 0;

                if (s.mode === 'survival') {
                  if (s.invulnerableTimer > 0) {
                    s.items.splice(i, 1);
                    continue;
                  }
                  s.lives = Math.max(0, s.lives - 1);
                  s.invulnerableTimer = 1.2;
                  s.streak = 0;
                  s.multiplier = 1;
                  s.shakeTime = s.reducedMotion ? 0 : 0.25;
                  santaSfx.playHitObstacle();
                  emitParticles(item.x, sleighY - 8, '#FCA5A5', 12);
                  s.popups.push({
                    x: item.x,
                    y: sleighY - 26,
                    text: '-1 ♥',
                    color: '#FCA5A5',
                    life: 0.95,
                  });
                  setLives(s.lives);
                  setStreakCount(0);
                  setComboMultiplier(1);
                  s.items.splice(i, 1);

                  if (s.lives <= 0) {
                    finishGame();
                    endedThisFrame = true;
                    break;
                  }
                  continue;
                } else {
                  s.score = Math.max(0, s.score - 15);
                  s.streak = 0;
                  s.multiplier = 1;
                  s.shakeTime = s.reducedMotion ? 0 : 0.24;
                  santaSfx.playHitObstacle();
                  emitParticles(item.x, sleighY - 8, '#CBD5E1', 10);
                  s.popups.push({
                    x: item.x,
                    y: sleighY - 26,
                    text: '-15',
                    color: '#FCA5A5',
                    life: 0.85,
                  });
                }
              } else if (item.kind === 'cookie') {
                s.lives = Math.min(s.maxLives, s.lives + 1);
                s.score += 15;
                s.happyTimer = 0.45;
                santaSfx.playCatchGood();
                emitParticles(item.x, sleighY - 10, '#FB7185', 14);
                s.popups.push({
                  x: item.x,
                  y: sleighY - 28,
                  text: '+1 ♥',
                  color: '#FDA4AF',
                  life: 1.0,
                });
                setLives(s.lives);
              } else if (item.kind.startsWith('pu_')) {
                s.happyTimer = 0.5;
                santaSfx.playPowerUp();
                if (item.kind === 'pu_magnet') {
                  s.magnetTimer = 6.0;
                  emitParticles(item.x, sleighY - 10, '#38BDF8', 16);
                  s.popups.push({
                    x: item.x,
                    y: sleighY - 32,
                    text: copyRef.current.powerUpLabels.magnet,
                    color: '#7DD3FC',
                    life: 1.0,
                  });
                } else if (item.kind === 'pu_slowmo') {
                  s.slowmoTimer = 5.0;
                  emitParticles(item.x, sleighY - 10, '#BAE6FD', 16);
                  s.popups.push({
                    x: item.x,
                    y: sleighY - 32,
                    text: copyRef.current.powerUpLabels.slowmo,
                    color: '#BAE6FD',
                    life: 1.0,
                  });
                } else {
                  s.doubleTimer = 7.0;
                  emitParticles(item.x, sleighY - 10, '#FFD54F', 16);
                  s.popups.push({
                    x: item.x,
                    y: sleighY - 32,
                    text: copyRef.current.powerUpLabels.double,
                    color: '#FFD54F',
                    life: 1.0,
                  });
                }
              } else {
                s.streak += 1;
                if (s.streak > s.maxStreak) {
                  s.maxStreak = s.streak;
                  setMaxStreak(s.maxStreak);
                }
                s.multiplier = s.streak >= 10 ? 3 : s.streak >= 5 ? 2 : 1;
                s.happyTimer = 0.35;

                if (item.kind === 'envelope') s.envelopesCaught += 1;
                if (item.kind === 'gift') s.giftsCaught += 1;
                if (item.kind === 'star') s.starsCaught += 1;

                let basePts =
                  item.kind === 'star' ? 50 : item.kind === 'gift' ? 25 : 10;

                // Habilidad de Santa: +15% en Sobres y Regalos
                if (
                  s.character === 'santa' &&
                  (item.kind === 'envelope' || item.kind === 'gift')
                ) {
                  basePts = Math.round(basePts * 1.15);
                }

                const doubleMult = s.doubleTimer > 0 ? 2 : 1;
                const gained = basePts * s.multiplier * doubleMult;
                s.score += gained;

                if (item.kind === 'star') {
                  santaSfx.playCatchStar();
                  emitParticles(item.x, sleighY - 10, '#FFD54F', 16);
                  if (s.mode === 'timetrial') {
                    s.remainingSec += 5;
                    s.maxTimeSeen = Math.max(s.maxTimeSeen, s.remainingSec);
                    s.timeBonusFlash = 1.0;
                    s.timeBonusLabel = '+5s';
                    setTimeLeft(Math.ceil(s.remainingSec));
                    setTimePct(
                      Math.min(
                        100,
                        (s.remainingSec / Math.max(TIMETRIAL_INITIAL_SEC, s.maxTimeSeen)) *
                          100
                      )
                    );
                    setTimeBonusFlash('+5s');
                    if (bonusFlashTimerRef.current)
                      window.clearTimeout(bonusFlashTimerRef.current);
                    bonusFlashTimerRef.current = window.setTimeout(
                      () => setTimeBonusFlash(null),
                      950
                    );
                    s.popups.push({
                      x: s.sleighX,
                      y: sleighY - 52,
                      text: '+5s',
                      color: '#FFF3C4',
                      life: 1.05,
                    });
                  }
                } else {
                  santaSfx.playCatchGood();
                  emitParticles(
                    item.x,
                    sleighY - 10,
                    item.kind === 'gift' ? '#E03A2F' : '#FFF3C4',
                    10
                  );
                }

                if (s.mode === 'timetrial' && s.streak > 0 && s.streak % 10 === 0) {
                  s.remainingSec += 3;
                  s.maxTimeSeen = Math.max(s.maxTimeSeen, s.remainingSec);
                  s.timeBonusFlash = 1.0;
                  s.timeBonusLabel = '+3s';
                  setTimeLeft(Math.ceil(s.remainingSec));
                  setTimePct(
                    Math.min(
                      100,
                      (s.remainingSec / Math.max(TIMETRIAL_INITIAL_SEC, s.maxTimeSeen)) *
                        100
                    )
                  );
                  setTimeBonusFlash('+3s');
                  if (bonusFlashTimerRef.current)
                    window.clearTimeout(bonusFlashTimerRef.current);
                  bonusFlashTimerRef.current = window.setTimeout(
                    () => setTimeBonusFlash(null),
                    950
                  );
                  s.popups.push({
                    x: s.sleighX,
                    y: sleighY - 72,
                    text: copyRef.current.streakBonus,
                    color: '#86EFAC',
                    life: 1.15,
                  });
                }

                const totalMult = s.multiplier * doubleMult;
                s.popups.push({
                  x: item.x,
                  y: sleighY - 28,
                  text: totalMult > 1 ? `+${gained} x${totalMult}` : `+${gained}`,
                  color: item.kind === 'star' ? '#FFD54F' : '#FFFDF7',
                  life: 0.9,
                });
              }

              checkGoldenStampUnlock();
              s.items.splice(i, 1);
              setScore(s.score);
              setStreakCount(s.streak);
              setComboMultiplier(s.multiplier);
              continue;
            }

            if (item.y > h + 30) {
              s.items.splice(i, 1);
            }
          }

          if (!endedThisFrame) {
            for (let i = s.particles.length - 1; i >= 0; i--) {
              const p = s.particles[i];
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.vy += 180 * dt;
              p.life -= dt;
              if (p.life <= 0) s.particles.splice(i, 1);
            }

            for (let i = s.popups.length - 1; i >= 0; i--) {
              const pop = s.popups[i];
              pop.y -= 36 * dt;
              pop.life -= dt;
              if (pop.life <= 0) s.popups.splice(i, 1);
            }

            if (s.shakeTime > 0) {
              s.shakeTime = Math.max(0, s.shakeTime - dt);
            }

            hudSyncAcc += dt;
            if (hudSyncAcc >= 0.06) {
              hudSyncAcc = 0;
              setElapsedSec(s.elapsedSec);
              evaluateMissions();
              if (s.mode === 'timetrial') {
                setTimeLeft(Math.ceil(s.remainingSec));
                setTimePct(
                  Math.max(
                    0,
                    Math.min(
                      100,
                      (s.remainingSec / Math.max(TIMETRIAL_INITIAL_SEC, s.maxTimeSeen)) *
                        100
                    )
                  )
                );
              }
            }
          }
        }
      }

      // Renderizado 60 FPS
      ctx.save();
      if (s.shakeTime > 0 && !s.reducedMotion) {
        const mag = s.shakeTime * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      const parallaxNorm = (s.sleighX - w / 2) / Math.max(1, w / 2);
      const feverActive = s.phase === 'playing' && s.streak >= 10;

      drawParallaxArcticSky(
        ctx,
        now * 0.001,
        w,
        h,
        parallaxNorm,
        feverActive,
        s.slowmoTimer > 0
      );

      drawMagnetTethers(
        ctx,
        s.sleighX,
        sleighY,
        s.items,
        s.magnetTimer > 0 ? 'rgba(125, 211, 252, 0.55)' : 'rgba(255, 138, 128, 0.45)'
      );

      for (const item of s.items) {
        drawFallingItem(ctx, item);
      }

      drawCoalTelegraphs(ctx, s.warnings, now * 0.001);

      drawCharacterSleigh(ctx, {
        characterId: s.character,
        x: s.sleighX,
        y: sleighY,
        tilt: s.sleighTilt,
        invulnerableTimer: s.invulnerableTimer,
        shieldActive: s.shieldActive,
        doubleActive: s.doubleTimer > 0,
        happyTimer: s.happyTimer,
        nowSec: now * 0.001,
      });

      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const pop of s.popups) {
        ctx.globalAlpha = Math.min(1, pop.life * 1.6);
        ctx.fillStyle = pop.color;
        ctx.font = '800 16px "Fredoka", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      drawCanvasHudOverlay(ctx, {
        mode: s.mode,
        phase: s.phase,
        remainingSec: s.remainingSec,
        maxTimeSeen: s.maxTimeSeen,
        timeBonusFlash: s.timeBonusFlash,
        timeBonusLabel: s.timeBonusLabel,
        magnetTimer: s.magnetTimer,
        slowmoTimer: s.slowmoTimer,
        doubleTimer: s.doubleTimer,
        powerUpLabels: copyRef.current.powerUpLabels,
        feverLabel: copyRef.current.feverLabel,
        feverActive,
        reducedMotion: s.reducedMotion,
        now,
        w,
      });

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('orientationchange', onOrientationResize);
      window.removeEventListener('resize', onOrientationResize);
    };
  }, [finishGame, triggerConfetti]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current.phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    stateRef.current.targetX = e.clientX - rect.left;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current.phase !== 'playing') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignorar si no soporta captura
    }
    const rect = e.currentTarget.getBoundingClientRect();
    stateRef.current.targetX = e.clientX - rect.left;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignorar
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    handlePointerUp(e);
    if (e.pointerType === 'touch') {
      stateRef.current.targetX = null;
    }
  };

  const activeBest = Math.max(
    highScores[mode],
    phase === 'playing' || phase === 'paused' ? score : 0
  );
  const formattedTimeLeft = `${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(
    timeLeft % 60
  ).padStart(2, '0')}`;
  const isTimeUrgent = mode === 'timetrial' && phase === 'playing' && timeLeft <= 8;
  const rankInfo = getPostalRank(missionStats.totalCompleted);

  const renderModeCapsule = (disabled = false) => (
    <div
      role="group"
      aria-label={t.modeLabel}
      className="grid grid-cols-2 gap-1 rounded-full border border-[#E8DCC6] bg-[#F6ECDA]/90 p-1"
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => handleSelectMode('survival')}
        className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
          mode === 'survival'
            ? 'bg-gradient-to-b from-[#E03A2F] to-[#C62828] text-white shadow-sm'
            : 'text-[#6D544E] hover:text-[#2D1B18]'
        } disabled:opacity-60`}
      >
        <Heart className="h-3.5 w-3.5 shrink-0" />
        <span className="whitespace-nowrap">{t.modes.survival}</span>
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => handleSelectMode('timetrial')}
        className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
          mode === 'timetrial'
            ? 'bg-gradient-to-b from-[#2A8CE2] to-[#1D6AB8] text-white shadow-sm'
            : 'text-[#6D544E] hover:text-[#2D1B18]'
        } disabled:opacity-60`}
      >
        <Timer className="h-3.5 w-3.5 shrink-0" />
        <span className="whitespace-nowrap">{t.modes.timetrial}</span>
      </button>
    </div>
  );

  const renderCharacterSelector = (compact = false) => (
    <div className="space-y-1.5 sm:space-y-2">
      <p className="text-[11px] font-bold tracking-wider text-[#6D544E] uppercase">
        {t.characterLabel}
      </p>
      <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
        {SLEIGH_CHARACTERS.map((ch) => {
          const copy = t.characters[ch.id];
          const selected = character === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => handleSelectCharacter(ch.id)}
              className={`flex min-h-[46px] items-center gap-1.5 rounded-2xl border p-1.5 text-left transition sm:gap-2 sm:p-2 ${
                selected
                  ? 'border-[#D99B26] bg-[#FFF8E1] ring-2 ring-[#F5B731] shadow-sm'
                  : 'border-[#E8DCC6] bg-white hover:bg-[#F6ECDA]/60'
              }`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E8DCC6] sm:h-9 sm:w-9"
                style={{ backgroundColor: ch.badgeBg }}
              >
                <CharacterPortrait id={ch.id} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-extrabold text-[#2D1B18] sm:text-xs">
                  {copy.name}
                </span>
                {!compact && (
                  <span className="block text-[9.5px] leading-tight font-semibold text-[#6D544E] sm:text-[10px]">
                    {copy.ability}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-start gap-4 px-3 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-12">
      {/* Encabezado compacto en móvil para mostrar el juego de inmediato */}
      <div className="space-y-2 lg:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/95 px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#E03A2F] uppercase shadow">
            <Gamepad2 className="h-3.5 w-3.5 text-[#D99B26]" />
            {t.eyebrow}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5B731]/70 bg-[#FFF8E1]/95 px-3 py-1 text-[11px] font-extrabold text-[#92400E] shadow">
            <Medal className="h-3.5 w-3.5 text-[#D99B26]" />
            {t.ranks[rankInfo.key]}
          </span>
        </div>
        <h1 className="font-display text-2xl font-bold text-white drop-shadow sm:text-3xl">
          {t.title}
        </h1>
        <p className="text-xs leading-relaxed text-white/95">{t.subtitle}</p>
      </div>

      {/* Columna izquierda desktop / inferior móvil: HUD, misiones activas, rango postal y recompensa */}
      <div className="order-2 flex flex-col space-y-4 lg:order-1 lg:col-span-4">
        <div className="hidden space-y-2.5 lg:block">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/90 px-3.5 py-1 text-xs font-extrabold tracking-wider text-[#E03A2F] uppercase shadow backdrop-blur-md">
              <Gamepad2 className="h-3.5 w-3.5 text-[#D99B26]" />
              {t.eyebrow}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5B731]/70 bg-[#FFF8E1]/95 px-3 py-1 text-[11px] font-extrabold text-[#92400E] shadow">
              <Medal className="h-3.5 w-3.5 text-[#D99B26]" />
              {t.ranks[rankInfo.key]}
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white drop-shadow sm:text-4xl">
            {t.title}
          </h1>
          <p className="text-xs leading-relaxed text-white/95 sm:text-sm">
            {t.subtitle}
          </p>
        </div>

        {/* Panel de marcador + HUD */}
        <div className="space-y-3 rounded-[28px] border border-white/60 bg-[#FFFDF7]/96 p-4 shadow-2xl md:backdrop-blur-md sm:p-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                {t.modeLabel}
              </span>
              {(phase === 'playing' || phase === 'paused') && (
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E8DCC6] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#2D1B18] shadow-2xs transition hover:bg-[#FFF8E1]"
                >
                  {phase === 'paused' ? (
                    <>
                      <Play className="h-3 w-3 text-[#1E7F4B]" />
                      <span>{t.resumeBtn}</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3 text-[#E03A2F]" />
                      <span>{t.pauseBtn}</span>
                    </>
                  )}
                </button>
              )}
            </div>
            {renderModeCapsule(phase === 'playing' || phase === 'paused')}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-[#E8DCC6] bg-white p-2.5 text-center shadow-2xs">
              <p className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                {t.scoreLabel}
              </p>
              <p className="font-display font-mono text-2xl font-bold text-[#E03A2F]">
                {score}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8DCC6] bg-white p-2.5 text-center shadow-2xs">
              <p className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                {t.bestLabel}
              </p>
              <p className="font-display font-mono text-2xl font-bold text-[#D99B26]">
                {activeBest}
              </p>
            </div>
          </div>

          {/* Indicador específico de Supervivencia vs Contrarreloj */}
          {mode === 'survival' ? (
            <div className="space-y-2 rounded-2xl border border-[#E8DCC6] bg-white px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#6D544E] uppercase">
                    {t.livesLabel}:
                  </span>
                  <div className="flex items-center gap-1" aria-label={`${lives}/${maxLives}`}>
                    {Array.from({ length: maxLives }, (_, idx) => {
                      const alive = idx < lives;
                      return (
                        <Heart
                          key={idx}
                          className={`h-4 w-4 transition ${
                            alive
                              ? 'fill-[#E03A2F] text-[#E03A2F]'
                              : 'fill-[#E8DCC6]/40 text-[#CBB89D]'
                          }`}
                        />
                      );
                    })}
                  </div>
                  {shieldActive && (
                    <span
                      title={t.shieldActive}
                      className="inline-flex items-center gap-0.5 rounded-full bg-[#E1F5FE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0284C7]"
                    >
                      <Shield className="h-3 w-3" />
                    </span>
                  )}
                </div>

                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3D6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                  <Zap className="h-3 w-3 text-[#D99B26]" />
                  {t.levelShort} {level}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs font-bold text-[#2D1B18]">
                <span className="inline-flex items-center gap-1 text-[#6D544E]">
                  <Clock className="h-3.5 w-3.5 text-[#2A8CE2]" />
                  {formatElapsed(elapsedSec)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    comboMultiplier > 1
                      ? 'bg-[#F5B731] text-[#2D1B18]'
                      : 'bg-[#F6ECDA] text-[#6D544E]'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {t.comboLabel} x{comboMultiplier}
                  {streakCount > 0 ? ` (${streakCount})` : ''}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2 rounded-2xl border border-[#E8DCC6] bg-white px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition ${
                    timeBonusFlash
                      ? 'border-[#1E7F4B] bg-[#E4F5E8] text-[#1E7F4B] shadow-[0_0_12px_rgba(30,127,75,0.25)]'
                      : isTimeUrgent
                        ? 'animate-pulse border-[#E03A2F] bg-[#FFEBEE] text-[#C62828]'
                        : 'border-[#E8DCC6] bg-[#FFFBF2] text-[#2D1B18]'
                  }`}
                >
                  <Timer
                    className={`h-3.5 w-3.5 ${
                      timeBonusFlash
                        ? 'text-[#1E7F4B]'
                        : isTimeUrgent
                          ? 'text-[#E03A2F]'
                          : 'text-[#2A8CE2]'
                    }`}
                  />
                  <span className="font-mono text-sm font-extrabold">
                    {formattedTimeLeft}
                  </span>
                  {timeBonusFlash && (
                    <span className="rounded-full bg-[#F5B731] px-1.5 py-0.5 text-[10px] font-extrabold text-[#2D1B18]">
                      {timeBonusFlash}
                    </span>
                  )}
                </span>
                {shieldActive && (
                  <span
                    title={t.shieldActive}
                    className="inline-flex items-center gap-1 rounded-full bg-[#E1F5FE] px-2 py-0.5 text-[10px] font-extrabold text-[#0284C7]"
                  >
                    <Shield className="h-3 w-3" />
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    comboMultiplier > 1
                      ? 'bg-[#F5B731] text-[#2D1B18]'
                      : 'bg-[#F6ECDA] text-[#6D544E]'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {t.comboLabel} x{comboMultiplier}
                  {streakCount > 0 ? ` (${streakCount})` : ''}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E8DCC6]">
                <div
                  className={`h-full rounded-full transition-[width] duration-100 ${
                    timeBonusFlash
                      ? 'bg-gradient-to-r from-[#1E7F4B] to-[#F5B731]'
                      : isTimeUrgent
                        ? 'bg-[#E03A2F]'
                        : 'bg-gradient-to-r from-[#2A8CE2] via-[#F5B731] to-[#1E7F4B]'
                  }`}
                  style={{ width: `${timePct}%` }}
                />
              </div>
            </div>
          )}

          {/* Misiones en vivo (3 objetivos activos) */}
          <div className="space-y-2 rounded-2xl border border-[#E8DCC6] bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#2D1B18] uppercase">
                <Target className="h-3.5 w-3.5 text-[#E03A2F]" />
                {t.missionsTitle}
              </span>
              <span className="font-mono text-[10px] font-bold text-[#6D544E]">
                {missionStats.totalCompleted} {t.missionsDoneCount}
              </span>
            </div>

            <div className="space-y-1.5">
              {activeMissions.map((m) => {
                const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border px-2.5 py-1.5 ${
                      m.completed
                        ? 'border-[#1E7F4B]/40 bg-[#E4F5E8]/70'
                        : 'border-[#E8DCC6]/80 bg-[#FFFDF7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="flex items-center gap-1.5 truncate text-[#2D1B18]">
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            m.completed ? 'text-[#1E7F4B]' : 'text-[#D7C4A3]'
                          }`}
                        />
                        <span className="truncate">{t.missionNames[m.id]}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-[#92400E]">
                        {m.completed ? `+${m.bonus}` : `${m.progress}/${m.target}`}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E8DCC6]/70">
                      <div
                        className={`h-full rounded-full transition-[width] duration-150 ${
                          m.completed ? 'bg-[#1E7F4B]' : 'bg-[#F5B731]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recompensa postal Trineo de Oro */}
          <div
            className={`flex items-center gap-3 rounded-2xl border p-3 ${
              goldenStampUnlocked
                ? 'border-[#D99B26] bg-[#FFF8E1]'
                : 'border-[#E8DCC6] bg-white'
            }`}
          >
            <div className="shrink-0">
              <StampIllustration id="trineo-oro" size="sm" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-[#2D1B18]">
                {goldenStampUnlocked ? t.unlockedBadge : t.goalLabel}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#6D544E]">
                {t.controlsHint}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Columna derecha desktop / principal móvil: Canvas arcade 60fps */}
      <div className="order-1 space-y-2.5 lg:order-2 lg:col-span-8">
        {/* Mini-HUD móvil visible durante la partida para no perder de vista marcador y vidas/tiempo */}
        {(phase === 'playing' || phase === 'paused') && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/60 bg-[#FFFDF7]/96 px-3 py-2 text-xs font-bold shadow-lg lg:hidden">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-sm font-extrabold text-[#E03A2F]">
                {score} pts
              </span>
              {mode === 'survival' ? (
                <span className="flex items-center gap-0.5" aria-label={`${lives}/${maxLives}`}>
                  {Array.from({ length: maxLives }, (_, idx) => (
                    <Heart
                      key={idx}
                      className={`h-3.5 w-3.5 ${
                        idx < lives
                          ? 'fill-[#E03A2F] text-[#E03A2F]'
                          : 'fill-[#E8DCC6]/40 text-[#CBB89D]'
                      }`}
                    />
                  ))}
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-xs font-extrabold ${
                    isTimeUrgent
                      ? 'bg-[#FFEBEE] text-[#C62828]'
                      : 'bg-[#E1F5FE] text-[#1D6AB8]'
                  }`}
                >
                  <Timer className="h-3 w-3" />
                  {formattedTimeLeft}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {comboMultiplier > 1 && (
                <span className="rounded-full bg-[#F5B731] px-2 py-0.5 text-[10px] font-extrabold text-[#2D1B18]">
                  x{comboMultiplier}
                </span>
              )}
              <span className="rounded-full bg-[#FFF3D6] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                {mode === 'survival' ? `${t.levelShort} ${level}` : t.modes.timetrial}
              </span>
            </div>
          </div>
        )}

        <div
          ref={containerRef}
          style={{ touchAction: phase === 'playing' ? 'none' : 'pan-y' }}
          className={`relative h-[510px] w-full select-none overflow-hidden rounded-[28px] border-4 border-white/90 bg-[#061736] shadow-2xl sm:h-[555px] sm:rounded-[32px] lg:h-[630px] ${
            phase === 'playing' ? 'overscroll-none touch-none' : ''
          }`}
        >
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            style={{ touchAction: phase === 'playing' ? 'none' : 'pan-y' }}
            className={
              phase === 'playing'
                ? 'block h-full w-full cursor-crosshair select-none touch-none'
                : 'block h-full w-full cursor-crosshair touch-pan-y'
            }
          />

          {/* Botón discreto de Pausa */}
          {(phase === 'playing' || phase === 'paused') && (
            <button
              type="button"
              onClick={togglePause}
              aria-label={phase === 'paused' ? t.resumeBtn : t.pauseBtn}
              className="absolute top-3 right-3 z-20 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/60 bg-white/95 px-3 py-1 text-xs font-extrabold text-[#2D1B18] shadow-md transition hover:bg-white md:backdrop-blur-md"
            >
              {phase === 'paused' ? (
                <>
                  <Play className="h-3.5 w-3.5 text-[#1E7F4B]" />
                  <span>{t.resumeBtn}</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#E03A2F]" />
                  <span>{t.pauseBtn}</span>
                </>
              )}
            </button>
          )}

          {/* Toasts no intrusivos: Desbloqueo Trineo de Oro y Misión cumplida */}
          {phase === 'playing' && (showUnlockToast || missionToastBonus !== null) && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute inset-x-4 top-14 z-20 flex flex-col items-center gap-1.5"
            >
              {showUnlockToast && (
                <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#F5B731] bg-[#FFF8E1]/95 px-4 py-1.5 text-xs font-extrabold text-[#92400E] shadow-xl backdrop-blur-md">
                  <Award className="h-4 w-4 shrink-0 text-[#D99B26]" />
                  <span>{t.unlockToast}</span>
                </div>
              )}
              {missionToastBonus !== null && (
                <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#1E7F4B] bg-[#E4F5E8]/95 px-4 py-1.5 text-xs font-extrabold text-[#1E7F4B] shadow-xl backdrop-blur-md">
                  <Target className="h-4 w-4 shrink-0" />
                  <span>
                    {t.missionToast.replace('{bonus}', String(missionToastBonus))}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Overlay de inicio con selector de 4 personajes y 2 modos */}
          {phase === 'ready' && (
            <div className="santa-scroll absolute inset-0 flex justify-center overflow-y-auto bg-[#061736]/80 p-3 text-center sm:p-4 md:backdrop-blur-[3px]">
              <div className="my-auto w-full max-w-lg rounded-[24px] border border-white/60 bg-[#FFFBF2]/98 p-3.5 shadow-2xl sm:rounded-[28px] sm:p-6">
                <h2 className="font-display text-xl font-bold text-[#2D1B18] sm:text-2xl">
                  {t.startTitle}
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-[#6D544E] sm:text-xs">
                  {t.startDesc}
                </p>

                <div className="mt-3 text-left sm:mt-3.5">{renderCharacterSelector(false)}</div>

                <div className="mt-3 space-y-1.5 sm:mt-3.5">
                  {renderModeCapsule(false)}
                  <p className="text-[11px] font-semibold text-[#6D544E]">
                    {mode === 'survival'
                      ? t.modes.survivalDesc
                      : t.modes.timetrialDesc}
                  </p>
                </div>

                <div className="mt-2.5 flex flex-wrap justify-center gap-1.5 text-[10px] font-bold text-[#6D544E] sm:mt-3">
                  <span className="rounded-full border border-[#E8DCC6] bg-white px-2.5 py-0.5">
                    {t.powerUps.magnetFull}
                  </span>
                  <span className="rounded-full border border-[#E8DCC6] bg-white px-2.5 py-0.5">
                    {t.powerUps.slowmoFull}
                  </span>
                  <span className="rounded-full border border-[#E8DCC6] bg-white px-2.5 py-0.5">
                    {t.powerUps.doubleFull}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => startGame(mode, character)}
                  className="btn-santa-3d mt-3.5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border-2 border-[#F5B731] px-6 py-2.5 text-sm font-extrabold text-white sm:mt-4 sm:min-h-[48px]"
                >
                  <Play className="h-4 w-4 fill-white" />
                  <span>
                    {mode === 'survival' ? t.startBtnSurvival : t.startBtnTimeTrial}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Overlay de Pausa */}
          {phase === 'paused' && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#061736]/80 p-4 text-center md:backdrop-blur-[4px]">
              <div className="w-full max-w-sm rounded-[28px] border border-white/60 bg-[#FFFBF2] p-6 shadow-2xl">
                <h2 className="font-display text-2xl font-bold text-[#2D1B18]">
                  {t.pausedTitle}
                </h2>
                <p className="mt-1.5 text-xs text-[#6D544E] sm:text-sm">
                  {t.pausedDesc}
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={togglePause}
                    className="btn-santa-3d inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border-2 border-[#F5B731] px-6 py-2 text-sm font-extrabold text-white"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>{t.resumeBtn}</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => startGame(mode, character)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#E8DCC6] bg-white px-3 py-1.5 text-xs font-bold text-[#2D1B18] hover:bg-[#F6ECDA]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t.restartBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchToReady()}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#E8DCC6] bg-white px-3 py-1.5 text-xs font-bold text-[#2D1B18] hover:bg-[#F6ECDA]"
                    >
                      <span>{t.switchModeBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Overlay de fin de partida con cambio de personaje/modo y resumen */}
          {phase === 'ended' && (
            <div className="santa-scroll absolute inset-0 flex justify-center overflow-y-auto bg-[#061736]/82 p-3 text-center sm:p-4 md:backdrop-blur-[4px]">
              <div className="my-auto w-full max-w-lg rounded-[24px] border border-[#D99B26]/60 bg-[#FFFBF2] p-3.5 shadow-2xl sm:rounded-[28px] sm:p-6">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F5B731] to-[#D99B26] text-[#2D1B18] shadow-lg">
                  {goldenStampUnlocked ? (
                    <Award className="h-6 w-6" />
                  ) : (
                    <Trophy className="h-6 w-6" />
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                  <span className="rounded-full border border-[#E8DCC6] bg-white px-3 py-0.5 text-[10px] font-extrabold tracking-wider text-[#6D544E] uppercase">
                    {t.characters[character].name} ·{' '}
                    {mode === 'survival' ? t.modes.survival : t.modes.timetrial}
                  </span>
                  {isNewRecord && (
                    <span className="rounded-full bg-[#E03A2F] px-3 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
                      {t.newRecordBadge}
                    </span>
                  )}
                </div>

                <h2 className="font-display mt-1.5 text-2xl font-bold text-[#2D1B18]">
                  {t.finishTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#6D544E]">
                  {mode === 'survival' ? t.finishSurvivalSub : t.finishTimeTrialSub}
                </p>

                <div className="mt-3.5 grid grid-cols-3 gap-2">
                  <div className="rounded-2xl border border-[#E8DCC6] bg-white p-2.5">
                    <p className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                      {t.scoreLabel}
                    </p>
                    <p className="font-display font-mono text-xl font-bold text-[#E03A2F]">
                      {score}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E8DCC6] bg-white p-2.5">
                    <p className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                      {t.maxStreakLabel}
                    </p>
                    <p className="font-display font-mono text-xl font-bold text-[#1E7F4B]">
                      {maxStreak}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E8DCC6] bg-white p-2.5">
                    <p className="text-[10px] font-bold tracking-wider text-[#6D544E] uppercase">
                      {mode === 'survival' ? t.levelLabel : t.survivedLabel}
                    </p>
                    <p className="font-display font-mono text-xl font-bold text-[#2A8CE2]">
                      {mode === 'survival'
                        ? `${t.levelShort} ${level}`
                        : formatElapsed(elapsedSec)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 text-left">{renderCharacterSelector(true)}</div>

                {goldenStampUnlocked && (
                  <div className="mt-3 flex items-center gap-3 rounded-2xl border-2 border-[#F5B731] bg-gradient-to-r from-[#FFF8E1] to-[#FFFDF7] p-2.5 text-left shadow-xs">
                    <div className="shrink-0">
                      <StampIllustration id="trineo-oro" size="sm" />
                    </div>
                    <p className="text-[11px] leading-snug font-semibold text-[#6D544E]">
                      {t.unlockDesc}
                    </p>
                  </div>
                )}

                <div className="mt-3.5 flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => startGame(mode, character)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#E8DCC6] bg-white px-4 py-2 text-xs font-extrabold text-[#2D1B18] shadow-xs transition hover:bg-[#F6ECDA] sm:text-sm"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t.playAgainBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchToReady()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#E8DCC6] bg-white px-4 py-2 text-xs font-extrabold text-[#2D1B18] shadow-xs transition hover:bg-[#F6ECDA] sm:text-sm"
                    >
                      <Star className="h-3.5 w-3.5 text-[#D99B26]" />
                      <span>{t.switchModeBtn}</span>
                    </button>
                  </div>

                  {goldenStampUnlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        santaSfx.playTabClick();
                        onUseGoldenStamp();
                      }}
                      className="btn-santa-3d inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border-2 border-[#F5B731] px-6 py-2 text-sm font-extrabold text-white"
                    >
                      <Sparkles className="h-4 w-4 text-[#FFF3C4]" />
                      <span>{t.useStampBtn}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

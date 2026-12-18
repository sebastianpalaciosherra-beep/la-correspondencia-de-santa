export const LEGACY_SLEIGH_HIGHSCORE_KEY = 'correoSanta:sleighHighScore';
export const SLEIGH_HIGHSCORE_SURVIVAL_KEY = 'correoSanta:sleighHighScore:survival';
export const SLEIGH_HIGHSCORE_TIMETRIAL_KEY = 'correoSanta:sleighHighScore:timetrial';
export const GOLDEN_STAMP_STORAGE_KEY = 'correoSanta:unlockedGoldenStamp';
export const SLEIGH_CHARACTER_KEY = 'correoSanta:sleighCharacter';
export const SLEIGH_MISSIONS_KEY = 'correoSanta:sleighMissions:v1';

export const TIMETRIAL_INITIAL_SEC = 35;
export const UNLOCK_THRESHOLD = 150;
export const BASE_MAX_LIVES = 3;

export type GameMode = 'survival' | 'timetrial';
export type GamePhase = 'ready' | 'playing' | 'paused' | 'ended';
export type SleighCharacterId = 'santa' | 'duende' | 'rodolfo' | 'oso';
export type PowerUpKind = 'magnet' | 'slowmo' | 'double';
export type ItemKind =
  | 'envelope'
  | 'gift'
  | 'star'
  | 'coal'
  | 'cookie'
  | 'pu_magnet'
  | 'pu_slowmo'
  | 'pu_double';

export type MissionId =
  | 'envelopes_15'
  | 'streak_12'
  | 'stars_3'
  | 'score_250'
  | 'clean_20s'
  | 'gifts_8'
  | 'survival_lvl3';

export interface ActiveMission {
  id: MissionId;
  target: number;
  progress: number;
  bonus: number;
  completed: boolean;
}

export interface MissionPersistence {
  totalCompleted: number;
  completedIds: MissionId[];
}

export interface FallingItem {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rot: number;
  vRot: number;
  trail: Array<{ x: number; y: number }>;
  magnetPulling?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface CoalWarning {
  x: number;
  timer: number;
  vy: number;
}

export interface SleighCharMeta {
  id: SleighCharacterId;
  accent: string;
  trailColor: string;
  badgeBg: string;
}

export const SLEIGH_CHARACTERS: SleighCharMeta[] = [
  {
    id: 'santa',
    accent: '#E03A2F',
    trailColor: 'rgba(255, 213, 79, 0.72)',
    badgeBg: '#FFE8E6',
  },
  {
    id: 'duende',
    accent: '#1E7F4B',
    trailColor: 'rgba(110, 231, 183, 0.72)',
    badgeBg: '#E4F5E8',
  },
  {
    id: 'rodolfo',
    accent: '#D99B26',
    trailColor: 'rgba(253, 186, 116, 0.75)',
    badgeBg: '#FFF3D6',
  },
  {
    id: 'oso',
    accent: '#2A8CE2',
    trailColor: 'rgba(125, 211, 252, 0.75)',
    badgeBg: '#E1F5FE',
  },
];

interface MissionTemplate {
  id: MissionId;
  target: number;
  bonus: number;
  survivalOnly?: boolean;
}

const MISSION_POOL: MissionTemplate[] = [
  { id: 'envelopes_15', target: 15, bonus: 40 },
  { id: 'streak_12', target: 12, bonus: 50 },
  { id: 'stars_3', target: 3, bonus: 45 },
  { id: 'score_250', target: 250, bonus: 60 },
  { id: 'clean_20s', target: 20, bonus: 40 },
  { id: 'gifts_8', target: 8, bonus: 40 },
  { id: 'survival_lvl3', target: 3, bonus: 55, survivalOnly: true },
];

export function pickRunMissions(
  mode: GameMode,
  priorCompleted: MissionId[] = []
): ActiveMission[] {
  const eligible = MISSION_POOL.filter(
    (m) => !m.survivalOnly || mode === 'survival'
  );
  // Prioriza misiones aún no completadas históricamente y mezcla suavemente
  const sorted = [...eligible].sort((a, b) => {
    const aDone = priorCompleted.includes(a.id) ? 1 : 0;
    const bDone = priorCompleted.includes(b.id) ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    return Math.random() - 0.5;
  });

  return sorted.slice(0, 3).map((m) => ({
    id: m.id,
    target: m.target,
    progress: 0,
    bonus: m.bonus,
    completed: false,
  }));
}

export type PostalRankKey = 'apprentice' | 'messenger' | 'pilot' | 'legend';

export function getPostalRank(totalCompleted: number): {
  key: PostalRankKey;
  nextAt: number | null;
} {
  if (totalCompleted >= 12) return { key: 'legend', nextAt: null };
  if (totalCompleted >= 7) return { key: 'pilot', nextAt: 12 };
  if (totalCompleted >= 3) return { key: 'messenger', nextAt: 7 };
  return { key: 'apprentice', nextAt: 3 };
}

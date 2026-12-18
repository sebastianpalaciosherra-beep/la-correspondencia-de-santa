export type AnimationRole = 'idle' | 'interact' | 'celebrate';

export interface CharacterClipMeta {
  role: AnimationRole;
  label: string;
  clipName: string;
  durationSeconds: number;
}

export interface CharacterModelConfig {
  id: string;
  name: string;
  sceneUsage: string;
  url: string;
  targetHeight: number;
  originalMB: number;
  optimizedMB: number;
  accentColor: string;
  availableRoles: readonly AnimationRole[];
  clips: Record<AnimationRole, CharacterClipMeta>;
}

/**
 * Registro centralizado de los 4 personajes 3D optimizados (11 animaciones activas).
 * Para el Duende se excluyó el clip incómodo human_000010.
 */
export const CHARACTER_MODELS = {
  duende: {
    id: 'duende',
    name: 'Duende Postal',
    sceneUsage: 'Hero (Tu Carta junto al Buzón de Santa) y Taller de Duendes',
    url: '/models/duende.glb',
    targetHeight: 1.5,
    originalMB: 82.95,
    optimizedMB: 2.36,
    accentColor: '#1E7F4B',
    availableRoles: ['idle', 'celebrate'] as const,
    clips: {
      idle: {
        role: 'idle',
        label: 'Idle',
        clipName: 'human_000073',
        durationSeconds: 1.03,
      },
      interact: {
        role: 'interact',
        label: 'Interact',
        clipName: 'human_000066',
        durationSeconds: 9.43,
      },
      celebrate: {
        role: 'celebrate',
        label: 'Celebrate',
        clipName: 'human_000066',
        durationSeconds: 9.43,
      },
    },
  },
  santa: {
    id: 'santa',
    name: 'Santa Claus',
    sceneUsage: 'Postal de Santa, Mis Respuestas y Taller de Duendes',
    url: '/models/santa.glb',
    targetHeight: 1.85,
    originalMB: 72.55,
    optimizedMB: 2.95,
    accentColor: '#E03A2F',
    availableRoles: ['idle', 'interact', 'celebrate'] as const,
    clips: {
      idle: {
        role: 'idle',
        label: 'Idle',
        clipName: 'human_000052',
        durationSeconds: 2.83,
      },
      interact: {
        role: 'interact',
        label: 'Interact',
        clipName: 'human_000062',
        durationSeconds: 24.7,
      },
      celebrate: {
        role: 'celebrate',
        label: 'Celebrate',
        clipName: 'human_000066',
        durationSeconds: 9.43,
      },
    },
  },
  'oso-polar': {
    id: 'oso-polar',
    name: 'Oso Polar (Bimbo)',
    sceneUsage: 'Muro Navideño (Cartas recientes) y Taller de Duendes',
    url: '/models/oso-polar.glb',
    targetHeight: 1.75,
    originalMB: 95.06,
    optimizedMB: 3.57,
    accentColor: '#2A8CE2',
    availableRoles: ['idle', 'interact', 'celebrate'] as const,
    clips: {
      idle: {
        role: 'idle',
        label: 'Idle',
        clipName: 'human_000039',
        durationSeconds: 4.03,
      },
      interact: {
        role: 'interact',
        label: 'Interact',
        clipName: 'human_000062',
        durationSeconds: 24.7,
      },
      celebrate: {
        role: 'celebrate',
        label: 'Celebrate',
        clipName: 'human_000066',
        durationSeconds: 9.43,
      },
    },
  },
  reno: {
    id: 'reno',
    name: 'Reno (Rodolfo)',
    sceneUsage: 'Radar de Santa y Taller de Duendes',
    url: '/models/reno.glb',
    targetHeight: 1.55,
    originalMB: 86.42,
    optimizedMB: 1.96,
    accentColor: '#F5B731',
    availableRoles: ['idle', 'interact', 'celebrate'] as const,
    clips: {
      idle: {
        role: 'idle',
        label: 'Idle',
        clipName: 'canine_000032',
        durationSeconds: 11.63,
      },
      interact: {
        role: 'interact',
        label: 'Interact',
        clipName: 'canine_000033',
        durationSeconds: 0.53,
      },
      celebrate: {
        role: 'celebrate',
        label: 'Celebrate',
        clipName: 'canine_000017',
        durationSeconds: 6.43,
      },
    },
  },
} as const satisfies Record<string, CharacterModelConfig>;

export type CharacterId = keyof typeof CHARACTER_MODELS;

export const CHARACTER_LIST: CharacterModelConfig[] = Object.values(CHARACTER_MODELS);

import type { ArenaMode } from './types';

export const PRIVATE_BALL_PRESETS = [1, 2, 5, 10, 25, 100, 200] as const;
export const PRIVATE_MATCH_MAX_BALLS = 200;

export type PrivateMutationId =
  | 'superfast_ball'
  | 'giant_ball'
  | 'moon_gravity'
  | 'super_bounce'
  | 'infinite_boost'
  | 'low_friction';

export interface PrivateMutation {
  id: PrivateMutationId;
  label: string;
  description: string;
}

export const PRIVATE_MUTATIONS: readonly PrivateMutation[] = [
  { id: 'superfast_ball', label: 'SUPERFAST BALL', description: 'Hits charge into extreme-speed shots.' },
  { id: 'giant_ball', label: 'GIANT BALL', description: 'Oversized balls with a wider collision radius.' },
  { id: 'moon_gravity', label: 'MOON GRAVITY', description: 'Balls float longer and travel farther.' },
  { id: 'super_bounce', label: 'SUPER BOUNCE', description: 'Arena impacts spring back with extra energy.' },
  { id: 'infinite_boost', label: 'INFINITE BOOST', description: 'Cars never run out of boost.' },
  { id: 'low_friction', label: 'LOW FRICTION', description: 'Balls keep speed longer after contact.' },
] as const;

export interface PrivateMatchSettings {
  enabled: boolean;
  mode: ArenaMode;
  ballCount: number;
  mutations: PrivateMutationId[];
}

export function clampPrivateBallCount(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(PRIVATE_MATCH_MAX_BALLS, Math.max(1, Math.round(value)));
}

export function normalizePrivateMatchSettings(
  settings: Partial<PrivateMatchSettings>,
  fallbackMode: ArenaMode = 'normal',
): PrivateMatchSettings {
  const knownMutations = new Set<PrivateMutationId>(PRIVATE_MUTATIONS.map(({ id }) => id));
  return {
    enabled: settings.enabled === true,
    mode: settings.mode ?? fallbackMode,
    ballCount: clampPrivateBallCount(settings.ballCount ?? 1),
    mutations: [...new Set((settings.mutations ?? []).filter((id) => knownMutations.has(id)))],
  };
}

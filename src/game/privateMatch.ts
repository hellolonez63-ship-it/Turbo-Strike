import type { ArenaMode } from './types';

export const PRIVATE_BALL_PRESETS = [1, 2, 5, 10, 25, 100, 200] as const;
export const PRIVATE_MATCH_MAX_BALLS = 200;

export type PrivateMutationId =
  | 'superfast_ball'
  | 'giant_ball'
  | 'moon_gravity'
  | 'super_bounce'
  | 'infinite_boost'
  | 'low_friction'
  | 'heavy_ball'
  | 'feather_ball'
  | 'tiny_ball'
  | 'turbo_kick'
  | 'soft_bounce'
  | 'sticky_ball'
  | 'curveball'
  | 'zero_gravity'
  | 'super_gravity'
  | 'chaos_bounce';

export interface PrivateMutation {
  id: PrivateMutationId;
  label: string;
  description: string;
}

export const PRIVATE_MUTATIONS: readonly PrivateMutation[] = [
  { id: 'superfast_ball', label: 'SUPERFAST BALL', description: 'Hits charge into extreme-speed shots.' },
  { id: 'giant_ball', label: 'SUPER GIANT BALL', description: 'Too large to fit through any standard hoop opening.' },
  { id: 'moon_gravity', label: 'MOON GRAVITY', description: 'Balls float longer and travel farther.' },
  { id: 'super_bounce', label: 'SUPER BOUNCE', description: 'Arena impacts spring back with extra energy.' },
  { id: 'infinite_boost', label: 'INFINITE BOOST', description: 'Cars never run out of boost.' },
  { id: 'low_friction', label: 'LOW FRICTION', description: 'Balls keep speed longer after contact.' },
  { id: 'heavy_ball', label: 'HEAVY BALL', description: 'Extra weight makes every ball drop faster.' },
  { id: 'feather_ball', label: 'FEATHER BALL', description: 'Light balls float and stay airborne longer.' },
  { id: 'tiny_ball', label: 'TINY BALL', description: 'Shrink the ball and make it harder to hit.' },
  { id: 'turbo_kick', label: 'TURBO KICK', description: 'Car impacts launch the ball with extra force.' },
  { id: 'soft_bounce', label: 'SOFT BOUNCE', description: 'Reduce rebound energy on arena impacts.' },
  { id: 'sticky_ball', label: 'STICKY BALL', description: 'Ball speed dies quickly after impacts.' },
  { id: 'curveball', label: 'CURVEBALL', description: 'Spin bends the ball through the air.' },
  { id: 'zero_gravity', label: 'ZERO GRAVITY', description: 'Remove gravity from the ball.' },
  { id: 'super_gravity', label: 'SUPER GRAVITY', description: 'Gravity pulls the ball down much harder.' },
  { id: 'chaos_bounce', label: 'CHAOS BOUNCE', description: 'Arena impacts rebound with extreme force.' },
] as const;

export interface PrivateMatchSettings {
  enabled: boolean;
  mode: ArenaMode;
  ballCount: number;
  mutations: PrivateMutationId[];
}

export function getHoopScoreRadius(ballRadius: number, rimRadius: number, tubeRadius: number): number {
  return Math.max(0, rimRadius - tubeRadius - ballRadius);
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

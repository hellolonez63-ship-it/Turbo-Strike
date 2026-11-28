import type { CarInput } from './types';

export type AiDifficulty = 'easy' | 'normal' | 'hard' | 'expert';
export const DIFFICULTY_STORAGE_KEY = 'ts3d_ai_difficulty';
export const DIFFICULTY_ORDER: readonly AiDifficulty[] = ['easy', 'normal', 'hard', 'expert'];
export interface DifficultyProfile {
  label: string; description: string;
  control: number; movement: number; boostDuty: number; jumpDuty: number;
  aimError: number; anticipation: number; replan: number; golfSkill: number;
  bowlingSpread: number; baseballTiming: number; baseballSpread: number; baseballAim: number;
}
export const DIFFICULTIES: Record<AiDifficulty, Readonly<DifficultyProfile>> = {
  easy: { label: 'Easy', description: 'Forgiving bots · slower pursuit, wider aim and timing errors', control: 0.7, movement: 0.72, boostDuty: 0.35, jumpDuty: 0.65, aimError: 7, anticipation: 0.65, replan: 1.8, golfSkill: 0.65, bowlingSpread: 0.19, baseballTiming: 39, baseballSpread: 11, baseballAim: 0.7 },
  normal: { label: 'Normal', description: 'Original AI behavior · balanced challenge', control: 1, movement: 1, boostDuty: 1, jumpDuty: 1, aimError: 0, anticipation: 1, replan: 1, golfSkill: 1, bowlingSpread: 0.085, baseballTiming: 43, baseballSpread: 8, baseballAim: 0.38 },
  hard: { label: 'Hard', description: 'Sharper controls · faster coverage and more accurate sports rivals', control: 1.12, movement: 1.15, boostDuty: 1, jumpDuty: 1, aimError: 0, anticipation: 1.05, replan: 0.7, golfSkill: 1.15, bowlingSpread: 0.045, baseballTiming: 47, baseballSpread: 5, baseballAim: 0.22 },
  expert: { label: 'Expert', description: 'Quick planning · strongest coverage, precision and batting timing', control: 1.25, movement: 1.28, boostDuty: 1, jumpDuty: 1, aimError: 0, anticipation: 1.1, replan: 0.45, golfSkill: 1.3, bowlingSpread: 0.018, baseballTiming: 49, baseballSpread: 2, baseballAim: 0.09 },
};
export function parseDifficulty(value: unknown): AiDifficulty {
  return typeof value === 'string' && DIFFICULTY_ORDER.includes(value as AiDifficulty) ? value as AiDifficulty : 'normal';
}
export function difficultyProfile(value: unknown): Readonly<DifficultyProfile> { return DIFFICULTIES[parseDifficulty(value)]; }
/** Smooth deterministic error, independent of frame rate and without random per-frame allocations. */
export function difficultyAimError(profile: Readonly<DifficultyProfile>, index: number, time: number): number {
  return Math.sin(index * 2.399 + time * 0.8) * profile.aimError;
}
/** Writes into one reusable engine scratch input; never edits cached AI or human inputs. */
export function tuneAiControls(input: CarInput, profile: Readonly<DifficultyProfile>, index: number, time: number, out: CarInput): CarInput {
  const phase = ((time + index * 0.317) % 2 + 2) % 2 / 2;
  out.throttle = Math.max(-1, Math.min(1, input.throttle * profile.control));
  out.steer = Math.max(-1, Math.min(1, input.steer * profile.control));
  out.boost = input.boost && phase < profile.boostDuty;
  out.jump = input.jump && phase < profile.jumpDuty;
  out.drift = input.drift;
  return out;
}

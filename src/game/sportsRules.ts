import type { TeamId } from './types';

export function freshBowlingRack(rolls: number[], index: number, tenth: boolean): boolean {
  if (index === 0) return true;
  if (!tenth) return false;
  if (index === 1) return rolls[0] === 10;
  return rolls[0] === 10 ? rolls[1] === 10 : rolls[0] + rolls[1] === 10;
}

/** Ten-pin rules, including strike/spare bonuses and tenth-frame fill balls. */
export class BowlingGame {
  readonly frames: number[][] = [[]];
  complete = false;

  get frame(): number { return Math.min(10, this.frames.length); }
  get roll(): number { return this.frames[this.frame - 1].length + 1; }
  get pinsAvailable(): number {
    if (this.complete) return 0;
    const f = this.frames[this.frame - 1];
    if (!f.length) return 10;
    if (this.frame < 10) return 10 - f[0];
    if (f.length === 1) return f[0] === 10 ? 10 : 10 - f[0];
    return f[0] === 10 ? (f[1] === 10 ? 10 : 10 - f[1]) : 10;
  }

  addRoll(pins: number): { newRack: boolean; strike: boolean; spare: boolean } {
    if (this.complete) throw new Error('Bowling game already complete');
    if (!Number.isInteger(pins) || pins < 0 || pins > this.pinsAvailable) {
      throw new Error('Invalid pin count');
    }
    const f = this.frames[this.frame - 1];
    const before = this.pinsAvailable;
    f.push(pins);
    const freshRack = freshBowlingRack(f, f.length - 1, this.frame === 10);
    const strike = freshRack && pins === 10;
    const spare = !strike && f.length >= 2 && pins === before;
    if (this.frame < 10) {
      if (f[0] === 10 || f.length === 2) this.frames.push([]);
    } else if ((f.length === 2 && f[0] + f[1] < 10) || f.length === 3) {
      this.complete = true;
    }
    return { newRack: !this.complete && this.pinsAvailable === 10, strike, spare };
  }

  /** Null means the frame is still waiting for a bonus ball or its second roll. */
  get scores(): Array<number | null> {
    return this.frames.map((f, i) => {
      if (i === 9) return this.complete ? f.reduce((a, b) => a + b, 0) : null;
      if (!f.length) return null;
      const future = this.frames.slice(i + 1).flat();
      if (f[0] === 10) return future.length >= 2 ? 10 + future[0] + future[1] : null;
      if (f.length < 2) return null;
      const sum = f[0] + f[1];
      return sum === 10 ? (future.length ? 10 + future[0] : null) : sum;
    });
  }

  get total(): number { return this.scores.reduce<number>((sum, score) => sum + (score ?? 0), 0); }
}

export const VOLLEY_NET_HEIGHT = 12;
export const VOLLEY_GRAVITY = 11.5;
export const VOLLEY_TARGET = 11;
export function volleyWinner(blue: number, orange: number): TeamId | null {
  if (Math.max(blue, orange) < VOLLEY_TARGET || Math.abs(blue - orange) < 2) return null;
  return blue > orange ? 'blue' : 'orange';
}

/** Blue defends +Z, orange defends -Z. Floor contact loses that side the rally. */
export function volleyGroundPoint(z: number): TeamId { return z >= 0 ? 'orange' : 'blue'; }

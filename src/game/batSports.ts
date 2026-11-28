import { difficultyProfile, type DifficultyProfile } from './difficulty';
import * as THREE from 'three';
import type { CarState, TeamId, TeamSize } from './types';
import { BASE_BALL_R } from './types';
export type BatSportMode = 'car_tennis' | 'car_baseball';
export function isBatSport(mode: string): mode is BatSportMode { return mode === 'car_tennis' || mode === 'car_baseball'; }
export const TENNIS_FORMATS: TeamSize[] = ['1v1', '2v2', '3v3', '4v4', '5v5', '10v10', '11v11'];
export const TENNIS_NET_HEIGHT = 6;
export const TENNIS_HALF_W = 38, TENNIS_HALF_L = 64;
export const opposite = (team: TeamId): TeamId => team === 'blue' ? 'orange' : 'blue';
export class TennisGame {
  scores: Record<TeamId, number> = { blue: 0, orange: 0 };
  server: TeamId = 'blue';
  lastHit: TeamId = 'blue';
  bounces = 0;
  serve = true;
  ended = false;
  pointOver = false;
  reason = 'READY TO SERVE';
  get winner(): TeamId | null {
    const { blue, orange } = this.scores;
    return Math.max(blue, orange) >= 7 && Math.abs(blue - orange) >= 2 ? blue > orange ? 'blue' : 'orange' : null;
  }
  resetRally(): void { this.lastHit = this.server; this.bounces = 0; this.serve = true; this.pointOver = false; this.reason = `${this.server.toUpperCase()} SERVES`; }
  point(team: TeamId, reason: string): TeamId | null {
    if (this.pointOver || this.ended) return null;
    this.scores[team]++; this.pointOver = true; this.reason = reason;
    const total = this.scores.blue + this.scores.orange;
    // Tie-break service: one opening serve, then blocks of two.
    this.server = Math.floor((total + 1) / 2) % 2 === 0 ? 'blue' : 'orange';
    this.ended = this.winner !== null;
    return team;
  }
  ground(x: number, z: number): TeamId | null {
    if (this.pointOver || this.ended) return null;
    if (this.bounces >= 1) return this.point(this.lastHit, 'DOUBLE BOUNCE');
    if (Math.abs(x) > TENNIS_HALF_W || Math.abs(z) > TENNIS_HALF_L) return this.point(opposite(this.lastHit), 'OUT');
    const side: TeamId = z >= 0 ? 'blue' : 'orange';
    if (side === this.lastHit) return this.point(opposite(this.lastHit), 'BALL LANDED ON HITTER’S SIDE');
    this.bounces = 1;
    this.reason = 'ONE BOUNCE · RETURN NOW'; return null;
  }
  hit(team: TeamId): { legal: boolean; point: TeamId | null } {
    if (this.pointOver || this.ended) return { legal: false, point: null };
    if (team === this.lastHit) return { legal: false, point: this.point(opposite(team), 'DOUBLE HIT') };
    if (this.serve && this.bounces === 0) return { legal: false, point: this.point(this.server, 'SERVE MUST BOUNCE BEFORE RETURN') };
    this.lastHit = team; this.bounces = 0; this.serve = false; this.reason = `${team.toUpperCase()} RETURN`;
    return { legal: true, point: null };
  }
}

export const BASEBALL_PITCHES = 12;
export type BaseballResult = 'STRIKE' | 'FOUL' | 'SINGLE' | 'DOUBLE' | 'TRIPLE' | 'HOME RUN';
export class BaseballGame {
  pitches = 0; runs = 0; hits = 0; outs = 0; strikes = 0;
  bases = [false, false, false];
  lastPlay = 'READY FOR YOUR FIRST PITCH';
  get complete(): boolean { return this.pitches >= BASEBALL_PITCHES; }
  record(result: BaseballResult): number {
    if (this.complete) return 0;
    this.pitches++; this.lastPlay = result;
    if (result === 'STRIKE' || result === 'FOUL') {
      if (result === 'STRIKE' || this.strikes < 2) this.strikes++;
      if (this.strikes >= 3) { this.outs++; this.strikes = 0; this.lastPlay = 'STRIKEOUT'; if (this.outs % 3 === 0) this.bases.fill(false); }
      return 0;
    }
    this.hits++; this.strikes = 0;
    const distance = { SINGLE: 1, DOUBLE: 2, TRIPLE: 3, 'HOME RUN': 4 }[result];
    let scored = distance === 4 ? 1 : 0;
    const next = [false, false, false];
    for (let i = 0; i < 3; i++) if (this.bases[i]) { if (i + distance >= 3) scored++; else next[i + distance] = true; }
    if (distance < 4) next[distance - 1] = true;
    this.bases = next; this.runs += scored;
    return scored;
  }
}
export function baseballFieldX(index: number): number { return index === 0 ? 0 : Math.ceil(index / 2) * (index % 2 ? -200 : 200); }
export function baseballLanding(x: number, z: number, y: number): BaseballResult {
  const forward = 48 - z;
  if (forward <= 0 || Math.abs(x) > forward) return 'FOUL';
  const distance = Math.hypot(x, forward);
  if (distance >= 102 && y > 10) return 'HOME RUN';
  return distance >= 80 ? 'TRIPLE' : distance >= 52 ? 'DOUBLE' : distance >= 18 ? 'SINGLE' : 'STRIKE';
}

/** Independent physical pitch/flight, with an arcade batting box rather than soccer goals. */
export class BaseballContestant {
  readonly game = new BaseballGame();
  phase: 'ready' | 'pitch' | 'flight' | 'pause' | 'done' = 'ready';
  timer = 0;
  rollVersion = 0;
  loadingModel = false;
  modelId: string | null = null;
  modelLabel = 'Procedural fallback';
  peakDistance = 0;
  swingFlash = 0;
  private swung = false;
  constructor(readonly index: number, readonly car: CarState, readonly pos: THREE.Vector3, readonly vel: THREE.Vector3, readonly mesh: THREE.Group) { this.resetPitch(); this.timer = index * 0.15; }
  resetPitch(): void {
    this.phase = 'ready'; this.timer = 0; this.swung = false; this.peakDistance = 0;
    const x = baseballFieldX(this.index);
    this.pos.set(x, BASE_BALL_R + 1, -18); this.vel.set(0, 0, 0);
    this.car.pos.set(x, 1.05, 54); this.car.vel.set(0, 0, 0); this.car.quat.identity();
    this.car.grounded = true; this.car.groundNormal.set(0, 1, 0); this.car.boost = 100;
    this.mesh.position.copy(this.pos); this.mesh.quaternion.identity();
  }
  swing(): boolean {
    if (this.phase !== 'pitch' || this.swung) return false;
    this.swung = true; this.swingFlash = 0.25;
    const x = baseballFieldX(this.index);
    const distance = Math.hypot(this.car.pos.x - this.pos.x, this.car.pos.z - this.pos.z);
    if (distance > 13) return false;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.car.quat);
    const timing = THREE.MathUtils.clamp(1 - Math.abs(this.pos.z - (this.car.pos.z - 5)) / 11, 0, 1);
    const speed = 38 + timing * 34;
    this.vel.set(forward.x * speed, 14 + timing * 17, -Math.abs(forward.z) * speed);
    // Deliberately aiming sideways can foul; no invisible perfect-shot aim assist.
    if (Math.abs(forward.z) < 0.2) this.vel.z = -7;
    this.phase = 'flight'; this.timer = 0; return true;
  }
  private finish(result: BaseballResult): boolean {
    this.game.record(result); this.rollVersion++; this.vel.set(0, 0, 0);
    this.phase = this.game.complete ? 'done' : 'pause'; this.timer = 0; this.mesh.position.copy(this.pos); return true;
  }
  private moveAiBatter(dt: number, difficulty: Readonly<DifficultyProfile>): void {
    const center = baseballFieldX(this.index);
    // Settle into a stance, step toward the pitch, then follow through/back away.
    const targetX = this.phase === 'pitch' ? this.pos.x : center + Math.sin(this.index * 1.7 + this.game.pitches) * 1.6;
    const targetZ = this.phase === 'pitch' ? 52 : 56;
    const c = this.car;
    c.vel.x += THREE.MathUtils.clamp((targetX - c.pos.x) * 10 - c.vel.x * 6, -18, 18) * dt;
    c.vel.z += THREE.MathUtils.clamp((targetZ - c.pos.z) * 10 - c.vel.z * 6, -18, 18) * dt;
    const speed = Math.hypot(c.vel.x, c.vel.z), cap = 5 * difficulty.movement;
    if (speed > cap) { c.vel.x *= cap / speed; c.vel.z *= cap / speed; }
    c.pos.x = THREE.MathUtils.clamp(c.pos.x + c.vel.x * dt, center - 10, center + 10);
    c.pos.z = THREE.MathUtils.clamp(c.pos.z + c.vel.z * dt, 46, 60);
    c.pos.y = 1.05; c.vel.y = 0; c.grounded = true;
  }
  step(dt: number, swing: boolean, ai = false, difficulty: Readonly<DifficultyProfile> = difficultyProfile('normal')): boolean {
    if (this.game.complete) { if (ai) this.car.vel.set(0, 0, 0); return false; }
    if (ai) this.moveAiBatter(dt, difficulty);
    this.timer += dt; this.swingFlash = Math.max(0, this.swingFlash - dt);
    if (this.phase === 'ready') {
      if (this.timer >= 1.5) { this.phase = 'pitch'; this.timer = 0; this.vel.set(0, 0, 25 + this.game.pitches % 3 * 2); }
    } else if (this.phase === 'pause') { if (this.timer >= 2.2) this.resetPitch(); }
    else if (this.phase === 'pitch') {
      this.pos.addScaledVector(this.vel, dt);
      if (ai) {
        const timing = difficulty.baseballTiming + Math.sin(this.index * 4.1 + this.game.pitches * 2.3) * difficulty.baseballSpread;
        this.car.quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(this.index * 3.7 + this.game.pitches) * difficulty.baseballAim);
        if (this.pos.z >= timing) this.swing();
      } else if (swing || this.car.vel.length() > 5 && this.car.pos.distanceTo(this.pos) < BASE_BALL_R + 2.8) this.swing();
      if (this.pos.z > 61 || this.timer > 5) return this.finish('STRIKE');
    } else if (this.phase === 'flight') {
      const count = Math.max(1, Math.ceil(this.vel.length() * dt / 0.8));
      for (let i = 0; i < count; i++) {
        const t = dt / count;
        this.vel.y -= 17.5 * t; this.vel.multiplyScalar(Math.exp(-0.035 * t)); this.pos.addScaledVector(this.vel, t);
        const x = this.pos.x - baseballFieldX(this.index), distance = Math.hypot(x, 48 - this.pos.z);
        this.peakDistance = Math.max(this.peakDistance, distance);
        if (Math.abs(x) > 90 || this.pos.z > 76) return this.finish('FOUL');
        if (distance >= 102 && this.pos.y > 10 && 48 - this.pos.z > Math.abs(x)) return this.finish('HOME RUN');
        if (this.pos.y <= BASE_BALL_R || this.timer > 9) { this.pos.y = BASE_BALL_R; return this.finish(baseballLanding(x, this.pos.z, this.pos.y)); }
      }
      this.mesh.rotateX(-this.vel.length() * dt / BASE_BALL_R);
    }
    this.mesh.position.copy(this.pos);
    return false;
  }
}

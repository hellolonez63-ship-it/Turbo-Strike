import { difficultyProfile, type DifficultyProfile } from './difficulty';
import * as THREE from 'three';
import { BowlingGame, VOLLEY_GRAVITY } from './sportsRules';
import type { CarInput, CarState } from './types';
import { BASE_BALL_R } from './types';
import type { SportsWorld } from './sportsWorld';

export const SPORTS_FFA_COUNT = 11;
export const SPORTS_RIVALS = ['YOU', 'SKYLINE', 'NOVA', 'VORTEX', 'APEX', 'BLAZE', 'FALCON', 'DRIFT', 'COMET', 'VIPER', 'PHOENIX'];
export const SPORTS_COLORS = [0x38bdf8, 0xfb923c, 0xa78bfa, 0x34d399, 0xf472b6, 0xfacc15, 0x22d3ee, 0xf87171, 0xa3e635, 0xc084fc, 0xfda4af];
export const VOLLEY_INNER_RADIUS = 20;
export const VOLLEY_OUTER_RADIUS = 76;
export function bowlingLaneX(index: number): number {
  return index === 0 ? 0 : Math.ceil(index / 2) * (index % 2 ? -56 : 56);
}
export function sectorPosition(index: number, radius: number): { x: number; z: number } {
  const angle = index * Math.PI * 2 / SPORTS_FFA_COUNT;
  return { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius };
}
export function volleySector(x: number, z: number): number {
  const step = Math.PI * 2 / SPORTS_FFA_COUNT;
  return ((Math.floor(Math.atan2(x, z) / step + 0.5) % SPORTS_FFA_COUNT) + SPORTS_FFA_COUNT) % SPORTS_FFA_COUNT;
}
export function volleyFfaWinner(scores: readonly number[]): number | null {
  if (scores.length !== SPORTS_FFA_COUNT) return null;
  const order = scores.map((score, id) => ({ score, id })).sort((a, b) => b.score - a.score || a.id - b.id);
  return order[0].score >= 11 && order[0].score - order[1].score >= 2 ? order[0].id : null;
}
/** A fault cannot award a point to its author. Null defender is the neutral hub/outside. */
export function scoreVolleyFfa(scores: number[], lastTouch: number, defender: number | null): { scorer: number | null; server: number } {
  if (!Number.isInteger(lastTouch) || lastTouch < 0 || lastTouch >= SPORTS_FFA_COUNT) throw new Error('Invalid volley player');
  if (defender !== null && defender !== lastTouch) {
    scores[lastTouch]++;
    return { scorer: lastTouch, server: lastTouch };
  }
  scores[lastTouch] = Math.max(0, scores[lastTouch] - 1);
  return { scorer: null, server: (lastTouch + 1) % SPORTS_FFA_COUNT };
}

/** Keep cars inside their own sector, including aerial attempts to cross a net. */
export function constrainVolleySector(pos: THREE.Vector3, vel: THREE.Vector3, index: number): void {
  const center = index * Math.PI * 2 / SPORTS_FFA_COUNT;
  const radius = THREE.MathUtils.clamp(Math.hypot(pos.x, pos.z), VOLLEY_INNER_RADIUS + 3, VOLLEY_OUTER_RADIUS - 3);
  const delta = Math.atan2(Math.sin(Math.atan2(pos.x, pos.z) - center), Math.cos(Math.atan2(pos.x, pos.z) - center));
  const half = Math.PI / SPORTS_FFA_COUNT - Math.asin(2.8 / radius);
  const angle = center + THREE.MathUtils.clamp(delta, -half, half);
  const x = Math.sin(angle) * radius, z = Math.cos(angle) * radius;
  const dx = x - pos.x, dz = z - pos.z;
  if (dx * dx + dz * dz > 1e-8) {
    const correction = new THREE.Vector3(dx, 0, dz).normalize();
    const speed = vel.dot(correction);
    if (speed < 0) vel.addScaledVector(correction, -speed);
    pos.x = x; pos.z = z;
  }
}

/** Reusable steering controller with braking and correct reverse-steering geometry. */
export function driveSportsTarget(car: CarState, x: number, z: number, jump = false, maxSpeed = 30): CarInput {
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(car.quat);
  const dx = x - car.pos.x, dz = z - car.pos.z;
  const distance = Math.hypot(dx, dz);
  const desired = Math.atan2(-dx, -dz), yaw = Math.atan2(-fwd.x, -fwd.z);
  const angle = Math.atan2(Math.sin(desired - yaw), Math.cos(desired - yaw));
  const reverse = Math.abs(angle) > Math.PI / 2;
  const steering = reverse ? -(angle - Math.sign(angle) * Math.PI) : angle;
  const targetSpeed = Math.min(maxSpeed, Math.max(0, distance - 0.8) * 2.4) * (reverse ? -1 : 1);
  return {
    throttle: THREE.MathUtils.clamp((targetSpeed - car.vel.dot(fwd)) / 12, -1, 1),
    steer: THREE.MathUtils.clamp(steering * 2.2, -1, 1),
    boost: distance > 30 && !reverse && Math.abs(angle) < 0.35,
    drift: Math.abs(steering) > 1.15,
    jump: jump && car.grounded,
  };
}
export function volleyLanding(pos: THREE.Vector3, vel: THREE.Vector3, radius = BASE_BALL_R): { x: number; z: number } {
  const time = Math.max(0, (vel.y + Math.sqrt(Math.max(0, vel.y ** 2 + 2 * VOLLEY_GRAVITY * Math.max(0, pos.y - radius)))) / VOLLEY_GRAVITY);
  const lead = (1 - Math.exp(-0.07 * Math.min(5, time))) / 0.07;
  return { x: pos.x + vel.x * lead, z: pos.z + vel.z * lead };
}

/** A rival plays real deliveries on its own physical lane, not randomly assigned scores. */
export class BowlingRival {
  readonly game = new BowlingGame();
  readonly mesh = new THREE.Group();
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  pause = 0;
  elapsed = 0;
  shotTime = 0;
  settle = 0;
  launched = false;
  lastKnocked = 0;
  rollVersion = 0;
  loadingModel = false;
  modelId: string | null = null;
  modelLabel = 'Procedural fallback';
  private localBall = new THREE.Vector3();

  constructor(readonly index: number, readonly lane: SportsWorld, readonly car: CarState, public difficulty: Readonly<DifficultyProfile> = difficultyProfile('normal')) {
    this.reset(true);
    this.pause = 1 + index * 0.19;
  }
  private reset(newRack: boolean): void {
    if (newRack) this.lane.resetRack(); else this.lane.clearFallen();
    const cx = bowlingLaneX(this.index);
    this.pos.set(cx, BASE_BALL_R, 25); this.vel.set(0, 0, 0);
    this.car.pos.set(cx, 1.05, 43); this.car.vel.set(0, 0, 0);
    const aim = Math.sin(this.index * 7.37 + this.game.frame * 3.71 + this.game.roll * 1.9) * this.difficulty.bowlingSpread;
    this.car.quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), aim);
    this.car.grounded = true; this.car.groundNormal.set(0, 1, 0); this.car.boost = 100;
    this.car.jumpsLeft = 2; this.car.flipTimer = 0; this.car.isBoosting = false;
    this.mesh.position.copy(this.pos); this.mesh.quaternion.identity();
    this.elapsed = this.shotTime = this.settle = this.lastKnocked = 0; this.launched = false;
  }
  private nextRack = true;

  /** True once per completed roll, allowing a non-blocking model rotation. */
  step(dt: number, moveCar: (car: CarState, input: CarInput, dt: number) => void): boolean {
    if (this.game.complete) return false;
    if (this.pause > 0) {
      this.pause -= dt;
      if (this.pause <= 0) this.reset(this.nextRack);
      return false;
    }
    this.elapsed += dt;
    moveCar(this.car, { throttle: this.launched ? 0 : 1, steer: 0, boost: !this.launched, drift: false, jump: false }, dt);
    const cx = bowlingLaneX(this.index);
    if (!this.launched && Math.hypot(this.pos.x - this.car.pos.x, this.pos.z - this.car.pos.z) < BASE_BALL_R + 2.6) {
      this.vel.set(this.car.vel.x * 1.35, 0.8, Math.min(-28, this.car.vel.z * 1.35));
      this.launched = true;
    }
    if (this.launched) {
      this.shotTime += dt;
      const steps = Math.max(1, Math.ceil(this.vel.length() * dt / 0.7));
      const sdt = dt / steps;
      for (let s = 0; s < steps; s++) {
        this.vel.y -= 17.5 * sdt; this.vel.multiplyScalar(Math.exp(-0.07 * sdt));
        this.pos.addScaledVector(this.vel, sdt);
        if (this.pos.y < BASE_BALL_R) { this.pos.y = BASE_BALL_R; this.vel.y = Math.max(0, -this.vel.y * 0.2); }
        const lx = this.pos.x - cx;
        if (Math.abs(lx) > 24 - BASE_BALL_R) { this.pos.x = cx + Math.sign(lx) * (24 - BASE_BALL_R); this.vel.x *= -0.5; }
        if (Math.abs(this.pos.z) > 78 - BASE_BALL_R) { this.pos.z = Math.sign(this.pos.z) * (78 - BASE_BALL_R); this.vel.z *= -0.5; }
        this.localBall.copy(this.pos); this.localBall.x -= cx;
        this.lane.collidePins(this.localBall, this.vel, BASE_BALL_R);
      }
      this.mesh.rotation.x += this.vel.z * dt / BASE_BALL_R;
      this.mesh.rotation.z -= this.vel.x * dt / BASE_BALL_R;
    }
    this.mesh.position.copy(this.pos);
    this.settle += dt;
    if (this.lane.knocked !== this.lastKnocked) { this.lastKnocked = this.lane.knocked; this.settle = 0; }
    const done = this.elapsed > 30 || this.launched && (
      this.shotTime > 13 || this.lane.gutter && this.shotTime > 2.5 ||
      this.settle > 2 && (this.pos.z < -63 || this.shotTime > 2.5 && this.vel.lengthSq() < 9) ||
      this.lane.knocked === this.game.pinsAvailable && this.settle > 1.2);
    if (!done) return false;
    const result = this.game.addRoll(this.lane.knocked);
    this.nextRack = result.newRack; this.rollVersion++;
    this.vel.set(0, 0, 0); this.car.vel.set(0, 0, 0); this.car.isBoosting = false;
    this.pause = 2.5;
    return true;
  }
}

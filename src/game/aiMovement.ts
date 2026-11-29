import * as THREE from 'three';
import type { CarInput, CarState, TeamId } from './types';

/** Pursue a ground intercept; airborne throttle levels the nose instead of pitching endlessly. */
export function driveToTarget(car: CarState, x: number, z: number, jump = false, maxSpeed = 30): CarInput {
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(car.quat);
  const dx = x - car.pos.x, dz = z - car.pos.z;
  const distance = Math.hypot(dx, dz);
  const desired = Math.atan2(-dx, -dz), yaw = Math.atan2(-fwd.x, -fwd.z);
  const angle = Math.atan2(Math.sin(desired - yaw), Math.cos(desired - yaw));
  if (!car.grounded) return {
    throttle: THREE.MathUtils.clamp(fwd.y * 3.2, -1, 1),
    steer: THREE.MathUtils.clamp(angle * 1.5, -1, 1),
    boost: false, drift: false, jump: false,
  };
  // Prefer forward turns for wide cross-court trips; reverse only for a nearby target behind us.
  const reverse = Math.abs(angle) > 2.15 && distance < 20;
  const steering = reverse ? -(angle - Math.sign(angle) * Math.PI) : angle;
  const targetSpeed = Math.min(maxSpeed, Math.max(0, distance - 1) * 2.4) * (reverse ? -1 : 1);
  return {
    throttle: THREE.MathUtils.clamp((targetSpeed - car.vel.dot(fwd)) / 12, -1, 1),
    steer: distance < 1 ? 0 : THREE.MathUtils.clamp(steering * 2.2, -1, 1),
    boost: distance > 30 && !reverse && Math.abs(angle) < 0.3,
    drift: Math.abs(steering) > 1.15 && car.vel.lengthSq() > 225,
    // Drive into position first, then jump to make contact. No jump-only pursuit from far away.
    jump: jump && distance < 7,
  };
}

/** Bounded physical reverse/turn recovery, not a teleport or perpetual patrol override.
 * Fields live on each car; the output is one engine scratch input, not a per-frame allocation.
 * Deliberate idle/braking/goalkeeper poses do not trigger recovery. GoCar keeps its own planner recovery.
 */
export function recoverAiMotion(car: CarState, input: CarInput, dt: number, out: CarInput): CarInput {
  if (car.isPlayer) return input;
  if (car.aiRecoveryTime && car.aiRecoveryTime > 0) {
    if (!car.grounded || Math.abs(input.throttle) < 0.05 && !input.boost) { car.aiRecoveryTime = 0; return input; }
    car.aiRecoveryTime = Math.max(0, car.aiRecoveryTime - dt);
    out.throttle = car.aiRecoveryThrottle ?? -0.8;
    out.steer = car.idx % 2 ? 0.85 : -0.85;
    out.boost = false; out.jump = false; out.drift = false;
    return out;
  }
  const trying = Math.abs(input.throttle) > 0.4 && car.grounded && !input.jump;
  const speedSq = car.vel.x * car.vel.x + car.vel.z * car.vel.z;
  car.aiStallTime = trying && speedSq < 2.25 ? (car.aiStallTime ?? 0) + dt : 0;
  if (car.aiStallTime > 1.25) {
    car.aiStallTime = 0;
    car.aiRecoveryTime = 0.65;
    car.aiRecoveryThrottle = -Math.sign(input.throttle) * 0.8;
  }
  return input;
}

/** Extend the shared short-horizon ball prediction to a car's likely arrival time. */
export function predictAiIntercept(
  predictedBall: THREE.Vector3,
  predictedVelocity: THREE.Vector3,
  carPosition: THREE.Vector3,
  carSpeed: number,
  gravity: number,
  anticipation: number,
  bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number },
  out: THREE.Vector3,
): THREE.Vector3 {
  const distance = predictedBall.distanceTo(carPosition);
  const arrival = THREE.MathUtils.clamp(
    distance / Math.max(26, 31 + Math.min(36, carSpeed) * 0.2) * anticipation,
    0.56,
    1.25,
  );
  const extraTime = arrival - 0.56;
  out.set(
    predictedBall.x + predictedVelocity.x * extraTime,
    predictedBall.y + predictedVelocity.y * extraTime - 0.5 * gravity * extraTime * extraTime,
    predictedBall.z + predictedVelocity.z * extraTime,
  );
  out.x = THREE.MathUtils.clamp(out.x, bounds.minX, bounds.maxX);
  out.y = THREE.MathUtils.clamp(out.y, bounds.minY, bounds.maxY);
  out.z = THREE.MathUtils.clamp(out.z, bounds.minZ, bounds.maxZ);
  return out;
}

/** Receiving team is known at contact, before the ball crosses the net. */
export function tennisCoverTarget(slot: number, perTeam: number, side: number, ballX: number, ballDepth: number): { x: number; z: number } {
  const cols = Math.min(4, perTeam);
  return {
    x: THREE.MathUtils.clamp((slot % cols - (cols - 1) / 2) * (56 / cols) + ballX * 0.4 + (Math.floor(slot / cols) % 2 ? -4 : 4), -32, 32),
    z: side * THREE.MathUtils.clamp(23 + Math.floor(slot / cols) * 14 + ballDepth * 0.14, 15, 61),
  };
}

/** Let a serve bounce even when grounded cars could accidentally volley it. Mutates an existing target. */
export function avoidTennisServeLane(target: { x: number; z: number }, aimX: number, depth: number, side: number, slot: number): void {
  if (Math.abs(target.x - aimX) < 9) {
    const offset = slot % 2 ? -10 : 10;
    target.x = THREE.MathUtils.clamp(aimX + offset, -34, 34);
    if (Math.abs(target.x - aimX) < 9) target.x = THREE.MathUtils.clamp(aimX - offset, -34, 34);
  }
  target.z = side * Math.max(Math.abs(target.z), Math.min(65, depth + 10));
}

/** Do not reserve the only intercept assignment for an idle, distant human teammate. */
export function tennisChaser(cars: readonly CarState[], receivingTeam: TeamId, x: number, depth: number): number {
  let chaser = -1, best = Infinity;
  for (const car of cars) if (car.team === receivingTeam) {
    const d = (car.pos.x - x) ** 2 + (Math.abs(car.pos.z) - depth) ** 2;
    if (car.isPlayer && d > 100 && car.vel.lengthSq() < 16) continue;
    if (d < best) { best = d; chaser = car.idx; }
  }
  return chaser;
}

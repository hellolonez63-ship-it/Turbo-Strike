import * as THREE from 'three';
import type { BallState } from './types';

/**
 * Net systems retain the previous frame's ball position so they can do swept
 * contacts after arena physics. If a kickoff, score, replay seek, or mode reset
 * moved the same BallState object, do not interpret that discontinuity as a
 * high-speed shot through the net.
 */
export function isContinuousBallSweep(
  previous: THREE.Vector3,
  current: THREE.Vector3,
  velocity: THREE.Vector3,
  radius: number,
  dt: number,
): boolean {
  if (![previous.x, previous.y, previous.z, current.x, current.y, current.z,
    velocity.x, velocity.y, velocity.z, radius, dt].every(Number.isFinite)) return false;
  const travel = previous.distanceTo(current);
  // A rebound may cover up to twice the free-flight distance in one frame. Keep
  // a generous minimum for frame jitter, but reject resets/seeks across an arena.
  const maxTravel = Math.max(24, Math.max(0, radius) * 4 + velocity.length() * Math.max(0, dt) * 2 + 8);
  return travel <= maxTravel;
}

/** Keep rendered balls in lockstep with post-physics cloth collision corrections. */
export function syncNetCorrectedBallVisual(ball: Pick<BallState, 'pos' | 'mesh' | 'shadowRing'> | undefined): void {
  if (!ball?.pos) return;
  if (ball.mesh) ball.mesh.position.copy(ball.pos);
  if (ball.shadowRing) ball.shadowRing.position.set(ball.pos.x, 0.09, ball.pos.z);
}

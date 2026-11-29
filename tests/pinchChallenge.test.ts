import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ArenaEngine } from '../src/game/arenaEngine';
import { menuArenaCategory } from '../src/components/MainMenu';
import { ARENA_MODES } from '../src/game/menuModes';
import type { CarState } from '../src/game/types';

test('Pinch Challenge is listed as a selectable training arena', () => {
  const mode = ARENA_MODES.find(({ id }) => id === 'pinch_challenge');
  assert.ok(mode);
  assert.equal(mode.name, 'PINCH CHALLENGE');
  assert.match(mode.sub, /AI.*distance.*speed/i);
  assert.equal(menuArenaCategory('pinch_challenge'), 'sports');
});

test('Pinch Challenge starts an attempt only when player and AI hit together, then keeps the best result', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const banners: string[] = [];
  Object.assign(engine, {
    arenaMode: 'pinch_challenge',
    playElapsed: 3,
    ball: { pos: new THREE.Vector3(0, 3, 0), vel: new THREE.Vector3(15, 0, 0) },
    pinchFirstHitCar: -1,
    pinchFirstHitAt: Number.NEGATIVE_INFINITY,
    pinchFirstHitPos: new THREE.Vector3(),
    pinchLaunchOrigin: new THREE.Vector3(),
    pinchAttemptActive: false,
    pinchAttemptElapsed: 0,
    pinchQuietElapsed: 0,
    pinchCurrentDistance: 0,
    pinchAttemptPeakKph: 0,
    pinchLastDistance: 0,
    pinchLastPeakKph: 0,
    pinchBestDistance: 0,
    pinchBestPeakKph: 0,
    pinchResetTimer: 0,
    showBanner: (title: string) => banners.push(title),
  });
  const state = engine as unknown as Record<string, unknown>;
  const record = (engine as unknown as { recordPinchContact: (car: CarState) => void }).recordPinchContact.bind(engine);
  const update = (engine as unknown as { updatePinchChallenge: (dt: number) => void }).updatePinchChallenge.bind(engine);
  const player = { idx: 0, team: 'blue' } as CarState;
  const ai = { idx: 1, team: 'blue' } as CarState;

  record(player);
  assert.equal(state.pinchAttemptActive, false, 'a solo hit should not count as a pinch');
  state.playElapsed = 3.4;
  const ball = state.ball as { pos: THREE.Vector3; vel: THREE.Vector3 };
  ball.pos.set(2, 3, 0);
  record(ai);
  assert.equal(state.pinchAttemptActive, true);
  assert.equal((state.pinchLaunchOrigin as THREE.Vector3).x, 0);

  ball.pos.set(28, 3, 0);
  ball.vel.set(70, 0, 0);
  update(0.2);
  assert.equal(state.pinchCurrentDistance, 28);
  update(9);
  assert.equal(state.pinchAttemptActive, false);
  assert.equal(state.pinchLastDistance, 28);
  assert.equal(state.pinchBestDistance, 28);
  assert.equal(state.pinchBestPeakKph, 154);
  assert.ok(banners.some((title) => title.startsWith('PINCH')));
});

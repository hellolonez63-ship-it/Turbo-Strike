import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ArenaEngine } from '../src/game/arenaEngine';
import { clampPrivateBallCount, normalizePrivateMatchSettings, PRIVATE_BALL_PRESETS, PRIVATE_MATCH_MAX_BALLS } from '../src/game/privateMatch';

test('private match ball counts clamp safely from one through the 100-ball cap', () => {
  assert.deepEqual(PRIVATE_BALL_PRESETS, [1, 2, 5, 10, 25, 100]);
  assert.equal(clampPrivateBallCount(Number.NaN), 1);
  assert.equal(clampPrivateBallCount(0), 1);
  assert.equal(clampPrivateBallCount(4.6), 5);
  assert.equal(clampPrivateBallCount(101), PRIVATE_MATCH_MAX_BALLS);
});

test('private balls separate and exchange normal impulse when they collide', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine;
  const resolvePair = (engine as unknown as { resolvePrivateBallPair: (...args: unknown[]) => void }).resolvePrivateBallPair.bind(engine);
  const posA = new THREE.Vector3(0, 4, 0);
  const velA = new THREE.Vector3(8, 0, 0);
  const posB = new THREE.Vector3(4, 4, 0);
  const velB = new THREE.Vector3(-8, 0, 0);
  resolvePair(posA, velA, 3, posB, velB, 3, 0.85);
  assert.ok(posB.x - posA.x >= 6);
  assert.ok(velA.x < 0);
  assert.ok(velB.x > 0);
});

test('private match settings deduplicate known mutations and retain the selected mode', () => {
  const settings = normalizePrivateMatchSettings({
    enabled: true,
    mode: 'hoops_tower',
    ballCount: 25,
    mutations: ['moon_gravity', 'moon_gravity', 'super_bounce', 'unknown_mutation'] as never[],
  });
  assert.equal(settings.enabled, true);
  assert.equal(settings.mode, 'hoops_tower');
  assert.equal(settings.ballCount, 25);
  assert.deepEqual(settings.mutations, ['moon_gravity', 'super_bounce']);
});

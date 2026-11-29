import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { applyImpactAngularImpulse } from '../src/game/ballPhysics';

test('a centered impact does not invent spin around the sphere center', () => {
  const spin = new THREE.Vector3();
  applyImpactAngularImpulse(
    spin,
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(),
    new THREE.Vector3(0, 0, 30),
    3,
  );
  assert.ok(spin.length() < 1e-8);
});

test('off-center impact spin follows the angular impulse lever arm and reverses with the slice', () => {
  const normal = new THREE.Vector3(1, 0, 0);
  const incoming = new THREE.Vector3();
  const outgoing = new THREE.Vector3(0, 0, 20);
  const forwardSpin = new THREE.Vector3();
  applyImpactAngularImpulse(forwardSpin, normal, incoming, outgoing, 3);
  assert.ok(forwardSpin.y > 0);
  assert.ok(Math.abs(forwardSpin.x) < 1e-8 && Math.abs(forwardSpin.z) < 1e-8);

  const reverseSpin = new THREE.Vector3();
  applyImpactAngularImpulse(reverseSpin, normal, incoming, outgoing.clone().negate(), 3);
  assert.ok(reverseSpin.y < 0);
  assert.ok(Math.abs(reverseSpin.y + forwardSpin.y) < 1e-8);
});

test('impact spin scales with the change in ball velocity and inverse ball radius', () => {
  const normal = new THREE.Vector3(0.6, 0, 0.8);
  const incoming = new THREE.Vector3();
  const slow = new THREE.Vector3(0, 0, 10);
  const fast = new THREE.Vector3(0, 0, 20);
  const large = new THREE.Vector3();
  const small = new THREE.Vector3();
  const faster = new THREE.Vector3();
  applyImpactAngularImpulse(large, normal, incoming, slow, 4);
  applyImpactAngularImpulse(small, normal, incoming, slow, 2);
  applyImpactAngularImpulse(faster, normal, incoming, fast, 4);
  assert.ok(Math.abs(small.y) > Math.abs(large.y));
  assert.ok(Math.abs(faster.y) > Math.abs(large.y));
});

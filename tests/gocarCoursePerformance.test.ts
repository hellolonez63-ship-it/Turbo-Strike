import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { GocarWorld, buildGocarCourseSpecs } from '../src/game/gocar';
import { MinPriorityQueue } from '../src/game/minPriorityQueue';

function navigationWorld(): GocarWorld {
  const world = Object.create(GocarWorld.prototype) as GocarWorld;
  Object.assign(world, { holes: buildGocarCourseSpecs(42), carNavCache: new Map() });
  return world;
}

test('priority queue matches stable sorted order including duplicates and ties', () => {
  const heap = new MinPriorityQueue();
  const values = Array.from({ length: 3000 }, (_, i) => ({ value: i, priority: (i * 7919) % 53 }));
  values.forEach(({ value, priority }) => heap.push(value, priority));
  const expected = [...values].sort((a, b) => a.priority - b.priority);
  assert.deepEqual(expected.map(() => heap.pop()), expected.map((e) => e.value));
  assert.equal(heap.size, 0);
  assert.equal(heap.pop(), undefined);
  heap.push(42, 1);
  assert.equal(heap.pop(), 42);
});

test('optimized routes match pre-optimization fixtures for all 20 course holes', () => {
  // Captured from the pre-optimization planner with seed 42, including blocked routes.
  const cases = JSON.parse(readFileSync(new URL('./fixtures/gocarRoutes.json', import.meta.url), 'utf8'));
  const world = navigationWorld();
  for (let repeat = 0; repeat < 2; repeat++) {
    for (const entry of cases) {
      assert.deepEqual(world.planCarRoute(...entry.args as [number, number, number, number, number]), entry.expected);
    }
  }
});

test('racers share bounded static grids without leaking per-query start/goal overrides', () => {
  const world = navigationWorld() as any;
  let checks = 0;
  const original = world.isPointClear.bind(world);
  world.isPointClear = (...args: unknown[]) => { checks++; return original(...args); };
  // Force a known obstructed route; fixtures cover all holes and populate both water policies as needed.
  const cases = JSON.parse(readFileSync(new URL('./fixtures/gocarRoutes.json', import.meta.url), 'utf8'));
  const query = cases.find((entry: any) => entry.expected.blockedDirect);
  world.planCarRoute(...query.args);
  const coldChecks = checks;
  const snapshots = [...world.carNavCache.values()].map((grid: Uint8Array) => grid.slice());
  checks = 0;
  world.planCarRoute(...query.args);
  assert.ok(checks < coldChecks, `${checks} warm checks vs ${coldChecks} cold checks`);
  assert.deepEqual([...world.carNavCache.values()], snapshots);
  assert.ok(world.carNavCache.size <= 40);
});

test('hidden courses skip transforms, while gates, windmills, and newly visible holes keep updating', () => {
  const context = new Proxy({}, { get: (_, prop) => String(prop).startsWith('create')
    ? () => ({ addColorStop() {} }) : () => {} });
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => context }) } });
  const world = new GocarWorld(4, false, 4, 42);
  const internals = world as any;
  try {
    assert.equal(world.holes.length, 20);
    world.update(1 / 60, 0, 0);
    const hidden = internals.holeGroups[10] as THREE.Group;
    const hiddenChild = hidden.children[0];
    let hiddenVisits = 0;
    const original = hiddenChild.updateMatrixWorld.bind(hiddenChild);
    hiddenChild.updateMatrixWorld = (force) => { hiddenVisits++; original(force); };
    world.group.updateMatrixWorld(true);
    assert.equal(hiddenVisits, 0);
    assert.equal(hiddenChild.matrixAutoUpdate, false);
    // Changing the active hole restores its world transforms before drawing.
    world.update(1 / 60, 10, 0);
    world.group.updateMatrixWorld(true);
    assert.ok(hiddenVisits > 0);
    for (const gate of world.movingGates) assert.equal(gate.mesh.matrixAutoUpdate, true);
    for (const mill of world.windmills) assert.equal(mill.bladeGroup.matrixAutoUpdate, true);
    const hi = world.movingGates[0].holeIndex;
    world.update(0.2, hi, 0);
    world.group.updateMatrixWorld(true);
    const gate = world.movingGates[0];
    assert.equal(gate.mesh.matrix.elements[12], gate.mesh.position.x);
    const mill = world.windmills.find((m) => m.holeIndex === hi);
    if (mill) {
      const expected = new THREE.Matrix4().compose(mill.bladeGroup.position, mill.bladeGroup.quaternion, mill.bladeGroup.scale);
      assert.ok(mill.bladeGroup.matrix.equals(expected));
    }
    const visible = internals.holeGroups.filter((g: THREE.Group) => g.visible);
    assert.ok(visible.length <= 3);
  } finally {
    world.dispose();
  }
});

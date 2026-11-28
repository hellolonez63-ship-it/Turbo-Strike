import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GOCAR_CHAOS_POWERS,
  GOCAR_CHAOS_POWER_COUNT,
  GOCAR_LUCKY_BLOCKS_PER_HOLE,
  GOCAR_POWERS,
  buildGocarCourseSpecs,
  createGocarChaosModifiers,
  updateGocarChaosModifiers,
} from '../src/game/gocar';

test('GoCar now seeds fifteen extra lucky blocks per hole, clear of each other', () => {
  assert.equal(GOCAR_LUCKY_BLOCKS_PER_HOLE, 18);
  for (const seed of [1, 42, 9081]) {
    const holes = buildGocarCourseSpecs(seed);
    assert.equal(holes.length, 20);
    for (const hole of holes) {
      assert.equal(hole.luckyBlocks.length, GOCAR_LUCKY_BLOCKS_PER_HOLE, `seed ${seed}, hole ${hole.holeNumber}`);
      for (const block of hole.luckyBlocks) {
        assert.ok(Number.isFinite(block.u) && Number.isFinite(block.v));
        assert.ok(block.v >= 42 && block.v <= hole.length - 14);
      }
      for (let i = 0; i < hole.luckyBlocks.length; i++) {
        for (let j = i + 1; j < hole.luckyBlocks.length; j++) {
          const a = hole.luckyBlocks[i];
          const b = hole.luckyBlocks[j];
          assert.ok(Math.hypot(a.u - b.u, a.v - b.v) >= 3.2 - 1e-6, `overlapping blocks in hole ${hole.holeNumber}`);
        }
      }
    }
  }
});

test('260 tiered chaos powers are unique, selectable and mapped to live effect families', () => {
  assert.equal(GOCAR_CHAOS_POWER_COUNT, 260);
  assert.equal(GOCAR_CHAOS_POWERS.length, 260);
  assert.equal(GOCAR_POWERS.length, 88 + 260);
  assert.equal(new Set(GOCAR_POWERS.map((power) => power.id)).size, GOCAR_POWERS.length);
  assert.ok(GOCAR_CHAOS_POWERS.every((power) => power.chaosFamily && power.chaosTier && power.desc.includes('affects every racer')));

  const modifiers = createGocarChaosModifiers();
  updateGocarChaosModifiers(['chaos_003', 'chaos_009', 'chaos_011', 'chaos_260'], modifiers);
  assert.equal(modifiers.reverse_steering, 0.9);
  assert.equal(modifiers.steering_jam, 0.1);
  assert.equal(modifiers.random_chaos, 1);
  updateGocarChaosModifiers([], modifiers);
  assert.equal(Object.values(modifiers).every((value) => value === 0), true);
});

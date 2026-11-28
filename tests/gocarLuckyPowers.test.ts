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
  scoreGocarAiBallTarget,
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

test('610 tiered chaos powers include 350 new powers, are unique and mapped to live effect families', () => {
  assert.equal(GOCAR_CHAOS_POWER_COUNT, 610);
  assert.equal(GOCAR_CHAOS_POWERS.length, 610);
  assert.equal(GOCAR_POWERS.length, 88 + 610);
  assert.equal(new Set(GOCAR_POWERS.map((power) => power.id)).size, GOCAR_POWERS.length);
  assert.equal(new Set(GOCAR_CHAOS_POWERS.map((power) => power.chaosFamily)).size, 61);
  assert.ok(GOCAR_CHAOS_POWERS.every((power) => power.chaosFamily && power.chaosTier && power.desc.includes('affects every racer')));
  assert.equal(GOCAR_CHAOS_POWERS.at(-1)?.id, 'chaos_610');

  const modifiers = createGocarChaosModifiers();
  updateGocarChaosModifiers(['chaos_003', 'chaos_009', 'chaos_011', 'chaos_260', 'chaos_261', 'chaos_610'], modifiers);
  assert.equal(modifiers.ball_reverse_roll, 0.9);
  assert.equal(modifiers.ball_steering_wobble, 0.1);
  assert.equal(modifiers.ball_random_chaos, 1);
  assert.equal(modifiers.ball_brake_lock, 0.1);
  assert.equal(modifiers.cup_surge, 1);
  const carSpeedFamilies = new Set(['boost_drain', 'car_boost_surge', 'car_rubberband', 'car_speed_cap', 'car_speed_burst']);
  const chaosFamilies = new Set(GOCAR_CHAOS_POWERS.map((power) => power.chaosFamily));
  assert.deepEqual(
    [...chaosFamilies].filter((family) => family?.startsWith('car_') || family === 'boost_drain').sort(),
    [...carSpeedFamilies].sort(),
  );
  assert.equal(GOCAR_POWERS.some((power) => [
    'super_jump', 'hyper_jump', 'oil_slick', 'turbo_glide', 'ice_traction', 'sticky_tires', 'monster_truck', 'featherweight_car',
  ].includes(power.id)), false);
  assert.ok(GOCAR_POWERS.find((power) => power.id === 'ball_super_jump')?.desc.includes('Ball'));
  assert.ok(GOCAR_POWERS.find((power) => power.id === 'ball_hyper_jump')?.desc.includes('balls'));
  updateGocarChaosModifiers([], modifiers);
  assert.equal(Object.values(modifiers).every((value) => value === 0), true);
});

test('GoCar AI target scoring favors reachable balls rolling toward the cup', () => {
  const goodLine = scoreGocarAiBallTarget({
    carDistance: 18, cupDistance: 46, ballSpeed: 24, cupAlignment: 0.96,
    alreadySinking: false, clearLineToCup: true,
  });
  const runaway = scoreGocarAiBallTarget({
    carDistance: 18, cupDistance: 46, ballSpeed: 24, cupAlignment: -0.9,
    alreadySinking: false, clearLineToCup: true,
  });
  const blocked = scoreGocarAiBallTarget({
    carDistance: 18, cupDistance: 46, ballSpeed: 8, cupAlignment: 0,
    alreadySinking: false, clearLineToCup: false,
  });
  assert.ok(goodLine < runaway);
  assert.ok(goodLine < blocked);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { avoidTennisServeLane, driveToTarget, predictAiIntercept, recoverAiMotion, tennisChaser, tennisCoverTarget } from '../src/game/aiMovement';
import { ArenaEngine } from '../src/game/arenaEngine';
import { BaseballContestant, baseballFieldX } from '../src/game/batSports';
import { difficultyProfile } from '../src/game/difficulty';
import type { CarInput } from '../src/game/types';

const idle = (): CarInput => ({ throttle: 0, steer: 0, boost: false, jump: false, drift: false });
test('challenger AI extends its ball read to its arrival time and respects arena bounds', () => {
  const predicted = new THREE.Vector3(0, 12, 48);
  const velocity = new THREE.Vector3(12, 0, 20);
  const out = new THREE.Vector3();
  const result = predictAiIntercept(predicted, velocity, new THREE.Vector3(), 24, 17.5, 1.2,
    { minX: -2, maxX: 2, minY: 3, maxY: 40, minZ: -50, maxZ: 60 }, out);
  assert.equal(result, out);
  assert.equal(out.x, 2);
  assert.equal(out.z, 60);
  assert.ok(out.y < predicted.y, 'the read should account for gravity while the car drives in');
});

function engine() {
  const e = Object.create(ArenaEngine.prototype) as any;
  Object.assign(e, { arenaMode: 'volleycar', aiDifficulty: 'normal', playElapsed: 0, aiMovementInput: idle(), difficultyInput: idle(),
    arena: { HALF_W: 100, HALF_L: 100, HEIGHT: 80, CORNER_R: 8, RAMP_R: 5 },
    pinballBumpers: [], boostPads: [], cars: [], simFrameCounter: 0, spawnBoostFlame() {}, pushReplaySound() {},
    sound: { setBoost() {}, playJump() {}, playHit() {} } });
  const c = e.createCar(1, 'bot', 'BOT', 'orange', false, 'apex_gt');
  c.pos.set(0, 1.05, 35); e.cars = [c]; return { e, c };
}

test('a live match AI turns instead of reversing straight away from the ball', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  Object.assign(e, {
    arenaMode: 'normal', gameMode: '1v1', aiDifficulty: 'normal', playElapsed: 1, tacticsFrameCounter: 0,
    arena: { HALF_W: 100, HALF_L: 100, HEIGHT: 80, GOAL_H: 12, GOAL_HALF_W: 14 },
    ball: { pos: new THREE.Vector3(0, 3, 0), vel: new THREE.Vector3(), radius: 3 },
    aiPredBall: new THREE.Vector3(), aiPredVel: new THREE.Vector3(),
    aiIncomingGoalX: { blue: null, orange: null }, aiIncomingGoalY: { blue: 2, orange: 2 },
    mysteryMatch: null, assignedCarsBuf: new Set(), rolePoolBuf: [], botsBuf: [],
    gridHead: new Int32Array(48 * 64).fill(-1), gridNext: new Int32Array(1).fill(-1),
    gridCols: 48, gridRows: 64, carGridInvCell: 1 / 12,
  });
  const bot = e.createCar(1, 'o1', 'BOT', 'orange', false, 'apex_gt');
  bot.pos.set(0, 1.05, -30);
  bot.quat.identity(); // Faces away from the orange attack direction.
  e.cars = [bot];
  e.precomputeTactics();
  const input = e.getAIInput(bot);
  assert.ok(input.throttle < 0);
  assert.ok(Math.abs(input.steer) > 0.5, 'the bot should turn while reversing, not back up in a straight line');
});

test('a lone AI teammate on a two-player team is assigned to attack and support the human', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  const human = { team: 'blue', isPlayer: true, pos: new THREE.Vector3(0, 1, 30), vel: new THREE.Vector3() };
  const teammate: any = { team: 'blue', isPlayer: false, pos: new THREE.Vector3(8, 1, 20), vel: new THREE.Vector3() };
  Object.assign(e, {
    arenaMode: 'normal', arena: { HALF_W: 42, HALF_L: 68, HEIGHT: 40, GOAL_HALF_W: 12 },
    ball: { pos: new THREE.Vector3(0, 4, 0), vel: new THREE.Vector3(0, 0, -16), radius: 3 },
    aiPredBall: new THREE.Vector3(), aiPredVel: new THREE.Vector3(),
    aiIncomingGoalX: { blue: null, orange: null }, aiIncomingGoalY: { blue: 2, orange: 2 },
    tacticsFrameCounter: 0, cars: [human, teammate], mysteryMatch: null,
    assignedCarsBuf: new Set(), rolePoolBuf: [], botsBuf: [],
  });
  e.precomputeTactics();
  assert.equal(teammate.aiRole, 'striker');
  assert.equal(teammate.aiChallengeBall, true);
});

test('actual car physics closes distance to off-axis, behind and mirrored court targets', () => {
  for (const level of ['easy', 'normal', 'hard', 'expert']) for (const [x, z] of [[24, 50], [-24, 50], [26, 15], [-26, 15], [0, 58], [0, -20]]) {
    const { e, c } = engine(); e.aiDifficulty = level;
    const start = Math.hypot(x - c.pos.x, z - c.pos.z);
    let travelled = 0;
    for (let i = 0; i < 720; i++) {
      const px = c.pos.x, pz = c.pos.z;
      e.playElapsed += 1 / 60;
      e.updateCar(c, driveToTarget(c, x, z, false, 26 * difficultyProfile(level).movement), 1 / 60);
      travelled += Math.hypot(c.pos.x - px, c.pos.z - pz);
    }
    const error = Math.hypot(x - c.pos.x, z - c.pos.z);
    assert.ok(travelled > start * 0.7, `${level}: actual travel ${travelled}, target ${x},${z}`);
    assert.ok(error < 4, `${level}: target ${x},${z}, final error ${error}`);
  }
});

test('a moving target makes the car cross court rather than jump in place', () => {
  const { e, c } = engine();
  const extremes: number[] = [];
  for (const target of [-25, 25, -18]) {
    for (let n = 0; n < 600; n++) { e.playElapsed += 1 / 60; e.updateCar(c, driveToTarget(c, target, 42), 1 / 60); }
    extremes.push(c.pos.x);
  }
  assert.ok(extremes[0] < -20); assert.ok(extremes[1] > 20); assert.ok(extremes[2] < -13);
});

test('sports bots drive before jumping, and airborne inputs level the nose', () => {
  const { c } = engine();
  assert.equal(driveToTarget(c, 25, 35, true).jump, false);
  assert.equal(driveToTarget(c, 3, 35, true).jump, true);
  c.grounded = false; c.quat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.5);
  const air = driveToTarget(c, 25, 35, true);
  assert.ok(air.throttle > 0); assert.equal(air.jump, false); assert.equal(air.boost, false);
  c.quat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.5);
  assert.ok(driveToTarget(c, -25, 35).throttle < 0);
});

test('bounded reverse-turn recovery triggers on commanded stalls but never on idle or human cars', () => {
  const { c } = engine(), out = idle(), drive = { ...idle(), throttle: 1 };
  for (let i = 0; i < 90; i++) recoverAiMotion(c, drive, 1 / 60, out);
  assert.ok((c.aiRecoveryTime ?? 0) > 0);
  const input = recoverAiMotion(c, drive, 1 / 60, out);
  assert.equal(input, out); assert.equal(input.throttle, -0.8); assert.equal(input.boost, false); assert.equal(input.jump, false);
  for (let i = 0; i < 60; i++) recoverAiMotion(c, drive, 1 / 60, out);
  assert.equal(c.aiRecoveryTime, 0);
  c.aiStallTime = 0;
  for (let i = 0; i < 600; i++) recoverAiMotion(c, idle(), 1 / 60, out);
  assert.equal(c.aiStallTime, 0); assert.equal(c.aiRecoveryTime, 0);
  c.isPlayer = true;
  assert.equal(recoverAiMotion(c, drive, 10, out), drive); assert.equal(c.aiRecoveryTime, 0);
});

test('normal movement and airborne/jump decisions cannot accumulate false stuck recovery', () => {
  const { c } = engine(); c.vel.set(5, 0, 0);
  const drive = { ...idle(), throttle: 1 }, out = idle();
  for (let i = 0; i < 300; i++) recoverAiMotion(c, drive, 1 / 60, out);
  assert.equal(c.aiRecoveryTime ?? 0, 0);
  c.vel.set(0, 0, 0); c.grounded = false;
  for (let i = 0; i < 300; i++) recoverAiMotion(c, drive, 1 / 60, out);
  assert.equal(c.aiRecoveryTime ?? 0, 0);
});

test('tennis support formation follows play while remaining on a single shared half-court', () => {
  for (const count of [1, 2, 3, 4, 5, 10, 11]) for (const side of [-1, 1]) for (let slot = 0; slot < count; slot++) {
    const left = tennisCoverTarget(slot, count, side, -25, 15), right = tennisCoverTarget(slot, count, side, 25, 60);
    assert.ok(right.x > left.x); assert.ok(Math.abs(left.x) <= 32); assert.ok(Math.abs(right.x) <= 32);
    assert.ok(left.z * side >= 15 && right.z * side <= 61); assert.notEqual(left.z, right.z);
  }
});

test('baseball AI makes bounded batting-box footwork on its own field without teleporting', () => {
  const { c } = engine(); const p = new BaseballContestant(4, c, new THREE.Vector3(), new THREE.Vector3(), new THREE.Group());
  let distance = 0, maxStep = 0;
  // Stop before a new-pitch reset so reset teleports do not count as locomotion.
  for (let i = 0; i < 240; i++) {
    const x = c.pos.x, z = c.pos.z; p.step(1 / 60, false, true);
    const step = Math.hypot(c.pos.x - x, c.pos.z - z); distance += step; maxStep = Math.max(maxStep, step);
    assert.ok(Math.abs(c.pos.x - baseballFieldX(4)) <= 10); assert.ok(c.pos.z >= 46 && c.pos.z <= 60);
  }
  assert.ok(distance > 3); assert.ok(maxStep < 0.15);
});

test('tennis receivers leave the mandatory bounce corridor clear even beside the sidelines', () => {
  for (const side of [-1, 1]) for (const x of [-33, -20, 0, 20, 33]) for (let slot = 0; slot < 11; slot++) {
    const target = { x, z: side * 30 };
    avoidTennisServeLane(target, x, 40, side, slot);
    assert.ok(Math.abs(target.x - x) >= 9);
    assert.ok(Math.abs(target.x) <= 34);
    assert.ok(target.z * side >= 50 && target.z * side <= 65);
  }
});

test('a deliberate stop cancels pending recovery instead of making an idle bot reverse', () => {
  const { c } = engine(); c.aiRecoveryTime = 0.5;
  const stopped = idle();
  assert.equal(recoverAiMotion(c, stopped, 1 / 60, idle()), stopped);
  assert.equal(c.aiRecoveryTime, 0);
});

test('all ten Volleycar bots physically reposition even before a ball targets their sector', () => {
  for (let index = 1; index <= 10; index++) {
    const { e, c } = engine(); e.gameMode = '11p'; c.idx = index;
    const angle = index * Math.PI * 2 / 11;
    c.pos.set(Math.sin(angle) * 52, 1.05, Math.cos(angle) * 52);
    c.quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    e.ball = { pos: new THREE.Vector3(0, 15, 42), vel: new THREE.Vector3(), radius: 3.2 };
    let path = 0;
    for (let n = 0; n < 300; n++) {
      const x = c.pos.x, z = c.pos.z;
      e.updateCar(c, e.getVolleyFfaAIInput(c), 1 / 60); e.constrainSportsCar(c);
      path += Math.hypot(c.pos.x - x, c.pos.z - z);
    }
    assert.ok(path > 3, `Sector ${index} did not drive: ${path}`);
  }
});

test('tennis selects AI pursuit before crossing instead of assigning remote balls to idle humans', () => {
  const { e, c } = engine(); c.team = 'blue'; c.pos.set(25, 1.05, 50);
  const human = e.createCar(0, 'human', 'YOU', 'blue', true, 'apex_gt'); human.pos.set(0, 1.05, 25);
  const orange = e.createCar(2, 'opponent', 'ORANGE', 'orange', false, 'apex_gt'); orange.pos.set(0, 1.05, -10);
  const cars = [human, c, orange];
  assert.equal(tennisChaser(cars, 'blue', 0, 8), c.idx);
  human.vel.set(0, 0, -5); assert.equal(tennisChaser(cars, 'blue', 0, 8), 0);
  human.vel.set(0, 0, 0); human.pos.z = 12; assert.equal(tennisChaser(cars, 'blue', 0, 8), 0);
  assert.equal(tennisChaser(cars, 'orange', 0, 8), 2);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { ArenaEngine } from '../src/game/arenaEngine';
import { BowlingGame } from '../src/game/sportsRules';
import { SportsWorld, isSportsMode, type SportsMode } from '../src/game/sportsWorld';
import { SportsScoreboard } from '../src/components/SportsScoreboard';
import { BASE_BALL_R } from '../src/game/types';

function harness(mode: SportsMode): any {
  const world = new SportsWorld(mode);
  const e = Object.create(ArenaEngine.prototype) as any;
  const player = { team: 'blue', isPlayer: true, pos: new THREE.Vector3(), vel: new THREE.Vector3(), quat: new THREE.Quaternion(), groundNormal: new THREE.Vector3() };
  Object.assign(e, {
    arenaMode: mode, sportsWorld: world, bowlingGame: new BowlingGame(),
    sportsServing: 'blue', sportsNewRack: true, sportsPause: 0,
    scoreBlue: 0, scoreOrange: 0, phase: 'play', matchRunning: true,
    cars: [player], playerCar: player, prevSubstepBallPos: new THREE.Vector3(),
    ball: { pos: new THREE.Vector3(), vel: new THREE.Vector3(), angVel: new THREE.Vector3(), radius: BASE_BALL_R,
      mesh: new THREE.Group(), shadowRing: new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial()) },
    arena: { HALF_W: world.halfW, HALF_L: world.halfL, HEIGHT: world.height, CORNER_R: 0, RAMP_R: 0 },
    sound: { playBeep() {}, setBoost() {}, playHit() {} },
    clearEffects() {}, hideBanner() {}, hideLuckyToast() {}, showBanner() {}, syncCarInstances() {}, emitHudSnapshot() {},
    callbacks: { onGoalScored() {}, onMatchEnd() {} },
  });
  return e;
}

test('bowling deliveries knock moving pins into other pins; cleared pins cannot score twice', () => {
  const w = new SportsWorld('car_bowling');
  try {
    assert.equal(w.pins.length, 10);
    const velocity = new THREE.Vector3(0, 0, -42);
    w.collidePins(new THREE.Vector3(0, BASE_BALL_R, -39), velocity, BASE_BALL_R);
    assert.equal(w.knocked, 1);
    for (let i = 0; i < 180; i++) w.stepPins(1 / 120);
    assert.ok(w.knocked > 1, 'moving pins should cause a chain reaction');
    const standing = w.pins.filter((p) => !p.down).length;
    w.clearFallen();
    assert.equal(w.knocked, 0);
    assert.equal(w.pins.filter((p) => !p.down).length, standing);
    w.resetRack();
    assert.equal(w.pins.filter((p) => p.mesh.visible && !p.down).length, 10);
  } finally { w.dispose(); }
});

test('gutter balls and high airborne deliveries cannot knock standing pins', () => {
  const w = new SportsWorld('car_bowling');
  try {
    w.collidePins(new THREE.Vector3(22, BASE_BALL_R, 10), new THREE.Vector3(0, 0, -40), BASE_BALL_R);
    w.collidePins(new THREE.Vector3(0, BASE_BALL_R, -39), new THREE.Vector3(0, 0, -40), BASE_BALL_R);
    assert.equal(w.knocked, 0);
    assert.equal(w.gutter, true);
    w.resetRack();
    w.collidePins(new THREE.Vector3(0, 25, -39), new THREE.Vector3(0, 0, -40), BASE_BALL_R);
    assert.equal(w.knocked, 0);
  } finally { w.dispose(); }
});

test('sports rack/rally resets preserve the existing Drive model ball', () => {
  for (const mode of ['car_bowling', 'volleycar'] as const) {
    const e = harness(mode);
    const driveModel = new THREE.Group(); driveModel.name = 'Imported Drive GLB';
    e.ball.customModel = driveModel; e.ball.mesh.add(driveModel);
    try {
      e.resetSportsRally(false);
      assert.equal(e.ball.customModel, driveModel);
      assert.equal(driveModel.parent, e.ball.mesh);
      assert.equal(e.phase, 'countdown');
      assert.equal(e.ball.vel.length(), 0);
      assert.equal(e.ball.radius, BASE_BALL_R);
      assert.equal(e.playerCar.boost, 100);
      assert.equal(e.sportsPause, 0);
      e.sportsServing = 'orange';
      e.resetSportsRally(false);
      if (mode === 'volleycar') assert.ok(e.ball.pos.z < 0, 'point winner serves from its own half');
    } finally { e.sportsWorld.dispose(); }
  }
});

test('bowling car foul line and volley half-court constraints apply even in the air', () => {
  const e = harness('car_bowling');
  try {
    const car = e.playerCar;
    car.pos.set(0, 20, -40); car.vel.set(0, 0, -60);
    e.constrainSportsCar(car);
    assert.equal(car.pos.z, -14); assert.equal(car.vel.z, 0);
    e.arenaMode = 'volleycar';
    e.constrainSportsCar(car); assert.equal(car.pos.z, 3);
    car.team = 'orange'; car.pos.z = 20; car.vel.z = 40;
    e.constrainSportsCar(car); assert.equal(car.pos.z, -3); assert.equal(car.vel.z, 0);
  } finally { e.sportsWorld.dispose(); }
});

test('volley net reflects low swept shots but lets high shots cross', () => {
  const e = harness('volleycar');
  try {
    e.prevSubstepBallPos.set(0, 9, 8);
    e.ball.pos.set(0, 9, -8); e.ball.vel.set(0, 0, -100);
    assert.equal(e.stepSportsBall(), false);
    assert.ok(e.ball.pos.z > 0); assert.ok(e.ball.vel.z > 0);
    e.prevSubstepBallPos.set(0, 22, 8);
    e.ball.pos.set(0, 22, -8); e.ball.vel.set(0, 0, -100);
    e.stepSportsBall();
    assert.equal(e.ball.pos.z, -8); assert.equal(e.ball.vel.z, -100);
  } finally { e.sportsWorld.dispose(); }
});

test('volley floor contact scores once, rotates the Drive ball, and preserves deuce', () => {
  const e = harness('volleycar');
  let rotations = 0, ended = 0;
  e.callbacks.onGoalScored = () => rotations++;
  e.callbacks.onMatchEnd = () => ended++;
  try {
    e.scoreBlue = e.scoreOrange = 10;
    e.ball.pos.set(0, 2, -20); e.ball.vel.y = -10;
    assert.equal(e.stepSportsBall(), true);
    assert.equal(e.scoreBlue, 11); assert.equal(e.sportsServing, 'blue');
    e.awardVolleyPoint('blue');
    assert.equal(e.scoreBlue, 11); assert.equal(rotations, 1); assert.equal(ended, 0);
    e.sportsPause = 0; e.awardVolleyPoint('blue');
    assert.equal(e.scoreBlue, 12); assert.equal(ended, 1);
    assert.equal(e.phase, 'over'); assert.equal(e.matchRunning, false);
    e.awardVolleyPoint('orange'); assert.equal(e.scoreOrange, 10);
  } finally { e.sportsWorld.dispose(); }
});

test('sports do not accidentally trigger soccer goals or alter legacy mode identity', () => {
  const e = harness('car_bowling');
  try {
    e.onGoalScored = () => { throw new Error('Soccer goal must not run'); };
    e.ball.pos.set(0, 4, -1000);
    e.checkGoal();
    e.arenaMode = 'volleycar'; e.checkGoal();
    for (const mode of ['normal', 'gocar', 'hoops', 'hyper_pinball']) assert.equal(isSportsMode(mode), false);
  } finally { e.sportsWorld.dispose(); }
});

test('sports arena cleanup disposes each shared geometry/material once and never owns the model ball', () => {
  const w = new SportsWorld('car_bowling');
  const resources = new Set<THREE.BufferGeometry | THREE.Material>();
  w.group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) resources.add(m.geometry);
    if (m.material) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) resources.add(mat);
  });
  let disposed = 0;
  resources.forEach((r) => r.addEventListener('dispose', () => disposed++));
  w.dispose(); w.dispose();
  assert.equal(disposed, resources.size);
});

test('scoreboards render mode-specific scoring and accessible controls', () => {
  const html = renderToStaticMarkup(createElement(SportsScoreboard, {
    sports: { mode: 'volleycar', status: 'BLUE POINT', instruction: 'Jump and spike', serving: 'blue' }, blue: 10, orange: 10,
  }));
  assert.ok(html.includes('FIRST TO 11'));
  assert.ok(html.includes('WIN BY TWO'));
  assert.ok(html.includes('MENU (M)'));
  assert.ok(html.includes('role="status"'));
});

test('bowling rolls rotate Drive models, clear only fallen pins, and refill after a spare', () => {
  const e = harness('car_bowling');
  let rotations = 0;
  e.callbacks.onGoalScored = () => rotations++;
  e.getPlayerInput = () => ({ throttle: 0, steer: 0, boost: false, drift: false, jump: false });
  e.updateCar = () => {};
  e.updateBall = () => {};
  e.rebuildCarSpatialGrid = () => {};
  e.playElapsed = e.simFrameCounter = 0;
  try {
    const finishDelivery = () => {
      e.sportsLaunched = true; e.sportsShotTime = 14;
      e.sportsIdleTime = 14; e.sportsSettleTime = 3;
      e.sportsLastKnocked = e.sportsWorld.knocked;
      e.updateSportsSimulation(1 / 60);
    };
    for (const pin of e.sportsWorld.pins.slice(0, 5)) pin.down = true;
    finishDelivery();
    assert.deepEqual(e.bowlingGame.frames, [[5]]);
    assert.equal(rotations, 1);
    assert.equal(e.sportsNewRack, false);
    e.updateSportsSimulation(3); // celebration -> next roll
    assert.equal(e.phase, 'countdown');
    assert.equal(e.sportsWorld.pins.filter((p: any) => !p.down && !p.removed).length, 5);
    assert.equal(e.sportsWorld.knocked, 0);
    e.phase = 'play';
    for (const pin of e.sportsWorld.pins.filter((p: any) => !p.removed)) pin.down = true;
    finishDelivery();
    assert.equal(rotations, 2);
    assert.equal(e.sportsNewRack, true);
    assert.deepEqual(e.bowlingGame.frames, [[5, 5], []]);
    e.updateSportsSimulation(3);
    assert.equal(e.sportsWorld.pins.filter((p: any) => !p.down && !p.removed).length, 10);
  } finally { e.sportsWorld.dispose(); }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { GoalNet } from '../src/game/goalNet';
import { HoopsNetSystem } from '../src/game/hoopsNet';
import { isContinuousBallSweep, syncNetCorrectedBallVisual } from '../src/game/netCollision';
import type { ArenaDimensions, BallState } from '../src/game/types';

function ballAt(x: number, y: number, z: number, vx: number, vy = 0, vz = 0, radius = 2.5): BallState {
  return {
    pos: new THREE.Vector3(x, y, z),
    vel: new THREE.Vector3(vx, vy, vz),
    radius,
    mesh: new THREE.Group(),
    shadowRing: { position: new THREE.Vector3() },
  } as BallState;
}

function makeArena(goalHeight: number): ArenaDimensions {
  return {
    HALF_W: 52,
    HALF_L: 82,
    HEIGHT: Math.max(38, goalHeight + 2),
    CORNER_R: 16,
    RAMP_R: 7,
    GOAL_HALF_W: 15,
    GOAL_H: goalHeight,
    GOAL_DEPTH: 12,
    BALL_R: 3.1,
  };
}

test('soccar and goal-tower nets catch fast swept shots and exchange momentum with the cloth', () => {
  for (const goalHeight of [12, 1500]) {
    const scene = new THREE.Scene();
    const net = new GoalNet(scene, makeArena(goalHeight), 1, 0x38bdf8);
    const y = goalHeight > 300 ? goalHeight * 0.4 : goalHeight * 0.54;
    const ball = ballAt(0, y, 91, 0, 0, 48);
    net.step(1 / 60, ball, []);
    ball.pos.z = 96;
    net.step(1 / 60, ball, []);
    assert.ok(Math.abs(ball.vel.z) < 48, `goal height ${goalHeight} should absorb some shot momentum`);
    assert.ok(Number.isFinite(ball.pos.z) && Number.isFinite(ball.vel.z));
    net.dispose();
    assert.equal(scene.children.length, 0);
  }
});

function exerciseHoopNet(isTower: boolean): void {
  const scene = new THREE.Scene();
  const rimR = isTower ? 11.5 : 9.5;
  const rimZAbs = isTower ? 65 : 70;
  const rimYBase = isTower ? 16 : 14.5;
  const stepY = 30;
  const netH = isTower ? 7.8 : 7.4;
  const floor = isTower ? 4 : 0;
  const net = new HoopsNetSystem(scene, {
    rimR,
    rimZAbs,
    rimYBase,
    stepY,
    count: isTower ? 50 : 1,
    isTower,
    netH,
  }, new THREE.Texture());
  const t = 0.5;
  const radiusAtContact = rimR * (0.95 * (1 - t) + 0.54 * t - 0.1 * Math.sin(t * Math.PI));
  const y = rimYBase + floor * stepY - netH * t;
  const z = rimZAbs;
  const ball = ballAt(radiusAtContact + 2.4, y, z, -42, 0, 0, 2.0);
  net.step(1 / 60, ball, []);
  ball.pos.x -= 5.0;
  net.step(1 / 60, ball, []);
  assert.ok(Math.abs(ball.vel.x) < 42, `${isTower ? 'tower' : 'standard'} hoop net should absorb swish momentum`);
  assert.ok(Number.isFinite(ball.pos.x) && Number.isFinite(ball.vel.x));
  net.dispose();
  assert.equal(scene.children.length, 0);
}

test('standard and tower hoop nets physically absorb swept swishes instead of only animating', () => {
  exerciseHoopNet(false);
  exerciseHoopNet(true);
});

test('soccar net resolves a swept back-wall impact at contact instead of snapping to the wall plane', () => {
  const scene = new THREE.Scene();
  const net = new GoalNet(scene, makeArena(12), 1, 0x38bdf8);
  const ball = ballAt(0, 6, 90, 0, 0, 360);
  net.step(1 / 60, ball, []);
  ball.pos.z = 96;
  net.step(1 / 60, ball, []);
  assert.ok(ball.vel.z < 0, 'the net should return an incoming ball toward the court');
  assert.ok(ball.pos.z < 91, `the rebound should travel through the remaining frame, got ${ball.pos.z}`);
  assert.ok(Number.isFinite(ball.pos.z));
  net.dispose();
});

test('goal side panels sweep and rebound balls from either side without letting them pass through', () => {
  const scene = new THREE.Scene();
  const net = new GoalNet(scene, makeArena(12), 1, 0x38bdf8);
  const ball = ballAt(10, 6, 90, 360);
  net.step(1 / 60, ball, []);
  ball.pos.x = 16;
  net.step(1 / 60, ball, []);
  assert.ok(ball.vel.x < 0, 'inside-to-outside impact should rebound into the goal mouth');
  assert.ok(ball.pos.x < 14.65, `ball crossed the side net to x=${ball.pos.x}`);

  const outsideBall = ballAt(19, 6, 90, -360);
  net.step(1 / 60, outsideBall, []);
  outsideBall.pos.x = 13;
  net.step(1 / 60, outsideBall, []);
  assert.ok(outsideBall.vel.x > 0, 'outside-to-inside impact should rebound away from the goal mouth');
  assert.ok(outsideBall.pos.x > 14.65, `ball passed through the side net to x=${outsideBall.pos.x}`);
  net.dispose();
  assert.equal(scene.children.length, 0);
});

test('soccar nets collide with and deform for every active ball in the frame', () => {
  const scene = new THREE.Scene();
  const net = new GoalNet(scene, makeArena(12), 1, 0x38bdf8);
  const blueShot = ballAt(-4, 6, 91, 0, 0, 48);
  const orangeShot = ballAt(4, 6, 91, 0, 0, 48);
  net.step(1 / 60, [blueShot, orangeShot], []);
  blueShot.pos.z = 96;
  orangeShot.pos.z = 96;
  net.step(1 / 60, [blueShot, orangeShot], []);
  for (const ball of [blueShot, orangeShot]) {
    assert.ok(Math.abs(ball.vel.z) < 48, 'each ball should exchange momentum with the goal net');
    assert.ok(Number.isFinite(ball.pos.z));
  }
  net.dispose();
  assert.equal(scene.children.length, 0);
});

test('fast hoop-net collisions resolve once and integrate the rebound without a position teleport', () => {
  const scene = new THREE.Scene();
  const rimR = 9.5, rimY = 14.5, rimZ = 70, netH = 7.4;
  const net = new HoopsNetSystem(scene, {
    rimR, rimZAbs: rimZ, rimYBase: rimY, stepY: 30, count: 1, isTower: false, netH,
  }, new THREE.Texture());
  const t = 0.5;
  const shellR = rimR * (0.95 * (1 - t) + 0.54 * t - 0.1 * Math.sin(t * Math.PI));
  const y = rimY - netH * t;
  const ball = ballAt(shellR + 8, y, rimZ, -600, 0, 0, 2);
  net.step(1 / 60, ball, []);
  const sweptEndX = ball.pos.x - 10;
  ball.pos.x = sweptEndX;
  net.step(1 / 60, ball, []);
  assert.ok(Math.abs(ball.pos.x - sweptEndX) < 3.5, `net collision correction teleported ${Math.abs(ball.pos.x - sweptEndX).toFixed(2)} units`);
  assert.ok(Number.isFinite(ball.pos.x) && Number.isFinite(ball.vel.x));
  net.dispose();
});

test('net sweep continuity rejects ball resets/seeks instead of treating them as high-speed net hits', () => {
  const previous = new THREE.Vector3(0, 6, 0);
  const normalStep = new THREE.Vector3(0, 6, 2);
  const teleported = new THREE.Vector3(0, 6, 95);
  assert.ok(isContinuousBallSweep(previous, normalStep, new THREE.Vector3(0, 0, 120), 2.5, 1 / 60));
  assert.equal(isContinuousBallSweep(previous, teleported, new THREE.Vector3(0, 0, 120), 2.5, 1 / 60), false);
});

test('soccar net ignores a discontinuous ball relocation and does not snap it back across the field', () => {
  const scene = new THREE.Scene();
  const net = new GoalNet(scene, makeArena(12), 1, 0x38bdf8);
  const ball = ballAt(0, 6, 0, 0, 0, 120);
  net.step(1 / 60, ball, []);
  ball.pos.set(0, 6, 96);
  const teleportedEnd = ball.pos.clone();
  net.step(1 / 60, ball, []);
  assert.ok(ball.pos.distanceTo(teleportedEnd) < 1e-6, 'stale sweep must not pull the reset ball into the goal net');
  net.dispose();
});

test('hoops net ignores a discontinuous ball relocation near the rim', () => {
  const scene = new THREE.Scene();
  const rimR = 9.5, rimY = 14.5, rimZ = 70, netH = 7.4;
  const net = new HoopsNetSystem(scene, {
    rimR, rimZAbs: rimZ, rimYBase: rimY, stepY: 30, count: 1, isTower: false, netH,
  }, new THREE.Texture());
  const ball = ballAt(0, 2, 0, 0, 0, 80, 2);
  net.step(1 / 60, ball, []);
  const t = 0.5;
  const shellR = rimR * (0.95 * (1 - t) + 0.54 * t - 0.1 * Math.sin(t * Math.PI));
  ball.pos.set(shellR + 1, rimY - netH * t, rimZ);
  const teleportedEnd = ball.pos.clone();
  net.step(1 / 60, ball, []);
  assert.ok(ball.pos.distanceTo(teleportedEnd) < 1e-6, 'stale sweep must not bounce the reset ball off a distant hoop net');
  net.dispose();
});

test('net-corrected positions synchronize the rendered ball and shadow in the same frame', () => {
  const ball = ballAt(0, 0, 0, 0);
  syncNetCorrectedBallVisual(ball);
  ball.pos.set(3, 8, -11);
  syncNetCorrectedBallVisual(ball);
  assert.deepEqual(ball.mesh.position.toArray(), [3, 8, -11]);
  assert.deepEqual(ball.shadowRing.position.toArray(), [3, 0.09, -11]);
});

test('hoop net keeps independent ball paths and prevents upward position snaps', () => {
  const scene = new THREE.Scene();
  const rimR = 9.5, rimY = 14.5, rimZ = 70, netH = 7.4;
  const net = new HoopsNetSystem(scene, {
    rimR, rimZAbs: rimZ, rimYBase: rimY, stepY: 30, count: 1, isTower: false, netH,
  }, new THREE.Texture());
  const t = 0.5;
  const shellR = rimR * (0.95 * (1 - t) + 0.54 * t - 0.1 * Math.sin(t * Math.PI));
  const contactY = rimY - netH * t;
  const main = ballAt(shellR + 3, contactY + 15, rimZ, -42, -12, 0, 2);
  const extra = ballAt(shellR + 3, contactY, rimZ, -42, 0, 0, 2);
  net.step(1 / 60, [main, extra], []);
  main.pos.y -= 1;
  extra.pos.x -= 5;
  net.step(1 / 60, [main, extra], []);
  assert.ok(extra.pos.y <= contactY + 0.4, `extra ball snapped upward to ${extra.pos.y.toFixed(2)}`);
  assert.ok(Math.abs(extra.vel.x) < 42, 'extra ball should exchange momentum with the hoop net');
  net.dispose();
  assert.equal(scene.children.length, 0);
});

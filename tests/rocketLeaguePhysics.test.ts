import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ArenaEngine } from '../src/game/arenaEngine';
import {
  applyRocketSimCarBallContact,
  resetRocketSimFlipOnLanding,
  ROCKETSIM_BALL_DRAG,
  ROCKETSIM_BALL_RESTITUTION,
  ROCKETSIM_BOOST_ACCEL,
  ROCKETSIM_GRAVITY,
  ROCKETSIM_JUMP_IMPULSE,
  ROCKETSIM_FIXED_DT,
  ROCKETSIM_MAX_DRIVE_SPEED_UU,
  ROCKETSIM_MAX_BOOST_SPEED_UU,
  ROCKETSIM_ENGINE_ACCEL_UU,
  ROCKETSIM_BRAKE_ACCEL_UU,
  ROCKETSIM_MAX_CAR_SPEED,
  consumeRocketSimFixedSteps,
  ROCKETSIM_UU_PER_GAME_UNIT,
  rocketSimCurve,
  rocketSimDriveTorqueFactor,
  rocketSimSteeringAngle,
  stepRocketSimCar,
} from '../src/game/rocketLeaguePhysics';
import type { BallState, CarState } from '../src/game/types';

function car(overrides: Partial<CarState> = {}): CarState {
  return {
    idx: 0, id: 'test', name: 'test', team: 'blue', isPlayer: true,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), quat: new THREE.Quaternion(),
    boost: 100, grounded: true, groundNormal: new THREE.Vector3(0, 1, 0),
    jumpsLeft: 2, airTime: 0, flipTimer: 0, flipAxis: new THREE.Vector3(1, 0, 0),
    boostTick: 0, hitCooldown: 0, isBoosting: false,
    aiRole: 'striker', aiSlotIndex: 0, aiRoleTotal: 1, aiChallengeBall: true, aiInputReady: false,
    lastInput: { throttle: 0, steer: 0, boost: false, drift: false, jump: false },
    carModel: 'octane', wheelSpin: 0, steerVisual: 0,
    ...overrides,
  } as CarState;
}

function ball(): BallState {
  return {
    radius: 3.1, pos: new THREE.Vector3(0, 1, -2), vel: new THREE.Vector3(), angVel: new THREE.Vector3(),
    lastTouchTeam: null, lastTouchName: '', mesh: new THREE.Group(), defaultMesh: new THREE.Mesh(),
    defaultTextureBackup: new THREE.CanvasTexture(), customModel: null, shadowRing: new THREE.Mesh(),
  };
}

const neutral = { throttle: 0, steer: 0, boost: false, drift: false, jump: false };

test('RocketSim port is enabled in standard play and Pinch Lab, but leaves arcade mutations alone', () => {
  const engine = Object.create(ArenaEngine.prototype) as {
    arenaMode: string;
    cars: unknown[];
    privateMatchSettings: { enabled: boolean; mutations: unknown[] } | null;
    isGocarMode: () => boolean;
    hasPrivateMutation: (id: string) => boolean;
    usesRocketSimCarPhysics: () => boolean;
    usesRocketSimBallPhysics: () => boolean;
  };
  Object.assign(engine, {
    arenaMode: 'normal', cars: [{}], privateMatchSettings: null,
    isGocarMode: () => false, hasPrivateMutation: () => false,
  });
  assert.equal(engine.usesRocketSimCarPhysics(), true);
  assert.equal(engine.usesRocketSimBallPhysics(), true);
  engine.arenaMode = 'pinch_challenge';
  assert.equal(engine.usesRocketSimCarPhysics(), true);
  engine.arenaMode = 'hyper_pinball';
  assert.equal(engine.usesRocketSimCarPhysics(), false);
  engine.arenaMode = 'normal';
  engine.privateMatchSettings = { enabled: true, mutations: ['soft_bounce'] };
  assert.equal(engine.usesRocketSimCarPhysics(), false);
  engine.privateMatchSettings = null;
  Object.assign(engine, { hasPrivateMutation: (id: string) => id === 'soft_bounce' });
  assert.equal(engine.usesRocketSimBallPhysics(), false);
});

test('RocketSim wheel contact detects all four flat-floor supports instead of a center-height heuristic', () => {
  const engine = Object.create(ArenaEngine.prototype) as any;
  engine.arena = { HALF_W: 40, HALF_L: 60, CORNER_R: 7, RAMP_R: 7 };
  const groundedCar = car({ pos: new THREE.Vector3(0, 1.05, 0) });
  const contact = engine.getRocketSimWheelContact(groundedCar);
  assert.equal(contact.count, 4);
  assert.ok(contact.normal.distanceTo(new THREE.Vector3(0, 1, 0)) < 1e-8);
  groundedCar.pos.y = 4;
  assert.equal(engine.getRocketSimWheelContact(groundedCar).count, 0);
  groundedCar.pos.set(0, 1.05, 55);
  const rampContact = engine.getRocketSimWheelContact(groundedCar);
  assert.ok(rampContact.count >= 2);
  assert.ok(rampContact.normal.y > 0.7);
});

test('RocketSim reference curves interpolate and clamp using upstream speed knots', () => {
  assert.equal(rocketSimCurve([[0, 1], [10, 0]], -1), 1);
  assert.equal(rocketSimCurve([[0, 1], [10, 0]], 12), 0);
  assert.equal(rocketSimDriveTorqueFactor(0), 1);
  assert.ok(Math.abs(rocketSimDriveTorqueFactor(1400) - 0.1) < 1e-12);
  assert.equal(rocketSimDriveTorqueFactor(3000), 0);
  assert.equal(rocketSimSteeringAngle(0), 0.53356);
  assert.equal(rocketSimSteeringAngle(0, 1), 0.39235);
  assert.equal(rocketSimSteeringAngle(3000), 0.03454);
});

test('RocketSim fixed-step accumulator advances exactly twice at 60 FPS', () => {
  assert.equal(ROCKETSIM_FIXED_DT, 1 / 120);
  const frame60 = consumeRocketSimFixedSteps(0, 1 / 60);
  assert.equal(frame60.steps, 2);
  assert.ok(frame60.remainder < 1e-10);
  const accumulated = consumeRocketSimFixedSteps(frame60.remainder, 1 / 120);
  assert.equal(accumulated.steps, 1);
  assert.equal(ROCKETSIM_UU_PER_GAME_UNIT, 50);
  assert.equal(ROCKETSIM_MAX_DRIVE_SPEED_UU, 1410);
  assert.equal(ROCKETSIM_MAX_BOOST_SPEED_UU, 2300);
  assert.equal(ROCKETSIM_ENGINE_ACCEL_UU, 1600);
  assert.equal(ROCKETSIM_BRAKE_ACCEL_UU, 3500);
});

test('RocketSim ground drive, boost consumption, and speed cap use UU-scaled values', () => {
  const c = car();
  stepRocketSimCar(c, { ...neutral, throttle: 1 }, 1 / 120);
  assert.ok(Math.abs(c.vel.length() - (288000 / 180 / ROCKETSIM_UU_PER_GAME_UNIT / 120)) < 1e-8);
  assert.equal(ROCKETSIM_BOOST_ACCEL, 2975 / 3 / ROCKETSIM_UU_PER_GAME_UNIT);
  const braking = car({ vel: new THREE.Vector3(0, 0, -10) });
  stepRocketSimCar(braking, { ...neutral, throttle: -1 }, 1 / 120);
  assert.ok(Math.abs(Math.abs(braking.vel.z) - (10 - ROCKETSIM_BRAKE_ACCEL_UU / ROCKETSIM_UU_PER_GAME_UNIT / 120)) < 1e-8);
  const driveCapped = car({ vel: new THREE.Vector3(0, 0, -40) });
  stepRocketSimCar(driveCapped, neutral, ROCKETSIM_FIXED_DT);
  assert.ok(Math.abs(driveCapped.vel.length() - ROCKETSIM_MAX_DRIVE_SPEED_UU / ROCKETSIM_UU_PER_GAME_UNIT) < 1e-8);
  c.vel.set(ROCKETSIM_MAX_CAR_SPEED - 1, 0, 0);
  stepRocketSimCar(c, { ...neutral, boost: true }, 1 / 30);
  assert.ok(c.vel.length() <= ROCKETSIM_MAX_CAR_SPEED + 1e-8);
  assert.ok(c.boost < 100);
});

test('RocketSim jump press adds the stock impulse and airborne gravity is applied', () => {
  const c = car({ rocketJumpHeld: false });
  const events = stepRocketSimCar(c, { ...neutral, jump: true }, 1 / 120);
  assert.equal(events.jumped, true);
  assert.equal(c.grounded, false);
  assert.ok(c.vel.y > ROCKETSIM_JUMP_IMPULSE - ROCKETSIM_GRAVITY / 120);
  assert.ok(c.rocketJumping);
});

test('RocketSim directional second press dodges; landing resets flip resources', () => {
  const c = car({
    grounded: false, rocketJumpHeld: false, rocketHasJumped: true,
    rocketJumping: false, rocketAirSinceJump: 0.1,
  });
  const event = stepRocketSimCar(c, { ...neutral, jump: true, throttle: 1 }, 1 / 120);
  assert.equal(event.dodged, true);
  assert.ok(c.flipTimer > 0);
  resetRocketSimFlipOnLanding(c);
  assert.equal(c.jumpsLeft, 2);
  assert.equal(c.flipTimer, 0);
  assert.equal(c.rocketHasFlipped, false);
});

test('RocketSim car-ball contact adds a directional post-contact impulse', () => {
  const c = car({ pos: new THREE.Vector3(0, 0, 0), vel: new THREE.Vector3(0, 0, -20) });
  const b = ball();
  b.pos.set(0, 0, -3);
  b.vel.set(0, 0, 0);
  applyRocketSimCarBallContact(b, c, new THREE.Vector3(0, 0, -1), b.vel.clone(), new THREE.Vector3(0, 0, -1));
  assert.ok(b.vel.z < 0);
  assert.ok(c.vel.z < 0);
  assert.equal(ROCKETSIM_BALL_RESTITUTION, 0.6);
  assert.equal(ROCKETSIM_BALL_DRAG, 0.03);
});

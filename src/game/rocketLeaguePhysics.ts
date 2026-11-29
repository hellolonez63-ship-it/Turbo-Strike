import * as THREE from 'three';
import type { BallState, CarInput, CarState } from './types';

/**
 * Browser-native port of the core drive/air/jump/ball-hit equations in
 * ZealanL/RocketSim's official v3-rust implementation (commit
 * 0da06db6e91da1e5f7e08a0d4a5ab7b7638d00a1).
 * Reference: https://github.com/ZealanL/RocketSim/tree/0da06db6e91da1e5f7e08a0d4a5ab7b7638d00a1/rocketsim/src/sim
 *
 * This is an equation-level port, not a wrapper around RocketSim. Bullet's
 * wheel suspension/contact solver and arena collision meshes are deliberately
 * replaced by Turbo Strike's browser collision handling.
 */

export const ROCKETSIM_REFERENCE = 'https://github.com/ZealanL/RocketSim/tree/0da06db6e91da1e5f7e08a0d4a5ab7b7638d00a1/rocketsim/src/sim';
export const ROCKETSIM_UU_PER_GAME_UNIT = 50;
export const ROCKETSIM_TICK_RATE = 120;
export const ROCKETSIM_FIXED_DT = 1 / ROCKETSIM_TICK_RATE;
export const ROCKETSIM_MAX_FRAME_STEPS = 6;
export function consumeRocketSimFixedSteps(accumulator: number, elapsed: number): { steps: number; remainder: number } {
  const available = Math.min(Math.max(0, accumulator) + Math.max(0, elapsed), ROCKETSIM_FIXED_DT * ROCKETSIM_MAX_FRAME_STEPS);
  const steps = Math.floor((available + 1e-10) / ROCKETSIM_FIXED_DT);
  return { steps, remainder: available - steps * ROCKETSIM_FIXED_DT };
}
export const ROCKETSIM_GRAVITY = 650 / ROCKETSIM_UU_PER_GAME_UNIT;
export const ROCKETSIM_MAX_DRIVE_SPEED_UU = 1410;
export const ROCKETSIM_MAX_BOOST_SPEED_UU = 2300;
export const ROCKETSIM_MAX_CAR_SPEED = ROCKETSIM_MAX_BOOST_SPEED_UU / ROCKETSIM_UU_PER_GAME_UNIT;
export const ROCKETSIM_MAX_BALL_SPEED = 6000 / ROCKETSIM_UU_PER_GAME_UNIT;
export const ROCKETSIM_BALL_DRAG = 0.03;
export const ROCKETSIM_BALL_RESTITUTION = 0.6;
export const ROCKETSIM_CAR_BALL_RESTITUTION = 0;
export const ROCKETSIM_BALL_MASS = 30;
export const ROCKETSIM_CAR_MASS = 180;
export const ROCKETSIM_ENGINE_ACCEL_UU = 288000 / ROCKETSIM_CAR_MASS;
export const ROCKETSIM_BRAKE_ACCEL_UU = 3500;
export const ROCKETSIM_JUMP_IMPULSE = (875 / 3) / ROCKETSIM_UU_PER_GAME_UNIT;
export const ROCKETSIM_JUMP_ACCEL = (4375 / 3) / ROCKETSIM_UU_PER_GAME_UNIT;
export const ROCKETSIM_JUMP_MIN_HOLD = 3 / ROCKETSIM_TICK_RATE;
export const ROCKETSIM_JUMP_MAX_HOLD = 24 / ROCKETSIM_TICK_RATE;
export const ROCKETSIM_DOUBLE_JUMP_WINDOW = 1.25;
export const ROCKETSIM_FLIP_WINDOW = 0.65;
export const ROCKETSIM_DODGE_IMPULSE = 500 / ROCKETSIM_UU_PER_GAME_UNIT;
export const ROCKETSIM_BOOST_ACCEL = (2975 / 3) / ROCKETSIM_UU_PER_GAME_UNIT;
export const ROCKETSIM_BOOST_CONSUMPTION = 33.3;

const ROTATOR_TO_RAD = (2 * Math.PI) / 65536;
const TORQUE_UNIT_SCALE = 1000;
const MAX_ANGULAR_SPEED = 5.5;
const FORWARD = new THREE.Vector3(0, 0, -1);
const RIGHT = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);
const _axis = new THREE.Vector3();
const _direction = new THREE.Vector3();
const _q = new THREE.Quaternion();

export interface RocketSimCarDynamicsState {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  quat: THREE.Quaternion;
  grounded: boolean;
  groundNormal: THREE.Vector3;
  jumpsLeft: number;
  airTime: number;
  flipTimer: number;
  flipAxis: THREE.Vector3;
  boost: number;
  isBoosting: boolean;
  /** Extension state keeps the original game-facing CarState compatible. */
  rocketAngularVelocity?: THREE.Vector3;
  rocketHandbrake?: number;
  rocketJumpHeld?: boolean;
  rocketJumping?: boolean;
  rocketJumpTime?: number;
  rocketJumpHoldBroken?: boolean;
  rocketHasJumped?: boolean;
  rocketHasDoubleJumped?: boolean;
  rocketHasFlipped?: boolean;
  rocketAirSinceJump?: number;
}

export interface RocketSimStepEvents {
  jumped: boolean;
  doubleJumped: boolean;
  dodged: boolean;
  boosting: boolean;
  forwardSpeed: number;
  steeringAngle: number;
}

/** RocketSim's piecewise-linear curve evaluator, with endpoint clamping. */
export function rocketSimCurve(points: readonly (readonly [number, number])[], value: number): number {
  if (points.length === 0) return 0;
  if (value <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (value >= last[0]) return last[1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    if (value <= x1) {
      const [x0, y0] = points[i - 1];
      const t = (value - x0) / (x1 - x0 || 1);
      return y0 + (y1 - y0) * t;
    }
  }
  return last[1];
}

const DRIVE_SPEED_CURVE = [[-1410, 0], [-1400, 0.1], [0, 1], [1400, 0.1], [1410, 0]] as const;
const STEER_ANGLE_CURVE = [[0, 0.53356], [500, 0.31930], [1000, 0.18203], [1500, 0.10570], [1750, 0.08507], [3000, 0.03454]] as const;
const POWERSLIDE_STEER_CURVE = [[0, 0.39235], [2500, 0.12610]] as const;
const BALL_EXTRA_IMPULSE_CURVE = [[0, 0.65], [500, 0.65], [1400, 0.60], [2300, 0.55], [4600, 0.30]] as const;

export function rocketSimDriveTorqueFactor(forwardSpeedUU: number): number {
  return rocketSimCurve(DRIVE_SPEED_CURVE, forwardSpeedUU);
}

export function rocketSimSteeringAngle(forwardSpeedUU: number, powerslide = 0): number {
  const speed = Math.abs(forwardSpeedUU);
  const normal = rocketSimCurve(STEER_ANGLE_CURVE, speed);
  const slide = rocketSimCurve(POWERSLIDE_STEER_CURVE, speed);
  return normal + (slide - normal) * THREE.MathUtils.clamp(powerslide, 0, 1);
}

function getAxes(quat: THREE.Quaternion): { forward: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3 } {
  return {
    forward: FORWARD.clone().applyQuaternion(quat).normalize(),
    right: RIGHT.clone().applyQuaternion(quat).normalize(),
    up: UP.clone().applyQuaternion(quat).normalize(),
  };
}

function clampLength(vector: THREE.Vector3, maxLength: number): void {
  const lengthSq = vector.lengthSq();
  if (lengthSq > maxLength * maxLength) vector.multiplyScalar(maxLength / Math.sqrt(lengthSq));
}

function applyAirTorque(car: RocketSimCarDynamicsState, input: CarInput, axes: ReturnType<typeof getAxes>, dt: number): void {
  const angularVelocity = car.rocketAngularVelocity ?? (car.rocketAngularVelocity = new THREE.Vector3());
  const pitch = THREE.MathUtils.clamp(input.throttle, -1, 1);
  const yaw = THREE.MathUtils.clamp(input.steer, -1, 1);
  const roll = input.drift ? yaw : 0;

  // Port of RocketSim's local-axis torque plus angular-velocity damping. The
  // game uses a simple inertia estimate because it does not model Bullet's
  // car collision hull and wheel bodies.
  const pitchTorque = -130 * pitch * ROTATOR_TO_RAD * TORQUE_UNIT_SCALE;
  const yawTorque = 95 * yaw * ROTATOR_TO_RAD * TORQUE_UNIT_SCALE;
  const rollTorque = -400 * roll * ROTATOR_TO_RAD * TORQUE_UNIT_SCALE;
  const pitchRate = angularVelocity.dot(axes.right);
  const yawRate = angularVelocity.dot(axes.up);
  const rollRate = angularVelocity.dot(axes.forward);
  const pitchDamping = -(1 - Math.abs(pitch)) * pitchRate * 30 * ROTATOR_TO_RAD * TORQUE_UNIT_SCALE;
  const yawDamping = -(1 - Math.abs(yaw)) * yawRate * 20 * ROTATOR_TO_RAD * TORQUE_UNIT_SCALE;
  const rollDamping = -rollRate * 50 * ROTATOR_TO_RAD * TORQUE_UNIT_SCALE;

  const inertiaPitch = 210;
  const inertiaYaw = 475;
  const inertiaRoll = 595;
  angularVelocity.addScaledVector(axes.right, ((pitchTorque + pitchDamping) / inertiaPitch) * dt);
  angularVelocity.addScaledVector(axes.up, ((yawTorque + yawDamping) / inertiaYaw) * dt);
  angularVelocity.addScaledVector(axes.forward, ((rollTorque + rollDamping) / inertiaRoll) * dt);
  clampLength(angularVelocity, MAX_ANGULAR_SPEED);

  if (angularVelocity.lengthSq() > 1e-10) {
    _axis.copy(angularVelocity).normalize();
    _q.setFromAxisAngle(_axis, angularVelocity.length() * dt);
    car.quat.premultiply(_q).normalize();
  }
}

function applyGroundDrive(car: RocketSimCarDynamicsState, input: CarInput, dt: number, axes: ReturnType<typeof getAxes>): { forwardSpeed: number; steeringAngle: number } {
  const forwardSpeed = car.vel.dot(axes.forward);
  const forwardSpeedUU = forwardSpeed * ROCKETSIM_UU_PER_GAME_UNIT;
  const absoluteSpeedUU = Math.abs(forwardSpeedUU);
  const handbrake = THREE.MathUtils.clamp((car.rocketHandbrake ?? 0) + (input.drift ? 5 : -2) * dt, 0, 1);
  car.rocketHandbrake = handbrake;

  let engineThrottle = THREE.MathUtils.clamp(input.throttle, -1, 1);
  let realBrake = 0;
  if (!input.drift) {
    if (Math.abs(engineThrottle) > 0.01) {
      if (absoluteSpeedUU > 25 && Math.sign(engineThrottle) !== Math.sign(forwardSpeedUU)) {
        realBrake = 1;
        if (absoluteSpeedUU > 0.01) engineThrottle = 0;
      }
    } else {
      engineThrottle = 0;
      realBrake = absoluteSpeedUU < 25 ? 1 : 0.15;
    }
  }

  const driveFactor = engineThrottle !== 0 ? rocketSimDriveTorqueFactor(forwardSpeedUU) : 1;
  const engineAccel = (ROCKETSIM_ENGINE_ACCEL_UU / ROCKETSIM_UU_PER_GAME_UNIT) * engineThrottle * driveFactor;
  // Native-unit accelerations are converted to game units per second squared.
  const brakeAccel = (ROCKETSIM_BRAKE_ACCEL_UU / ROCKETSIM_UU_PER_GAME_UNIT) * realBrake;
  car.vel.addScaledVector(axes.forward, engineAccel * dt);
  if (realBrake > 0 && Math.abs(forwardSpeed) > 1e-5) {
    const deceleration = Math.min(Math.abs(forwardSpeed), brakeAccel * dt);
    car.vel.addScaledVector(axes.forward, -Math.sign(forwardSpeed) * deceleration);
  }

  const lateralSpeed = car.vel.dot(axes.right);
  const lateralRatio = Math.abs(lateralSpeed) / Math.max(Math.abs(forwardSpeed), 0.5);
  const lateralGrip = rocketSimCurve([[0, 1], [1, 0.2]], THREE.MathUtils.clamp(lateralRatio, 0, 1));
  const handbrakeGrip = rocketSimCurve([[0, 1], [1, 0.1]], handbrake);
  const lateralAccel = ROCKETSIM_GRAVITY * 0.3 * lateralGrip * handbrakeGrip;
  const sideDelta = Math.min(Math.abs(lateralSpeed), lateralAccel * dt);
  if (sideDelta > 0) car.vel.addScaledVector(axes.right, -Math.sign(lateralSpeed) * sideDelta);

  const steeringAngle = rocketSimSteeringAngle(forwardSpeedUU, handbrake) * THREE.MathUtils.clamp(input.steer, -1, 1);
  // Octane wheel contact spacing is about 120 UU; convert it to this game's units.
  const wheelbase = 120 / ROCKETSIM_UU_PER_GAME_UNIT;
  const yawRate = Math.abs(forwardSpeed) < 1e-5 ? 0 : (forwardSpeed / wheelbase) * Math.tan(steeringAngle);
  if (Math.abs(yawRate) > 1e-7) {
    _q.setFromAxisAngle(car.groundNormal.lengthSq() > 0.01 ? car.groundNormal : UP, yawRate * dt);
    car.quat.premultiply(_q).normalize();
  }
  return { forwardSpeed, steeringAngle };
}

function tryJumpOrDodge(car: RocketSimCarDynamicsState, input: CarInput, jumpPressed: boolean, axes: ReturnType<typeof getAxes>, dt: number): { jumped: boolean; doubleJumped: boolean; dodged: boolean } {
  let jumped = false;
  let doubleJumped = false;
  let dodged = false;
  const state = car;
  const jumpActive = state.rocketJumping ?? false;
  const jumpTime = state.rocketJumpTime ?? 0;

  if (car.grounded) {
    state.rocketHasJumped = false;
    state.rocketHasDoubleJumped = false;
    state.rocketHasFlipped = false;
    state.rocketJumping = false;
    state.rocketJumpTime = 0;
    state.rocketJumpHoldBroken = false;
    state.rocketAirSinceJump = 0;
    car.jumpsLeft = 2;
  }

  if (car.grounded && jumpPressed && !state.rocketHasJumped) {
    state.rocketHasJumped = true;
    state.rocketJumping = true;
    state.rocketJumpTime = 0;
    state.rocketJumpHoldBroken = false;
    state.rocketAirSinceJump = 0;
    car.vel.addScaledVector(axes.up, ROCKETSIM_JUMP_IMPULSE);
    car.grounded = false;
    car.jumpsLeft = 1;
    jumped = true;
  } else if (!car.grounded && jumpPressed && state.rocketHasJumped && !jumpActive && (state.rocketAirSinceJump ?? car.airTime) < ROCKETSIM_DOUBLE_JUMP_WINDOW && !state.rocketHasDoubleJumped && !state.rocketHasFlipped) {
    const throttle = THREE.MathUtils.clamp(input.throttle, -1, 1);
    const steer = THREE.MathUtils.clamp(input.steer, -1, 1);
    const directionalMagnitude = Math.hypot(throttle, steer);
    if (directionalMagnitude > 0.15) {
      _direction.copy(axes.forward).multiplyScalar(throttle).addScaledVector(axes.right, -steer);
      _direction.y = 0;
      if (_direction.lengthSq() > 1e-8) {
        _direction.normalize();
        const forwardComponent = _direction.dot(axes.forward);
        const sideComponent = _direction.dot(axes.right);
        const signedForwardSpeed = car.vel.dot(axes.forward) * ROCKETSIM_UU_PER_GAME_UNIT;
        const backward = Math.abs(signedForwardSpeed) < 100
          ? forwardComponent < 0
          : Math.sign(forwardComponent) !== Math.sign(signedForwardSpeed);
        const speedRatio = Math.min(1, Math.abs(signedForwardSpeed) / 2300);
        const forwardScale = 1 + ((backward ? 2.5 : 1) - 1) * speedRatio;
        const sideScale = 1 + (1.9 - 1) * speedRatio;
        const backImpulseRounding = backward ? 16 / 15 : 1;
        car.vel.addScaledVector(axes.forward, forwardComponent * ROCKETSIM_DODGE_IMPULSE * forwardScale * backImpulseRounding);
        car.vel.addScaledVector(axes.right, sideComponent * ROCKETSIM_DODGE_IMPULSE * sideScale);
        car.flipAxis.crossVectors(axes.up, _direction).normalize();
        car.flipTimer = ROCKETSIM_FLIP_WINDOW;
        state.rocketHasFlipped = true;
        state.rocketHasDoubleJumped = true;
        dodged = true;
      }
    } else {
      car.vel.addScaledVector(axes.up, ROCKETSIM_JUMP_IMPULSE);
      state.rocketHasDoubleJumped = true;
      doubleJumped = true;
    }
    state.rocketHasJumped = true;
    car.jumpsLeft = 0;
  }

  if (!car.grounded) {
    if (state.rocketJumping) {
      if (!input.jump) state.rocketJumpHoldBroken = true;
      const sustain = jumpTime < ROCKETSIM_JUMP_MIN_HOLD ||
        (!state.rocketJumpHoldBroken && input.jump && jumpTime < ROCKETSIM_JUMP_MAX_HOLD);
      // Integrate the held jump force over browser time, capped to the
      // upstream minimum/maximum hold interval (3–24 ticks at 120 Hz).
      if (sustain) {
        const supportEnd = state.rocketJumpHoldBroken ? ROCKETSIM_JUMP_MIN_HOLD : ROCKETSIM_JUMP_MAX_HOLD;
        const holdDt = Math.min(dt, Math.max(0, supportEnd - jumpTime));
        car.vel.addScaledVector(axes.up, ROCKETSIM_JUMP_ACCEL * holdDt);
      }
      state.rocketJumpTime = jumpTime + dt;
      if (state.rocketJumpTime >= ROCKETSIM_JUMP_MAX_HOLD || (state.rocketJumpHoldBroken && state.rocketJumpTime >= ROCKETSIM_JUMP_MIN_HOLD)) {
        state.rocketJumping = false;
        state.rocketJumpTime = 0;
      }
    }
    state.rocketAirSinceJump = (state.rocketAirSinceJump ?? 0) + dt;
  }

  return { jumped, doubleJumped, dodged };
}

/**
 * Advance one browser-native RocketSim-style car step. Collision/ground contact
 * is resolved by ArenaEngine immediately after this method returns.
 */
export function stepRocketSimCar(car: RocketSimCarDynamicsState, input: CarInput, dt: number, unlimitedBoost = false): RocketSimStepEvents {
  const frameDt = Math.min(Math.max(dt, 0), 1 / 30);
  const substeps = Math.max(1, Math.ceil(frameDt * ROCKETSIM_TICK_RATE));
  const stepDt = frameDt / substeps;
  const jumpPressed = input.jump && !car.rocketJumpHeld;
  car.rocketJumpHeld = input.jump;
  const events: RocketSimStepEvents = {
    jumped: false, doubleJumped: false, dodged: false, boosting: false,
    forwardSpeed: car.vel.length(), steeringAngle: 0,
  };

  for (let step = 0; step < substeps; step++) {
    const axes = getAxes(car.quat);
    const jumpEvents = tryJumpOrDodge(car, input, step === 0 && jumpPressed, axes, stepDt);
    events.jumped ||= jumpEvents.jumped;
    events.doubleJumped ||= jumpEvents.doubleJumped;
    events.dodged ||= jumpEvents.dodged;
    if (car.grounded) {
      const ground = applyGroundDrive(car, input, stepDt, axes);
      events.forwardSpeed = ground.forwardSpeed;
      events.steeringAngle = ground.steeringAngle;
    } else {
      car.airTime += stepDt;
      car.vel.y -= ROCKETSIM_GRAVITY * stepDt;
      applyAirTorque(car, input, axes, stepDt);
    }

    const boosting = input.boost && (unlimitedBoost || car.boost > 0.5);
    if (boosting) {
      if (!unlimitedBoost) car.boost = Math.max(0, car.boost - ROCKETSIM_BOOST_CONSUMPTION * stepDt);
      car.vel.addScaledVector(axes.forward, ROCKETSIM_BOOST_ACCEL * stepDt);
    }
    events.boosting ||= boosting;
    car.isBoosting = boosting;
    if (car.grounded && !boosting) {
      const forwardSpeed = car.vel.dot(axes.forward);
      const driveCap = ROCKETSIM_MAX_DRIVE_SPEED_UU / ROCKETSIM_UU_PER_GAME_UNIT;
      if (Math.abs(forwardSpeed) > driveCap) {
        car.vel.addScaledVector(axes.forward, -Math.sign(forwardSpeed) * (Math.abs(forwardSpeed) - driveCap));
      }
    }
    clampLength(car.vel, ROCKETSIM_MAX_CAR_SPEED);
    car.pos.addScaledVector(car.vel, stepDt);
    if (car.flipTimer > 0) car.flipTimer = Math.max(0, car.flipTimer - stepDt);
    car.quat.normalize();
  }
  return events;
}

/** RocketSim applies this as a post-contact directional impulse (ball/base.rs). */
export function applyRocketSimExtraBallImpulse(ball: BallState, car: CarState, incomingBallVelocity: THREE.Vector3, carForward: THREE.Vector3): void {
  const relative = incomingBallVelocity.clone().sub(car.vel);
  const relativeSpeedUU = Math.min(relative.length() * ROCKETSIM_UU_PER_GAME_UNIT, 4600);
  if (relativeSpeedUU <= 0) return;

  const hitDir = ball.pos.clone().sub(car.pos).normalize();
  hitDir.y *= 0.35;
  if (hitDir.lengthSq() > 1e-8) hitDir.normalize();
  const forward = carForward.clone().normalize();
  hitDir.addScaledVector(forward, -hitDir.dot(forward) * (1 - 0.65));
  if (hitDir.lengthSq() > 1e-8) hitDir.normalize();
  else hitDir.copy(forward);

  const factor = rocketSimCurve(BALL_EXTRA_IMPULSE_CURVE, relativeSpeedUU);
  // RocketSim's impulse is divided by its 30 kg ball mass; convert UU/s back
  // to this game's world units after applying the upstream factor curve.
  const deltaVelocity = (relativeSpeedUU * factor / ROCKETSIM_BALL_MASS) / ROCKETSIM_UU_PER_GAME_UNIT;
  ball.vel.addScaledVector(hitDir, deltaVelocity);
}

/** Inelastic car-ball normal impulse (RocketSim's car/ball contact coefficient is e = 0). */
export function applyRocketSimCarBallContact(
  ball: BallState,
  car: CarState,
  normal: THREE.Vector3,
  incomingBallVelocity: THREE.Vector3,
  carForward: THREE.Vector3,
): void {
  const relativeNormalSpeed = incomingBallVelocity.clone().sub(car.vel).dot(normal);
  if (relativeNormalSpeed >= 0) return;
  const inverseMassSum = 1 / ROCKETSIM_BALL_MASS + 1 / ROCKETSIM_CAR_MASS;
  const impulse = -(1 + ROCKETSIM_CAR_BALL_RESTITUTION) * relativeNormalSpeed / inverseMassSum;
  ball.vel.copy(incomingBallVelocity).addScaledVector(normal, impulse / ROCKETSIM_BALL_MASS);
  car.vel.addScaledVector(normal, -impulse / ROCKETSIM_CAR_MASS);
  applyRocketSimExtraBallImpulse(ball, car, incomingBallVelocity, carForward);
}

/** Reset jump/dodge availability after ArenaEngine confirms a world contact. */
export function resetRocketSimFlipOnLanding(car: RocketSimCarDynamicsState, resetAngularVelocity = false): void {
  car.jumpsLeft = 2;
  car.flipTimer = 0;
  car.rocketHasJumped = false;
  car.rocketHasDoubleJumped = false;
  car.rocketHasFlipped = false;
  car.rocketJumping = false;
  car.rocketJumpTime = 0;
  car.rocketJumpHoldBroken = false;
  (car as RocketSimCarDynamicsState & { rocketAirSinceJump?: number }).rocketAirSinceJump = 0;
  if (resetAngularVelocity) car.rocketAngularVelocity?.set(0, 0, 0);
  car.airTime = 0;
}

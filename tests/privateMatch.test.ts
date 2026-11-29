import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ArenaEngine } from '../src/game/arenaEngine';
import { clampPrivateBallCount, getHoopScoreRadius, normalizePrivateMatchSettings, PRIVATE_BALL_PRESETS, PRIVATE_MATCH_MAX_BALLS, PRIVATE_MUTATIONS } from '../src/game/privateMatch';
import { TennisGame } from '../src/game/batSports';
import { BowlingGame } from '../src/game/sportsRules';

test('private match ball counts clamp safely from one through the 200-ball cap', () => {
  assert.deepEqual(PRIVATE_BALL_PRESETS, [1, 2, 5, 10, 25, 100, 200]);
  assert.equal(PRIVATE_MATCH_MAX_BALLS, 200);
  assert.equal(clampPrivateBallCount(Number.NaN), 1);
  assert.equal(clampPrivateBallCount(0), 1);
  assert.equal(clampPrivateBallCount(4.6), 5);
  assert.equal(clampPrivateBallCount(201), PRIVATE_MATCH_MAX_BALLS);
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
    mutations: ['moon_gravity', 'moon_gravity', 'super_bounce', 'curveball', 'unknown_mutation'] as never[],
  });
  assert.equal(settings.enabled, true);
  assert.equal(settings.mode, 'hoops_tower');
  assert.equal(settings.ballCount, 25);
  assert.deepEqual(settings.mutations, ['moon_gravity', 'super_bounce', 'curveball']);
  assert.equal(PRIVATE_MUTATIONS.length, 16);
  assert.ok(PRIVATE_MUTATIONS.some(({ id }) => id === 'giant_ball'));
  assert.ok(PRIVATE_MUTATIONS.some(({ id }) => id === 'zero_gravity'));
  const superGiantRadius = 12.5;
  assert.equal(getHoopScoreRadius(superGiantRadius, 9.5, 0.65), 0);
  assert.equal(getHoopScoreRadius(superGiantRadius, 11.5, 0.72), 0);
  assert.ok(getHoopScoreRadius(3.1, 9.5, 0.65) > 0);
});

test('a private soccer-mode ball crossing the goal plane uses the normal scoring path', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  let scored: string | null = null;
  Object.assign(engine, {
    arenaMode: 'normal', phase: 'play', arena: { HALF_L: 64, GOAL_H: 20 }, mysteryMatch: null,
    callbacks: { onBallEvent: () => undefined },
    getEffectiveGoalOpen: () => ({ halfW: 12, height: 20 }),
    onGoalScored: (team: string) => { scored = team; (engine as unknown as { phase: string }).phase = 'goal'; },
  });
  const ball = {
    prevPos: new THREE.Vector3(0, 5, -63), pos: new THREE.Vector3(0, 5, -65),
    vel: new THREE.Vector3(0, 0, -15), radius: 3, scored: false,
  };
  const check = (engine as unknown as { checkPrivateExtraBallScore: (b: typeof ball) => boolean }).checkPrivateExtraBallScore.bind(engine);
  assert.equal(check(ball), true);
  assert.equal(scored, 'blue');
  assert.equal(ball.scored, true);
});

test('a private tennis ball awards the same legal rally point as the main ball', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const game = new TennisGame();
  game.serve = false; game.lastHit = 'blue'; game.bounces = 1;
  let awarded: string | null = null;
  Object.assign(engine, {
    arenaMode: 'car_tennis', phase: 'play', tennisGame: game,
    awardTennisPoint: (team: string) => { awarded = team; },
  });
  const radius = 3;
  const ball = {
    prevPos: new THREE.Vector3(0, radius + 1, 10), pos: new THREE.Vector3(0, radius, 10),
    vel: new THREE.Vector3(0, -4, 0), radius, scored: false,
  };
  const check = (engine as unknown as { checkPrivateExtraBallScore: (b: typeof ball) => boolean }).checkPrivateExtraBallScore.bind(engine);
  assert.equal(check(ball), true);
  assert.equal(awarded, 'blue');
  assert.equal(ball.scored, true);
});

test('a private baseball ball records its fair hit in the regular baseball game', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  let recorded = '';
  const game = { complete: false, runs: 1, record: (result: string) => { recorded = result; return 1; } };
  Object.assign(engine, {
    arenaMode: 'car_baseball', phase: 'play', baseballContestants: [{ game }], scoreBlue: 0,
    callbacks: { onBallEvent: () => undefined }, emitHudSnapshot: () => undefined,
  });
  const radius = 3;
  const ball = {
    prevPos: new THREE.Vector3(0, radius + 1, 30), pos: new THREE.Vector3(0, radius, 30),
    vel: new THREE.Vector3(0, -4, 0), radius, scored: false,
  };
  const check = (engine as unknown as { checkPrivateExtraBallScore: (b: typeof ball) => boolean }).checkPrivateExtraBallScore.bind(engine);
  assert.equal(check(ball), true);
  assert.equal(recorded, 'SINGLE');
  assert.equal((engine as unknown as { scoreBlue: number }).scoreBlue, 1);
  assert.equal(ball.scored, true);
});

test('a private bowling ball records its fallen pins through BowlingGame', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const game = new BowlingGame();
  Object.assign(engine, {
    arenaMode: 'car_bowling', phase: 'play', bowlingGame: game, scoreBlue: 0,
    callbacks: { onBallEvent: () => undefined }, emitHudSnapshot: () => undefined,
    sportsWorld: { resetRack: () => undefined },
  });
  const ball = {
    pos: new THREE.Vector3(0, 3, 0), vel: new THREE.Vector3(0, 0, 1), radius: 3,
    pinsKnocked: 7, scored: false,
  };
  const check = (engine as unknown as { checkPrivateExtraBallScore: (b: typeof ball) => boolean }).checkPrivateExtraBallScore.bind(engine);
  assert.equal(check(ball), true);
  assert.equal(game.frames[0][0], 7);
  assert.equal(ball.scored, true);
});

test('configured GoCar multiball count is used instead of random counts', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine;
  (engine as unknown as { privateMatchSettings: object }).privateMatchSettings = {
    enabled: true, mode: 'gocar', ballCount: 25, mutations: [],
  };
  const count = (engine as unknown as { getGocarBallCountForMatch: () => number }).getGocarBallCountForMatch.bind(engine);
  assert.equal(count(), 25);
});

test('private multiballs assign distinct Drive models across the full loaded pool', async () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const fallbackGeometry = new THREE.SphereGeometry(3);
  const makeBall = () => {
    const mesh = new THREE.Group();
    const defaultMesh = new THREE.Mesh(fallbackGeometry, new THREE.MeshStandardMaterial());
    mesh.add(defaultMesh);
    const pos = new THREE.Vector3();
    const vel = new THREE.Vector3();
    const state = { pos, vel, lastTouchTeam: null, lastTouchName: 'STRIKER', mesh, defaultMesh, customModel: null as THREE.Group | null };
    return {
      mesh, defaultMesh, state, modelId: null as string | null, pendingModel: null as { id: string; folderName: string } | null, loadingModel: false, modelVersion: 1,
      scored: false, released: false, pinsKnocked: 0, lastTouchTeam: null,
      pos, prevPos: new THREE.Vector3(), vel, angVel: new THREE.Vector3(), radius: 3,
      spinAxis: new THREE.Vector3(0, 1, 0), spinSpeed: 0,
    };
  };
  const balls = Array.from({ length: 5 }, makeBall);
  const primaryMesh = new THREE.Group();
  const primaryDefaultMesh = new THREE.Mesh(fallbackGeometry, new THREE.MeshStandardMaterial());
  primaryMesh.add(primaryDefaultMesh);
  const primaryBall = { mesh: primaryMesh, defaultMesh: primaryDefaultMesh, customModel: null as THREE.Group | null };
  const template = new THREE.Group(); template.add(new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial()));
  Object.assign(engine, {
    disposed: false, arenaMode: 'normal', privateBallModelCycleUsedIds: new Set<string>(), primaryPrivateBallModelVersion: 0, primaryPrivateBallLoadingModel: false,
    privateMatchSettings: { enabled: true, mode: 'normal', ballCount: 6, mutations: [] },
    ball: { defaultMesh: { geometry: fallbackGeometry } }, primaryBall, primaryPrivateBallModelId: null, privateExtraBalls: balls,
    gocarDrivePool: Array.from({ length: 12 }, (_, i) => ({ id: `drive-model-${i}`, folderName: `ball-${i}` })),
    gocarDriveInventory: [], getOrBuildDriveTemplate: async (picked: { id: string }) => ({ root: template, label: picked.id }),
    disposeObject3D: () => undefined,
  });
  const assign = (engine as unknown as { assignPrivateExtraBallModel: (b: typeof balls[number]) => Promise<void> }).assignPrivateExtraBallModel.bind(engine);
  const assignPrimary = (engine as unknown as { assignPrivatePrimaryBallModel: () => Promise<void> }).assignPrivatePrimaryBallModel.bind(engine);
  const schedule = (engine as unknown as { schedulePrivateBallModelChanges: () => void }).schedulePrivateBallModelChanges.bind(engine);
  const primaryPending = (engine as unknown as { primaryPrivateBallPendingModel: { id: string } | null });
  const modelIds = () => [primaryPending.primaryPrivateBallPendingModel?.id ?? (engine as unknown as { primaryPrivateBallModelId: string }).primaryPrivateBallModelId, ...balls.map((ball) => ball.pendingModel?.id ?? ball.modelId)];
  for (const ball of balls) ball.loadingModel = true;
  (engine as unknown as { primaryPrivateBallLoadingModel: boolean }).primaryPrivateBallLoadingModel = true;
  schedule();
  const firstRotation = modelIds();
  assert.equal(new Set(firstRotation).size, 6, 'all active balls get distinct models');
  assert.ok(firstRotation.every(Boolean));
  (engine as unknown as { primaryPrivateBallLoadingModel: boolean }).primaryPrivateBallLoadingModel = false;
  await assignPrimary();
  for (const ball of balls) { ball.loadingModel = false; await assign(ball); }
  const firstAppliedIds = [(engine as unknown as { primaryPrivateBallModelId: string }).primaryPrivateBallModelId, ...balls.map((ball) => ball.modelId)];
  assert.deepEqual(firstAppliedIds, firstRotation);

  for (const ball of balls) ball.loadingModel = true;
  (engine as unknown as { primaryPrivateBallLoadingModel: boolean }).primaryPrivateBallLoadingModel = true;
  schedule();
  const secondRotation = modelIds();
  assert.equal(new Set(secondRotation).size, 6, 'the next complete set is unique too');
  assert.ok(secondRotation.every((id, index) => id !== firstAppliedIds[index]), 'every ball receives a different model on the next goal');
  assert.ok(secondRotation.every((id) => !firstAppliedIds.includes(id)), 'use unseen models before cycling back to older ones');
  (engine as unknown as { primaryPrivateBallLoadingModel: boolean }).primaryPrivateBallLoadingModel = false;
  await assignPrimary();
  for (const ball of balls) { ball.loadingModel = false; await assign(ball); }
  const secondAppliedIds = [(engine as unknown as { primaryPrivateBallModelId: string }).primaryPrivateBallModelId, ...balls.map((ball) => ball.modelId)];
  assert.deepEqual(secondAppliedIds, secondRotation);
  assert.ok(balls.every((ball) => ball.state.customModel?.userData.privateDriveBallModel === true));
  assert.equal(primaryBall.customModel?.userData.privateDriveBallModel, true);
  assert.equal(primaryDefaultMesh.visible, false);
  assert.equal(primaryDefaultMesh.parent, null, 'do not leave the standard textured sphere underneath the model');
  assert.ok(balls.every((ball) => ball.defaultMesh.parent === null), 'remove each standard sphere once its real model is installed');
});

test('200-ball model scheduling avoids an impossible unique-model search', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const extras = Array.from({ length: PRIVATE_MATCH_MAX_BALLS - 1 }, () => ({
    modelId: null as string | null, pendingModel: null as { id: string; folderName: string } | null,
    modelVersion: 0, loadingModel: true,
  }));
  Object.assign(engine, {
    arenaMode: 'normal', privateBallModelCycleUsedIds: new Set<string>(),
    privateMatchSettings: { enabled: true, mode: 'normal', ballCount: PRIVATE_MATCH_MAX_BALLS, mutations: [] },
    privateExtraBalls: extras, primaryBall: {}, primaryPrivateBallModelId: null, primaryPrivateBallPendingModel: null,
    primaryPrivateBallLoadingModel: true, primaryPrivateBallModelVersion: 0,
    gocarDrivePool: Array.from({ length: 6 }, (_, i) => ({ id: `small-pool-${i}`, folderName: `ball-${i}` })),
  });
  (engine as unknown as { schedulePrivateBallModelChanges: () => void }).schedulePrivateBallModelChanges();
  const selected = [
    (engine as unknown as { primaryPrivateBallPendingModel: { id: string } | null }).primaryPrivateBallPendingModel?.id,
    ...extras.map((ball) => ball.pendingModel?.id),
  ];
  assert.equal(selected.length, PRIVATE_MATCH_MAX_BALLS);
  assert.ok(selected.every(Boolean), 'all 200 balls should receive a candidate without crashing');
});

test('private match model preloading prioritizes active balls and warms the full pool', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const warmed: string[] = [];
  const pool = Array.from({ length: 6 }, (_, i) => ({ id: `model-${i}`, folderName: `ball-${i}` }));
  Object.assign(engine, {
    arenaMode: 'normal',
    privateMatchSettings: { enabled: true, mode: 'normal', ballCount: 4, mutations: [] },
    privateExtraBalls: Array.from({ length: 5 }, () => ({ modelId: null, pendingModel: null })), gocarDrivePool: pool,
    getOrBuildDriveTemplate: async (picked: { id: string }) => { warmed.push(picked.id); return { root: new THREE.Group(), label: picked.id }; },
  });
  (engine as unknown as { preloadPrivateDriveBallModels: () => void }).preloadPrivateDriveBallModels();
  assert.deepEqual(warmed, ['model-0', 'model-1', 'model-2', 'model-3', 'model-4', 'model-5']);
});

test('private multiballs wait in the center and burst outward on first car contact', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine;
  const makeBall = () => {
    const pos = new THREE.Vector3(), vel = new THREE.Vector3();
    const state = { pos, vel, lastTouchTeam: null as 'blue' | 'orange' | null, lastTouchName: 'STRIKER' };
    return { state, pos, prevPos: new THREE.Vector3(), vel, angVel: new THREE.Vector3(), radius: 3, released: false, scored: false, lastTouchTeam: null as 'blue' | 'orange' | null };
  };
  const extras = [makeBall(), makeBall(), makeBall()];
  const release = (engine as unknown as { releasePrivateExtraBalls: (car: object, count: number, origin: THREE.Vector3) => void }).releasePrivateExtraBalls.bind(engine);
  const car = { vel: new THREE.Vector3(2, 0, -3), team: 'blue', name: 'YOU' };
  const origin = new THREE.Vector3(0, 3, 0);
  Object.assign(engine, { privateExtraBalls: extras });
  release(car as never, extras.length, origin);
  for (const ball of extras) {
    assert.ok(ball.pos.distanceTo(origin) < 3);
    assert.equal(ball.released, true);
    assert.ok(ball.vel.length() > 10);
    assert.equal(ball.state.lastTouchTeam, 'blue');
  }
  assert.notDeepEqual(extras.map((ball) => ball.vel.toArray()), extras.map(() => extras[0].vel.toArray()));
});

test('scoring with a private ball keeps the score presentation and replay on that ball', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const scorerState = {
    radius: 3, pos: new THREE.Vector3(4, 8, -68), vel: new THREE.Vector3(0, 0, -42),
    lastTouchTeam: 'blue', lastTouchName: 'BLUE AI', mesh: new THREE.Group(), customModel: null as THREE.Object3D | null,
  };
  const primaryDefaultMesh = new THREE.Mesh(new THREE.SphereGeometry(3), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  const primary = { mesh: new THREE.Group(), defaultMesh: primaryDefaultMesh, pos: new THREE.Vector3(0, 3, 0), vel: new THREE.Vector3(), radius: 3 };
  const extraDefaultMesh = new THREE.Mesh(new THREE.SphereGeometry(3), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  const extra = {
    state: scorerState, defaultMesh: extraDefaultMesh, modelId: null as string | null, loadingModel: false, modelVersion: 1,
    scored: true, released: true, replayFrames: [{ t: 2, x: 4, y: 8, z: -68, qx: 0, qy: 0, qz: 0, qw: 1 }],
  };
  const makeExtra = (color: number) => {
    const defaultMesh = new THREE.Mesh(new THREE.SphereGeometry(3), new THREE.MeshStandardMaterial({ color }));
    const mesh = new THREE.Group(); mesh.add(defaultMesh);
    return { state: { mesh, customModel: null as THREE.Object3D | null }, defaultMesh, modelId: null as string | null, loadingModel: false, modelVersion: 1, scored: false, released: true, replayFrames: [] };
  };
  const otherExtras = [makeExtra(0x33ccff), makeExtra(0xffaa33)];
  const activeExtras = [extra, ...otherExtras];
  const originalColors = [primaryDefaultMesh, ...activeExtras.map((ball) => ball.defaultMesh)].map((mesh) => mesh.material.color.getHexString());
  Object.assign(engine, {
    arenaMode: 'normal', ball: scorerState, primaryBall: primary, activePrivateExtraBall: extra, privateExtraBalls: activeExtras, playElapsed: 2,
    privateMatchSettings: { enabled: true, mode: 'normal', ballCount: 4, mutations: [] },
    primaryPrivateBallModelVersion: 1, primaryPrivateBallLoadingModel: false, gocarDrivePool: [], gocarDriveInventory: [],
    scoreBlue: 0, scoreOrange: 0, mysteryMatch: null, goalCamFocus: new THREE.Vector3(),
    goalExploded: false, goalRollElapsed: 0, replayExplosionAt: null, ballReplayFrames: [],
    sound: { setBoost: () => undefined, playBeep: () => undefined },
    callbacks: { onGoalScored: () => undefined }, showBanner: () => undefined, emitHudSnapshot: () => undefined,
  });
  const score = (engine as unknown as { onGoalScored: (team: 'blue' | 'orange') => void }).onGoalScored.bind(engine);
  score('blue');
  assert.equal((engine as unknown as { goalBallForCelebration: object }).goalBallForCelebration, scorerState);
  assert.equal((engine as unknown as { privateExtraBallRotationPending: boolean }).privateExtraBallRotationPending, false);
  assert.equal((engine as unknown as { primaryPrivateBallModelVersion: number }).primaryPrivateBallModelVersion, 2, 'primary model rotation should start immediately');
  assert.ok(activeExtras.every((ball) => ball.modelVersion === 2), 'every extra ball model should start rotating immediately');
  assert.deepEqual([primaryDefaultMesh, ...activeExtras.map((ball) => ball.defaultMesh)].map((mesh) => mesh.material.color.getHexString()), originalColors, 'goal rotation changes complete models without changing tint');
  assert.equal((engine as unknown as { replayKph: number }).replayKph, Math.round(42 * 2.2));
  assert.deepEqual((engine as unknown as { goalCamFocus: THREE.Vector3 }).goalCamFocus.toArray(), scorerState.pos.toArray());
  assert.equal((engine as unknown as { ballReplayFrames: unknown[] }).ballReplayFrames.length, 1);
  const withGoalBall = (engine as unknown as { withGoalBall: (callback: () => unknown) => unknown }).withGoalBall.bind(engine);
  let replayBall: unknown;
  withGoalBall(() => { replayBall = (engine as unknown as { ball: unknown }).ball; });
  assert.equal(replayBall, scorerState, 'replay/camera scopes should use the actual scoring ball');
  assert.equal((engine as unknown as { ball: unknown }).ball, primary, 'restore the primary reference after the scoped work');
});

test('rally kickoff clears stale private-ball motion before the next countdown', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const mesh = new THREE.Group();
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(3), new THREE.MeshStandardMaterial());
  mesh.add(sphere);
  const shadowRing = new THREE.Mesh(new THREE.RingGeometry(2, 3), new THREE.MeshBasicMaterial({ transparent: true }));
  const pos = new THREE.Vector3(30, 15, -25), vel = new THREE.Vector3(20, 8, -12);
  const state = { mesh, pos, vel, angVel: new THREE.Vector3(), radius: 3, lastTouchTeam: 'blue', lastTouchName: 'AI' };
  const extra = {
    state, mesh, defaultMesh: sphere, shadowRing, modelId: null, loadingModel: false, modelVersion: 1,
    scored: true, released: true, pinsKnocked: 4, lastTouchTeam: 'blue', replayFrames: [{ t: 1 }],
    pos, prevPos: new THREE.Vector3(), vel, angVel: state.angVel, radius: 3,
    spinAxis: new THREE.Vector3(0, 1, 0), spinSpeed: 3,
  };
  Object.assign(engine, {
    arenaMode: 'normal', ball: { pos: new THREE.Vector3(0, 3, 0) },
    privateMatchSettings: { enabled: true, ballCount: 2 }, privateExtraBalls: [extra],
    privateBallInstances: [mesh], arena: { HALF_W: 50, HALF_L: 70 },
    privateBallRadius: () => 3, syncPrivateBallInstances: () => undefined,
  });
  const reset = (engine as unknown as { resetPrivateExtraBalls: () => void }).resetPrivateExtraBalls.bind(engine);
  reset();
  assert.equal(extra.scored, false);
  assert.equal(extra.released, false);
  assert.equal(extra.pinsKnocked, 0);
  assert.equal(extra.replayFrames.length, 0);
  assert.equal(extra.vel.length(), 0);
  assert.ok(extra.pos.distanceTo(new THREE.Vector3(0, 3, 0)) < 1);
});

test('all multiball visuals remain visible through a goal celebration', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const createExtra = (scored = false) => {
    const mesh = new THREE.Group();
    const stateMesh = new THREE.Group();
    const shadowRing = new THREE.Mesh(new THREE.RingGeometry(2, 3), new THREE.MeshBasicMaterial({ transparent: true }));
    return {
      state: { mesh: stateMesh, pos: new THREE.Vector3(), lastTouchTeam: null },
      mesh, shadowRing, scored, released: true, radius: 3,
      pos: new THREE.Vector3(), vel: new THREE.Vector3(), replayFrames: [],
    };
  };
  const extras = [createExtra(true), createExtra(false)];
  const primary = { mesh: new THREE.Group(), pos: new THREE.Vector3(), vel: new THREE.Vector3(), radius: 3 };
  Object.assign(engine, {
    arenaMode: 'normal', phase: 'goal', privateMatchSettings: { enabled: true, ballCount: 3 },
    privateExtraBalls: extras, privateBallInstances: extras.map((ball) => ball.mesh),
    goalBallForCelebration: null, primaryBall: primary, ball: primary,
  });
  const sync = (engine as unknown as { syncPrivateBallInstances: () => void }).syncPrivateBallInstances.bind(engine);
  sync();
  assert.ok(extras.every((ball) => ball.mesh.visible && ball.shadowRing.visible));
  assert.equal(primary.mesh.visible, true);

  (engine as unknown as { phase: string; goalBallForCelebration: object }).phase = 'replay';
  (engine as unknown as { goalBallForCelebration: object }).goalBallForCelebration = extras[0].state;
  sync();
  assert.equal(extras[0].mesh.visible, true, 'the replay should display the scoring extra ball');
  assert.equal(extras[1].mesh.visible, false, 'non-scoring multiballs should not distract from the replay');
  assert.equal(primary.mesh.visible, false, 'the primary ball should not masquerade as the scorer');
});

test('a private volley ball awards a normal point on the opposing side', () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  let awarded: string | null = null;
  Object.assign(engine, {
    arenaMode: 'volleycar', phase: 'play', gameMode: '1v1', sportsPause: 0,
    callbacks: { onBallEvent: () => undefined },
    awardVolleyPoint: (team: string) => { awarded = team; },
  });
  const radius = 3;
  const ball = {
    prevPos: new THREE.Vector3(0, radius + 1, 20), pos: new THREE.Vector3(0, radius, 20),
    vel: new THREE.Vector3(0, -4, 0), radius, scored: false,
  };
  const check = (engine as unknown as { checkPrivateExtraBallScore: (b: typeof ball) => boolean }).checkPrivateExtraBallScore.bind(engine);
  assert.equal(check(ball), true);
  assert.equal(awarded, 'orange');
  assert.equal(ball.scored, true);
});

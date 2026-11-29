import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ArenaEngine } from '../src/game/arenaEngine';
import { clampPrivateBallCount, normalizePrivateMatchSettings, PRIVATE_BALL_PRESETS, PRIVATE_MATCH_MAX_BALLS } from '../src/game/privateMatch';
import { TennisGame } from '../src/game/batSports';
import { BowlingGame } from '../src/game/sportsRules';

test('private match ball counts clamp safely from one through the 100-ball cap', () => {
  assert.deepEqual(PRIVATE_BALL_PRESETS, [1, 2, 5, 10, 25, 100]);
  assert.equal(clampPrivateBallCount(Number.NaN), 1);
  assert.equal(clampPrivateBallCount(0), 1);
  assert.equal(clampPrivateBallCount(4.6), 5);
  assert.equal(clampPrivateBallCount(101), PRIVATE_MATCH_MAX_BALLS);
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
    mutations: ['moon_gravity', 'moon_gravity', 'super_bounce', 'unknown_mutation'] as never[],
  });
  assert.equal(settings.enabled, true);
  assert.equal(settings.mode, 'hoops_tower');
  assert.equal(settings.ballCount, 25);
  assert.deepEqual(settings.mutations, ['moon_gravity', 'super_bounce']);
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

test('private extras can replace their fallback visual with a Google Drive template', async () => {
  const engine = Object.create(ArenaEngine.prototype) as ArenaEngine & Record<string, unknown>;
  const mesh = new THREE.Group();
  const fallbackGeometry = new THREE.SphereGeometry(3);
  mesh.add(new THREE.Mesh(fallbackGeometry, new THREE.MeshBasicMaterial()));
  const ball = {
    mesh, defaultMesh: mesh.children[0] as THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>,
    state: { customModel: null as THREE.Group | null }, modelId: null, loadingModel: false, modelVersion: 1, scored: false, pinsKnocked: 0,
    lastTouchTeam: null, pos: new THREE.Vector3(), prevPos: new THREE.Vector3(), vel: new THREE.Vector3(),
    angVel: new THREE.Vector3(), radius: 3, spinAxis: new THREE.Vector3(0, 1, 0), spinSpeed: 0,
  };
  const template = new THREE.Group(); template.add(new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial()));
  Object.assign(engine, {
    disposed: false, privateMatchSettings: { enabled: true, mode: 'normal', ballCount: 2, mutations: [] },
    ball: { defaultMesh: { geometry: fallbackGeometry } }, privateExtraBalls: [ball],
    gocarDrivePool: [{ id: 'drive-model', folderName: 'ball' }],
    gocarDriveInventory: [], getOrBuildDriveTemplate: async () => ({ root: template, label: 'Drive Model' }),
    disposeObject3D: () => undefined,
  });
  const assign = (engine as unknown as { assignPrivateExtraBallModel: (b: typeof ball) => Promise<void> }).assignPrivateExtraBallModel.bind(engine);
  await assign(ball);
  assert.equal(ball.modelId, 'drive-model');
  assert.equal(ball.mesh.children[0].userData.sharedTemplate, true);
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
    lastTouchTeam: 'blue', lastTouchName: 'BLUE AI', mesh: new THREE.Group(),
  };
  const primary = { pos: new THREE.Vector3(0, 3, 0), vel: new THREE.Vector3(), radius: 3 };
  const extra = { state: scorerState, replayFrames: [{ t: 2, x: 4, y: 8, z: -68, qx: 0, qy: 0, qz: 0, qw: 1 }] };
  Object.assign(engine, {
    arenaMode: 'normal', ball: scorerState, primaryBall: primary, activePrivateExtraBall: extra, playElapsed: 2,
    scoreBlue: 0, scoreOrange: 0, mysteryMatch: null, goalCamFocus: new THREE.Vector3(),
    goalExploded: false, goalRollElapsed: 0, replayExplosionAt: null, ballReplayFrames: [],
    sound: { setBoost: () => undefined, playBeep: () => undefined },
    callbacks: { onGoalScored: () => undefined }, showBanner: () => undefined, emitHudSnapshot: () => undefined,
  });
  const score = (engine as unknown as { onGoalScored: (team: 'blue' | 'orange') => void }).onGoalScored.bind(engine);
  score('blue');
  assert.equal((engine as unknown as { goalBallForCelebration: object }).goalBallForCelebration, scorerState);
  assert.equal((engine as unknown as { replayKph: number }).replayKph, Math.round(42 * 2.2));
  assert.deepEqual((engine as unknown as { goalCamFocus: THREE.Vector3 }).goalCamFocus.toArray(), scorerState.pos.toArray());
  assert.equal((engine as unknown as { ballReplayFrames: unknown[] }).ballReplayFrames.length, 1);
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

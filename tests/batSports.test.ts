import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BASE_BALL_R, type CarState } from '../src/game/types';
import { ArenaEngine } from '../src/game/arenaEngine';
import { BaseballContestant, BaseballGame, baseballFieldX, baseballLanding, isBatSport, TENNIS_FORMATS, TennisGame } from '../src/game/batSports';
import { BatSportsWorld } from '../src/game/batSportsWorld';
import { BatSportsScoreboard } from '../src/components/BatSportsScoreboard';

function car(): CarState { return { pos: new THREE.Vector3(), vel: new THREE.Vector3(), quat: new THREE.Quaternion(), groundNormal: new THREE.Vector3() } as CarState; }

test('tennis accepts a single legal bounce, then awards an unreturned point even outside the lines', () => {
  const g = new TennisGame();
  assert.equal(g.ground(0, -30), null); assert.equal(g.bounces, 1);
  assert.equal(g.ground(45, -70), 'blue'); assert.equal(g.scores.blue, 1);
  assert.equal(g.ground(0, -20), null); assert.equal(g.scores.blue, 1);
});

test('tennis faults on first-bounce out, own-side landing, double hits and serve volleys', () => {
  let g = new TennisGame(); assert.equal(g.ground(39, -30), 'orange');
  g = new TennisGame(); assert.equal(g.ground(0, 25), 'orange');
  g = new TennisGame(); assert.deepEqual(g.hit('blue'), { legal: false, point: 'orange' });
  g = new TennisGame(); assert.deepEqual(g.hit('orange'), { legal: false, point: 'blue' });
});

test('tennis allows returns after the serve bounce and later volleys, with fresh bounce counts', () => {
  const g = new TennisGame(); g.ground(0, -30);
  assert.deepEqual(g.hit('orange'), { legal: true, point: null });
  assert.equal(g.bounces, 0); assert.equal(g.serve, false); assert.equal(g.lastHit, 'orange');
  assert.deepEqual(g.hit('blue'), { legal: true, point: null });
  assert.equal(g.lastHit, 'blue');
});

test('tennis tie-break requires seven and a two-point lead; scores cannot change after completion', () => {
  const g = new TennisGame(); g.scores = { blue: 6, orange: 6 };
  assert.equal(g.point('orange', 'test'), 'orange'); assert.equal(g.winner, null);
  g.resetRally(); g.point('orange', 'test'); assert.equal(g.winner, 'orange'); assert.equal(g.ended, true);
  g.resetRally(); assert.equal(g.point('blue', 'late'), null); assert.equal(g.ground(0, 20), null);
  assert.deepEqual(g.hit('blue'), { legal: false, point: null }); assert.equal(g.scores.blue, 6);
});

test('tennis follows one opening serve then two serves per side', () => {
  const g = new TennisGame(); const servers = [g.server];
  for (let i = 0; i < 5; i++) { g.point(i % 2 ? 'orange' : 'blue', 'test'); g.resetRally(); servers.push(g.server); }
  assert.deepEqual(servers, ['blue', 'orange', 'orange', 'blue', 'blue', 'orange']);
});

test('baseball singles, extra-base hits and a grand slam advance occupied bases correctly', () => {
  const g = new BaseballGame();
  g.record('SINGLE'); assert.deepEqual(g.bases, [true, false, false]);
  g.record('SINGLE'); assert.deepEqual(g.bases, [true, true, false]);
  g.record('SINGLE'); assert.deepEqual(g.bases, [true, true, true]);
  assert.equal(g.record('HOME RUN'), 4); assert.equal(g.runs, 4); assert.deepEqual(g.bases, [false, false, false]);
  g.record('DOUBLE'); g.record('TRIPLE'); assert.equal(g.runs, 5); assert.deepEqual(g.bases, [false, false, true]);
  assert.equal(g.record('SINGLE'), 1); assert.equal(g.runs, 6);
});

test('baseball fouls cannot produce a third strike; three strikeouts clear the bases', () => {
  const g = new BaseballGame(); g.record('SINGLE'); g.record('STRIKE'); g.record('STRIKE'); g.record('FOUL');
  assert.equal(g.strikes, 2); assert.equal(g.outs, 0); assert.equal(g.pitches, 4);
  g.record('STRIKE'); assert.equal(g.outs, 1); assert.equal(g.strikes, 0);
  for (let i = 0; i < 6; i++) g.record('STRIKE');
  assert.equal(g.outs, 3); assert.deepEqual(g.bases, [false, false, false]);
});

test('baseball completes exactly twelve deliveries and ignores later scoring attempts', () => {
  const g = new BaseballGame(); for (let i = 0; i < 12; i++) g.record('HOME RUN');
  assert.equal(g.complete, true); assert.equal(g.pitches, 12); assert.equal(g.runs, 12);
  assert.equal(g.record('HOME RUN'), 0); assert.equal(g.runs, 12);
});

test('baseball hit classification enforces fair territory and airborne home-run clearance', () => {
  assert.equal(baseballLanding(30, 40, 20), 'FOUL');
  assert.equal(baseballLanding(0, 60, 4), 'FOUL');
  assert.equal(baseballLanding(0, 30, BASE_BALL_R), 'SINGLE');
  assert.equal(baseballLanding(0, -10, BASE_BALL_R), 'DOUBLE');
  assert.equal(baseballLanding(0, -40, BASE_BALL_R), 'TRIPLE');
  assert.equal(baseballLanding(0, -56, 15), 'HOME RUN');
  assert.notEqual(baseballLanding(0, -56, BASE_BALL_R), 'HOME RUN');
});

test('baseball has eleven distinct field offsets and each contestant owns its own game and physical ball', () => {
  assert.equal(new Set(Array.from({ length: 11 }, (_, i) => baseballFieldX(i))).size, 11);
  const a = new BaseballContestant(0, car(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Group());
  const b = new BaseballContestant(1, car(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Group());
  a.game.record('HOME RUN'); assert.equal(b.game.runs, 0); assert.notEqual(a.pos, b.pos);
  assert.equal(b.pos.x, baseballFieldX(1)); assert.equal(a.pos.x, 0);
});

test('baseball contestant performs actual pitched flights and finishes all twelve AI deliveries', () => {
  const p = new BaseballContestant(3, car(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Group());
  let completed = 0, moved = false;
  for (let n = 0; n < 18000 && !p.game.complete; n++) {
    if (p.step(1 / 60, false, true)) completed++;
    if (p.pos.y > 15) moved = true;
  }
  assert.equal(completed, 12); assert.equal(p.rollVersion, 12); assert.equal(p.game.complete, true);
  assert.ok(moved); assert.ok(p.game.hits > 0); assert.ok(p.game.runs > 0);
  assert.equal(p.phase, 'done'); assert.equal(p.vel.length(), 0);
});

test('early or distant baseball swings miss, and an unplayed challenge times out instead of stalling', () => {
  const p = new BaseballContestant(0, car(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Group());
  p.step(1.6, false); assert.equal(p.phase, 'pitch'); assert.equal(p.swing(), false);
  for (let n = 0; n < 18000 && !p.game.complete; n++) p.step(1 / 60, false);
  assert.equal(p.game.complete, true); assert.equal(p.game.hits, 0); assert.equal(p.game.runs, 0); assert.equal(p.game.outs, 4);
});

test('tennis format selection builds balanced rosters through 11v11 without private courts', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  Object.assign(e, { arenaMode: 'car_tennis', engineReady: false, selectedCarModel: 'apex_gt',
    disposeBaseballContestants() {}, disposeBowlingRivals() {}, disposeGocarContestants() {}, rebuildCarInstances() {}, resetBatSportsRally() {},
    createCar(idx: number, id: string, name: string, team: string, isPlayer: boolean) { return { idx, id, name, team, isPlayer }; } });
  for (const size of TENNIS_FORMATS) {
    e.setTeamSize(size); e.setupRoster(true); const count = Number.parseInt(size, 10);
    assert.equal(e.arenaMode, 'car_tennis'); assert.equal(e.cars.length, count * 2);
    assert.equal(e.cars.filter((c: any) => c.team === 'blue').length, count);
    assert.equal(e.cars.filter((c: any) => c.isPlayer).length, 1);
  }
  e.setTeamSize('20v20'); assert.equal(e.gameMode, '1v1'); assert.equal(e.arenaMode, 'car_tennis');
});

test('tennis and baseball format transitions never accidentally select GoCar or retain 11p in tennis', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  Object.assign(e, { arenaMode: 'normal', gameMode: '5v5', engineReady: false, ballRotationEpoch: 0, kickoffBallSeq: 0 });
  e.setArenaMode('car_tennis'); assert.equal(e.gameMode, '5v5');
  e.setTeamSize('11v11'); assert.equal(e.gameMode, '11v11');
  e.setArenaMode('car_baseball'); assert.equal(e.gameMode, '11p');
  e.setTeamSize('2v2'); assert.equal(e.gameMode, '11p'); assert.equal(e.arenaMode, 'car_baseball');
  e.setArenaMode('car_tennis'); assert.equal(e.gameMode, '1v1');
  e.setArenaMode('car_baseball'); e.setArenaMode('normal'); assert.equal(e.gameMode, '1v1');
});

test('new worlds contain one tennis court or eleven baseball fields, with resource-safe idempotent disposal', () => {
  for (const mode of ['car_tennis', 'car_baseball'] as const) {
    const world = new BatSportsWorld(mode), scene = new THREE.Scene(); scene.add(world.group);
    if (mode === 'car_tennis') assert.equal(world.group.name, 'ONE-SHARED-TENNIS-COURT');
    else assert.equal(world.group.children.filter((o) => o.name.startsWith('PRIVATE-BASEBALL-FIELD-')).length, 11);
    const resources = new Set<THREE.BufferGeometry | THREE.Material>(); let count = 0;
    world.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) resources.add(m.geometry); if (m.material) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) resources.add(mat); });
    resources.forEach((r) => r.addEventListener('dispose', () => count++));
    world.dispose(); world.dispose(); assert.equal(count, resources.size); assert.equal(world.group.parent, null);
  }
  assert.equal(isBatSport('car_bowling'), false); assert.equal(isBatSport('car_tennis'), true);
});

function tennisHarness(): any {
  const e = Object.create(ArenaEngine.prototype) as any;
  Object.assign(e, { arenaMode: 'car_tennis', phase: 'play', tennisGame: new TennisGame(), batSportsPause: 0,
    ball: { pos: new THREE.Vector3(), vel: new THREE.Vector3(), radius: BASE_BALL_R }, prevSubstepBallPos: new THREE.Vector3(),
    sound: { playBeep() {} }, showBanner() {}, emitHudSnapshot() {}, callbacks: { onBallEvent() {} } });
  return e;
}

test('tennis swept net blocks low shots, lets high shots cross and does not create soccer goals', () => {
  const e = tennisHarness();
  e.prevSubstepBallPos.set(0, 6, 10); e.ball.pos.set(0, 6, -10); e.ball.vel.set(0, 0, -100);
  assert.equal(e.stepBatSportsBall(), false); assert.ok(e.ball.pos.z > 0); assert.ok(e.ball.vel.z > 0);
  e.prevSubstepBallPos.set(0, 20, 10); e.ball.pos.set(0, 20, -10); e.ball.vel.set(0, 0, -100);
  assert.equal(e.stepBatSportsBall(), false); assert.equal(e.ball.pos.z, -10);
  e.onGoalScored = () => { throw new Error('No soccer goals'); }; e.ball.pos.z = -1000; e.checkGoal();
});

test('tennis first bounce stays live and a second bounce scores and requests exactly one new ball', () => {
  const e = tennisHarness(); let rotations = 0;
  e.callbacks.onBallEvent = () => rotations++;
  e.ball.pos.set(0, 2, -30); e.ball.vel.y = -15;
  assert.equal(e.stepBatSportsBall(), false); assert.equal(rotations, 0); assert.ok(e.ball.vel.y > 0);
  e.ball.pos.set(0, 2, -50); e.ball.vel.y = -15;
  assert.equal(e.stepBatSportsBall(), true); assert.equal(e.scoreBlue, 1); assert.equal(rotations, 1);
  e.stepBatSportsBall(); assert.equal(e.scoreBlue, 1); assert.equal(rotations, 1);
});

test('baseball rival disposal never detaches or destroys the selected human model', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  const main = new THREE.Group(), ai = new THREE.Group(), scene = new THREE.Scene(); scene.add(main, ai);
  const humanVisual = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); main.add(humanVisual);
  let destroyed = false; humanVisual.geometry.addEventListener('dispose', () => destroyed = true);
  Object.assign(e, { baseballGeneration: 1, baseballContestants: [{ index: 0, mesh: main }, { index: 1, mesh: ai }], gocarBallModels: { release() { return false; } } });
  e.disposeBaseballContestants(); assert.equal(main.parent, scene); assert.equal(main.children[0], humanVisual); assert.equal(destroyed, false); assert.equal(ai.parent, null);
  humanVisual.geometry.dispose(); (humanVisual.material as THREE.Material).dispose();
});

test('late AI baseball model downloads cannot attach to an abandoned field', async () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  const p = { index: 1, rollVersion: 0, loadingModel: false, game: { complete: false }, mesh: new THREE.Group() };
  let resolve!: (value: unknown) => void;
  Object.assign(e, { arenaMode: 'car_baseball', disposed: false, baseballGeneration: 1, baseballContestants: [p],
    gocarDrivePool: [{ id: 'fixture_glb', name: 'Fixture.glb', ext: 'glb' }], gocarDriveInventory: [],
    getOrBuildDriveTemplate() { return new Promise((r) => resolve = r); }, gocarBallModels: { release() { return false; } } });
  const pending = e.assignBaseballModel(p); e.disposeBaseballContestants(); e.arenaMode = 'normal';
  resolve({ root: new THREE.Group(), label: 'Old field' }); await pending;
  assert.equal(p.mesh.children.length, 0); assert.equal(p.loadingModel, false);
});

test('baseball personal pause still advances all opponents, without moving the human pitch', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  let opponents = 0;
  Object.assign(e, { arenaMode: 'car_baseball', sportsPlayerPaused: true, sound: { setBoost() {} }, stepBaseballOpponents() { opponents++; },
    baseballContestants: [{ game: { complete: false, runs: 0 }, step() { throw new Error('Human pitch frozen'); } }],
    ball: { shadowRing: new THREE.Object3D(), pos: new THREE.Vector3(0, 4, -18) } });
  e.updateBatSportsSimulation(1 / 60); assert.equal(opponents, 1); assert.equal(e.ball.pos.z, -18);
});

test('sport HUDs explicitly distinguish a shared team court from independent baseball fields', () => {
  const tennis = renderToStaticMarkup(createElement(BatSportsScoreboard, { state: { mode: 'car_tennis', status: 'PLAY', instruction: 'Return before the second bounce', perTeam: 11, playerPaused: false, serving: 'blue', bounces: 1 }, blue: 6, orange: 6 }));
  assert.ok(tennis.includes('11v11')); assert.ok(tennis.includes('ONE SHARED COURT')); assert.ok(tennis.includes('WIN BY TWO')); assert.ok(tennis.includes('MENU (M)'));
  const baseball = renderToStaticMarkup(createElement(BatSportsScoreboard, { state: { mode: 'car_baseball', status: 'PAUSED', instruction: 'K swing', playerPaused: true,
    baseball: { pitches: 2, totalPitches: 12, hits: 1, runs: 0, strikes: 1, outs: 0, bases: [true, false, false], distance: 40 } }, blue: 0, orange: 2 }));
  assert.ok(baseball.includes('11 PRIVATE FIELDS')); assert.ok(baseball.includes('RESUME MY FIELD (M)')); assert.ok(baseball.includes('Occupied bases')); assert.ok(baseball.includes('EXIT MATCH'));
});

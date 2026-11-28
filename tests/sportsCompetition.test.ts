import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BowlingRival, bowlingLaneX, constrainVolleySector, scoreVolleyFfa, sectorPosition, SPORTS_FFA_COUNT, SPORTS_RIVALS, volleyFfaWinner, volleySector } from '../src/game/sportsCompetition';
import { SportsWorld } from '../src/game/sportsWorld';
import { ArenaEngine } from '../src/game/arenaEngine';
import { SportsScoreboard } from '../src/components/SportsScoreboard';
import { BASE_BALL_R, type CarState } from '../src/game/types';

test('eleven distinct sectors and lanes include the centered human player', () => {
  assert.equal(SPORTS_FFA_COUNT, 11);
  assert.equal(new Set(SPORTS_RIVALS).size, 11);
  assert.equal(bowlingLaneX(0), 0);
  assert.equal(new Set(Array.from({ length: 11 }, (_, i) => bowlingLaneX(i))).size, 11);
  for (let i = 0; i < 11; i++) {
    const point = sectorPosition(i, 52);
    assert.equal(volleySector(point.x, point.z), i);
    assert.equal(volleySector(point.x * 100, point.z * 100), i);
  }
  assert.equal(volleySector(-0.001, 52), 0);
});

test('FFA scores reward the last toucher, never a shared orange team; faults have a zero floor', () => {
  const scores = Array(11).fill(0);
  assert.deepEqual(scoreVolleyFfa(scores, 7, 2), { scorer: 7, server: 7 });
  assert.equal(scores[7], 1); assert.equal(scores[2], 0);
  assert.deepEqual(scoreVolleyFfa(scores, 7, 7), { scorer: null, server: 8 });
  assert.equal(scores[7], 0);
  scoreVolleyFfa(scores, 7, null); assert.equal(scores[7], 0);
  assert.deepEqual(scoreVolleyFfa(scores, 10, null), { scorer: null, server: 0 });
  assert.throws(() => scoreVolleyFfa(scores, -1, 2));
});

test('FFA win-by-two compares first and second place across all eleven individual scores', () => {
  const scores = Array(11).fill(0);
  scores[4] = 11; scores[8] = 10;
  assert.equal(volleyFfaWinner(scores), null);
  scores[4] = 12; assert.equal(volleyFfaWinner(scores), 4);
  scores[8] = 12; assert.equal(volleyFfaWinner(scores), null);
  scores[0] = 14; assert.equal(volleyFfaWinner(scores), 0);
  assert.equal(volleyFfaWinner([11, 0]), null);
});

test('all eleven sector constraints stop aerial boundary crossings without changing height', () => {
  for (let i = 0; i < 11; i++) for (let n = 0; n < 40; n++) {
    const p = new THREE.Vector3(Math.sin(n) * 100, 22, Math.cos(n) * 100);
    const v = new THREE.Vector3(50, -6, -50);
    constrainVolleySector(p, v, i);
    assert.equal(volleySector(p.x, p.z), i);
    assert.ok(Math.hypot(p.x, p.z) >= 23 - 1e-8 && Math.hypot(p.x, p.z) <= 73 + 1e-8);
    assert.equal(p.y, 22); assert.equal(v.y, -6);
  }
  const center = new THREE.Vector3();
  constrainVolleySector(center, new THREE.Vector3(), 9);
  assert.equal(volleySector(center.x, center.z), 9);
});

test('11-lane bowling owns independent racks, gutters and pin physics', () => {
  const w = new SportsWorld('car_bowling', 11);
  try {
    assert.equal(w.lanes.length, 11);
    assert.equal(w.lanes.reduce((n, lane) => n + lane.pins.length, 0), 110);
    w.lane(5).collidePins(new THREE.Vector3(0, BASE_BALL_R, -39), new THREE.Vector3(0, 0, -42), BASE_BALL_R);
    w.lane(2).collidePins(new THREE.Vector3(22, BASE_BALL_R, 10), new THREE.Vector3(), BASE_BALL_R);
    assert.equal(w.lane(5).knocked, 1); assert.equal(w.knocked, 0);
    assert.equal(w.lane(2).gutter, true); assert.equal(w.gutter, false);
    for (let i = 0; i < 180; i++) w.stepPins(1 / 120);
    assert.ok(w.lane(5).knocked > 1);
    w.resetRack(); assert.equal(w.lane(2).gutter, true, 'human resets must not reset AI lanes');
    assert.ok(w.lane(5).knocked > 1);
  } finally { w.dispose(); }
});

test('rival bowls physical deliveries through ten frames, including fill balls', () => {
  const w = new SportsWorld('car_bowling');
  const car = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), quat: new THREE.Quaternion(), groundNormal: new THREE.Vector3() } as CarState;
  const rival = new BowlingRival(2, w, car);
  let rolls = 0;
  try {
    for (let i = 0; i < 25000 && !rival.game.complete; i++) {
      w.stepPins(1 / 60);
      if (rival.step(1 / 60, (c, input, dt) => {
        c.vel.set(0, 0, input.throttle ? -40 : 0).applyQuaternion(c.quat);
        c.pos.addScaledVector(c.vel, dt);
      })) rolls++;
    }
    assert.equal(rival.game.complete, true);
    assert.ok(rolls >= 12 && rolls <= 21);
    assert.ok(rival.game.total > 0 && rival.game.total <= 300);
    assert.equal(rival.game.frames.length, 10);
    assert.equal(rival.rollVersion, rolls);
    assert.equal(rival.pos.x === bowlingLaneX(2) && rival.pos.z === 25, false, 'ball actually travels');
  } finally { w.dispose(); }
});

test('eleven-sector net blocks swept low shots and the neutral hub, but permits high crosses', () => {
  const w = new SportsWorld('volleycar', 11);
  try {
    const angle = Math.PI / 11;
    const mid = new THREE.Vector3(Math.sin(angle) * 50, 8, Math.cos(angle) * 50);
    const n = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));
    const prev = mid.clone().addScaledVector(n, 10);
    const p = mid.clone().addScaledVector(n, -10), v = n.clone().multiplyScalar(-100);
    w.collideVolleyFfaNet(prev, p, v, BASE_BALL_R);
    assert.ok(p.dot(n) > 0); assert.ok(v.dot(n) > 0);
    prev.y = p.y = 25; p.copy(mid).addScaledVector(n, -10); p.y = 25; v.copy(n).multiplyScalar(-100);
    w.collideVolleyFfaNet(prev, p, v, BASE_BALL_R);
    assert.ok(p.dot(n) < 0); assert.ok(v.dot(n) < 0);
    prev.set(0, 8, 30); p.set(0, 8, 15); v.set(0, 0, -60);
    w.collideVolleyFfaNet(prev, p, v, BASE_BALL_R);
    assert.ok(p.z > 23); assert.ok(v.z > 0);
  } finally { w.dispose(); }
});

test('FFA scoreboards display all eleven ranks, progress, and no misleading team score', () => {
  const standings = SPORTS_RIVALS.map((name, id) => ({ id, name, score: 11 - id, progress: `SECTOR ${id + 1}`, finished: false, isPlayer: id === 0, color: '#38bdf8' }));
  const html = renderToStaticMarkup(createElement(SportsScoreboard, {
    sports: { mode: 'volleycar', status: 'SKYLINE +1', instruction: 'Defend sector 1', serving: 'blue', format: '11-player-ffa', standings, servingName: 'SKYLINE' }, blue: 11, orange: 10,
  }));
  for (const name of SPORTS_RIVALS) assert.ok(html.includes(name));
  assert.ok(html.includes('11-PLAYER FREE-FOR-ALL'));
  assert.ok(html.includes('11-player standings'));
  assert.ok(html.includes('FIRST TO 11')); assert.ok(html.includes('WIN BY TWO'));
  assert.ok(!html.includes('text-3xl')); // legacy blue/orange score panel is absent
});

test('FFA point lifecycle scores once, rotates models, assigns service and finishes on an individual winner', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  let rotations = 0, ended = 0;
  Object.assign(e, {
    arenaMode: 'volleycar', gameMode: '11p', phase: 'play', matchRunning: true,
    sportsFfaScores: Array(11).fill(0), sportsFfaRally: 0, sportsLastTouch: 3, sportsPause: 0,
    ball: { vel: new THREE.Vector3() }, sound: { playBeep() {}, setBoost() {} },
    showBanner() {}, hideBanner() {}, emitHudSnapshot() {},
    callbacks: { onGoalScored() { rotations++; }, onMatchEnd() { ended++; } },
  });
  e.sportsFfaScores[3] = 10; e.sportsFfaScores[7] = 10;
  e.awardVolleyFfaPoint(8); e.awardVolleyFfaPoint(8);
  assert.equal(e.sportsFfaScores[3], 11); assert.equal(rotations, 1); assert.equal(ended, 0);
  assert.equal(e.sportsFfaServer, 3);
  e.sportsPause = 0; e.awardVolleyFfaPoint(8);
  assert.equal(e.sportsFfaScores[3], 12); assert.equal(ended, 1); assert.equal(e.phase, 'over');
  assert.equal(e.scoreBlue, 0); assert.equal(e.scoreOrange, 12);
  assert.equal(e.getSportsStandings()[0].id, 3);
  e.awardVolleyFfaPoint(8); assert.equal(e.sportsFfaScores[3], 12);
});

test('bowling match waits for every AI instead of ending when the human finishes', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  let ended = 0;
  Object.assign(e, {
    arenaMode: 'car_bowling', gameMode: '11p', phase: 'play', sportsPause: 0.01,
    bowlingGame: { complete: true }, bowlingRivals: Array.from({ length: 10 }, () => ({ game: { complete: false, total: 10 } })),
    sportsWorld: { mode: 'car_bowling', stepPins() {}, lane() { return { stepPins() {} }; }, lanes: [] }, sound: { setBoost() {} },
    updateBowlingRivals() {}, finishSportsMatch() { ended++; },
  });
  e.updateSportsSimulation(1 / 60); assert.equal(ended, 0);
  assert.ok(e.sportsStatus.includes('WAITING'));
  e.bowlingRivals.forEach((r: any) => { r.game.complete = true; });
  e.updateSportsSimulation(1 / 60); assert.equal(ended, 1);
});

test('FFA worlds dispose every geometry/material once and do not own imported balls', () => {
  for (const mode of ['car_bowling', 'volleycar'] as const) {
    const w = new SportsWorld(mode, 11), resources = new Set<THREE.BufferGeometry | THREE.Material>();
    w.group.traverse((o) => { const m = o as THREE.Mesh;
      if (m.geometry) resources.add(m.geometry);
      if (m.material) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) resources.add(mat);
    });
    let disposed = 0; resources.forEach((r) => r.addEventListener('dispose', () => disposed++));
    w.dispose(); w.dispose(); assert.equal(disposed, resources.size);
  }
});

test('sports format defaults to 11-player FFA, retains solo/1v1, and never leaks into other arenas', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  Object.assign(e, { arenaMode: 'gocar', gameMode: '20p', engineReady: false });
  e.setArenaMode('car_bowling');
  assert.equal(e.gameMode, '11p'); assert.equal(e.getSportsPlayerCount(), 11);
  e.setArenaMode('volleycar'); assert.equal(e.gameMode, '11p');
  e.setTeamSize('1v1'); assert.equal(e.getSportsPlayerCount(), 2);
  e.setArenaMode('car_bowling'); assert.equal(e.getSportsPlayerCount(), 1);
  assert.equal(e.toggleTeamSize(), '11p'); assert.equal(e.getSportsPlayerCount(), 11);
  e.setArenaMode('normal'); assert.equal(e.gameMode, '1v1');
  e.setTeamSize('11p'); assert.equal(e.gameMode, '1v1'); assert.equal(e.arenaMode, 'normal');
});

test('late rival Drive downloads cannot attach after a mode switch/disposal', async () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  const picked = { id: 'mock_drive_ball', name: 'Test.glb', ext: 'glb' };
  const rival = { index: 1, rollVersion: 0, game: { complete: false }, mesh: new THREE.Group(), loadingModel: false };
  let resolve!: (v: any) => void;
  Object.assign(e, {
    arenaMode: 'car_bowling', gameMode: '11p', disposed: false,
    sportsRivalGeneration: 1, bowlingRivals: [rival], gocarDrivePool: [picked], gocarDriveInventory: [],
    getOrBuildDriveTemplate() { return new Promise((r) => { resolve = r; }); },
    gocarBallModels: { release() { return false; } },
  });
  const pending = e.assignBowlingRivalModel(rival);
  assert.equal(rival.loadingModel, true);
  e.disposeBowlingRivals(); e.arenaMode = 'normal';
  resolve({ root: new THREE.Group(), label: 'Late model' }); await pending;
  assert.equal(rival.mesh.children.length, 0);
  assert.equal(rival.loadingModel, false); assert.equal(e.bowlingRivals.length, 0);
});

test('rival visual disposal detaches instances without disposing cached template geometry', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  mesh.userData.sharedTemplate = true; group.add(mesh);
  const scene = new THREE.Scene(); scene.add(group);
  let disposed = 0; mesh.geometry.addEventListener('dispose', () => disposed++);
  Object.assign(e, { bowlingRivals: [{ mesh: group }], sportsRivalGeneration: 1, gocarBallModels: { release() { return false; } } });
  e.disposeBowlingRivals(); assert.equal(disposed, 0); assert.equal(group.parent, null);
  assert.equal(group.children.length, 0); assert.equal(e.sportsRivalGeneration, 2);
  mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose();
});

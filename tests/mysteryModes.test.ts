import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { CIRCUIT_BEACONS, isMysteryMode, MYSTERY_INFO, MYSTERY_MODES, MysteryMatch, MysteryWorld, RIFT_CENTERS, sweptNear } from '../src/game/mysteryModes';
import { ArenaEngine } from '../src/game/arenaEngine';
import { MysteryHud } from '../src/components/MysteryHud';
import { SportsScoreboard } from '../src/components/SportsScoreboard';
import { BASE_BALL_R, type TeamId } from '../src/game/types';
const ball = (team: TeamId | null = 'blue') => ({ pos: new THREE.Vector3(0, BASE_BALL_R, 0), vel: new THREE.Vector3(), radius: BASE_BALL_R, lastTouchTeam: team });

test('exactly five mystery modes have distinct objectives and stable identities', () => {
  assert.equal(MYSTERY_MODES.length, 5); assert.equal(new Set(MYSTERY_MODES).size, 5);
  assert.equal(new Set(Object.values(MYSTERY_INFO).map((m) => m.name)).size, 5);
  for (const mode of MYSTERY_MODES) { assert.equal(isMysteryMode(mode), true); assert.ok(MYSTERY_INFO[mode].rules.length > 40); }
  for (const mode of ['normal', 'gocar', 'car_bowling', 'volleycar', 'mystery_invalid']) assert.equal(isMysteryMode(mode), false);
});

test('swept sphere tests catch fast passes but do not collect objects far above the ball', () => {
  assert.equal(sweptNear(new THREE.Vector3(-80, 7, 0), new THREE.Vector3(80, 7, 0), new THREE.Vector3(0, 7, 0), 8), true);
  assert.equal(sweptNear(new THREE.Vector3(-80, 35, 0), new THREE.Vector3(80, 35, 0), new THREE.Vector3(0, 7, 0), 8), false);
  assert.equal(sweptNear(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0), 8), true);
});

test('rifts teleport the existing ball once, preserve ownership and radius, and prevent ping-pong', () => {
  const state = new MysteryMatch('mystery_rift'), b = ball('orange');
  b.pos.copy(RIFT_CENTERS[0]); b.vel.set(-70, 0, 0);
  const events = state.interact(b.pos.clone(), b, 1 / 60);
  assert.equal(events.length, 1); assert.equal(events[0].label, 'RIFT TRAVEL');
  assert.ok(b.pos.x > 0); assert.ok(b.vel.length() >= 22);
  assert.equal(b.lastTouchTeam, 'orange'); assert.equal(b.radius, BASE_BALL_R);
  b.pos.copy(RIFT_CENTERS[1]); assert.equal(state.interact(b.pos.clone(), b, 1 / 60).length, 0);
  state.advance(2, b); assert.equal(state.interact(b.pos.clone(), b, 1 / 60).length, 1);
});

test('rifts use swept entry tests so high-speed shots cannot tunnel through', () => {
  const state = new MysteryMatch('mystery_rift'), b = ball();
  b.pos.set(0, 7, -15); b.vel.set(90, 0, 0);
  assert.equal(state.interact(new THREE.Vector3(-60, 7, -15), b, 1 / 60).length, 1);
});

test('cyclone force is bounded at its exact center and launches are rate limited', () => {
  const state = new MysteryMatch('mystery_storm'), b = ball();
  b.pos.copy(state.focus); b.pos.y = b.radius;
  assert.equal(state.advance(1 / 60, b).length, 1);
  assert.ok(b.vel.y >= 23); assert.ok(Number.isFinite(b.vel.length()));
  assert.equal(state.advance(1 / 60, b).length, 0);
  const old = state.focus.clone(); state.advance(5, ball()); assert.ok(state.focus.distanceTo(old) > 1);
});

test('outside the cyclone field the ordinary ball trajectory is not pulled', () => {
  const state = new MysteryMatch('mystery_storm'), b = ball();
  b.pos.set(-48, 5, -70); b.vel.set(3, 4, 5);
  state.advance(0.1, b); assert.deepEqual(b.vel.toArray(), [3, 4, 5]);
});

test('circuit beacons require order and a real last touch; team progress is independent', () => {
  const state = new MysteryMatch('mystery_circuit'), b = ball(null);
  b.pos.copy(CIRCUIT_BEACONS[0]); b.pos.y = b.radius;
  assert.equal(state.interact(b.pos.clone(), b, 1 / 60).length, 0);
  b.lastTouchTeam = 'blue'; b.pos.copy(CIRCUIT_BEACONS[2]);
  assert.equal(state.interact(b.pos.clone(), b, 1 / 60).length, 0);
  for (const point of CIRCUIT_BEACONS) {
    b.pos.copy(point); b.pos.y = b.radius;
    assert.equal(state.interact(b.pos.clone(), b, 1 / 60).length, 1);
    assert.equal(state.interact(b.pos.clone(), b, 1 / 60).length, 0, 'no duplicate collection');
  }
  assert.equal(state.goalPoints('blue'), 3); assert.equal(state.goalPoints('orange'), 1);
  assert.equal(state.progress.orange, 0); assert.equal(state.aim('blue'), null);
  assert.equal(state.aim('orange'), CIRCUIT_BEACONS[0]);
  state.kickoff(); assert.equal(state.goalPoints('blue'), 1); assert.deepEqual(state.progress, { blue: 0, orange: 0 });
});

test('circuit cannot charge from a flyover high above a beacon', () => {
  const state = new MysteryMatch('mystery_circuit'), b = ball();
  b.pos.copy(CIRCUIT_BEACONS[0]); b.pos.y = 30;
  assert.equal(state.interact(b.pos.clone(), b, 0.1).length, 0);
});

test('crown control counts ownership time, caps it at five seconds, and emits exactly one score', () => {
  const state = new MysteryMatch('mystery_crown'), b = ball();
  assert.equal(state.closedGoals, true);
  for (let i = 0; i < 120; i++) assert.equal(state.interact(b.pos, b, 1 / 60).length, 0);
  assert.ok(Math.abs(state.progress.blue - 2) < 1e-8);
  b.lastTouchTeam = 'orange'; state.interact(b.pos, b, 1);
  assert.ok(Math.abs(state.progress.blue - 2) < 1e-8); assert.equal(state.progress.orange, 1);
  b.lastTouchTeam = 'blue';
  const events = state.interact(b.pos, b, 3.1);
  assert.deepEqual(events, [{ label: 'CROWN CAPTURE', team: 'blue', score: true }]);
  assert.deepEqual(state.progress, { blue: 0, orange: 0 });
});

test('unowned, aerial, and out-of-ring balls cannot earn crown progress; ring relocates', () => {
  const state = new MysteryMatch('mystery_crown'), b = ball(null);
  state.interact(b.pos, b, 10); assert.equal(state.progress.blue, 0);
  b.lastTouchTeam = 'blue'; b.pos.y = 20; state.interact(b.pos, b, 10);
  b.pos.set(40, b.radius, 0); state.interact(b.pos, b, 10);
  assert.equal(state.progress.blue, 0);
  const old = state.focus.clone(); state.advance(20, b); assert.ok(state.focus.distanceTo(old) > 10);
  assert.equal(state.aim('orange'), state.focus);
});

test('gravity tides cycle through actual gravity values and change the trajectory on crosswind', () => {
  const state = new MysteryMatch('mystery_tide'), b = ball();
  assert.equal(state.gravity, 5);
  assert.equal(state.advance(10, b)[0].label, 'CROSSWIND'); assert.equal(state.gravity, 17.5);
  assert.notEqual(b.vel.x, 0);
  assert.equal(state.advance(0.01, b).length, 0);
  assert.equal(state.advance(10, b)[0].label, 'HEAVY GRAVITY'); assert.equal(state.gravity, 28);
  assert.equal(state.advance(10, b)[0].label, 'LUNAR GRAVITY'); assert.equal(state.gravity, 5);
  assert.equal(state.eventCount, 3);
  state.kickoff(); assert.equal(state.eventCount, 3, 'goal kickoffs do not rewind the match environment');
  const reset = new MysteryMatch('mystery_tide'); assert.equal(reset.time, 0); assert.equal(reset.eventCount, 0);
});

test('mystery arena visuals dispose once and never touch an imported model', () => {
  for (const mode of MYSTERY_MODES) {
    const world = new MysteryWorld(mode), state = new MysteryMatch(mode);
    const scene = new THREE.Scene(); scene.add(world.group);
    const imported = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); scene.add(imported);
    let importedDisposed = false; imported.geometry.addEventListener('dispose', () => { importedDisposed = true; });
    const resources = new Set<THREE.BufferGeometry | THREE.Material>(); let disposed = 0;
    world.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) resources.add(m.geometry);
      if (m.material) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) resources.add(mat);
    });
    resources.forEach((r) => r.addEventListener('dispose', () => disposed++));
    state.advance(12, ball()); world.sync(state); world.dispose(); world.dispose();
    assert.equal(world.group.parent, null); assert.equal(disposed, resources.size); assert.equal(importedDisposed, false);
    imported.geometry.dispose(); (imported.material as THREE.Material).dispose();
  }
});

test('mystery events request rotation without faking goals; capture uses the score callback once', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  const events: string[] = [], goals: string[] = [];
  Object.assign(e, { callbacks: { onBallEvent(label: string) { events.push(label); } },
    gocarDriveInventory: [], gocarDrivePool: [], showBanner() {}, sound: { playBeep() {} }, onGoalScored(team: string) { goals.push(team); } });
  e.handleMysteryEvents([{ label: 'RIFT TRAVEL' }, { label: 'CROWN CAPTURE', team: 'orange', score: true }]);
  assert.deepEqual(events, ['RIFT TRAVEL']); assert.deepEqual(goals, ['orange']);
});

test('late event-driven ball loads are discarded after a mode/reset epoch changes', async () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  let resolve!: (value: unknown) => void;
  let applied = 0, disposed = 0;
  Object.assign(e, { engineReady: true, disposed: false, ballRotationEpoch: 2, kickoffBallSeq: 0,
    buildDriveBallModel() { return new Promise((r) => { resolve = r; }); },
    applyObject3DToBall() { applied++; }, disposeObject3D() { disposed++; } });
  const pending = e.preloadDriveBallForKickoff({ id: 'fixture', name: 'Fixture.glb', ext: 'glb' }, null, 2);
  e.ballRotationEpoch = 3; resolve({ root: new THREE.Group(), label: 'Old match' }); await pending;
  assert.equal(applied, 0); assert.equal(disposed, 1);
  await e.preloadDriveBallForKickoff({ id: 'fixture', name: 'Fixture.glb', ext: 'glb' }, null, 2);
  assert.equal(applied, 0);
});

test('HUD reveals actual rules and per-team objective progress, not just mystery names', () => {
  for (const mode of MYSTERY_MODES) {
    const html = renderToStaticMarkup(createElement(MysteryHud, { state: new MysteryMatch(mode).hud() }));
    assert.ok(html.includes(MYSTERY_INFO[mode].name)); assert.ok(html.includes('Mystery mode rules'));
    assert.ok(html.includes('WASD DRIVE')); assert.ok(html.includes('role="status"'));
  }
});

test('all five mysteries use the existing balanced team-size controls and shared ball rotation path', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  Object.assign(e, { engineReady: false, ballRotationEpoch: 0, kickoffBallSeq: 0, arenaMode: 'normal', gameMode: '1v1' });
  for (const mode of MYSTERY_MODES) for (const size of ['1v1', '2v2', '3v3', '5v5', '10v10', '100v100', '35000v35000']) {
    e.setArenaMode(mode); e.setTeamSize(size);
    assert.equal(e.arenaMode, mode); assert.equal(e.gameMode, size);
  }
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(app.includes("onBallEvent: (event) => rotateDriveBall(event)"));
  assert.ok(app.includes('pickRandomBallFromInventory(token, inventory'));
});

test('bowling personal pause neither opens the menu nor rebuilds the roster, and toggles resume', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  let snapshots = 0;
  Object.assign(e, { arenaMode: 'car_bowling', gameMode: '11p', matchRunning: true, phase: 'play', sportsPlayerPaused: false,
    keys: { KeyW: true }, jumpBuffered: true, sound: { setBoost() {} }, hideBanner() {}, emitHudSnapshot() { snapshots++; },
    setupRoster() { throw new Error('Pause must not rebuild lanes'); }, callbacks: { onMenuOpened() { throw new Error('Pause must not leave gameplay'); } } });
  e.openMenu(); assert.equal(e.sportsPlayerPaused, true); assert.equal(e.matchRunning, true); assert.equal(e.phase, 'play');
  assert.deepEqual(e.keys, {}); assert.equal(e.jumpBuffered, false);
  e.openMenu(); assert.equal(e.sportsPlayerPaused, false); assert.equal(snapshots, 2);
});

test('paused bowling freezes the human clock and pins while stepping opponents', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  let opponentTime = 0;
  Object.assign(e, { arenaMode: 'car_bowling', gameMode: '11p', sportsPlayerPaused: true, sportsIdleTime: 7,
    sportsWorld: { mode: 'car_bowling', lane() { throw new Error('Human pins must stay frozen'); } },
    bowlingRivals: [{ game: { total: 12 } }], stepBowlingOpponents(dt: number) { opponentTime += dt; },
    sound: { setBoost() {} }, updateBall() { throw new Error('Human ball must stay frozen'); } });
  for (let i = 0; i < 120; i++) e.updateSportsSimulation(1 / 60);
  assert.ok(Math.abs(opponentTime - 2) < 1e-8); assert.equal(e.sportsIdleTime, 7); assert.equal(e.scoreOrange, 12);
});

test('FFA bowling controls explain personal pause and provide a separate exit action', () => {
  const html = renderToStaticMarkup(createElement(SportsScoreboard, {
    sports: { mode: 'car_bowling', serving: 'blue', format: '11-player-ffa', playerPaused: true, status: 'Only your lane is paused', instruction: 'Resume any time',
      bowling: { frame: 1, roll: 1, frames: [[]], scores: [], total: 0, standing: 10, secondsLeft: 30 } }, blue: 0, orange: 0,
  }));
  assert.ok(html.includes('RESUME MY LANE (M)')); assert.ok(html.includes('EXIT MATCH')); assert.ok(html.includes('AI scores continue'));
});

test('cycling into a different game while playing rebuilds the roster before resetting rules', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  const calls: string[] = [];
  Object.assign(e, { engineReady: true, arenaMode: 'mystery_tide', gameMode: '2v2', phase: 'play',
    ballRotationEpoch: 0, kickoffBallSeq: 0,
    applyGoalDimensions() { calls.push('world'); }, setupRoster() { calls.push('roster'); }, resetMatch() { calls.push('reset'); } });
  e.setArenaMode('car_bowling', true);
  assert.deepEqual(calls, ['world', 'roster', 'reset']); assert.equal(e.gameMode, '11p');
});

test('paused bowling countdown keeps ticking and rendering AI cars without consuming human countdown time', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  let aiTime = 0, rendered = 0;
  Object.assign(e, { disposed: false, contextLost: false, lastTime: performance.now(), matchRunning: true,
    arenaMode: 'car_bowling', gameMode: '11p', phase: 'countdown', phaseTimer: 2.6, sportsPlayerPaused: true,
    stepBowlingOpponents(dt: number) { aiTime += dt; }, updateEffects() {}, updateCamera() {}, updatePadsAndToasts() {},
    syncCarInstances() { rendered++; }, renderer: { render() {} }, emitHudSnapshot() {}, scheduleNextFrame() {} });
  for (let i = 0; i < 100; i++) e.tick();
  assert.equal(e.phaseTimer, 2.6); assert.equal(e.phase, 'countdown'); assert.ok(aiTime > 0); assert.equal(rendered, 100);
});

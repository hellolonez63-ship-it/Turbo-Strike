import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DIFFICULTIES, DIFFICULTY_ORDER, difficultyAimError, difficultyProfile, parseDifficulty, tuneAiControls } from '../src/game/difficulty';
import { DifficultySelector } from '../src/components/DifficultySelector';
import { ArenaEngine } from '../src/game/arenaEngine';
import { BaseballContestant } from '../src/game/batSports';
import { BowlingRival } from '../src/game/sportsCompetition';
import type { CarInput, CarState } from '../src/game/types';

const input = (): CarInput => ({ throttle: 0.5, steer: -0.4, boost: true, jump: true, drift: false });
const car = (): CarState => ({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), quat: new THREE.Quaternion(), groundNormal: new THREE.Vector3() }) as CarState;

test('unknown or corrupt saved difficulty safely falls back to Normal', () => {
  for (const value of [undefined, null, '', 'HARD', 'impossible', {}, '__proto__']) assert.equal(parseDifficulty(value), 'normal');
  for (const level of DIFFICULTY_ORDER) assert.equal(parseDifficulty(level), level);
});

test('difficulty profiles progressively improve sports precision, movement and planning', () => {
  for (let i = 1; i < DIFFICULTY_ORDER.length; i++) {
    const a = DIFFICULTIES[DIFFICULTY_ORDER[i - 1]], b = DIFFICULTIES[DIFFICULTY_ORDER[i]];
    assert.ok(b.control > a.control); assert.ok(b.movement > a.movement);
    assert.ok(b.replan < a.replan); assert.ok(b.golfSkill > a.golfSkill);
    assert.ok(b.bowlingSpread < a.bowlingSpread); assert.ok(b.baseballSpread < a.baseballSpread);
    assert.ok(b.baseballAim < a.baseballAim); assert.ok(b.baseballTiming > a.baseballTiming);
  }
});

test('Normal controls remain identical, without mutating the source or allocating a new output', () => {
  const original = input(), copy = { ...original }, out = input();
  assert.equal(tuneAiControls(original, DIFFICULTIES.normal, 4, 12, out), out);
  assert.deepEqual(out, original); assert.deepEqual(original, copy);
});

test('difficulty controls are bounded and deterministic at any frame rate', () => {
  for (const level of DIFFICULTY_ORDER) for (let i = 0; i < 100; i++) {
    const a = input(), b = input();
    tuneAiControls(input(), DIFFICULTIES[level], i, i * 0.173, a);
    tuneAiControls(input(), DIFFICULTIES[level], i, i * 0.173, b);
    assert.deepEqual(a, b); assert.ok(Math.abs(a.throttle) <= 1); assert.ok(Math.abs(a.steer) <= 1);
  }
  const easy = input(), expert = input();
  tuneAiControls(input(), DIFFICULTIES.easy, 1, 0, easy); tuneAiControls(input(), DIFFICULTIES.expert, 1, 0, expert);
  assert.ok(expert.throttle > easy.throttle); assert.ok(Math.abs(expert.steer) > Math.abs(easy.steer));
});

test('Easy leaves predictable boost/jump opportunities instead of random per-frame flicker', () => {
  let boost = 0, jump = 0;
  for (let i = 0; i < 120; i++) {
    const out = tuneAiControls(input(), DIFFICULTIES.easy, 0, i / 60, input());
    if (out.boost) boost++; if (out.jump) jump++;
  }
  assert.ok(boost > 0 && boost < 120); assert.ok(jump > boost && jump < 120);
  assert.equal(difficultyAimError(DIFFICULTIES.normal, 2, 4), 0);
  assert.notEqual(difficultyAimError(DIFFICULTIES.easy, 2, 4), 0);
});

test('changing difficulty preserves scores, rosters and phase while invalidating stale decisions', () => {
  const e = Object.create(ArenaEngine.prototype) as any;
  const c = { aiInputReady: true, isPlayer: false }, human = { aiInputReady: true, isPlayer: true };
  const rival = { difficulty: DIFFICULTIES.normal }, gc = { aiPlanTimer: 2 };
  Object.assign(e, { cars: [human, c], bowlingRivals: [rival], gocarContestants: [gc], phase: 'play', scoreBlue: 4, scoreOrange: 3 });
  e.setDifficulty('expert'); assert.equal(e.getDifficulty(), 'expert'); assert.equal(c.aiInputReady, false);
  assert.equal(human.aiInputReady, true); assert.equal(gc.aiPlanTimer, 0); assert.equal(rival.difficulty, DIFFICULTIES.expert);
  assert.equal(e.phase, 'play'); assert.equal(e.scoreBlue, 4); assert.equal(e.scoreOrange, 3); assert.equal(e.cars.length, 2);
});

test('difficulty persists through every arena-mode transition, including Mystery and independent sports', () => {
  const modes = ['normal', 'superfast', 'closing', 'giant', 'supergiant', 'tower', 'hoops', 'hoops_tower', 'superfast_hoops', 'quad_chaos', 'hyper_pinball', 'mystery_rift', 'mystery_storm', 'mystery_circuit', 'mystery_crown', 'mystery_tide', 'car_bowling', 'volleycar', 'car_tennis', 'car_baseball', 'gocar'];
  const e = Object.create(ArenaEngine.prototype) as any;
  Object.assign(e, { arenaMode: 'normal', gameMode: '1v1', engineReady: false });
  for (const level of DIFFICULTY_ORDER) {
    e.setDifficulty(level);
    for (const mode of modes) { e.setArenaMode(mode); assert.equal(e.getDifficulty(), level); }
  }
});

test('bowling difficulty changes real initial car aim without fabricating any scores', () => {
  const quaternions = [];
  for (const level of DIFFICULTY_ORDER) {
    const c = car(); const lane = { resetRack() {} } as any;
    const rival = new BowlingRival(2, lane, c, DIFFICULTIES[level]);
    quaternions.push(Math.abs(c.quat.y)); assert.equal(rival.game.total, 0); assert.equal(rival.rollVersion, 0);
  }
  for (let i = 1; i < quaternions.length; i++) assert.ok(quaternions[i] < quaternions[i - 1]);
});

test('all four baseball difficulties finish physical pitches and Expert rivals outperform Easy in aggregate', () => {
  const results = [];
  for (const level of DIFFICULTY_ORDER) {
    let runs = 0, hits = 0;
    for (let i = 1; i <= 10; i++) {
      const p = new BaseballContestant(i, car(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Group());
      for (let n = 0; n < 22000 && !p.game.complete; n++) p.step(1 / 60, false, true, difficultyProfile(level));
      assert.equal(p.game.complete, true); assert.equal(p.game.pitches, 12); assert.equal(p.rollVersion, 12);
      runs += p.game.runs; hits += p.game.hits;
    }
    results.push({ level, runs, hits });
  }
  assert.ok(results[3].hits > results[0].hits, JSON.stringify(results));
  assert.ok(results[3].runs > results[0].runs, JSON.stringify(results));
});

test('human baseball simulation ignores AI difficulty', () => {
  const states = [];
  for (const level of DIFFICULTY_ORDER) {
    const p = new BaseballContestant(0, car(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Group());
    for (let i = 0; i < 600; i++) p.step(1 / 60, p.phase === 'pitch' && p.pos.z >= 47, false, difficultyProfile(level));
    states.push({ pos: p.pos.toArray(), vel: p.vel.toArray(), score: p.game.runs, pitches: p.game.pitches });
  }
  for (const state of states) assert.deepEqual(state, states[0]);
});

test('difficulty selector exposes four accessible choices and explains teammates and solo play', () => {
  const html = renderToStaticMarkup(createElement(DifficultySelector, { value: 'hard', onChange() {} }));
  for (const label of ['Easy', 'Normal', 'Hard', 'Expert']) assert.ok(html.includes(label));
  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
  assert.match(html, /AI difficulty/); assert.match(html, /teammates/); assert.match(html, /Solo Bowling has no AI/);
});

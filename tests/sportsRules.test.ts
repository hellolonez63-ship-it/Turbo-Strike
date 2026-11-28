import assert from 'node:assert/strict';
import test from 'node:test';
import { BowlingGame, freshBowlingRack, volleyGroundPoint, volleyWinner } from '../src/game/sportsRules';
import { bowlingRollLabels } from '../src/components/SportsScoreboard';

function bowl(rolls: number[]): BowlingGame {
  const game = new BowlingGame();
  rolls.forEach((p) => game.addRoll(p));
  return game;
}

test('perfect bowling game is twelve strikes, ten frames, 300 points', () => {
  const game = bowl(Array(12).fill(10));
  assert.equal(game.complete, true);
  assert.equal(game.frames.length, 10);
  assert.equal(game.total, 300);
  assert.deepEqual(game.scores, Array(10).fill(30));
  assert.throws(() => game.addRoll(0), /complete/);
});

test('open frames and all gutters do not receive bonus balls', () => {
  const gutters = bowl(Array(20).fill(0));
  assert.equal(gutters.complete, true);
  assert.equal(gutters.total, 0);
  const nines = bowl(Array.from({ length: 10 }, () => [9, 0]).flat());
  assert.equal(nines.total, 90);
  assert.equal(nines.complete, true);
});

test('all spares score 150 and unearned bonus scores remain pending', () => {
  const game = new BowlingGame();
  game.addRoll(5); game.addRoll(5);
  assert.deepEqual(game.scores, [null, null]);
  game.addRoll(5);
  assert.equal(game.scores[0], 15);
  for (let i = 3; i < 21; i++) game.addRoll(5);
  assert.equal(game.total, 150);
  assert.equal(game.complete, true);
});

test('mixed game scores strikes, spares and open frames correctly', () => {
  const game = bowl([10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1]);
  assert.equal(game.complete, true);
  assert.equal(game.total, 167);
  assert.deepEqual(game.scores, [20, 19, 9, 18, 8, 10, 6, 30, 28, 19]);
});

test('tenth frame keeps standing pins after a nonstrike fill ball', () => {
  const game = bowl(Array(18).fill(0));
  assert.equal(game.frame, 10);
  assert.equal(game.addRoll(10).newRack, true);
  assert.equal(game.addRoll(7).newRack, false);
  assert.equal(game.pinsAvailable, 3);
  assert.throws(() => game.addRoll(4), /pin count/);
  assert.equal(game.addRoll(3).spare, true);
  assert.equal(game.complete, true);
  assert.equal(game.total, 20);
});

test('tenth-frame spare earns one fresh rack and one fill ball only', () => {
  const game = bowl(Array(18).fill(0));
  game.addRoll(0);
  const spare = game.addRoll(10);
  assert.equal(spare.strike, false);
  assert.equal(spare.spare, true);
  assert.equal(spare.newRack, true);
  assert.equal(game.addRoll(10).strike, true);
  assert.equal(game.complete, true);
  assert.equal(game.total, 20);
});

test('invalid pin totals cannot corrupt a bowling frame', () => {
  const game = new BowlingGame();
  for (const invalid of [-1, 11, 0.5, NaN]) assert.throws(() => game.addRoll(invalid), /pin count/);
  game.addRoll(8);
  assert.equal(game.pinsAvailable, 2);
  assert.throws(() => game.addRoll(3), /pin count/);
  assert.deepEqual(game.frames, [[8]]);
});

test('scorecard labels distinguish spares from fresh-rack strikes in fill balls', () => {
  assert.deepEqual(bowlingRollLabels([0, 10], false), ['–', '/']);
  assert.deepEqual(bowlingRollLabels([10, 0, 10], true), ['X', '–', '/']);
  assert.deepEqual(bowlingRollLabels([10, 10, 10], true), ['X', 'X', 'X']);
  assert.deepEqual(bowlingRollLabels([7, 3, 10], true), ['7', '/', 'X']);
  assert.equal(freshBowlingRack([10, 7, 3], 2, true), false);
});

test('volley floor scoring and win-by-two handle deuce without a time limit', () => {
  assert.equal(volleyGroundPoint(1), 'orange');
  assert.equal(volleyGroundPoint(-1), 'blue');
  assert.equal(volleyWinner(10, 0), null);
  assert.equal(volleyWinner(11, 9), 'blue');
  assert.equal(volleyWinner(11, 10), null);
  assert.equal(volleyWinner(15, 15), null);
  assert.equal(volleyWinner(17, 15), 'blue');
  assert.equal(volleyWinner(18, 20), 'orange');
});

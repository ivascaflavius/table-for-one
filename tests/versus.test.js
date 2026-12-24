import test from 'node:test';
import assert from 'node:assert/strict';
import noughts from '../js/games/tic-tac-toe/index.js';
import four from '../js/games/four-in-a-row/index.js';
import { chooseCell } from '../js/games/tic-tac-toe/ai.js';
import { chooseColumn } from '../js/games/four-in-a-row/ai.js';
import { choose, createThrow } from '../js/shell/throw.js';
import { randomFrom } from '../js/shell/rng.js';
import { createRound, play, stateOf, undo, undoTo } from '../js/shell/round.js';
import { checkRound, playAll, seeds } from './helpers.js';

const place = (who, cell) => ({ type: 'place', who, cell });
const drop = (who, col) => ({ type: 'drop', who, col });
const run = (game, state, moves) => moves.reduce((s, move) => { const next = game.reduce(s, move); assert.notEqual(next, s, JSON.stringify(move)); return next; }, state);
// One round for whoever starts, with the other in the way of nothing.
const quick = (who, rest) => [place(who, 0), place(rest, 3), place(who, 1), place(rest, 4), place(who, 2)];
const drawn = (a, b) => [place(a, 0), place(b, 1), place(a, 2), place(b, 4), place(a, 3), place(b, 5), place(a, 7), place(b, 6), place(a, 8)];

test('his throw is settled beforehand, is fair, and a draw is thrown again', () => {
  const wins = { you: 0, him: 0, same: 0 };
  for (const seed of seeds(900)) {
    const t = createThrow(seed, 'start');
    assert.equal(choose(t, 'rock').last.his, choose(t, 'paper').last.his);
    const after = choose(t, 'rock');
    wins[after.winner || 'same']++;
    if (!after.winner) assert.equal(after.attempt, 2);
    else assert.equal(choose(after, 'rock'), after);
  }
  for (const n of Object.values(wins)) assert.ok(n > 230 && n < 370, JSON.stringify(wins));
});

test('Tic-Tac-Toe: the loser of a round starts the next, two rounds win', () => {
  let s = noughts.create({ level: 0, seed: 'a', options: { starter: 'you' } });
  s = run(noughts, s, quick('you', 'him'));
  assert.deepEqual([s.round, s.turn, s.wins], [2, 'him', { you: 1, him: 0 }]);
  const won = run(noughts, s, [place('him', 8), place('you', 0), place('him', 7), place('you', 1), place('him', 3), place('you', 2)]);
  assert.deepEqual(noughts.result(won), { outcome: 'win', stars: 3, best: null, count: 0 });
  assert.equal(noughts.result(won, { undone: 1 }).stars, 2);
});

test('Tic-Tac-Toe: after a drawn round the other one starts, and level after three goes to a throw', () => {
  let s = noughts.create({ level: 0, seed: 'a', options: { starter: 'you' } });
  s = run(noughts, s, drawn('you', 'him'));
  assert.deepEqual([s.round, s.turn], [2, 'him']);
  s = run(noughts, s, drawn('him', 'you'));
  s = run(noughts, s, drawn('you', 'him'));
  assert.deepEqual([s.phase, s.throw.about], ['throw', 'decide']);
  while (s.phase === 'throw') s = noughts.reduce(s, { type: 'throw', choice: ['rock', 'paper', 'scissors'][s.throw.attempt % 3] });
  assert.equal(noughts.result(s).stars, s.winner === 'you' ? 1 : 0);
});

test('Four in a Row: a line wins, a full column is refused, a full board is a draw', () => {
  let s = four.create({ level: 0, seed: 'a', options: { starter: 'you' } });
  s = run(four, s, [drop('you', 0), drop('him', 1), drop('you', 0), drop('him', 1), drop('you', 0), drop('him', 1)]);
  assert.equal(four.reduce(s, drop('him', 0)), s, 'not his turn');
  const won = four.reduce(s, drop('you', 0));
  assert.deepEqual([won.winner, won.line.length, four.result(won).stars, four.result(won, { undone: 1 }).stars], ['you', 4, 3, 2]);
  const full = { ...s, board: s.board.map((_, i) => (i % 7 === 6 ? 'him' : null)) };
  assert.equal(four.reduce(full, drop('you', 6)), full);
  const last = { ...s, board: Array.from({ length: 42 }, (_, i) => (i === 0 ? null : (Math.floor(i / 7) % 2 ^ (i % 7 >> 1) % 2 ? 'you' : 'him'))) };
  assert.deepEqual(four.result(four.reduce(last, drop('you', 0)))?.stars, 1);
});

test('undo takes back your last move and his answer, but no throw', () => {
  for (const [game, moves] of [[noughts, [place('you', 0), place('him', 4), place('you', 1), place('him', 2)]], [four, [drop('you', 3), drop('him', 3), drop('you', 2), drop('him', 1)]]]) {
    const { round, state } = playAll(game, createRound(game, { level: 1, seed: 'u', options: { starter: 'you' } }), moves);
    const back = undo(game, round, state);
    assert.deepEqual([back.round.moves.length, back.round.undone, back.state.turn], [2, 1, 'you']);
    const thrown = createRound(game, { level: 1, seed: 'u' });
    let next = { round: thrown, state: stateOf(game, thrown) };
    for (const choice of ['rock', 'paper', 'scissors', 'rock', 'paper', 'scissors']) if (next.state.phase === 'throw') next = play(game, next.round, next.state, { type: 'throw', choice });
    assert.equal(undoTo(game, next.round, next.state), -1);
  }
});

const swap = (board) => board.map((who) => (who === 'you' ? 'him' : who === 'him' ? 'you' : who));
// `mine` against `his`, both levels of the waiter. Returns how often `mine` won.
function duel(game, choose_, type, key, mine, his, games) {
  let won = 0;
  for (let i = 0; i < games; i++) {
    const random = randomFrom(`${mine}${his}${i}`);
    let s = game.create({ level: his, seed: `d${i}`, options: { starter: i % 2 ? 'you' : 'him' } });
    for (let n = 0; !game.result(s); n++) {
      assert.ok(n < 200);
      const move = s.phase === 'throw' ? { type: 'throw', choice: ['rock', 'paper', 'scissors'][n % 3] }
        : { type, who: s.turn, [key]: choose_(s.turn === 'him' ? { ...s, level: his } : { ...s, level: mine, board: swap(s.board) }, random) };
      const next = game.reduce(s, move);
      assert.notEqual(next, s, 'the waiter made an illegal move');
      s = next;
    }
    if (game.result(s).outcome === 'win') won++;
  }
  return won / games;
}

test('the waiter gets better with each level, and even his best can be beaten', () => {
  assert.ok(duel(noughts, chooseCell, 'place', 'cell', 1, 0, 200) > 0.7);
  assert.ok(duel(noughts, chooseCell, 'place', 'cell', 2, 1, 200) > 0.6);
  const even = duel(noughts, chooseCell, 'place', 'cell', 2, 2, 200);
  assert.ok(even > 0.3 && even < 0.7, `${even}`);
  assert.ok(duel(four, chooseColumn, 'drop', 'col', 1, 0, 30) > 0.8);
  assert.ok(duel(four, chooseColumn, 'drop', 'col', 2, 1, 12) > 0.7);
});

test('he answers quickly', () => {
  const s = four.create({ level: 2, seed: 'a', options: { starter: 'him' } });
  const begin = performance.now();
  chooseColumn(s, randomFrom('x'));
  assert.ok(performance.now() - begin < 1500);
});

test('rounds save, repeat and refuse nonsense', () => {
  checkRound(noughts, { options: { starter: 'you' } }, [place('you', 4), place('him', 0)]);
  checkRound(four, { options: { starter: 'you' } }, [drop('you', 4), drop('him', 0)]);
});

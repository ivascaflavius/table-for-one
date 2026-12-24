// Checks that hold for every game.
import assert from 'node:assert/strict';
import { createRound, isValidRound, play, stateOf } from '../js/shell/round.js';

export const seeds = (n) => Array.from({ length: n }, (_, i) => `t${i}`);

/** Plays a list of moves, all of which must be allowed. */
export function playAll(game, round, moves) {
  let state = stateOf(game, round);
  for (const move of moves) {
    const next = play(game, round, state, move);
    assert.notEqual(next.state, state, `refused ${JSON.stringify(move)}`);
    ({ round, state } = next);
  }
  return { round, state };
}

/** The same seed gives the same board, a saved round comes back, and nonsense changes nothing. */
export function checkRound(game, { level = 1, seed = 'abc', options = {} }, moves) {
  const round = createRound(game, { level, seed, options });
  assert.deepEqual(stateOf(game, round), stateOf(game, round));
  const played = playAll(game, round, moves);
  const saved = JSON.parse(JSON.stringify(played.round));
  assert.ok(isValidRound(game, saved));
  assert.deepEqual(stateOf(game, saved), played.state);
  for (const bad of [null, {}, { type: 'nonsense' }, { type: moves[0].type }, { ...moves[0], cell: -1, card: -1, col: 99, block: 99, piece: 99, dir: 'x' }]) {
    if (JSON.stringify(bad) === JSON.stringify(moves[0])) continue;
    assert.equal(game.reduce(played.state, bad), played.state, JSON.stringify(bad));
  }
  assert.ok(!isValidRound(game, { ...saved, maker: 99 }));
  assert.ok(!isValidRound(game, { ...saved, moves: [{ type: 'nonsense' }] }));
  assert.ok(!isValidRound(game, null));
}

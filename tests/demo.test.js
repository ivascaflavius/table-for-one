// A change to the rules can't leave a wrong demonstration behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIST, loadGame } from '../js/games/index.js';
import { GAMES } from '../js/shell/records.js';
import { T } from '../js/text.js';

test('every game is on the menu, named, and explained in three lines', async () => {
  assert.deepEqual(LIST.map(({ id }) => id).sort(), [...GAMES].sort());
  for (const id of GAMES) { const game = await loadGame(id); assert.equal(game.id, id); assert.equal(T.g[id].how.length, 3); assert.equal(T.g[id].levels.length, 3); }
});

for (const { id } of LIST) {
  test(`${id}: the demonstration is made of legal moves`, async () => {
    const game = await loadGame(id);
    let state = game.demo.create();
    game.demo.moves.forEach((move, i) => {
      const next = game.reduce(state, move);
      assert.notEqual(next, state, `move ${i + 1}: ${JSON.stringify(move)}`);
      state = next;
    });
    if (id !== 'change' && id !== 'noughts') assert.ok(game.result(state), 'and leads to the end');
  });
}

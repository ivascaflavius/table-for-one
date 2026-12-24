import test from 'node:test';
import assert from 'node:assert/strict';
import pipes from '../js/games/steam-pipes/index.js';
import { LEVELS } from '../js/games/steam-pipes/make.js';
import { flow, isSolved, maskAt, turned } from '../js/games/steam-pipes/rules.js';
import { checkRound, seeds } from './helpers.js';

const turn = (cell) => ({ type: 'turn', cell });
// A boiler at the left, a corner to turn, and a gauge above it.
const tiny = (need = 1) => ({ cols: 2, boiler: 2, pressure: 5, turns: [0, 0, 0, 0], last: null, moves: 0, target: 1, solved: false, route: [2, 3, 1], answer: [5, 4, 2, 9],
  pieces: [{ kind: 'pipe', mask: 5 }, { kind: 'gauge', mask: 4, need }, { kind: 'boiler', mask: 2 }, { kind: 'pipe', mask: 3 }] });

test('a piece turned four times is back where it was', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => turned(3, n)), [3, 6, 12, 9, 3]);
});

test('steam leaks from open ends, and a gauge needs enough pressure', () => {
  const s = tiny(3);
  assert.equal(flow(s).leaks.length, 1);
  const solved = [0, 1, 2].reduce((state) => pipes.reduce(state, turn(3)), s);
  assert.equal(maskAt(solved, 3), 9);
  assert.deepEqual([solved.solved, solved.moves], [true, 1], 'several turns of one piece are one move');
  assert.equal([0, 1, 2].reduce((state) => pipes.reduce(state, turn(3)), tiny(4)).solved, false, 'too little pressure');
});

test('stars: at the target, within half as much again, and beyond', () => {
  const at = (moves, hints = 0) => pipes.result({ solved: true, moves, target: 10 }, { hints }).stars;
  assert.deepEqual([at(10), at(11), at(15), at(16), at(8, 1)], [3, 2, 2, 1, 2]);
});

for (const level of [0, 1, 2]) {
  test(`level ${level}: 500 boards are fair, and the known answer solves each`, () => {
    for (const seed of seeds(500)) {
      let s = pipes.create({ level, seed });
      const { cols, rows, gauges, valves } = LEVELS[level];
      assert.equal(s.pieces.length, cols * rows);
      assert.equal(s.pieces.filter((p) => p.kind === 'gauge').length, gauges);
      if (valves) assert.ok(s.pieces.some((p) => p.valve));
      assert.ok(!isSolved(s));
      for (let i = 0; !s.solved; i++) {
        const hint = pipes.hint(s);
        assert.ok(hint && i < 99, `${seed} can't be solved`);
        s = pipes.reduce(s, hint.move);
      }
      assert.ok(s.moves <= s.target);
    }
  });
}

test('rounds save, repeat and refuse nonsense', () => {
  checkRound(pipes, { level: 2 }, [turn(0), turn(0), turn(1)]);
  const s = pipes.create({ level: 0, seed: 'x' });
  assert.equal(pipes.reduce(s, turn(s.boiler)), s, 'the boiler stays put');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import spill from '../js/games/dont-spill/index.js';
import { LEVELS, canReason } from '../js/games/dont-spill/make.js';
import { around, numberAt } from '../js/games/dont-spill/reason.js';
import { checkRound, seeds } from './helpers.js';

const lift = (cell) => ({ type: 'lift', cell });
const mark = (cell) => ({ type: 'mark', cell });
// 4 by 3, cups in the two right corners, nothing lifted.
const small = () => ({ cols: 4, rows: 3, full: [3, 11], lifted: [], marks: [], spilled: [] });

test('numbers count all eight neighbours, and an empty patch opens by itself', () => {
  const s = small();
  assert.deepEqual([2, 7, 0].map((c) => numberAt(s, c)), [1, 2, 0]);
  const after = spill.reduce(s, lift(0));
  assert.deepEqual([...after.lifted].sort((a, b) => a - b), [0, 1, 2, 4, 5, 6, 8, 9, 10]);
  assert.equal(spill.result(after), null);
  assert.equal(spill.result(spill.reduce(after, lift(7)), { hints: 0, ms: 5400 }).stars, 3);
});

test('a marked saucer is safe from slips, and a number lifts the rest once its cups are marked', () => {
  let s = spill.reduce(small(), mark(3));
  assert.equal(spill.reduce(s, lift(3)), s);
  s = spill.reduce({ ...s, lifted: [2] }, { type: 'around', cell: 2 });
  assert.ok(s.lifted.includes(7) && !s.spilled.length);
});

test('a spill is wiped up: one star, no best time', () => {
  let s = spill.reduce(small(), lift(3));
  assert.deepEqual(s.spilled, [3]);
  s = spill.reduce(spill.reduce(s, lift(0)), lift(7));
  assert.deepEqual(spill.result(s), { stars: 1, best: null, count: 1 });
  assert.equal(spill.result(spill.reduce(spill.reduce(small(), lift(0)), lift(7)), { hints: 1 }).stars, 2);
});

for (const level of [0, 1, 2]) {
  test(`level ${level}: 500 trays need no guess, and hints alone finish them without a spill`, () => {
    seeds(500).forEach((seed, i) => {
      let s = spill.create({ level, seed });
      assert.equal(s.full.length, LEVELS[level].cups);
      assert.ok(s.lifted.length && !s.lifted.some((c) => s.full.includes(c)));
      assert.ok(canReason(s, LEVELS[level].depth), seed);
      if (i > 60) return;
      for (let n = 0; !spill.result(s); n++) {
        const hint = spill.hint(s);
        assert.ok(hint && n < 400, `${seed}: no hint`);
        const next = spill.reduce(s, hint.move);
        assert.notEqual(next, s);
        s = next;
      }
      assert.equal(s.spilled.length, 0);
    });
  });
}

test('a hint takes off a wrong mark', () => {
  const s = spill.create({ level: 0, seed: 'm' });
  const wrong = around(s, s.lifted.find((c) => around(s, c).some((n) => !s.lifted.includes(n)))).find((n) => !s.lifted.includes(n) && !s.full.includes(n));
  let state = wrong === undefined ? s : spill.reduce(s, mark(wrong));
  for (let n = 0; !spill.result(state) && n < 400; n++) state = spill.reduce(state, spill.hint(state).move);
  assert.equal(state.spilled.length, 0);
  assert.ok(spill.result(state));
});

test('rounds save, repeat and refuse nonsense', () => {
  const s = spill.create({ level: 1, seed: 'abc' });
  checkRound(spill, { level: 1 }, [mark(s.full[0]), mark(s.full[1]), mark(s.full[0])]);
});

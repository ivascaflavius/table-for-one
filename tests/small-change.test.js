import test from 'node:test';
import assert from 'node:assert/strict';
import change from '../js/games/small-change/index.js';
import { LEVELS, canAfford, reduce, total } from '../js/games/small-change/rules.js';
import { checkRound } from './helpers.js';

const swipe = (dir) => ({ type: 'swipe', dir });
const tray = (rows, more = {}) => ({ seed: 'x', size: 4, goals: [128, 256, 512], helps: true, gone: [], fresh: null, nextId: 100, swipes: 0, tips: 0, top: Math.max(...rows.flat()), before: null, finished: false, ...more,
  coins: rows.flat().flatMap((value, cell) => (value ? [{ id: cell + 1, cell, value }] : [])) });
const row = (s, y = 0) => [0, 1, 2, 3].map((x) => s.coins.find((c) => c.cell === y * 4 + x && c.id !== s.fresh)?.value || 0);
const none = [0, 0, 0, 0];

test('equal coins join once per swipe, nearest the edge first', () => {
  assert.deepEqual(row(reduce(tray([[2, 2, 2, 2], none, none, none]), swipe('left'))), [4, 4, 0, 0]);
  assert.deepEqual(row(reduce(tray([[2, 2, 2, 0], none, none, none]), swipe('right'))), [0, 0, 2, 4]);
  assert.deepEqual(row(reduce(tray([[1, 1, 2, 0], none, none, none]), swipe('left'))), [2, 2, 0, 0]);
  const s = tray([[1, 2, 0, 0], none, none, none]);
  assert.equal(reduce(s, swipe('left')), s, 'nothing moves, so nothing happens');
});

test('a coin of 32 or more brings a tip, up to nine, and none without the jar', () => {
  assert.equal(reduce(tray([[16, 16, 32, 32], none, none, none]), swipe('left')).tips, 2);
  assert.equal(reduce(tray([[8, 8, 0, 0], none, none, none]), swipe('left')).tips, 0);
  assert.equal(reduce(tray([[64, 64, 0, 0], none, none, none], { tips: 9 }), swipe('left')).tips, 9);
  assert.equal(reduce(tray([[64, 64, 0, 0], none, none, none], { helps: false }), swipe('left')).tips, 0);
});

test('undo costs a tip and the same swipe brings the same coin', () => {
  const s = tray([[1, 0, 0, 2], none, none, none], { tips: 2 });
  const once = reduce(s, swipe('left'));
  const back = reduce(once, { type: 'undo' });
  assert.equal(back.tips, 1);
  const place = (state) => state.coins.map(({ cell, value }) => `${cell}:${value}`).sort();
  assert.deepEqual(place(back), place(s));
  assert.deepEqual(place(reduce(back, swipe('left'))), place(once));
  const earned = reduce(tray([[16, 16, 0, 0], none, none, none]), swipe('left'));
  assert.equal(canAfford(earned, 'undo'), false, 'not with the tip that swipe just earned');
});

test('taking and swapping', () => {
  const s = tray([[1, 4, 0, 0], none, none, none], { tips: 5 });
  assert.deepEqual([row(reduce(s, { type: 'take', cell: 0 })), reduce(s, { type: 'take', cell: 0 }).tips], [[0, 4, 0, 0], 3]);
  assert.deepEqual([row(reduce(s, { type: 'swap', a: 0, b: 1 })), reduce(s, { type: 'swap', a: 0, b: 1 }).tips], [[4, 1, 0, 0], 2]);
  assert.equal(reduce(s, { type: 'take', cell: 9 }), s);
});

test('it only ends when nothing can help, or when the player says so', () => {
  const full = [[1, 2, 1, 2], [2, 1, 2, 1], [1, 2, 1, 2], [2, 1, 2, 1]];
  assert.equal(change.result(tray(full)).stars, 0);
  assert.equal(change.result(tray(full, { tips: 2 })), null);
  assert.equal(change.result(reduce(tray(full, { tips: 2 }), { type: 'finish' })).stars, 0);
  const early = tray([[64, 1, 0, 0], none, none, none]);
  assert.equal(reduce(early, { type: 'finish' }), early, 'not before the first goal');
  const done = reduce(tray([[256, 1, 0, 0], none, none, none]), { type: 'finish' });
  assert.deepEqual(change.result(done), { stars: 2, best: 257, count: 257 });
});

test('random rounds always end, and the total only grows by the new coins', () => {
  LEVELS.forEach((_, level) => {
    for (let i = 0; i < 25; i++) {
      let s = change.create({ level, seed: `r${i}` });
      for (let n = 0, still = 0; !change.result(s); n++) {
        assert.ok(n < 9000, 'it goes on for ever');
        const next = reduce(s, swipe(['left', 'down', 'right', 'up'][(n * 7 + i) % 4]));
        if (next !== s) { assert.ok([1, 2].includes(total(next) - total(s))); still = 0; } else if (++still > 4) {
          s = reduce(s, canAfford(s, 'take') ? { type: 'take', cell: s.coins[0].cell } : { type: 'finish' });
          continue;
        }
        s = next;
        assert.equal(new Set(s.coins.map((c) => c.cell)).size, s.coins.length);
      }
    }
  });
});

test('rounds save, repeat and refuse nonsense', () => {
  const s = change.create({ level: 1, seed: 'abc' });
  const first = ['left', 'right', 'up', 'down'].find((dir) => reduce(s, swipe(dir)) !== s);
  checkRound(change, { level: 1 }, [swipe(first)]);
});

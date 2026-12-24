import test from 'node:test';
import assert from 'node:assert/strict';
import blocks, { nextSeed } from '../js/games/sliding-blocks/index.js';
import { DRAWERS } from '../js/games/sliding-blocks/drawers.js';
import { read, reduce, room, solve } from '../js/games/sliding-blocks/rules.js';
import { emptyBook } from '../js/shell/records.js';
import { checkRound } from './helpers.js';

const slide = (block, to) => ({ type: 'slide', block, to });
const simple = () => ({ blocks: read('............KK.a.....a...bb.........'), fewest: 2, moves: 0, solved: false });

test('a block slides along its length until something is in the way', () => {
  const s = simple();
  assert.deepEqual(room(s.blocks, 0), [0, 1]);
  assert.equal(reduce(s, slide(0, 4)), s, 'the way out is blocked');
  assert.equal(reduce(s, slide(0, 0)), s, 'staying put is no move');
  const open = reduce(s, slide(1, 0));
  const out = reduce(open, slide(0, 4));
  assert.deepEqual([out.solved, out.moves], [true, 2]);
  assert.equal(solve(s.blocks).length, 2);
});

test('stars: the fewest moves, within a quarter more, and beyond', () => {
  const at = (moves, hints = 0) => blocks.result({ solved: true, moves, fewest: 20 }, { hints }).stars;
  assert.deepEqual([at(20), at(21), at(25), at(26), at(20, 1)], [3, 2, 2, 1, 2]);
});

test('every drawer needs exactly as many moves as it says, and none appears twice', () => {
  const ranges = [[5, 10], [12, 20], [22, 99]];
  const all = DRAWERS.flat().map(([, text]) => text);
  assert.equal(new Set(all).size, all.length);
  DRAWERS.forEach((list, level) => {
    assert.equal(list.length, 60);
    list.forEach(([fewest, text], i) => {
      let s = blocks.create({ level, seed: String(i) });
      assert.ok(fewest >= ranges[level][0] && fewest <= ranges[level][1]);
      const way = solve(s.blocks);
      assert.equal(way.length, fewest, text);
      for (const move of way) s = reduce(s, move);
      assert.ok(s.solved);
    });
  });
});

test('a new round brings the next unsolved drawer', () => {
  const book = { ...emptyBook(), drawers: { 1: [0, 1, 3] } };
  assert.equal(nextSeed({ level: 1, book }), '2');
  assert.equal(nextSeed({ level: 0, book }), '0');
  assert.ok(blocks.isValidSeed(nextSeed({ level: 1, book: { ...book, drawers: { 1: Array.from({ length: 60 }, (_, i) => i) } } }), 1));
  assert.ok(!blocks.isValidSeed('60', 1) && !blocks.isValidSeed('x', 1));
});

test('rounds save, repeat and refuse nonsense', () => {
  const s = blocks.create({ level: 1, seed: '4' });
  checkRound(blocks, { level: 1, seed: '4' }, solve(s.blocks).slice(0, 3));
});

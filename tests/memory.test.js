import test from 'node:test';
import assert from 'node:assert/strict';
import memory from '../js/games/memory/index.js';
import { LEVELS, MOTIFS } from '../js/games/memory/rules.js';
import { DRAWN } from '../js/games/memory/motifs.js';
import { T } from '../js/text.js';
import { checkRound, playAll } from './helpers.js';
import { createRound } from '../js/shell/round.js';

const flip = (card) => ({ type: 'flip', card });
// Someone who forgets nothing: how many turns do they need?
function perfect(level, seed) {
  let s = memory.create({ level, seed });
  const known = new Map();
  const turn = (card) => { s = memory.reduce(s, flip(card)); };
  let next = 0;
  while (!memory.result(s)) {
    const pair = [...known.values()].find((cards) => cards.length === 2 && !s.found.includes(cards[0]));
    if (pair) { pair.forEach(turn); continue; }
    const a = next++;
    const before = known.get(s.cards[a]) || [];
    turn(a);
    known.set(s.cards[a], [...before, a]);
    if (before.length) { turn(before[0]); continue; }
    const b = next++;
    turn(b);
    known.set(s.cards[b], [...(known.get(s.cards[b]) || []), b]);
  }
  return s.turns;
}

test('two cards are one turn, a pair stays open, others turn back with the next card', () => {
  const s = memory.create({ level: 0, seed: 'a' });
  const twin = s.cards.lastIndexOf(s.cards[0]);
  const odd = s.cards.findIndex((name) => name !== s.cards[0]);
  let after = memory.reduce(memory.reduce(s, flip(0)), flip(twin));
  assert.deepEqual([after.turns, after.found, after.open], [1, [0, twin], []]);
  assert.equal(memory.reduce(after, flip(0)), after, 'a found card is refused');
  after = memory.reduce(memory.reduce(s, flip(0)), flip(odd));
  assert.deepEqual(after.open, [0, odd]);
  assert.deepEqual(memory.reduce(after, flip(twin)).open, [twin]);
  const one = memory.reduce(s, flip(0));
  assert.equal(memory.reduce(one, flip(0)), one, 'the same card twice is refused');
});

test('stars follow the targets, to the turn', () => {
  for (const { pairs, great, good } of LEVELS) {
    const s = { cards: Array(pairs * 2).fill('cup'), found: Array(pairs * 2).fill(0), great, good };
    assert.deepEqual([great, great + 1, good, good + 1].map((turns) => memory.result({ ...s, turns }).stars), [3, 2, 2, 1]);
  }
});

test('the great target is within reach for a good memory, but not a gift', () => {
  LEVELS.forEach(({ great }, level) => {
    const turns = Array.from({ length: 300 }, (_, i) => perfect(level, `p${i}`));
    const share = turns.filter((n) => n <= great).length / turns.length;
    assert.ok(share > 0.8, `level ${level}: ${share}`);
  });
});

test('every picture is drawn and named', () => {
  assert.deepEqual([...DRAWN].sort(), [...MOTIFS].sort());
  assert.deepEqual(Object.keys(T.g.memory.motifs).sort(), [...MOTIFS].sort());
});

test('rounds save, repeat and refuse nonsense', () => {
  checkRound(memory, { level: 2 }, [flip(0), flip(1), flip(2)]);
  playAll(memory, createRound(memory, { level: 0, seed: 'q' }), [flip(3), flip(4)]);
});

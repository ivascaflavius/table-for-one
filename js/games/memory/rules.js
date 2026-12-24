// Memory (SPEC 3.6). Turning two cards is one turn. Two that don't match stay
// in `open` until the next card is turned, so the screen decides how long to
// show them.

import { randomFrom, shuffled } from '../../shell/rng.js';

// In the order they stand in images/cards.webp, five to a row.
export const MOTIFS = ['cat', 'lamp', 'plant', 'gramophone', 'machine', 'waiter', 'cup', 'cuckoo', 'tram', 'boat', 'turtle', 'fish', 'lantern', 'cake', 'armchair'];
export const LEVELS = [
  { pairs: 8, great: 15, good: 21 },
  { pairs: 10, great: 19, good: 26 },
  { pairs: 15, great: 28, good: 39 },
];

export function create({ level, seed }) {
  const { pairs, great, good } = LEVELS[level];
  const random = randomFrom(`memory ${level} ${seed}`);
  const motifs = shuffled(MOTIFS, random).slice(0, pairs);
  return { cards: shuffled([...motifs, ...motifs], random), open: [], found: [], turns: 0, great, good };
}

export function reduce(s, move) {
  const card = move?.card;
  if (move?.type !== 'flip' || !Number.isInteger(card) || !(card in s.cards) || s.found.includes(card)) return s;
  if (s.open.length === 1 && s.open[0] === card) return s;
  if (s.open.length !== 1) return { ...s, open: [card] };
  const [first] = s.open;
  const pair = s.cards[first] === s.cards[card];
  return { ...s, turns: s.turns + 1, open: pair ? [] : [first, card], found: pair ? [...s.found, first, card] : s.found };
}

export function result(s) {
  if (s.found.length < s.cards.length) return null;
  return { stars: s.turns <= s.great ? 3 : s.turns <= s.good ? 2 : 1, best: s.turns, count: s.turns };
}

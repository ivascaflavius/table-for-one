// Small Change (SPEC 3.5). Equal coins that meet become the next one up. The
// tip jar buys a way out. A new coin depends only on the seed, the number of
// the swipe and the free squares, so undoing brings the same one again.

import { pickOne, randomFrom } from '../../shell/rng.js';

export const LEVELS = [
  { size: 5, goals: [128, 256, 512], helps: true },
  { size: 4, goals: [128, 256, 512], helps: true },
  { size: 4, goals: [128, 256, 512], helps: false },
];
export const COSTS = { undo: 1, take: 2, swap: 3 };
export const DIRECTIONS = ['left', 'right', 'up', 'down'];
const TIP_FROM = 32;
const MOST_TIPS = 9;

const freeCells = (s) => Array.from({ length: s.size * s.size }, (_, i) => i).filter((cell) => !s.coins.some((c) => c.cell === cell));

function addCoin(s) {
  const free = freeCells(s);
  const random = randomFrom(`coin ${s.seed} ${s.swipes} ${free.join()}`);
  const coin = { id: s.nextId, cell: pickOne(free, random), value: random() < 0.9 ? 1 : 2 };
  return { ...s, coins: [...s.coins, coin], fresh: coin.id, nextId: s.nextId + 1 };
}

export function create({ level, seed }) {
  const { size, goals, helps } = LEVELS[level];
  const empty = { seed: `${level} ${seed}`, size, goals, helps, coins: [], gone: [], fresh: null, nextId: 1, swipes: 0, tips: 0, top: 1, before: null, finished: false };
  return { ...addCoin(addCoin(empty)), fresh: null };
}

/** The cells of each line, from the side the coins slide towards. */
function lines(size, dir) {
  const range = Array.from({ length: size }, (_, i) => i);
  const along = dir === 'right' || dir === 'down' ? [...range].reverse() : range;
  return range.map((line) => along.map((i) => (dir === 'left' || dir === 'right' ? line * size + i : i * size + line)));
}

function swipe(s, dir) {
  const at = new Map(s.coins.map((coin) => [coin.cell, coin]));
  const coins = [];
  const gone = []; // the two that joined, for the screen to slide together
  let { nextId, tips, top } = s;
  let moved = false;
  for (const cells of lines(s.size, dir)) {
    let slot = 0;
    let last = null; // the coin that can still be joined
    for (const cell of cells) {
      const coin = at.get(cell);
      if (!coin) continue;
      if (last && last.value === coin.value) {
        const value = coin.value * 2;
        coins.pop();
        gone.push(last, { ...coin, cell: last.cell });
        coins.push({ id: nextId++, cell: last.cell, value, joined: true });
        if (s.helps && value >= TIP_FROM) tips = Math.min(MOST_TIPS, tips + 1);
        top = Math.max(top, value);
        last = null;
        moved = true;
      } else {
        last = { id: coin.id, value: coin.value, cell: cells[slot++] };
        if (last.cell !== cell) moved = true;
        coins.push(last);
      }
    }
  }
  if (!moved) return s;
  return addCoin({ ...s, coins, gone, nextId, tips, top, swipes: s.swipes + 1, before: s });
}

export const total = (s) => s.coins.reduce((sum, { value }) => sum + value, 0);
export const goalsReached = (s) => s.goals.filter((goal) => s.top >= goal).length;

export function canSlide(s) {
  if (s.coins.length < s.size * s.size) return true;
  const value = Array(s.size * s.size);
  s.coins.forEach((coin) => { value[coin.cell] = coin.value; });
  return value.some((v, i) => (i % s.size < s.size - 1 && v === value[i + 1]) || v === value[i + s.size]);
}

export function canAfford(s, help) {
  if (!s.helps || s.finished || s.tips < COSTS[help]) return false;
  if (help === 'undo') return !!s.before && s.before.tips >= COSTS.undo; // tips from the swipe itself don't count
  return s.coins.length > 1;
}
export const isStuck = (s) => !canSlide(s);
const isOver = (s) => s.finished || (isStuck(s) && !Object.keys(COSTS).some((help) => canAfford(s, help)));

export function reduce(s, move) {
  const { type } = move || {};
  if (isOver(s)) return s;
  if (type === 'swipe') return DIRECTIONS.includes(move.dir) ? swipe(s, move.dir) : s;
  if (type === 'finish') return goalsReached(s) || isStuck(s) ? { ...s, finished: true, gone: [], fresh: null } : s;
  if (!Object.hasOwn(COSTS, type) || !canAfford(s, type)) return s;
  const tips = s.tips - COSTS[type];
  if (type === 'undo') return { ...s.before, tips: Math.min(s.before.tips, s.tips) - COSTS.undo, gone: [], fresh: null, nextId: s.nextId };
  const find = (cell) => s.coins.find((coin) => coin.cell === cell);
  if (type === 'take') {
    const coin = find(move.cell);
    return coin ? { ...s, tips, coins: s.coins.filter((c) => c !== coin), gone: [], fresh: null, before: null } : s;
  }
  const [a, b] = [find(move.a), find(move.b)];
  if (!a || !b || a.value === b.value) return s;
  return { ...s, tips, coins: s.coins.map((c) => (c === a ? { ...a, cell: b.cell } : c === b ? { ...b, cell: a.cell } : c)), gone: [], fresh: null, before: null };
}

export function result(s) {
  if (!isOver(s)) return null;
  return { stars: goalsReached(s), best: total(s), count: total(s) };
}

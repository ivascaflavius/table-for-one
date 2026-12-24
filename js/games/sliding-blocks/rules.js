// Sliding Blocks (SPEC 3.4). A 6 by 6 drawer. Block 0 is the key: it lies
// across the third row and leaves on the right. A block is { x, y, long, across }.

import { DRAWERS } from './drawers.js';

export const SIZE = 6;
const EXIT = SIZE - 2; // where the key has to get to

/** From "aa.b.." and so on, row by row: the same letter is the same block, K is the key. */
export function read(text) {
  const names = [...new Set(text.replaceAll('.', ''))].sort((a, b) => (a === 'K' ? -1 : b === 'K' ? 1 : a < b ? -1 : 1));
  return names.map((name) => {
    const cells = [...text].flatMap((c, i) => (c === name ? [i] : []));
    return { x: cells[0] % SIZE, y: Math.floor(cells[0] / SIZE), long: cells.length, across: cells[1] === cells[0] + 1 };
  });
}

export const isValidSeed = (seed, level) => /^\d{1,3}$/.test(seed) && Number(seed) < DRAWERS[level].length;

export function create({ level, seed }) {
  const [fewest, text] = DRAWERS[level][Number(seed)];
  return { blocks: read(text), fewest, moves: 0, solved: false };
}

function filled(blocks, except = -1) {
  const grid = Array(SIZE * SIZE).fill(false);
  blocks.forEach(({ x, y, long, across }, n) => { if (n !== except) for (let i = 0; i < long; i++) grid[across ? y * SIZE + x + i : (y + i) * SIZE + x] = true; });
  return grid;
}

/** How far a block can go: the lowest and highest place along its line. */
export function room(blocks, n) {
  const { x, y, long, across } = blocks[n];
  const grid = filled(blocks, n);
  const at = across ? x : y;
  const free = (i) => i >= 0 && i < SIZE && !grid[across ? y * SIZE + i : i * SIZE + x];
  let from = at;
  let to = at;
  while (free(from - 1)) from--;
  while (free(to + long)) to++;
  return [from, to];
}

export function reduce(s, move) {
  const { type, block, to } = move || {};
  if (type !== 'slide' || s.solved || !Number.isInteger(block) || !(block in s.blocks) || !Number.isInteger(to)) return s;
  const it = s.blocks[block];
  const [low, high] = room(s.blocks, block);
  if (to < low || to > high || to === (it.across ? it.x : it.y)) return s;
  const blocks = s.blocks.map((b, i) => (i !== block ? b : it.across ? { ...b, x: to } : { ...b, y: to }));
  return { ...s, blocks, moves: s.moves + 1, solved: blocks[0].x === EXIT };
}

export function result(s, { hints = 0 } = {}) {
  if (!s.solved) return null;
  const stars = s.moves <= s.fewest ? 3 : s.moves <= s.fewest * 1.25 ? 2 : 1;
  return { stars: hints ? Math.min(2, stars) : stars, best: hints ? null : s.moves, count: s.moves };
}

/** The shortest way out from here, as a list of moves; null if there's none. */
export function solve(start) {
  const fixed = start.map(({ x, y, long, across }) => ({ line: across ? y : x, long, across }));
  const places = start.map(({ x, y, across }) => (across ? x : y));
  // Which squares are taken, as bits: low for the top half, high for the bottom.
  const key = (p) => p.reduce((sum, at) => sum * 6 + at, 0);
  const from = new Map([[key(places), null]]);
  let edge = [places];
  const grid = new Uint8Array(SIZE * SIZE);
  while (edge.length) {
    const next = [];
    for (const p of edge) {
      if (p[0] === EXIT) {
        const way = [];
        for (let k = key(p), step = from.get(k); step; step = from.get(step.before)) way.unshift({ type: 'slide', block: step.block, to: step.to });
        return way;
      }
      grid.fill(0);
      for (let n = 0; n < p.length; n++) for (let i = 0; i < fixed[n].long; i++) grid[fixed[n].across ? fixed[n].line * SIZE + p[n] + i : (p[n] + i) * SIZE + fixed[n].line] = 1;
      const before = key(p);
      for (let n = 0; n < p.length; n++) {
        const { line, long, across } = fixed[n];
        const taken = (i) => i < 0 || i >= SIZE || grid[across ? line * SIZE + i : i * SIZE + line];
        for (const way of [-1, 1]) {
          for (let to = p[n] + way; !taken(way < 0 ? to : to + long - 1); to += way) {
            const q = p.slice();
            q[n] = to;
            const k = key(q);
            if (!from.has(k)) { from.set(k, { before, block: n, to }); next.push(q); }
          }
        }
      }
    }
    edge = next;
  }
  return null;
}

export function hint(s) {
  const way = s.solved ? null : solve(s.blocks);
  return way?.length ? { move: way[0], cells: [way[0].block] } : null;
}

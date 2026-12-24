// Makes trays that can always be finished by reasoning alone. A patch near the
// middle is lifted from the start, so the seed decides everything.

import { randomFrom, shuffled } from '../../shell/rng.js';
import { around, numberAt, step } from './reason.js';

export const LEVELS = [
  { cols: 7, rows: 9, cups: 9, depth: 1 },
  { cols: 8, rows: 11, cups: 15, depth: 1 },
  { cols: 9, rows: 13, cups: 24, depth: 2 },
];

function flood(s, numbers, lifted, from) {
  const queue = [...from];
  while (queue.length) {
    const cell = queue.pop();
    if (lifted.has(cell)) continue;
    lifted.add(cell);
    if (numbers[cell] === 0) queue.push(...around(s, cell));
  }
}

/** Can it be finished from the starting patch without a guess? */
export function canReason(s, depth) {
  const numbers = Array.from({ length: s.cols * s.rows }, (_, i) => numberAt(s, i));
  const lifted = new Set(s.lifted);
  const full = new Set();
  const goal = s.cols * s.rows - s.full.length;
  while (lifted.size < goal) {
    const found = step(s, lifted, full, depth, numbers);
    if (!found) return false;
    found.full.forEach((c) => full.add(c));
    flood(s, numbers, lifted, found.safe);
  }
  return true;
}

export function make({ level, seed }) {
  const { cols, rows, cups, depth } = LEVELS[level];
  const random = randomFrom(`spill ${level} ${seed}`);
  for (;;) {
    const s = { cols, rows, full: [], lifted: [], marks: [], spilled: [] };
    const start = (Math.floor(rows / 2) + Math.floor(random() * 3) - 1) * cols + Math.floor(cols / 2) + Math.floor(random() * 3) - 1;
    const clear = new Set([start, ...around(s, start)]);
    s.full = shuffled(Array.from({ length: cols * rows }, (_, i) => i).filter((i) => !clear.has(i)), random).slice(0, cups);
    const lifted = new Set();
    flood(s, Array.from({ length: cols * rows }, (_, i) => numberAt(s, i)), lifted, [start]);
    s.lifted = [...lifted];
    if (lifted.size < cols * rows * 0.45 && canReason(s, depth)) return s;
  }
}

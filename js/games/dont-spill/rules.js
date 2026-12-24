// Don't Spill (SPEC 3.2). A tray of covered saucers, some with a full cup.
// A spill doesn't end the round: the cup is wiped up and counts as known.

import { make } from './make.js';
import { around, numberAt, step } from './reason.js';

export { LEVELS } from './make.js';
export const create = make;

const has = (list, cell) => list.includes(cell);

// Lifts a safe saucer, and everything beside it for as long as there's nothing around.
export function lift(s, from) {
  const lifted = new Set(s.lifted);
  const queue = [...from];
  while (queue.length) {
    const cell = queue.pop();
    if (lifted.has(cell)) continue;
    lifted.add(cell);
    if (numberAt(s, cell) === 0) queue.push(...around(s, cell).filter((next) => !lifted.has(next)));
  }
  return [...lifted];
}

export function reduce(s, move) {
  const { type, cell } = move || {};
  if (!Number.isInteger(cell) || cell < 0 || cell >= s.cols * s.rows || isDone(s)) return s;
  const known = has(s.lifted, cell) || has(s.spilled, cell);
  if (type === 'mark') {
    if (known) return s;
    return { ...s, marks: has(s.marks, cell) ? s.marks.filter((c) => c !== cell) : [...s.marks, cell] };
  }
  if (type === 'lift') {
    if (known || has(s.marks, cell)) return s;
    return open(s, [cell]);
  }
  if (type === 'around') { // a number whose cups are all marked: lift the rest
    if (!has(s.lifted, cell)) return s;
    const near = around(s, cell);
    const rest = near.filter((c) => !has(s.lifted, c) && !has(s.marks, c) && !has(s.spilled, c));
    const marked = near.filter((c) => has(s.marks, c) || has(s.spilled, c)).length;
    return rest.length && marked === numberAt(s, cell) ? open(s, rest) : s;
  }
  return s;
}

function open(s, cells) {
  const spills = cells.filter((c) => has(s.full, c));
  const lifted = lift(s, cells.filter((c) => !has(s.full, c)));
  return { ...s, lifted, spilled: [...s.spilled, ...spills], marks: s.marks.filter((c) => !lifted.includes(c)) };
}

export const isDone = (s) => s.lifted.length === s.cols * s.rows - s.full.length;
export const left = (s) => s.full.length - s.marks.length - s.spilled.length;

export function result(s, { hints = 0, ms = 0 } = {}) {
  if (!isDone(s)) return null;
  const clean = !s.spilled.length;
  return { stars: !clean ? 1 : hints ? 2 : 3, best: clean && !hints ? Math.max(1, Math.round(ms / 1000)) : null, count: s.spilled.length };
}

/** The easiest thing that can be known and hasn't been acted on yet. */
export function hint(s) {
  if (isDone(s)) return null;
  const full = new Set(s.spilled);
  const lifted = new Set(s.lifted);
  for (;;) {
    const found = step(s, lifted, full, 2);
    if (!found) return null;
    const fresh = found.full.filter((c) => !has(s.marks, c));
    if (found.safe.length) return { cells: [found.safe[0]], because: found.because, reason: found.reason, move: { type: has(s.marks, found.safe[0]) ? 'mark' : 'lift', cell: found.safe[0] } };
    if (fresh.length) return { cells: [fresh[0]], because: found.because, reason: found.reason, move: { type: 'mark', cell: fresh[0] } };
    found.full.forEach((c) => full.add(c));
  }
}

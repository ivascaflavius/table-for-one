// Jigsaw (SPEC 3.3). Places are measured in pieces: piece 0 belongs with its
// middle at 0.5, 0.5. A seed is "picture-cut"; one of the player's own photos
// starts with "my", or "myw" when it's wider than high.

import { randomFrom, shuffled } from '../../shell/rng.js';
import { PICTURES } from './album.js';

export const LEVELS = [
  { cols: 3, rows: 4, turned: false },
  { cols: 4, rows: 6, turned: false },
  { cols: 6, rows: 8, turned: true },
];
const NEAR = 0.38; // how close is close enough

export const pictureIn = (seed) => seed.split('-')[0];
export const isOwn = (picture) => /^myw?\d{1,6}$/.test(picture);
export function isValidSeed(seed) {
  const [picture, cut, more] = seed.split('-');
  return more === undefined && /^[a-z0-9]{1,16}$/.test(cut || '') && (PICTURES.includes(picture) || isOwn(picture));
}

export function create({ level, seed }) {
  const { turned, ...grid } = LEVELS[level];
  const wide = seed.startsWith('myw');
  const [cols, rows] = wide ? [grid.rows, grid.cols] : [grid.cols, grid.rows];
  const random = randomFrom(`jigsaw ${level} ${seed}`);
  const all = Array.from({ length: cols * rows }, (_, i) => i);
  return {
    cols, rows, turned, cut: seed, ghost: false, done: 0,
    tray: shuffled(all, random),
    // at: null while it's in the tray
    pieces: all.map(() => ({ at: null, turn: turned ? Math.floor(random() * 4) : 0, placed: false })),
  };
}

export const homeOf = (s, piece) => ({ x: (piece % s.cols) + 0.5, y: Math.floor(piece / s.cols) + 0.5 });

/** Whether a piece let go here would click into place. */
export function fits(s, piece, { x, y, turn }) {
  const home = homeOf(s, piece);
  return !turn && Math.abs(x - home.x) < NEAR && Math.abs(y - home.y) < NEAR;
}

export function reduce(s, move) {
  const { type, piece } = move || {};
  if (type === 'ghost') return s.ghost ? s : { ...s, ghost: true };
  if (!Number.isInteger(piece) || !(piece in s.pieces) || s.pieces[piece].placed) return s;
  const set = (change) => ({ ...s, pieces: s.pieces.map((p, i) => (i === piece ? { ...p, ...change } : p)), done: s.done + (change.placed ? 1 : 0) });
  const home = homeOf(s, piece);
  if (type === 'set') return set({ at: home, turn: 0, placed: true });
  const { x, y, turn } = move;
  if (!Number.isInteger(turn) || turn < 0 || turn > 3 || (turn && !s.turned)) return s;
  if (type === 'tray') return set({ at: null, turn });
  if (type !== 'put' || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > s.cols || y > s.rows) return s;
  if (fits(s, piece, move)) return set({ at: home, turn: 0, placed: true });
  return set({ at: { x, y }, turn });
}

/** Only where each piece ended up matters, so a saved round stays short. */
export function compact(moves) {
  const last = new Map();
  moves.forEach((move, i) => last.set(move.type === 'ghost' ? 'ghost' : move.piece, i));
  return moves.filter((move, i) => last.get(move.type === 'ghost' ? 'ghost' : move.piece) === i);
}

export function result(s, { hints = 0 } = {}) {
  if (s.done < s.pieces.length) return null;
  return { stars: hints ? 1 : s.ghost ? 2 : 3, best: null, count: s.pieces.length };
}

export const isEdge = (s, piece) => { const { x, y } = homeOf(s, piece); return x < 1 || y < 1 || x > s.cols - 1 || y > s.rows - 1; };

/** Puts the next piece that touches what's done already, or a corner. */
export function hint(s) {
  const open = s.pieces.map((p, i) => i).filter((i) => !s.pieces[i].placed);
  if (!open.length) return null;
  const beside = (i) => [i % s.cols && i - 1, i % s.cols < s.cols - 1 && i + 1, i - s.cols, i + s.cols].some((n) => n !== false && s.pieces[n]?.placed);
  const piece = open.find(beside) ?? open[0];
  return { move: { type: 'set', piece }, cells: [piece] };
}

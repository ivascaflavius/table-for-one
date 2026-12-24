// Four in a Row (SPEC 3.8). Cells run row by row from the top left.

import { choose, createThrow, tossed } from '../../shell/throw.js';

export const COLS = 7;
export const ROWS = 6;
export const other = (who) => (who === 'you' ? 'him' : 'you');

// Every possible line of four.
export const LINES = [];
for (let y = 0; y < ROWS; y++) {
  for (let x = 0; x < COLS; x++) {
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
      const endX = x + 3 * dx;
      if (endX >= 0 && endX < COLS && y + 3 * dy < ROWS) LINES.push([0, 1, 2, 3].map((i) => (y + i * dy) * COLS + x + i * dx));
    }
  }
}

export function create({ level, seed, options = {} }) {
  const starter = ['you', 'him'].includes(options.starter) ? options.starter : options.toss ? tossed(seed, 'start') : null;
  return { level, seed, board: Array(COLS * ROWS).fill(null), phase: starter ? 'play' : 'throw', throw: starter ? null : createThrow(seed, 'start'), starter, turn: starter, last: null, line: null, winner: null };
}

/** The cell a disc would land in, or -1 for a full column. */
export function landing(board, col) {
  for (let cell = (ROWS - 1) * COLS + col; cell >= 0; cell -= COLS) if (!board[cell]) return cell;
  return -1;
}

export function reduce(s, move) {
  const { type, col, who } = move || {};
  if (type === 'throw' && s.phase === 'throw') {
    const t = choose(s.throw, move.choice);
    if (t === s.throw) return s;
    return t.winner ? { ...s, throw: t, phase: 'play', starter: t.winner, turn: t.winner } : { ...s, throw: t };
  }
  if (type !== 'drop' || s.phase !== 'play' || who !== s.turn || !Number.isInteger(col) || col < 0 || col >= COLS) return s;
  const cell = landing(s.board, col);
  if (cell < 0) return s;
  const board = s.board.map((owner, i) => (i === cell ? who : owner));
  const line = LINES.find((cells) => cells.includes(cell) && cells.every((c) => board[c] === who)) || null;
  const winner = line ? who : board.includes(null) ? null : 'draw';
  return { ...s, board, last: cell, line, winner, turn: winner ? null : other(who), phase: winner ? 'done' : 'play' };
}

export function result(s, { undone = 0 } = {}) {
  if (s.phase !== 'done') return null;
  if (s.winner === 'draw') return { outcome: 'draw', stars: 1, best: null, count: 0 };
  return s.winner === 'you' ? { outcome: 'win', stars: undone ? 2 : 3, best: null, count: 0 } : { outcome: 'loss', stars: 0, best: null, count: 0 };
}

/** Back to before your last disc, and whatever he answered. */
export const undoTo = (moves, s) => (s.phase === 'play' ? moves.findLastIndex((move) => move.type === 'drop' && move.who === 'you') : -1);

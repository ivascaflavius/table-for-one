// The waiter at Four in a Row: look-ahead search. On Strong he looks deeper
// and deeper until he has used up his budget of positions.

import { pickOne } from '../../shell/rng.js';
import { COLS, LINES, ROWS, landing } from './rules.js';

const BUDGET = 25000;
const WIN = 10000;
const ORDER = [3, 2, 4, 1, 5, 0, 6]; // the middle is worth trying first
const VALUES = [0, 1, 6, 30];
const THROUGH = Array.from({ length: COLS * ROWS }, (_, cell) => LINES.filter((line) => line.includes(cell)));
const wins = (board, cell, who) => THROUGH[cell].some((line) => line.every((c) => board[c] === who));

function evaluate(board, me) {
  let score = 0;
  for (const line of LINES) {
    let mine = 0;
    let theirs = 0;
    for (const cell of line) {
      if (board[cell] === me) mine++;
      else if (board[cell]) theirs++;
    }
    if (!theirs) score += VALUES[mine];
    else if (!mine) score -= VALUES[theirs];
  }
  return score;
}

function search(board, me, them, depth, alpha, beta, budget) {
  if (--budget.left < 0) return 0;
  if (depth === 0) return evaluate(board, me);
  let best = -Infinity;
  for (const col of ORDER) {
    const cell = landing(board, col);
    if (cell < 0) continue;
    board[cell] = me;
    const value = wins(board, cell, me) ? WIN + depth : -search(board, them, me, depth - 1, -beta, -alpha, budget);
    board[cell] = null;
    if (value > best) best = value;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best === -Infinity ? 0 : best; // a full board is a draw
}

function rateAll(board, depth, budget) {
  return ORDER.filter((col) => landing(board, col) >= 0).map((col) => {
    const cell = landing(board, col);
    board[cell] = 'him';
    const value = wins(board, cell, 'him') ? WIN + depth : -search(board, 'you', 'him', depth - 1, -Infinity, Infinity, budget);
    board[cell] = null;
    return { col, value };
  });
}

export function chooseColumn(state, random) {
  const board = [...state.board];
  const open = ORDER.filter((col) => landing(board, col) >= 0);
  if (state.level === 0 && random() < 0.4) return pickOne(open, random);
  let rated = rateAll(board, [1, 3, 3][state.level], { left: Infinity });
  if (state.level === 2) {
    const budget = { left: BUDGET };
    for (let depth = 4; depth <= 42; depth++) {
      const deeper = rateAll(board, depth, budget);
      if (budget.left < 0) break; // unfinished, so not to be trusted
      rated = deeper;
    }
  }
  const best = Math.max(...rated.map(({ value }) => value));
  return pickOne(rated.filter(({ value }) => value === best), random).col;
}

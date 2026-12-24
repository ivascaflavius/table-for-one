// The waiter at Tic-Tac-Toe.

import { pickOne } from '../../shell/rng.js';
import { freeCells, lineOf, other } from './rules.js';

// Worth to whoever moves next; sooner wins count more.
function search(board, who, depth) {
  const cells = freeCells(board);
  if (!cells.length || !depth) return 0;
  let best = -Infinity;
  for (const cell of cells) {
    board[cell] = who;
    const value = lineOf(board, who) ? 100 + depth : -search(board, other(who), depth - 1);
    board[cell] = null;
    if (value > best) best = value;
  }
  return best;
}

const DEPTH = [1, 2, 9];
const SLIPS = [0.45, 0.12, 0.12]; // how often he isn't thinking

export function chooseCell(state, random) {
  const board = [...state.board];
  const cells = freeCells(board);
  // A slip never lets him overlook that he can win, or he'd look foolish.
  const winning = cells.find((cell) => { board[cell] = 'him'; const won = lineOf(board, 'him'); board[cell] = null; return won; });
  if (winning !== undefined && state.level > 0) return winning;
  if (random() < SLIPS[state.level]) return pickOne(cells, random);
  if (cells.length === 9) return pickOne(state.level === 2 ? [0, 2, 4, 6, 8] : cells, random);
  const depth = DEPTH[state.level];
  const rated = cells.map((cell) => {
    board[cell] = 'him';
    const value = lineOf(board, 'him') ? 100 + depth : -search(board, 'you', depth - 1);
    board[cell] = null;
    return { cell, value };
  });
  const best = Math.max(...rated.map(({ value }) => value));
  return pickOne(rated.filter(({ value }) => value === best), random).cell;
}

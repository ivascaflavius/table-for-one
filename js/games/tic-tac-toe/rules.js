// Tic-Tac-Toe (SPEC 3.7). Best of three rounds. A throw decides who starts
// the first; then the loser of a round starts, or after a draw whoever didn't.
// Level after three rounds: one more throw decides.

import { choose, createThrow, tossed } from '../../shell/throw.js';

export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const ROUNDS = 3;
export const other = (who) => (who === 'you' ? 'him' : 'you');
const blank = () => Array(9).fill(null);

export function create({ level, seed, options = {} }) {
  const starter = ['you', 'him'].includes(options.starter) ? options.starter : options.toss ? tossed(seed, 'start') : null;
  return {
    level, seed, board: blank(), round: 1, wins: { you: 0, him: 0 },
    phase: starter ? 'play' : 'throw', // play | throw | done
    throw: starter ? null : createThrow(seed, 'start'),
    starter, turn: starter, last: null, // how the round before ended: { board, line, winner }
    winner: null,
  };
}

export const lineOf = (board, who) => LINES.find((line) => line.every((c) => board[c] === who)) || null;
export const freeCells = (board) => board.flatMap((owner, i) => (owner ? [] : [i]));

function endRound(s, board, line, winner) {
  const wins = winner ? { ...s.wins, [winner]: s.wins[winner] + 1 } : s.wins;
  const next = { ...s, board, wins, last: { board, line, winner, round: s.round }, turn: null };
  if (Math.max(wins.you, wins.him) === 2 || s.round === ROUNDS) {
    if (wins.you !== wins.him) return { ...next, phase: 'done', winner: wins.you > wins.him ? 'you' : 'him' };
    return { ...next, phase: 'throw', throw: createThrow(s.seed, 'decide') };
  }
  const starter = winner ? other(winner) : other(s.starter);
  return { ...next, board: blank(), round: s.round + 1, starter, turn: starter };
}

export function reduce(s, move) {
  const { type, cell, who } = move || {};
  if (type === 'throw' && s.phase === 'throw') {
    const t = choose(s.throw, move.choice);
    if (t === s.throw) return s;
    if (!t.winner) return { ...s, throw: t };
    if (t.about === 'decide') return { ...s, throw: t, phase: 'done', winner: t.winner };
    return { ...s, throw: t, phase: 'play', starter: t.winner, turn: t.winner };
  }
  if (type !== 'place' || s.phase !== 'play' || who !== s.turn || !Number.isInteger(cell) || cell < 0 || cell > 8 || s.board[cell]) return s;
  const board = s.board.map((owner, i) => (i === cell ? who : owner));
  const line = lineOf(board, who);
  if (line) return endRound(s, board, line, who);
  if (!freeCells(board).length) return endRound(s, board, null, null);
  return { ...s, board, turn: other(who) };
}

export function result(s, { undone = 0 } = {}) {
  if (s.phase !== 'done') return null;
  if (s.winner === 'him') return { outcome: 'loss', stars: 0, best: null, count: 0 };
  const stars = s.throw?.about === 'decide' ? 1 : s.wins.you === 2 && !s.wins.him ? 3 : 2;
  return { outcome: 'win', stars: undone ? Math.min(2, stars) : stars, best: null, count: 0 };
}

/** Back to before your last mark, but never into an earlier round or past a throw. */
export function undoTo(moves, s) {
  if (s.phase !== 'play') return -1;
  const mine = moves.findLastIndex((move) => move.type === 'place' && move.who === 'you');
  return mine >= 0 && s.board.includes('you') ? mine : -1;
}

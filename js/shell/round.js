// round.js
// One round of any game: where it began and every move since. The state is
// always worked out from that, which is how rounds are saved, continued,
// undone and shared. Pure.
//
// A round: { game, level, seed, options, moves, hints, undone, ms, day, maker }

export const LEVELS = [0, 1, 2]; // Mild, Medium, Strong

export function createRound(game, { level, seed, options = {}, day = null }) {
  return { game: game.id, maker: game.makerVersion, level, seed, options, moves: [], hints: 0, undone: 0, ms: 0, day };
}

export const startOf = (game, round) => game.create({ level: round.level, seed: round.seed, options: round.options });

export function stateOf(game, round) {
  let state = startOf(game, round);
  for (const move of round.moves) state = game.reduce(state, move);
  return state;
}

/** The round after a move, or the same one if the move wasn't allowed. */
export function play(game, round, state, move) {
  const next = game.reduce(state, move);
  if (next === state) return { round, state };
  const moves = [...round.moves, move];
  return { round: { ...round, moves: game.compact ? game.compact(moves) : moves }, state: next };
}

/** How many moves are left after an undo, or -1 if there's nothing to take back. */
export function undoTo(game, round, state) {
  if (!game.canUndo || game.result(state, round)) return -1;
  if (game.undoTo) return game.undoTo(round.moves, state);
  return round.moves.length - 1;
}

export function undo(game, round, state) {
  const length = undoTo(game, round, state);
  if (length < 0) return { round, state };
  const next = { ...round, moves: round.moves.slice(0, length), undone: round.undone + 1 };
  return { round: next, state: stateOf(game, next) };
}

/** Can this saved round be carried on with this version of the game? */
export function isValidRound(game, round) {
  if (!round || typeof round !== 'object' || round.game !== game.id || round.maker !== game.makerVersion) return false;
  if (!LEVELS.includes(round.level) || typeof round.seed !== 'string' || !Array.isArray(round.moves)) return false;
  if (![round.hints, round.undone, round.ms].every((n) => Number.isFinite(n) && n >= 0)) return false;
  if (!round.options || typeof round.options !== 'object') return false;
  if (game.isValidSeed && !game.isValidSeed(round.seed, round.level)) return false;
  try {
    let state = startOf(game, round);
    for (const move of round.moves) {
      const next = game.reduce(state, move);
      if (next === state) return false; // a move that can't have happened
      state = next;
    }
    return true;
  } catch (err) { return false; }
}

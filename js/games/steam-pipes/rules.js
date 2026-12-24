// Steam Pipes (SPEC 3.1). A piece is the set of sides it opens to: 1 up,
// 2 right, 4 down, 8 left. Turning it a quarter shifts them round.

export const SIDES = [1, 2, 4, 8];
export const turned = (mask, quarters) => {
  let out = mask;
  for (let i = ((quarters % 4) + 4) % 4; i > 0; i--) out = ((out << 1) & 15) | (out >> 3);
  return out;
};
export const opposite = (side) => (side < 4 ? side * 4 : side / 4);

export function beside(s, cell, side) {
  const x = cell % s.cols;
  if (side === 1) return cell >= s.cols ? cell - s.cols : -1;
  if (side === 2) return x < s.cols - 1 ? cell + 1 : -1;
  if (side === 4) return cell + s.cols < s.pieces.length ? cell + s.cols : -1;
  return x > 0 ? cell - 1 : -1;
}

export const maskAt = (s, cell) => turned(s.pieces[cell].mask, s.turns[cell]);

/**
 * Lets the steam out. `far` is how many pieces it passed to reach each cell,
 * or -1. A closed valve is reached but lets nothing through, and opens once
 * the wheel with its mark has steam. That only ever adds steam, so repeating
 * it settles.
 */
export function flow(s) {
  const open = new Set(); // marks of the valves that are open
  for (;;) {
    const far = s.pieces.map(() => -1);
    const leaks = [];
    far[s.boiler] = 0;
    const queue = [s.boiler];
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i];
      const piece = s.pieces[cell];
      if (piece.valve && !open.has(piece.valve)) continue;
      const mask = maskAt(s, cell);
      for (const side of SIDES) {
        if (!(mask & side)) continue;
        const next = beside(s, cell, side);
        if (next < 0 || !(maskAt(s, next) & opposite(side))) { leaks.push({ cell, side }); continue; }
        if (far[next] < 0) { far[next] = far[cell] + 1; queue.push(next); }
      }
    }
    const more = s.pieces.flatMap((piece, cell) => (piece.wheel && far[cell] >= 0 && !open.has(piece.wheel) ? [piece.wheel] : []));
    if (!more.length) return { far, leaks, open: [...open] };
    more.forEach((mark) => open.add(mark));
  }
}

export const pressureAt = (s, far) => (far < 0 ? 0 : Math.max(0, s.pressure - far));

export function isSolved(s, { far, leaks } = flow(s)) {
  return !leaks.length && s.pieces.every((piece, cell) => piece.kind !== 'gauge' || (far[cell] >= 0 && pressureAt(s, far[cell]) >= piece.need));
}

export function reduce(s, move) {
  const { type, cell } = move || {};
  if (!Number.isInteger(cell) || !(cell in s.pieces) || s.pieces[cell].kind === 'boiler' || s.solved) return s;
  let quarters = 1;
  if (type === 'set') { // a hint puts a piece the way it belongs
    quarters = [1, 2, 3].find((n) => turned(maskAt(s, cell), n) === s.answer[cell]);
    if (!quarters || maskAt(s, cell) === s.answer[cell]) return s;
  } else if (type !== 'turn') return s;
  const turns = s.turns.map((n, i) => (i === cell ? n + quarters : n));
  // Turning the same piece several times in a row is one move.
  const next = { ...s, turns, last: cell, moves: s.moves + (s.last === cell ? 0 : 1) };
  return { ...next, solved: isSolved(next) };
}

export function result(s, { hints = 0 } = {}) {
  if (!s.solved) return null;
  const stars = s.moves <= s.target ? 3 : s.moves <= s.target * 1.5 ? 2 : 1;
  return { stars: hints ? Math.min(2, stars) : stars, best: hints ? null : s.moves, count: s.moves };
}

/** The wrong piece nearest to the boiler, following the known answer. */
export function hint(s) {
  if (s.solved) return null;
  const cell = s.route.find((c) => maskAt(s, c) !== s.answer[c]);
  return cell === undefined ? null : { move: { type: 'set', cell }, cells: [cell] };
}

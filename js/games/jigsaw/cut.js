// Where the saw goes. Every line between two pieces is made once, so both
// follow the same curve. Points come in groups of three, for Bézier curves.

import { randomFrom } from '../../shell/rng.js';

// One side with a knob, from 0 to 1 along and outwards by a share of the size.
const KNOB = [[0.27, -0.03], [0.45, -0.06], [0.42, 0.06], [0.39, 0.15], [0.35, 0.25], [0.5, 0.25], [0.65, 0.25], [0.61, 0.15], [0.58, 0.06], [0.55, -0.06], [0.73, -0.03]];

/** cut(s, w, h) -> (piece) -> { start, curves } in pixels, with the board's corner at 0, 0. */
export function cut(s, w, h) {
  const random = randomFrom(`cut ${s.cut}`);
  const size = Math.min(w, h);
  const shape = () => ({ out: random() < 0.5 ? 1 : -1, shift: (random() - 0.5) * 0.14, scale: 0.88 + random() * 0.2 });
  const across = Array.from({ length: (s.rows - 1) * s.cols }, shape); // below row r
  const down = Array.from({ length: s.rows * (s.cols - 1) }, shape); // right of column c

  // Points of a line that starts at (x, y) and runs right or down.
  function line(x, y, isDown, knob) {
    const long = isDown ? h : w;
    const at = (a, b) => (isDown ? [x + b, y + a] : [x + a, y + b]);
    if (!knob) return [at(0, 0), at(long / 3, 0), at((long * 2) / 3, 0), at(long, 0)];
    const middle = long * (0.5 + knob.shift);
    const points = KNOB.map(([a, b], i) => (i === 0 ? at(long * 0.25, b * size * knob.out) : i === KNOB.length - 1 ? at(long * 0.75, b * size * knob.out) : at(middle + (a - 0.5) * size * knob.scale, b * size * knob.scale * knob.out)));
    return [at(0, 0), ...points, at(long, 0)];
  }

  return (piece) => {
    const [c, r] = [piece % s.cols, Math.floor(piece / s.cols)];
    const top = line(c * w, r * h, false, r > 0 && across[(r - 1) * s.cols + c]);
    const right = line((c + 1) * w, r * h, true, c < s.cols - 1 && down[r * (s.cols - 1) + c]);
    const bottom = line(c * w, (r + 1) * h, false, r < s.rows - 1 && across[r * s.cols + c]).reverse();
    const left = line(c * w, r * h, true, c > 0 && down[r * (s.cols - 1) + c - 1]).reverse();
    return { start: top[0], curves: [top, right, bottom, left].flatMap((side) => side.slice(1)) };
  };
}

export function pathOf({ start, curves }, dx = 0, dy = 0, k = 1) {
  const path = new Path2D();
  const p = ([x, y]) => [(x + dx) * k, (y + dy) * k];
  path.moveTo(...p(start));
  for (let i = 0; i < curves.length; i += 3) path.bezierCurveTo(...p(curves[i]), ...p(curves[i + 1]), ...p(curves[i + 2]));
  path.closePath();
  return path;
}

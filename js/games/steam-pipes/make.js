// Makes boards for Steam Pipes. Winding routes are drawn from each gauge to
// the network so far, so every dead end is a gauge and nothing leaks. Then the
// gaps are filled with pieces that don't matter, and everything is turned.

import { between, pickOne, randomFrom, shuffled } from '../../shell/rng.js';
import { SIDES, beside, flow, isSolved, maskAt, opposite } from './rules.js';

export const LEVELS = [
  { cols: 5, rows: 6, gauges: 1, valves: 0, fill: [0.4, 0.75], slack: 99 },
  { cols: 6, rows: 8, gauges: 2, valves: 0, fill: [0.4, 0.7], slack: 2 },
  { cols: 7, rows: 9, gauges: 3, valves: 2, fill: [0.42, 0.72], slack: 2 },
];
const SHAPES = [5, 3, 3, 7, 5, 3, 7, 15]; // straight, corner, T, cross
const STRAIGHT = [5, 10];

function network(grid, { gauges }, random) {
  const size = grid.cols * grid.rows;
  const masks = Array(size).fill(0);
  const boiler = (grid.rows - 1) * grid.cols + Math.floor(grid.cols / 2);
  const ends = [];
  const far = (a, b) => Math.abs((a % grid.cols) - (b % grid.cols)) + Math.abs(Math.floor(a / grid.cols) - Math.floor(b / grid.cols));
  while (ends.length < gauges) {
    const free = Array.from({ length: size }, (_, i) => i).filter((i) => !masks[i] && far(i, boiler) >= grid.rows / 2 && ends.every((e) => far(i, e) >= 2));
    if (!free.length) return null;
    const start = pickOne(free, random);
    // Wander until the network is met, cutting off every loop on the way.
    let path = [start];
    for (let steps = 0; ; steps++) {
      if (steps > 600) return null;
      const here = path.at(-1);
      const options = SIDES.map((side) => beside(grid, here, side)).filter((next) => next >= 0 && !ends.includes(next) && !(next === boiler && masks[boiler]));
      if (!options.length) return null;
      const next = pickOne(options, random);
      const seen = path.indexOf(next);
      if (seen >= 0) { path = path.slice(0, seen + 1); continue; }
      path.push(next);
      if (next === boiler || masks[next]) break;
    }
    for (let i = 0; i + 1 < path.length; i++) {
      const side = SIDES.find((s) => beside(grid, path[i], s) === path[i + 1]);
      masks[path[i]] |= side;
      masks[path[i + 1]] |= opposite(side);
    }
    ends.push(start);
  }
  return { masks, boiler, ends };
}

// Which cells lie beyond a cell, seen from the boiler.
function beyond(s, cell) {
  const without = flow({ ...s, pieces: s.pieces.map((piece, i) => (i === cell ? { ...piece, valve: 'x' } : piece)) });
  return without.far.map((far, i) => (far < 0 && s.answer[i] && s.route.includes(i) ? i : -1)).filter((i) => i >= 0);
}

function attempt(level, random) {
  const setup = LEVELS[level];
  const { cols, rows, fill, slack } = setup;
  const size = cols * rows;
  const grid = { cols, pieces: { length: size } };
  const net = network({ ...grid, rows }, setup, random);
  if (!net) return null;
  const used = net.masks.filter(Boolean).length / size;
  if (used < fill[0] || used > fill[1]) return null;

  const pieces = net.masks.map((mask, i) => ({
    kind: i === net.boiler ? 'boiler' : net.ends.includes(i) ? 'gauge' : 'pipe',
    mask: mask || pickOne(SHAPES, random),
  }));
  const s = { cols, pieces, boiler: net.boiler, turns: pieces.map(() => 0), pressure: 0, answer: net.masks.slice(), route: [], target: 0, last: null, moves: 0, solved: false };
  const steam = flow(s);
  s.route = steam.far.map((far, i) => ({ far, i })).filter(({ far, i }) => far >= 0 && net.masks[i]).sort((a, b) => a.far - b.far).map(({ i }) => i);

  // Valves sit on straight pieces, with their wheel on another branch.
  for (const mark of ['a', 'b'].slice(0, setup.valves)) {
    const spots = shuffled(s.route.filter((i) => STRAIGHT.includes(pieces[i].mask) && pieces[i].kind === 'pipe' && !pieces[i].valve && !pieces[i].wheel), random);
    for (const spot of spots) {
      const after = beyond(s, spot);
      const wheels = s.route.filter((i) => pieces[i].kind === 'pipe' && i !== spot && !after.includes(i) && !pieces[i].valve && !pieces[i].wheel && steam.far[i] > 2);
      if (!after.length || !wheels.length) continue;
      const wheel = pickOne(wheels, random);
      pieces[spot] = { ...pieces[spot], valve: mark };
      pieces[wheel] = { ...pieces[wheel], wheel: mark };
      if (flow(s).open.includes(mark) && flow(s).far.every((far, i) => far >= 0 || !net.masks[i])) break;
      pieces[spot] = { kind: 'pipe', mask: pieces[spot].mask };
      pieces[wheel] = { kind: 'pipe', mask: pieces[wheel].mask };
    }
  }
  if (setup.valves && !pieces.some((piece) => piece.valve)) return null;

  const { far } = flow(s);
  const furthest = Math.max(...net.ends.map((i) => far[i]));
  s.pressure = furthest + between(2, 4, random);
  net.ends.forEach((i) => { pieces[i] = { ...pieces[i], need: slack > 50 ? 1 : Math.max(1, s.pressure - far[i] - between(0, slack, random)) }; });
  if (!isSolved(s)) return null;

  // Turn everything. Most of the route has to start out of place.
  s.turns = pieces.map((piece) => (piece.kind === 'boiler' ? 0 : Math.floor(random() * 4)));
  s.answer = s.answer.map((mask, i) => mask || pieces[i].mask);
  const wrong = s.route.filter((i) => maskAt(s, i) !== s.answer[i]).length;
  if (wrong < s.route.length * 0.55 || isSolved(s)) return null;
  s.target = wrong;
  return s;
}

export function create({ level, seed }) {
  const random = randomFrom(`pipes ${level} ${seed}`);
  for (;;) {
    const board = attempt(level, random);
    if (board) return board;
  }
}

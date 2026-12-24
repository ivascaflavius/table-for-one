// Finds drawers for Sliding Blocks and writes them to js/games/sliding-blocks/
// drawers.js:  node tools/make-drawers.js
//
// It fills a drawer at random, walks through everything that can be reached by
// sliding, and picks a position as far from the way out as the level asks for.
// Changing the drawers changes what an old link or record means, so raise
// makerVersion in the game's index.js afterwards.
import { writeFileSync } from 'node:fs';
import { randomFrom, shuffled } from '../js/shell/rng.js';

const SIZE = 6;
const LEVELS = [
  { from: 5, to: 10, blocks: [6, 9], same: 10 },
  { from: 12, to: 20, blocks: [9, 12], same: 8 },
  { from: 22, to: 40, blocks: [11, 13], same: 12 },
];
const EACH = 60;
const random = randomFrom('drawers 1');

function fill(count) {
  const grid = Array(SIZE * SIZE).fill(false);
  const blocks = [{ line: 2, at: Math.floor(random() * 4), long: 2, across: true }];
  const cells = ({ line, at, long, across }) => Array.from({ length: long }, (_, i) => (across ? line * SIZE + at + i : (at + i) * SIZE + line));
  cells(blocks[0]).forEach((c) => { grid[c] = true; });
  for (let tries = 0; blocks.length < count && tries < 300; tries++) {
    const long = random() < 0.3 ? 3 : 2;
    const block = { across: random() < 0.45, long, line: Math.floor(random() * SIZE), at: Math.floor(random() * (SIZE - long + 1)) };
    if (block.across && block.line === 2) continue; // it could never let the key past
    if (cells(block).some((c) => grid[c])) continue;
    cells(block).forEach((c) => { grid[c] = true; });
    blocks.push(block);
  }
  return blocks.length === count ? blocks : null;
}

const key = (p) => p.reduce((sum, at) => sum * 6 + at, 0);
function neighbours(blocks, p, visit) {
  const grid = new Uint8Array(SIZE * SIZE);
  blocks.forEach(({ line, long, across }, n) => { for (let i = 0; i < long; i++) grid[across ? line * SIZE + p[n] + i : (p[n] + i) * SIZE + line] = 1; });
  blocks.forEach(({ line, long, across }, n) => {
    const taken = (i) => i < 0 || i >= SIZE || grid[across ? line * SIZE + i : i * SIZE + line];
    for (const way of [-1, 1]) for (let to = p[n] + way; !taken(way < 0 ? to : to + long - 1); to += way) { const q = p.slice(); q[n] = to; visit(q); }
  });
}

/** Everything that can be reached, with its distance from the way out. */
function distances(blocks, limit) {
  const all = new Map();
  let edge = [blocks.map(({ at }) => at)];
  all.set(key(edge[0]), edge[0]);
  while (edge.length) {
    const next = [];
    for (const p of edge) neighbours(blocks, p, (q) => { const k = key(q); if (!all.has(k)) { all.set(k, q); next.push(q); } });
    if (all.size > limit) return null;
    edge = next;
  }
  const far = new Map();
  edge = [...all.values()].filter((p) => p[0] === SIZE - 2);
  edge.forEach((p) => far.set(key(p), 0));
  const rings = [edge];
  while (edge.length) {
    const next = [];
    for (const p of edge) neighbours(blocks, p, (q) => { const k = key(q); if (!far.has(k)) { far.set(k, rings.length); next.push(q); } });
    if (next.length) rings.push(next);
    edge = next;
  }
  return rings;
}

function write(blocks, p) {
  const grid = Array(SIZE * SIZE).fill('.');
  // Letters follow the order the blocks are met in, so the same drawer is always written the same way.
  const cells = blocks.map(({ line, long, across }, n) => Array.from({ length: long }, (_, i) => (across ? line * SIZE + p[n] + i : (p[n] + i) * SIZE + line)));
  const order = cells.map((c, n) => ({ n, first: c[0] })).filter(({ n }) => n).sort((a, b) => a.first - b.first);
  cells[0].forEach((c) => { grid[c] = 'K'; });
  order.forEach(({ n }, i) => cells[n].forEach((c) => { grid[c] = 'abcdefghijklmno'[i]; }));
  return grid.join('');
}

const found = LEVELS.map(() => []);
const seen = new Set();
for (let tries = 1; found.some((list) => list.length < EACH); tries++) {
  const level = found[2].length < EACH ? 2 : found[1].length < EACH ? 1 : 0;
  const { from, to, blocks: [least, most], same } = LEVELS[level];
  const blocks = fill(least + Math.floor(random() * (most - least + 1)));
  if (!blocks) continue;
  const rings = distances(blocks, 5000);
  if (!rings || rings.length <= from) continue;
  const far = Math.min(rings.length - 1, to);
  const wanted = level === 2 ? far : from + Math.floor(random() * (far - from + 1));
  if (found[level].filter(([n]) => n === wanted).length >= same) continue; // a good spread, from easier to harder
  // Prefer a start with the key well inside.
  const p = shuffled(rings[wanted], random).sort((a, b) => a[0] - b[0])[0];
  const text = write(blocks, p);
  const shape = blocks.length + rings.map((r) => r.length).join(); // the same drawer from another position
  if (p[0] > 2 || seen.has(shape) || seen.has(text)) continue;
  seen.add(shape).add(text);
  found[level].push([wanted, text]);
  if (found[level].length % 20 === 0) console.log(`level ${level}: ${found[level].length} after ${tries} tries`);
}
found.forEach((list) => list.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)));
writeFileSync(new URL('../js/games/sliding-blocks/drawers.js', import.meta.url), `// Written by tools/make-drawers.js. For each level: [fewest moves, the drawer row by row].\n\nexport const DRAWERS = [\n${found.map((list) => `  [\n${list.map(([n, text]) => `    [${n}, '${text}'],\n`).join('')}  ],\n`).join('')}];\n`);

// What can be known from the numbers on the table, without guessing. Used to
// make boards that never need a guess, and to explain a hint.

const cache = new Map();
/** The up to eight cells beside one. */
export function around(s, cell) {
  const key = `${s.cols}x${s.rows}`;
  if (!cache.has(key)) {
    cache.set(key, Array.from({ length: s.cols * s.rows }, (_, i) => {
      const [x, y] = [i % s.cols, Math.floor(i / s.cols)];
      const near = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < s.cols && y + dy >= 0 && y + dy < s.rows) near.push(i + dy * s.cols + dx);
      return near;
    }));
  }
  return cache.get(key)[cell];
}
export const numberAt = (s, cell) => around(s, cell).filter((c) => s.full.includes(c)).length;

/** Every lifted number as "this many full among these covered cells". */
function facts(s, lifted, full, numbers) {
  const out = [];
  for (const cell of lifted) {
    const near = around(s, cell);
    const open = near.filter((c) => !lifted.has(c) && !full.has(c));
    if (!open.length) continue;
    const number = numbers ? numbers[cell] : numberAt(s, cell);
    out.push({ cell, open, need: number - near.filter((c) => full.has(c)).length });
  }
  return out;
}

// One number by itself.
function single(list) {
  for (const { cell, open, need } of list) {
    if (need === 0) return { safe: open, full: [], reason: 'restSafe', because: [cell] };
    if (need === open.length) return { safe: [], full: open, reason: 'restFull', because: [cell] };
  }
  return null;
}

// Two numbers that share covered cells: what's left over on one side.
function pairs(s, list) {
  for (const a of list) {
    for (const b of list) {
      if (a === b || Math.abs((a.cell % s.cols) - (b.cell % s.cols)) > 2 || Math.abs(a.cell - b.cell) > 2 * s.cols + 2) continue;
      const onlyA = a.open.filter((c) => !b.open.includes(c));
      if (!onlyA.length || onlyA.length === a.open.length) continue;
      const onlyB = b.open.filter((c) => !a.open.includes(c));
      if (a.need - b.need === onlyA.length) return { safe: onlyB, full: onlyA, reason: onlyB.length ? 'pairSafe' : 'pairFull', because: [a.cell, b.cell] };
      if (!onlyB.length && a.need === b.need) return { safe: onlyA, full: [], reason: 'pairSafe', because: [a.cell, b.cell] };
    }
  }
  return null;
}

const LIMIT = 60000;
// Every arrangement along the edge that fits all numbers and the cups left.
function everyWay(s, list, lifted, full) {
  const edge = [...new Set(list.flatMap(({ open }) => open))];
  const size = s.cols * s.rows;
  const inside = [];
  for (let c = 0; c < size; c++) if (!lifted.has(c) && !full.has(c) && !edge.includes(c)) inside.push(c);
  const cups = s.full.length - full.size;

  // Groups of cells that no number connects are counted apart.
  const group = new Map(edge.map((c) => [c, c]));
  const root = (c) => { while (group.get(c) !== c) c = group.get(c); return c; };
  list.forEach(({ open }) => open.forEach((c) => group.set(root(c), root(open[0]))));
  const groups = new Map();
  edge.forEach((c) => groups.set(root(c), [...(groups.get(root(c)) || []), c]));

  let work = 0;
  const parts = [];
  for (const cells of groups.values()) {
    const rules = list.filter(({ open }) => cells.includes(open[0])).map(({ open, need }) => ({ open: open.map((c) => cells.indexOf(c)), need }));
    const touching = cells.map((_, i) => rules.filter((rule) => rule.open.includes(i)));
    const value = Array(cells.length).fill(-1);
    const totals = new Map(); // cups used -> how often each cell was full, and how many ways
    const fits = (rule) => {
      let sum = 0;
      let unknown = 0;
      for (const i of rule.open) if (value[i] < 0) unknown++; else sum += value[i];
      return sum <= rule.need && sum + unknown >= rule.need;
    };
    const place = (i, used) => {
      if (++work > LIMIT) return;
      if (i === cells.length) {
        const entry = totals.get(used) || { ways: 0, times: Array(cells.length).fill(0) };
        entry.ways++;
        value.forEach((v, n) => { entry.times[n] += v; });
        totals.set(used, entry);
        return;
      }
      for (const v of [0, 1]) {
        value[i] = v;
        if (used + v <= cups && touching[i].every(fits)) place(i + 1, used + v);
      }
      value[i] = -1;
    };
    place(0, 0);
    if (work > LIMIT) return null;
    parts.push({ cells, totals });
  }

  // Which totals can be reached together, leaving the rest for the inside?
  const possible = (others) => others.reduce((sums, { totals }) => new Set([...sums].flatMap((sum) => [...totals.keys()].map((used) => sum + used))), new Set([0]));
  const safe = [];
  const sure = [];
  parts.forEach((part) => {
    const rest = possible(parts.filter((other) => other !== part));
    const allowed = [...part.totals].filter(([used]) => [...rest].some((sum) => { const inner = cups - used - sum; return inner >= 0 && inner <= inside.length; })).map(([, entry]) => entry);
    const ways = allowed.reduce((sum, entry) => sum + entry.ways, 0);
    part.cells.forEach((c, i) => {
      const times = allowed.reduce((sum, entry) => sum + entry.times[i], 0);
      if (times === 0) safe.push(c);
      else if (times === ways) sure.push(c);
    });
  });
  if (inside.length) {
    const inner = [...possible(parts)].map((sum) => cups - sum).filter((n) => n >= 0 && n <= inside.length);
    if (inner.length && inner.every((n) => n === 0)) safe.push(...inside);
    else if (inner.length && inner.every((n) => n === inside.length)) sure.push(...inside);
  }
  if (!safe.length && !sure.length) return null;
  return { safe, full: sure, reason: safe.length ? 'allSafe' : 'allFull', because: [] };
}

/**
 * The next thing that follows, easiest first. depth 0: single numbers, 1: also
 * pairs, 2: also every arrangement. Returns { safe, full, reason, because }.
 */
export function step(s, lifted, full, depth, numbers = null) {
  const list = facts(s, lifted, full, numbers);
  return single(list) || (depth > 0 && pairs(s, list)) || (depth > 1 && everyWay(s, list, lifted, full)) || null;
}

// The coffee machine's pipes. Every square is a button, and all the pieces are
// painted over them on one canvas: turning, steaming and leaking at once is
// more than some browsers can keep tidy with a separate element for each.

import { arrowKeys, calm, h, watchSize } from '../../shell/dom.js';
import { pictures } from '../../shell/pictures.js';
import { T } from '../../text.js';
import { SIDES, beside, flow, maskAt, opposite, pressureAt, turned } from './rules.js';

const TURN_MS = 170;
const SPREAD_MS = 45; // from one piece to the next
const BEYOND = 0.3; // how far the canvas reaches past the squares

// All measures below are in hundredths of a square.
const EDGE = { 1: [50, 0], 2: [100, 50], 4: [50, 100], 8: [0, 50] };
// Where each shape stands in images/pipes.webp, and in images/fittings.webp.
const SHAPES = [[4, 0], [5, 1], [3, 2], [7, 3], [15, 4]];
const [BOILER, DIAL, VALVE, VALVE_OPEN, WHEEL] = [0, 1, 2, 3, 4];
const between = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

function shapeOf(mask) {
  for (const [shape, place] of SHAPES) for (let quarters = 0; quarters < 4; quarters++) if (turned(shape, quarters) === mask) return { place, quarters };
  return null;
}

/** The ways steam takes through a piece: { from, to, at(k), start, end }, with k from 0 (coming in) to 1 (going out). */
function ways(entry, exits, stops) {
  const middle = [50, 50];
  if (entry && exits.length === 1 && !stops) {
    const [a, b] = [EDGE[entry], EDGE[exits[0]]];
    const at = (k) => between(between(a, middle, k), between(middle, b, k), k);
    return [{ at, start: 0, end: 1 }];
  }
  return [
    ...(entry ? [{ at: (k) => between(EDGE[entry], middle, k * 2), start: 0, end: 0.5 }] : []),
    ...(stops ? [] : exits.map((side) => ({ at: (k) => between(middle, EDGE[side], k * 2 - 1), start: 0.5, end: 1 }))),
  ];
}

export function mount(root, { onMove, state: first }) {
  const t = T.g.pipes;
  const rows = first.pieces.length / first.cols;
  const board = h('div', { class: 'board pipes' });
  board.style.setProperty('--cols', first.cols);
  board.style.setProperty('--rows', rows);
  const cells = first.pieces.map((piece, cell) => h('button', { type: 'button', class: `cell ${piece.kind}`, onclick: () => onMove({ type: 'turn', cell }) }));
  const canvas = h('canvas', { 'aria-hidden': 'true' });
  board.append(...cells, canvas);
  root.append(board);
  arrowKeys(board, cells, first.cols);

  const ctx = canvas.getContext('2d');
  const still = calm();
  let size = 0; // of one square, in the canvas's own pixels
  let stamps = []; // the five shapes in four directions, with their shadows
  let frame = 0;
  let wonAt = 0;
  let before = null; // when the last frame was drawn
  // What is seen of each piece, which follows the state a moment later.
  const seen = first.pieces.map((piece, cell) => ({
    ...shapeOf(piece.mask), turns: first.turns[cell], from: first.turns[cell], turnedAt: -1e9, key: '', starts: 0, paths: [], leaks: [], needle: -80, aim: -80, good: false, open: !piece.valve, spin: 0, spins: false,
  }));

  function stamp() {
    stamps = SHAPES.map((_, place) => [0, 1, 2, 3].map((quarters) => {
      const one = document.createElement('canvas');
      one.width = one.height = Math.ceil(size * 1.2);
      const c = one.getContext('2d');
      c.translate(one.width / 2, one.width / 2);
      c.shadowColor = 'rgb(60 35 10 / .5)'; c.shadowBlur = size * 0.04; c.shadowOffsetY = size * 0.03;
      c.rotate((quarters * Math.PI) / 2);
      c.drawImage(pictures.pipes, place * 200, 0, 200, 200, -size / 2, -size / 2, size, size);
      return one;
    }));
  }

  function fitting(n, scale = 1, turn = 0) {
    ctx.save();
    ctx.translate(50, 50); ctx.rotate(turn); ctx.scale(scale, scale);
    ctx.drawImage(pictures.fittings, n * 200, 0, 200, 200, -50, -50, 100, 100);
    ctx.restore();
  }
  function text(value, y, px) {
    ctx.fillStyle = '#33211a'; ctx.font = `700 ${px}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(value, 50, y);
  }
  // A valve and its wheel share a mark. Neither looks like an arrow.
  function mark(kind) {
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    if (kind === 'a') ctx.arc(50, 50, 8, 0, 7); else { ctx.rect(46.5, 40, 7, 20); ctx.rect(40, 46.5, 20, 7); }
    ctx.fill();
  }

  /** Arrowheads that travel the way the steam goes. */
  function steam(paths, now, strength) {
    ctx.globalAlpha = strength;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const { at, start, end } of paths) for (let i = 0; i <= 10; i++) { const [x, y] = at(start + ((end - start) * i) / 10); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.lineCap = 'butt'; ctx.strokeStyle = 'rgb(255 250 238 / .62)'; ctx.lineWidth = 17; ctx.stroke();
    ctx.lineCap = 'round';
    ctx.beginPath();
    const phase = still ? 0.5 : (now / 750) % 1;
    for (const { at, start, end } of paths) for (let i = 0; i < 3; i++) {
      const k = (i + phase) / 3;
      if (k < start || k >= end) continue;
      const [x, y] = at(k);
      const [ax, ay] = at(Math.max(start, k - 0.02));
      const [bx, by] = at(Math.min(end, k + 0.02));
      const way = Math.atan2(by - ay, bx - ax);
      const point = (along, across) => [x + Math.cos(way) * along - Math.sin(way) * across, y + Math.sin(way) * along + Math.cos(way) * across];
      ctx.moveTo(...point(-3.5, -5.5)); ctx.lineTo(...point(3.5, 0)); ctx.lineTo(...point(-3.5, 5.5));
    }
    ctx.strokeStyle = '#a3421c'; ctx.lineWidth = 4.2; ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function puff(side, now) {
    const [x, y] = EDGE[side];
    const [dx, dy] = [(x - 50) / 50, (y - 50) / 50];
    for (const offset of [0, 0.5]) {
      const k = still ? 0.45 : (now / 1100 + offset) % 1;
      const [px, py, r] = [x + dx * k * 24, y + dy * k * 24, 11 + k * 20];
      const cloud = ctx.createRadialGradient(px, py, 0, px, py, r);
      cloud.addColorStop(0, `rgb(255 255 255 / ${0.95 * (1 - k)})`); cloud.addColorStop(0.5, `rgb(215 224 228 / ${0.8 * (1 - k)})`); cloud.addColorStop(1, 'rgb(150 165 175 / 0)');
      ctx.fillStyle = cloud;
      ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
    }
  }

  const inSquare = (cell, act) => {
    ctx.save();
    ctx.translate(((cell % first.cols) + BEYOND) * size, (Math.floor(cell / first.cols) + BEYOND) * size);
    ctx.scale(size / 100, size / 100);
    act();
    ctx.restore();
  };

  function paint(now) {
    const passed = before === null ? 0 : now - before;
    before = now;
    const follow = still ? 1 : 1 - Math.exp(-passed / 110);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const steaming = (one) => (still || now >= one.starts ? (still ? 1 : Math.min(1, (now - one.starts) / 140)) : 0);
    seen.forEach((one, cell) => {
      const k = still ? 1 : Math.min(1, Math.max(0, (now - one.turnedAt) / TURN_MS));
      const quarters = one.quarters + one.from + (one.turns - one.from) * (1 - (1 - k) ** 2);
      const image = stamps[one.place][Math.round(k === 1 ? quarters : one.quarters + one.from) % 4];
      ctx.save();
      ctx.translate(((cell % first.cols) + 0.5 + BEYOND) * size, (Math.floor(cell / first.cols) + 0.5 + BEYOND) * size);
      if (k < 1) ctx.rotate(((quarters - one.quarters - one.from) * Math.PI) / 2);
      ctx.drawImage(image, -image.width / 2, -image.width / 2);
      ctx.restore();
    });
    seen.forEach((one, cell) => { if (one.paths.length && steaming(one)) inSquare(cell, () => steam(one.paths, now, steaming(one))); });
    seen.forEach((one, cell) => {
      const piece = first.pieces[cell];
      if (piece.kind === 'pipe' && !piece.valve && !piece.wheel) return;
      const on = one.key !== '' && steaming(one) > 0;
      inSquare(cell, () => {
        if (piece.kind === 'boiler') { fitting(BOILER); text(first.pressure, 60.5, 29); } else if (piece.kind === 'gauge') {
          one.needle += ((on ? one.aim : -80) - one.needle) * follow;
          const hop = wonAt && !still ? Math.abs(Math.sin(Math.min(2, (now - wonAt) / 400) * Math.PI)) * 0.1 : 0;
          ctx.translate(50, 50); ctx.scale(1 + hop, 1 + hop); ctx.translate(-50, -50);
          fitting(DIAL);
          // Red as far as it isn't enough, green from there on.
          ctx.lineWidth = 3.4;
          for (const [from, to, tone] of [[-128, 3, '#b2452f'], [6, 128, '#2f7d58']]) { ctx.strokeStyle = tone; ctx.beginPath(); ctx.arc(50, 50, 21, ((from - 90) * Math.PI) / 180, ((to - 90) * Math.PI) / 180); ctx.stroke(); }
          if (one.good && on) { ctx.strokeStyle = '#2f9a6b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(50, 50, 36, 0, 7); ctx.stroke(); }
          text(piece.need, 74, 19);
          ctx.translate(50, 50); ctx.rotate((one.needle * Math.PI) / 180);
          ctx.strokeStyle = '#8f1d12'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -22); ctx.stroke();
          ctx.fillStyle = '#3a281f'; ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, 7); ctx.fill();
        } else if (piece.valve) {
          const scale = one.open ? 0.82 : 1;
          fitting(one.open ? VALVE_OPEN : VALVE, scale);
          ctx.translate(50, 50); ctx.scale(scale, scale); ctx.translate(-50, -50);
          mark(piece.valve);
        } else {
          one.spin += ((one.spins ? Math.PI : 0) - one.spin) * follow * 0.5;
          fitting(WHEEL, 1, one.spin);
          ctx.translate(50, 50); ctx.scale(0.72, 0.72); ctx.translate(-50, -50);
          mark(piece.wheel);
        }
      });
    });
    seen.forEach((one, cell) => { if (one.leaks.length && steaming(one)) inSquare(cell, () => one.leaks.forEach((side) => puff(side, now))); });
  }

  function loop(now) {
    frame = 0;
    if (!size) return;
    paint(now);
    if (!still) frame = requestAnimationFrame(loop); // steam never stands still
  }
  const redraw = () => { if (!frame) frame = requestAnimationFrame(loop); };

  const stop = watchSize(canvas, (width) => {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    size = Math.round((width / (first.cols + 2 * BEYOND)) * dpr);
    if (!size) return;
    canvas.width = Math.round(size * (first.cols + 2 * BEYOND));
    canvas.height = Math.round(size * (rows + 2 * BEYOND));
    stamp();
    paint(performance.now());
    redraw();
  });

  function update(state, { hinted = null } = {}) {
    const now = performance.now();
    const steamed = flow(state);
    const turnedNow = seen.some((one, cell) => one.turns !== state.turns[cell]);
    const changed = [];
    cells.forEach((el, cell) => {
      const piece = state.pieces[cell];
      const one = seen[cell];
      const far = steamed.far[cell];
      const on = far >= 0;
      const mask = maskAt(state, cell);
      const pressure = pressureAt(state, far);
      const leaks = steamed.leaks.filter((leak) => leak.cell === cell).map(({ side }) => side);

      if (one.turns !== state.turns[cell]) { one.from = one.turns; one.turns = state.turns[cell]; one.turnedAt = now; }
      one.open = !piece.valve || steamed.open.includes(piece.valve);
      one.good = piece.kind === 'gauge' && on && pressure >= piece.need;
      one.aim = Math.max(-70, Math.min(70, (pressure - (piece.need || 0)) * 18 + 14));
      one.spins = !!piece.wheel && on;
      // Steam comes in from the neighbour that's one step nearer to the boiler.
      const entry = far > 0 ? SIDES.find((side) => { const next = beside(state, cell, side); return mask & side && next >= 0 && steamed.far[next] === far - 1 && maskAt(state, next) & opposite(side) && (!state.pieces[next].valve || steamed.open.includes(state.pieces[next].valve)); }) : 0;
      const key = on ? [entry, mask, one.open].join() : '';
      if (key !== one.key) {
        one.key = key;
        one.paths = on ? ways(entry, SIDES.filter((side) => mask & side && side !== entry), !one.open || piece.kind === 'gauge') : [];
        if (on) changed.push([one, far]);
      }
      one.leaks = leaks;

      el.classList.toggle('hinted', !!hinted?.includes(cell));
      const name = t.cell[piece.kind === 'pipe' ? (piece.valve ? 'valve' : piece.wheel ? 'wheel' : 'pipe') : piece.kind];
      el.setAttribute('aria-label', [name, t.open(t.sides.filter((_, i) => mask & SIDES[i]).join(', ')), piece.kind === 'gauge' && t.needs(piece.need, pressure), on && t.steam, leaks.length && t.leaks].filter(Boolean).join(', '));
      if (piece.kind === 'boiler') el.setAttribute('aria-disabled', 'true');
    });
    // New steam sets off once the piece has turned, and spreads from there.
    const nearest = Math.min(...changed.map(([, far]) => far));
    changed.forEach(([one, far]) => { one.starts = now + (turnedNow ? TURN_MS : 0) + (far - nearest) * SPREAD_MS; });
    redraw();
  }
  update(first);

  return {
    update,
    spot: (move) => cells[move.cell],
    finish() { wonAt = performance.now(); redraw(); return 1500; },
    destroy() { cancelAnimationFrame(frame); size = 0; stop(); },
  };
}

// The Four in a Row stand: seven columns, each one button.

import { h } from '../../shell/dom.js';
import { createTimers } from '../../shell/motion.js';
import { createVersus } from '../../shell/versus.js';
import { T } from '../../text.js';
import { COLS, ROWS, landing } from './rules.js';

const HOLD_MS = 180; // a finger that stays this long wants to see the column

export function mount(root, ctx) {
  const t = T.g.four;
  const { onMove } = ctx;
  let state = ctx.state;
  let aim = null; // the column under the finger or the mouse
  let press = null;
  let start = null; // where the finger came down
  const timers = createTimers();
  const cells = Array.from({ length: COLS * ROWS }, () => h('span', { class: 'hole' }));
  const columns = Array.from({ length: COLS }, (_, col) => h('button', { type: 'button', class: 'column', tabindex: col === 3 ? 0 : -1 }, Array.from({ length: ROWS }, (__, row) => cells[row * COLS + col])));
  const board = h('div', { class: 'board four', style: `--cols:${COLS};--rows:${ROWS}` }, columns, h('div', { class: 'front' }));
  const versus = createVersus(root, board, ctx);

  const mine = () => state.phase === 'play' && state.turn === 'you';
  function show() {
    columns.forEach((el, col) => el.classList.toggle('aim', col === aim && mine()));
    const spot = aim === null || !mine() ? -1 : landing(state.board, aim);
    cells.forEach((el, i) => el.classList.toggle('ghost', i === spot));
  }
  const colAt = (e) => { const col = columns.indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.column')); return col < 0 ? null : col; };
  board.addEventListener('pointerdown', (e) => { if (e.button || press) return; press = e.pointerId;
    start = [e.clientX, e.clientY];
    if (e.pointerType === 'mouse') { aim = colAt(e); show(); } else { const col = colAt(e); timers.after(HOLD_MS, () => { aim = col; show(); }); }
  });
  board.addEventListener('pointermove', (e) => { if (press === null ? e.pointerType === 'mouse' : press === e.pointerId) {
    if (press !== null && e.pointerType !== 'mouse' && aim === null && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 9) return; // still only a tap
    timers.clear();
    aim = colAt(e);
    show();
  } });
  board.addEventListener('pointerup', (e) => {
    if (press !== e.pointerId) return;
    press = null;
    timers.clear();
    const col = colAt(e);
    if (e.pointerType !== 'mouse') aim = null;
    if (col !== null) onMove({ type: 'drop', col, who: 'you' });
    show();
  });
  board.addEventListener('pointercancel', () => { press = null; timers.clear(); aim = null; show(); });
  board.addEventListener('pointerleave', () => { if (press === null) { aim = null; show(); } });
  board.addEventListener('keydown', (e) => {
    const col = columns.indexOf(document.activeElement);
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (col < 0) return;
    if (by) {
      const to = Math.max(0, Math.min(COLS - 1, col + by));
      columns.forEach((el, i) => { el.tabIndex = i === to ? 0 : -1; });
      columns[to].focus();
      aim = to;
    } else if (e.key === 'Enter' || e.key === ' ') { onMove({ type: 'drop', col, who: 'you' }); } else return;
    e.preventDefault();
    show();
  });

  function update(next) {
    state = next;
    versus.update(next);
    cells.forEach((el, i) => {
      const who = next.board[i] || '';
      if (el.dataset.who !== who) {
        el.dataset.who = who;
        el.replaceChildren(...(who ? [h('i', { class: `disc ${who}${next.last === i ? ' falling' : ''}`, style: `--from:${Math.floor(i / COLS) + 1}` })] : []));
      }
      el.classList.toggle('last', next.last === i && who === 'him' && !next.winner);
      el.classList.toggle('line', !!next.line?.includes(i));
    });
    columns.forEach((el, col) => { const free = next.board.filter((who, i) => i % COLS === col && !who).length; el.setAttribute('aria-label', free ? t.column(col + 1, free) : `${t.column(col + 1, 0)}, ${t.full}`); });
    show();
  }
  update(state);

  return {
    update,
    spot: (move) => cells[landing(state.board, move.col)] || columns[move.col],
    finish: (result) => { board.classList.toggle('over', !!state.line); return versus.end(state, result.outcome); },
    destroy() { timers.clear(); versus.destroy(); },
  };
}

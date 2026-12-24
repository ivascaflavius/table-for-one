// The tray of saucers. On a wide screen it's laid on its side, so the
// saucers stay as large as they can be.

import { draw, h, watchSize } from '../../shell/dom.js';
import { icon } from '../../shell/icons.js';
import { createTimers } from '../../shell/motion.js';
import { T } from '../../text.js';
import { numberAt } from './reason.js';

const HOLD_MS = 330;
const DOME = '<svg class="dome" viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="31" rx="17" ry="5" fill="#e9dfca" stroke="#3a281f" stroke-width="1.300"/><path d="M5.500 30C5.500 16 12 10.500 20 10.500S34.500 16 34.500 30c-6 3.500-23 3.500-29 0z" fill="var(--dome)" stroke="#3a281f" stroke-width="1.500"/><path d="M10 25c.8-5 3-8 6.500-9.500" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="8" r="2.800" fill="#d8b04f" stroke="#3a281f" stroke-width="1.300"/></svg>';
const CUP = '<svg class="full" viewBox="0 0 40 40" aria-hidden="true" stroke="#3a281f" stroke-width="1.600" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="19" cy="33" rx="15" ry="3.500" fill="#fffaf0"/><path d="M8 16h22v7c0 5-4 8-8 8h-6c-4 0-8-3-8-8z" fill="#fffaf0"/><ellipse cx="19" cy="16" rx="11" ry="3" fill="#6b4128"/><path d="M30 18c7-1 6 8-1 8" fill="none"/><path d="M15 11c-2-3 2-4 0-7M22 11c-2-3 2-4 0-7" fill="none" stroke="#a88b6d"/></svg>';
const SPLASH = '<svg class="splash" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5c5-1 5 5 9 5s7 4 5 8 3 6 0 10-7 1-10 5-8 2-10-1-8 0-9-5 2-6 1-11 5-6 8-6 3-4 6-5z" fill="#6b4128"/><circle cx="36" cy="33" r="2" fill="#6b4128"/><circle cx="5" cy="8" r="1.800" fill="#6b4128"/><path d="M13 20l5-5 4 4 5-2-1 7-6 3-6-1z" fill="#fffaf0" stroke="#3a281f"/></svg>';

export function mount(root, { onMove, tell, state: first }) {
  const t = T.g.spill;
  const { cols, rows } = first;
  const timers = createTimers();
  const board = h('div', { class: 'board felt spill' });
  const ring = h('div', { class: 'ring', hidden: true });
  let state = first;
  let turned = false;
  let marking = false;
  let press = null; // { cell, id, done }
  let place = 0; // the cell Tab stops at

  const cells = Array.from({ length: cols * rows }, (_, cell) => h('button', { type: 'button', class: 'cell', 'data-cell': cell, tabindex: -1 }));
  root.append(board, ring);

  const act = (cell, mark) => {
    const lifted = state.lifted.includes(cell);
    const spills = state.spilled.length;
    if (lifted) onMove({ type: 'around', cell });
    else onMove({ type: mark ? 'mark' : 'lift', cell });
    if (state.spilled.length > spills) tell(t.oops);
  };

  function letGo() { timers.clear(); press = null; ring.hidden = true; }
  board.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.cell');
    if (!el || press) return;
    const cell = Number(el.dataset.cell);
    if (e.button === 2) { act(cell, true); return; }
    if (e.button) return;
    press = { cell, id: e.pointerId };
    if (e.pointerType !== 'mouse' && !state.lifted.includes(cell)) {
      // A finger hides what's under it, so show which one it is.
      const [box, whole] = [el.getBoundingClientRect(), root.getBoundingClientRect()];
      ring.style.cssText = `left:${box.left - whole.left + box.width / 2}px;top:${box.top - whole.top + box.height / 2}px;--s:${box.width}px`;
      ring.hidden = false;
    }
    timers.after(HOLD_MS, () => { if (!press) return; letGo(); navigator.vibrate?.(15); act(cell, !marking); });
  });
  board.addEventListener('pointermove', (e) => {
    if (press && e.pointerId === press.id && document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.cell') !== cells[press.cell]) letGo();
  });
  board.addEventListener('pointerup', (e) => { if (press && e.pointerId === press.id) { const { cell } = press; letGo(); act(cell, marking); } });
  board.addEventListener('pointercancel', letGo);
  board.addEventListener('keydown', (e) => {
    const cell = cells.indexOf(document.activeElement);
    if (cell < 0) return;
    const [x, y] = [cell % cols, Math.floor(cell / cols)];
    let [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] || [0, 0];
    if (turned) [dx, dy] = [dy, dx];
    if (dx || dy) { if (x + dx >= 0 && x + dx < cols && y + dy >= 0 && y + dy < rows) { place = cell + dy * cols + dx; stops(); cells[place].focus(); } } else if (e.key === 'Enter' || e.key === ' ') act(cell, marking);
    else if (e.key.toLowerCase() === 'm') act(cell, true);
    else return;
    e.preventDefault();
  });
  const stops = () => cells.forEach((el, i) => { el.tabIndex = i === place ? 0 : -1; });

  const toggle = h('button', { type: 'button', class: 'btn tool', onclick: () => { marking = !marking; label(); } });
  const label = () => { toggle.replaceChildren(icon(marking ? 'mark' : 'lift'), marking ? t.mark : t.lift); toggle.setAttribute('aria-pressed', String(marking)); };
  label();

  function lay() {
    const order = turned ? Array.from({ length: cols * rows }, (_, i) => Math.floor(i / rows) + (i % rows) * cols) : cells.map((_, i) => i);
    board.replaceChildren(...order.map((i) => cells[i]));
    board.style.setProperty('--cols', turned ? rows : cols);
    board.style.setProperty('--rows', turned ? cols : rows);
  }
  lay();
  stops();
  const stop = watchSize(root, (width, height) => { if (turned !== width > height) { turned = !turned; lay(); } });

  function update(next, { hint = null } = {}) {
    state = next;
    cells.forEach((el, cell) => {
      const what = next.spilled.includes(cell) ? 'spilled' : next.lifted.includes(cell) ? 'lifted' : next.marks.includes(cell) ? 'marked' : 'covered';
      const number = what === 'lifted' ? numberAt(next, cell) : 0;
      if (el.dataset.what !== what) {
        el.dataset.what = what;
        el.className = `cell ${what}${number ? ` n${number}` : ''}`;
        el.replaceChildren(...{ covered: () => [draw(DOME)], marked: () => [draw(DOME), h('span', { class: 'flag' }, icon('mark'))], lifted: () => (number ? [`${number}`] : []), spilled: () => [draw(SPLASH)] }[what]());
      }
      el.classList.toggle('hinted', !!hint?.cells.includes(cell));
      el.classList.toggle('because', !!hint?.because.includes(cell));
      const [x, y] = turned ? [Math.floor(cell / cols), cell % cols] : [cell % cols, Math.floor(cell / cols)];
      el.setAttribute('aria-label', t.cell(y + 1, x + 1, { covered: t.covered, marked: t.marked, spilled: t.spilled, lifted: number ? t.around(number) : t.empty }[what]));
    });
  }
  update(first);

  return {
    update,
    tools: [toggle],
    spot: (move) => cells[move.cell],
    finish() {
      state.full.forEach((cell) => { if (!state.spilled.includes(cell)) { cells[cell].replaceChildren(draw(CUP)); cells[cell].classList.add('shown'); } });
      return 1300;
    },
    destroy() { timers.clear(); stop(); },
  };
}

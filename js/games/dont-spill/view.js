// The tray of saucers. On a wide screen it's laid on its side, so the
// saucers stay as large as they can be.

import { h, watchSize } from '../../shell/dom.js';
import { icon } from '../../shell/icons.js';
import { createTimers } from '../../shell/motion.js';
import { T } from '../../text.js';
import { around, numberAt } from './reason.js';

const HOLD_MS = 330;
// Where each thing stands in images/saucers.webp.
const sprite = (n) => h('i', { class: 'saucer', style: `background-position:${(n * 100) / 3}% 0` });

export function mount(root, { onMove, tell, state: first }) {
  const t = T.g.spill;
  const { cols, rows } = first;
  const timers = createTimers();
  const board = h('div', { class: 'board spill' });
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
        el.replaceChildren(...{ covered: () => [sprite(0)], marked: () => [sprite(1), h('span', { class: 'flag' }, icon('mark'))], lifted: () => [sprite(2), h('b', {}, number || '')], spilled: () => [sprite(3)] }[what]());
      }
      const over = number > 0 && around(next, cell).filter((c) => next.marks.includes(c) || next.spilled.includes(c)).length > number;
      el.classList.toggle('over', over);
      el.classList.toggle('hinted', !!hint?.cells.includes(cell));
      el.classList.toggle('because', !!hint?.because.includes(cell));
      const [x, y] = turned ? [Math.floor(cell / cols), cell % cols] : [cell % cols, Math.floor(cell / cols)];
      el.setAttribute('aria-label', t.cell(y + 1, x + 1, { covered: t.covered, marked: t.marked, spilled: t.spilled, lifted: number ? [t.around(number), over && t.over].filter(Boolean).join(', ') : t.empty }[what]));
    });
  }
  update(first);

  return {
    update,
    tools: [toggle],
    spot: (move) => cells[move.cell],
    finish() {
      state.full.forEach((cell) => { if (!state.spilled.includes(cell)) { cells[cell].replaceChildren(h('img', { class: 'full', src: 'images/cup.webp', alt: '' })); cells[cell].classList.add('shown'); } });
      return 1300;
    },
    destroy() { timers.clear(); stop(); },
  };
}

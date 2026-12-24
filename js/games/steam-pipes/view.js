// The coffee machine's pipes. Each square is a button with a drawing in it.

import { arrowKeys, draw, h } from '../../shell/dom.js';
import { T } from '../../text.js';
import { SIDES, flow, maskAt, pressureAt } from './rules.js';

const ENDS = { 1: [50, -1], 2: [101, 50], 4: [50, 101], 8: [-1, 50] };
const FLANGE = { 1: 'M27 0h46v9H27z', 2: 'M91 27h9v46h-9z', 4: 'M27 91h46v9H27z', 8: 'M0 27h9v46H0z' };
const sidesOf = (mask) => SIDES.filter((side) => mask & side);

function pipe(mask) {
  const sides = sidesOf(mask);
  // Two sides make one smooth line; more meet in the middle.
  const at = (side) => ENDS[side].join(' ');
  const line = sides.length === 2 && mask !== 5 && mask !== 10 ? `M${at(sides[0])}Q50 50 ${at(sides[1])}` : sides.map((side) => `M50 50L${at(side)}`).join('');
  return `<svg viewBox="0 0 100 100" fill="none" stroke-linejoin="round">
    <path d="${line}" stroke="#43240f" stroke-width="40"/>
    <path d="${line}" stroke="var(--copper)" stroke-width="32"/>
    <path d="${line}" stroke="var(--copper-light)" stroke-width="16"/>
    <path class="steam" d="${line}" stroke="#fffdf6" stroke-width="13" stroke-linecap="round" stroke-dasharray="16 11"/>
    ${sides.map((side) => `<path d="${FLANGE[side]}" fill="var(--copper)" stroke="#43240f" stroke-width="4"/>`).join('')}</svg>`;
}

const MARKS = { a: '<circle cx="50" cy="50" r="8" fill="#fffaf0"/>', b: '<path d="M50 40l10 18H40z" fill="#fffaf0"/>' };
const boiler = (n) => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#8f3126" stroke="#3a1710" stroke-width="4"/><circle cx="50" cy="50" r="28" fill="#fffaf0" stroke="#d8b04f" stroke-width="5"/><text x="50" y="62" class="dial">${n}</text></svg>`;
const gauge = (need) => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="35" fill="#fffaf0" stroke="#3a281f" stroke-width="3"/><circle class="ring" cx="50" cy="50" r="31" fill="none" stroke="#d8b04f" stroke-width="6"/><path d="M27 58a24 24 0 0 1 46 0" fill="none" stroke="#c9bba4" stroke-width="5"/><g class="needle"><path d="M50 54V31" stroke="#a8382c" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="54" r="5" fill="#3a281f"/></g><text x="50" y="78" class="dial small">${need}</text></svg>`;
const valve = (mark) => `<svg viewBox="0 0 100 100"><rect x="26" y="26" width="48" height="48" rx="10" fill="#a8382c" stroke="#3a1710" stroke-width="4"/><g class="gate"><path d="M34 50h32" stroke="#fffaf0" stroke-width="0"/></g><circle cx="50" cy="50" r="15" fill="#3a1710"/>${MARKS[mark]}</svg>`;
const wheel = (mark) => `<svg viewBox="0 0 100 100"><g fill="none" stroke="#3a1710" stroke-width="13"><circle cx="50" cy="50" r="27"/><path d="M50 23v54M23 50h54"/></g><g fill="none" stroke="#d8b04f" stroke-width="7"><circle cx="50" cy="50" r="27"/><path d="M50 23v54M23 50h54"/></g><circle cx="50" cy="50" r="14" fill="#3a1710"/>${MARKS[mark]}</svg>`;

export function mount(root, { onMove, state: first }) {
  const t = T.g.pipes;
  const board = h('div', { class: 'board felt pipes' });
  board.style.setProperty('--cols', first.cols);
  board.style.setProperty('--rows', first.pieces.length / first.cols);
  const cells = first.pieces.map((piece, cell) => {
    const top = piece.kind === 'boiler' ? boiler(first.pressure) : piece.kind === 'gauge' ? gauge(piece.need) : piece.valve ? valve(piece.valve) : piece.wheel ? wheel(piece.wheel) : '';
    return h('button', { type: 'button', class: `cell ${piece.kind}${piece.valve ? ' valve' : ''}${piece.wheel ? ' wheel' : ''}`, onclick: () => onMove({ type: 'turn', cell }) },
      h('span', { class: 'pipe' }, draw(pipe(piece.mask))), top && h('span', { class: 'top' }, draw(top)), h('span', { class: 'puffs' }));
  });
  board.append(...cells);
  root.append(board);
  arrowKeys(board, cells, first.cols);

  function update(state, { hinted = null } = {}) {
    const steam = flow(state);
    cells.forEach((el, cell) => {
      const piece = state.pieces[cell];
      const far = steam.far[cell];
      const on = far >= 0;
      const open = !piece.valve || steam.open.includes(piece.valve);
      const pressure = pressureAt(state, far);
      const good = piece.kind === 'gauge' && on && pressure >= piece.need;
      const leaks = steam.leaks.filter((leak) => leak.cell === cell);
      el.style.setProperty('--turn', `${state.turns[cell] * 90}deg`);
      el.style.setProperty('--far', Math.max(0, far));
      el.classList.toggle('on', on && open);
      el.classList.toggle('good', good);
      el.classList.toggle('open', !!piece.valve && open);
      el.classList.toggle('spin', !!piece.wheel && on);
      el.classList.toggle('hinted', !!hinted?.includes(cell));
      if (piece.kind === 'gauge') el.style.setProperty('--needle', `${on ? Math.max(-70, Math.min(70, (pressure - piece.need) * 18 + 14)) : -80}deg`);
      const puffs = el.lastChild;
      const key = leaks.map(({ side }) => side).join();
      if (puffs.dataset.key !== key) {
        puffs.dataset.key = key;
        puffs.replaceChildren(...leaks.map(({ side }) => h('i', { class: `puff s${side}` })));
      }
      const mask = maskAt(state, cell);
      const name = t.cell[piece.kind === 'pipe' ? (piece.valve ? 'valve' : piece.wheel ? 'wheel' : 'pipe') : piece.kind];
      el.setAttribute('aria-label', [name, t.open(t.sides.filter((_, i) => mask & SIDES[i]).join(', ')), piece.kind === 'gauge' && t.needs(piece.need, pressure), on && t.steam, leaks.length && t.leaks].filter(Boolean).join(', '));
      if (piece.kind === 'boiler') el.setAttribute('aria-disabled', 'true');
    });
  }
  update(first);

  return {
    update,
    spot: (move) => cells[move.cell],
    finish() { board.classList.add('won'); return 1500; },
    destroy() {},
  };
}

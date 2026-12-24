// The coffee machine's pipes. Each square is a button with a drawing in it.

import { arrowKeys, draw, h } from '../../shell/dom.js';
import { T } from '../../text.js';
import { SIDES, flow, maskAt, pressureAt, turned } from './rules.js';

const ENDS = { 1: [50, -1], 2: [101, 50], 4: [50, 101], 8: [-1, 50] };
const sidesOf = (mask) => SIDES.filter((side) => mask & side);
// Where each shape stands in images/pipes.webp, and which way it opens there.
const SHAPES = [[4, 0], [5, 1], [3, 2], [7, 3], [15, 4]];

/** A picture of the piece, turned to fit, with the steam that can run through it. */
function pipe(mask) {
  const [, place, quarters] = SHAPES.flatMap(([shape, n]) => [0, 1, 2, 3].map((q) => [turned(shape, q), n, q])).find(([shape]) => shape === mask);
  const at = (side) => ENDS[side].join(' ');
  const sides = sidesOf(mask);
  // Two sides make one smooth line; more meet in the middle.
  const line = sides.length === 2 && mask !== 5 && mask !== 10 ? `M${at(sides[0])}Q50 50 ${at(sides[1])}` : sides.map((side) => `M50 50L${at(side)}`).join('');
  return [
    h('i', { class: 'copper', style: `background-position:${place * 25}% 0;transform:rotate(${quarters * 90}deg)` }),
    draw(`<svg class="steam" viewBox="0 0 100 100" fill="none" stroke-linecap="round"><path d="${line}" class="glow"/><path d="${line}" class="puff-line"/></svg>`),
  ];
}

const MARKS = { a: '<circle cx="50" cy="50" r="8" fill="#fffaf0"/>', b: '<path d="M50 40l10 18H40z" fill="#fffaf0"/>' };
const fitting = (n, more = '') => [h('i', { class: 'fitting', style: `background-position:${n * 25}% 0` }), draw(`<svg viewBox="0 0 100 100">${more}</svg>`)];
const boiler = (n) => fitting(0, `<text x="50" y="62" class="dial">${n}</text>`);
const gauge = (need) => fitting(1, `<circle class="ring" cx="50" cy="50" r="38.500" fill="none"/><g class="needle"><path d="M50 57V27" stroke="#8f1d12" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="53" r="6" fill="#3a281f"/></g><text x="50" y="80" class="dial small">${need}</text>`);
const valve = (mark) => [h('i', { class: 'fitting open-valve', style: 'background-position:75% 0' }), ...fitting(2, MARKS[mark])];
const wheel = (mark) => fitting(4, MARKS[mark]);

export function mount(root, { onMove, state: first }) {
  const t = T.g.pipes;
  const board = h('div', { class: 'board pipes' });
  board.style.setProperty('--cols', first.cols);
  board.style.setProperty('--rows', first.pieces.length / first.cols);
  const cells = first.pieces.map((piece, cell) => {
    const top = piece.kind === 'boiler' ? boiler(first.pressure) : piece.kind === 'gauge' ? gauge(piece.need) : piece.valve ? valve(piece.valve) : piece.wheel ? wheel(piece.wheel) : '';
    return h('button', { type: 'button', class: `cell ${piece.kind}${piece.valve ? ' valve' : ''}${piece.wheel ? ' wheel' : ''}`, onclick: () => onMove({ type: 'turn', cell }) },
      h('span', { class: 'pipe' }, pipe(piece.mask)), top && h('span', { class: 'top' }, top), h('span', { class: 'puffs' }));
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

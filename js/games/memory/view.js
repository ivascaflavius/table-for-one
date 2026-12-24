// The Memory table: cards that turn over.

import { arrowKeys, h, watchSize } from '../../shell/dom.js';
import { createTimers } from '../../shell/motion.js';
import { T } from '../../text.js';
import { MOTIFS } from './rules.js';

const LOOK_MS = 1000;
const SHAPES = { 4: [2, 2], 16: [4, 4], 20: [4, 5], 30: [5, 6] };

export function mount(root, { onMove, state: first }) {
  const t = T.g.memory;
  const timers = createTimers();
  const board = h('div', { class: 'board memory' });
  let state = first;
  let up = new Set(first.open);
  let cols = 4;

  const cards = first.cards.map((name, i) => {
    const el = h('button', { type: 'button', class: 'card', onclick: () => onMove({ type: 'flip', card: i }) },
      h('span', { class: 'turner' }, h('span', { class: 'back' }), h('span', { class: 'face' }, h('i', { style: `background-position:${(MOTIFS.indexOf(name) % 5) * 25}% ${Math.floor(MOTIFS.indexOf(name) / 5) * 50}%` }))));
    return el;
  });
  board.append(...cards);
  root.append(board);
  arrowKeys(board, cards, () => cols);

  const stop = watchSize(root, (width, height) => {
    const [short, long] = SHAPES[state.cards.length];
    cols = width > height ? long : short;
    board.style.setProperty('--cols', cols);
    board.style.setProperty('--rows', cols === long ? short : long);
  });

  function paint() {
    cards.forEach((el, i) => {
      const found = state.found.includes(i);
      const open = found || up.has(i);
      el.classList.toggle('open', open);
      el.classList.toggle('found', found);
      el.setAttribute('aria-label', `${t.card(i + 1)}, ${open ? t.motifs[state.cards[i]] : t.hidden}`);
    });
  }

  function update(next) {
    timers.clear();
    state = next;
    up = new Set(state.open);
    paint();
    // Two that don't match turn back by themselves, or as soon as the next card is tapped.
    if (state.open.length === 2) timers.after(LOOK_MS, () => { up = new Set(); paint(); });
  }
  update(first);

  return {
    update,
    spot: (move) => cards[move.card],
    finish() {
      cards.forEach((el, i) => { el.style.setProperty('--i', (i % cols) + Math.floor(i / cols)); });
      board.classList.add('won');
      return 1100;
    },
    destroy() { timers.clear(); stop(); },
  };
}

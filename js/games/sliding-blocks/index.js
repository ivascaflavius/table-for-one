import { T } from '../../text.js';
import { button, h } from '../../shell/dom.js';
import { icon } from '../../shell/icons.js';
import { getBook } from '../../shell/profile.js';
import { randomFrom } from '../../shell/rng.js';
import { DRAWERS } from './drawers.js';
import { demo } from './demo.js';
import { create, hint, isValidSeed, reduce, result } from './rules.js';
import { mount } from './view.js';

const t = T.g.blocks;

/** The next drawer that hasn't been solved, or any one once they all have. */
export function nextSeed({ level, book, last = null, random = Math.random }) {
  const done = book.drawers[level] || [];
  const open = DRAWERS[level].map((_, i) => i).filter((i) => !done.includes(i) && i !== last);
  return String(open.length ? open[0] : Math.floor(random() * DRAWERS[level].length));
}

export default {
  id: 'blocks',
  makerVersion: 1,
  images: ['walnut', 'walnut-down', 'oak', 'oak-down', 'mahogany', 'mahogany-down', 'felt', 'key'],
  demo,
  create,
  reduce,
  result,
  hint,
  isValidSeed,
  nextSeed,
  dailySeed: (day, level) => String(Math.floor(randomFrom(`drawer ${day}`)() * DRAWERS[level].length)),
  hintText: () => t.hint,
  canUndo: true,
  status: (s) => t.status(s.moves, s.fewest),
  done: (s) => t.done(s.moves, s.fewest),
  title: T.result.freed,
  soundFor: () => 'slide',
  mount,

  /** The list of drawers on the game's page. */
  extras: (app, level) => button(t.choose, () => app.open('list', {
    title: t.choose,
    items: () => h('div', { class: 'drawers' }, DRAWERS[level].map(([fewest], i) => {
      const done = (getBook().drawers[level] || []).includes(i);
      return h('button', { type: 'button', class: `drawer${done ? ' done' : ''}`, 'aria-label': [t.drawer(i + 1), T.best.blocks && t.status(0, fewest).split(' · ')[1], done && t.solved].filter(Boolean).join(', '), onclick: () => { app.close(); app.startRound('blocks', { level, seed: String(i) }); } },
        h('b', {}, i + 1), done ? icon('tick') : h('small', {}, fewest));
    })),
  }), 'quiet'),
};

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
  images: ['frame-walnut', 'blocks', 'blocks-down', 'felt', 'key', 'handle'],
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

  /** On the game's page: the drawers that are solved, to play again. New rounds bring the next one by themselves. */
  extras: (app, level) => {
    const solved = [...(getBook().drawers[level] || [])].sort((a, b) => a - b);
    return solved.length > 0 && button([icon('tick'), t.solvedOnes(solved.length, DRAWERS[level].length)], () => app.open('list', {
      title: t.again,
      items: () => h('div', { class: 'drawers' }, solved.map((i) => h('button', { type: 'button', class: 'drawer', 'aria-label': `${t.drawer(i + 1)}, ${t.fewest(DRAWERS[level][i][0])}`, onclick: () => { app.close(); app.startRound('blocks', { level, seed: String(i) }); } },
        h('b', {}, i + 1), h('small', {}, DRAWERS[level][i][0])))),
    }), 'quiet');
  },
};

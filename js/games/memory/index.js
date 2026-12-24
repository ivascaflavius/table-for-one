import { T } from '../../text.js';
import { demo } from './demo.js';
import { create, reduce, result } from './rules.js';
import { mount } from './view.js';

const t = T.g.memory;
export default {
  id: 'memory',
  makerVersion: 1,
  images: ['cards', 'card-back', 'felt', 'frame-leather'],
  demo,
  create,
  reduce,
  result,
  canUndo: false,
  status: (s) => t.status(s.turns, s.great),
  done: (s) => t.done(s.turns),
  title: T.result.pairs,
  soundFor: (before, after) => (after.found.length > before.found.length ? 'pair' : 'card'),
  sayFor: (before, after, move) => t.motifs[after.cards[move.card]],
  mount,
};

import { T } from '../../text.js';
import { demo } from './demo.js';
import { create, hint, left, reduce, result } from './rules.js';
import { mount } from './view.js';

const t = T.g.spill;
export default {
  id: 'spill',
  makerVersion: 1,
  images: ['saucers', 'linen', 'frame-silver', 'cup'],
  demo,
  create,
  reduce,
  result,
  hint,
  hintText: ({ reason }) => t.hints[reason],
  canUndo: false,
  status: (s) => t.status(left(s)),
  done: (s) => t.done(s.spilled.length),
  shared: (n) => t.done(n),
  title: T.result.done,
  soundFor: (before, after, move) => (after.spilled.length > before.spilled.length ? 'spill' : move.type === 'mark' ? 'mark' : 'lift'),
  mount,
};

import { T } from '../../text.js';
import { demo } from './demo.js';
import { create, goalsReached, reduce, result, total } from './rules.js';
import { mount } from './view.js';

const t = T.g.change;
export default {
  id: 'change',
  makerVersion: 1,
  images: ['coins', 'jar', 'leather', 'frame-mahogany'],
  demo,
  create,
  reduce,
  result,
  canUndo: false, // it has its own, for a tip
  status: (s) => (goalsReached(s) === 3 ? t.goalsDone(total(s)) : t.status(total(s), s.goals[goalsReached(s)])),
  done: (s) => t.done(total(s), s.top),
  shared: (n) => `${n}`,
  title: T.result.counted,
  soundFor: (before, after, move) => (move.type !== 'swipe' ? 'mark' : after.tips > before.tips ? 'tip' : after.gone.length ? 'join' : 'coins'),
  sayFor: (before, after) => (after.top > before.top ? `${after.top}` : ''),
  mount,
};

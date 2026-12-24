import { T } from '../../text.js';
import { randomFrom } from '../../shell/rng.js';
import { getSettings } from '../../shell/settings.js';
import { REVEAL_MS } from '../../shell/throw-view.js';
import { rematchOptions, startOptions } from '../../shell/versus.js';
import { chooseColumn } from './ai.js';
import { demo } from './demo.js';
import { create, reduce, result, undoTo } from './rules.js';
import { mount } from './view.js';

const t = T.g.four;
export default {
  id: 'four',
  makerVersion: 1,
  images: ['discs', 'frame-gilded', 'waiter-face', 'hands'],
  demo,
  create,
  reduce,
  result,
  undoTo,
  canUndo: true,
  nextOptions: () => startOptions(getSettings().throws),
  againOptions: (round, outcome, state) => rematchOptions(outcome, state),
  waiterReady: (s) => s.phase === 'play' && s.turn === 'him',
  waiterPause: (s) => (s.board.some(Boolean) ? 0 : s.throw ? REVEAL_MS : 400) + 650 + Math.random() * 500,
  waiterMove: (s, round) => ({ type: 'drop', who: 'him', col: chooseColumn(s, randomFrom(`${round.seed} ${round.moves.length}`)) }),
  status: () => t.status,
  done: (s) => t.done(s.board.filter((who) => who === 'you').length),
  soundFor: (before, after, move) => (move.type === 'throw' ? 'tap' : 'drop'),
  sayFor: (before, after, move) => (move.who === 'him' ? t.dropped(move.col + 1) : ''),
  mount,
};

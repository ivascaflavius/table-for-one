import { T } from '../../text.js';
import { randomFrom } from '../../shell/rng.js';
import { getSettings } from '../../shell/settings.js';
import { REVEAL_MS } from '../../shell/throw-view.js';
import { rematchOptions, startOptions } from '../../shell/versus.js';
import { chooseCell } from './ai.js';
import { demo } from './demo.js';
import { create, reduce, result, undoTo } from './rules.js';
import { RECAP_MS, mount } from './view.js';

const t = T.g.noughts;
export default {
  id: 'noughts',
  makerVersion: 1,
  images: ['slate', 'chalk-grid', 'chalk', 'frame-mahogany', 'waiter-face', 'hands'],
  demo,
  create,
  reduce,
  result,
  undoTo,
  canUndo: true,
  nextOptions: () => startOptions(getSettings().throws),
  againOptions: (round, outcome, state) => rematchOptions(outcome, state),
  waiterReady: (s) => s.phase === 'play' && s.turn === 'him',
  waiterPause: (s) => (s.board.some(Boolean) ? 0 : s.round > 1 ? RECAP_MS : s.throw ? REVEAL_MS : 400) + 650 + Math.random() * 500,
  waiterMove: (s, round) => ({ type: 'place', who: 'him', cell: chooseCell(s, randomFrom(`${round.seed} ${round.moves.length}`)) }),
  status: (s) => t.status(s.wins.you, s.wins.him, s.round),
  done: (s) => (s.throw?.about === 'decide' ? `${t.done(s.wins.you, s.wins.him)}. ${t.byThrow}` : t.done(s.wins.you, s.wins.him)),
  soundFor: (before, after, move) => (move.type === 'throw' ? 'tap' : 'drop'),
  sayFor: (before, after, move) => (move.who === 'him' ? t.cell(Math.floor(move.cell / 3) + 1, (move.cell % 3) + 1, t.him) : ''),
  mount,
};

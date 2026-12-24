// versus.js
// What both games against the waiter share on screen: him above the board, and
// the throw on top of it.

import { h } from './dom.js';
import { REVEAL_MS, createThrowView } from './throw-view.js';
import { createWaiter } from './waiter.js';
import { T } from '../text.js';

/** showBoard() is called once a throw is over and the board may be looked at. */
export function createVersus(root, board, { onMove, sound, say, state, round }) {
  const waiter = createWaiter(round.seed);
  const face = createThrowView({ onPick: (choice) => { if (!face.busy) onMove({ type: 'throw', choice }); }, sound, say, board });
  root.append(h('div', { class: 'versus' }, waiter.el, h('div', { class: 'place' }, board, face.el)));
  let last = state;

  function turn(s) {
    waiter.thinks(s.phase === 'play' && s.turn === 'him', s.level);
    if (s.phase === 'play' && s.turn === 'you' && !s.board.some(Boolean)) waiter.tells(T.waiter.yourTurn);
  }
  waiter.says('hello');
  if (state.phase === 'throw') face.askFor(state.throw);
  else turn(state);

  return {
    waiter,
    update(next) {
      const threw = next.throw && next.throw.last && next.throw !== last.throw;
      last = next;
      waiter.straightens();
      if (threw && next.phase !== 'done') {
        face.reveal(next.throw, () => { if (last.phase === 'throw') face.askFor(last.throw); else { face.hide(); turn(last); } });
        return;
      }
      if (next.phase === 'throw') return; // the game says when, see ask()
      if (!face.busy) face.hide();
      turn(next);
    },
    ask: () => { if (last.phase === 'throw') face.askFor(last.throw); },
    /** The end. Returns how long to wait for what's shown. */
    end(s, outcome) {
      waiter.thinks(false, s.level);
      const bow = () => { waiter.says({ win: 'lost', loss: 'won', draw: 'drew' }[outcome]); if (outcome === 'win') waiter.bows(); };
      if (s.throw?.about === 'decide' && s.throw.winner) { face.reveal(s.throw, bow); return REVEAL_MS + 500; }
      bow();
      return 1700;
    },
    destroy() { face.destroy(); },
  };
}

export const startOptions = (throws) => (throws ? {} : { toss: true });
/** In a rematch the loser starts, and after a draw whoever didn't. */
export const rematchOptions = (result, state) => ({ starter: result.outcome === 'win' ? 'him' : result.outcome === 'loss' ? 'you' : state.starter === 'you' ? 'him' : 'you' });

// throw-view.js
// Rock Paper Scissors as a face-off: both fists shake three times and open
// together. A tap skips the shaking.

import { button, draw, h } from './dom.js';
import { createTimers } from './motion.js';
import { T } from '../text.js';
import { PICKS } from './throw.js';

const SHAKE_MS = 330;
export const REVEAL_MS = SHAKE_MS * 3 + 1500; // how long a face-off takes

const OPEN = {
  rock: '<path d="M18 30c0-9 5-13 11-12 3-4 9-4 11-1 4-2 9 0 9 5 5 0 8 4 7 10l-2 12c-1 7-6 11-14 11h-7c-9 0-15-6-15-14z"/><path d="M29 18v10M40 17v11M49 22v9M18 32c8-3 15-1 17 5" fill="none"/>',
  paper: '<path d="M20 58l-6-17c-1-4 4-6 6-2l3 5-4-25c0-5 6-5 7-1l4 18-1-23c0-5 7-5 7 0l2 22 3-19c1-5 7-4 7 1l-2 21 4-12c2-4 7-2 6 2l-4 21c-1 6-4 9-7 9z"/>',
  scissors: '<path d="M21 57l-5-14c-2-6 1-11 6-12l3-1-9-19c-2-5 4-7 7-3l11 18 2-21c1-5 8-5 8 0v25c6 1 8 5 8 10-1 9-4 13-9 17z"/><path d="M34 27l6 12M24 43c6-4 12-2 13 4" fill="none"/>',
};
const hand = (pick, who) => draw(`<svg class="hand ${who}" viewBox="0 0 68 68" aria-hidden="true" fill="${who === 'you' ? '#eec39c' : '#e3c57c'}" stroke="#2e211a" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round">${OPEN[pick]}</svg>`);

/**
 * onPick(choice) is asked for once per throw; the state decides what follows.
 * `board` is what it takes the place of while it's shown.
 */
export function createThrowView({ onPick, sound, say, board }) {
  const timers = createTimers();
  const title = h('h2');
  const words = h('p', { class: 'verdict', 'aria-live': 'off' });
  const hands = h('div', { class: 'hands' });
  const picks = h('div', { class: 'picks' }, PICKS.map((pick) => button([hand(pick, 'you'), T.rps.picks[pick]], () => onPick(pick), 'quiet')));
  const el = h('div', { class: 'throw', hidden: true }, title, hands, words, picks);
  let after = null; // what comes when the reveal is over

  function show(on) { el.hidden = !on; board.classList.toggle('away', on); }
  function askFor(t) {
    title.textContent = t.about === 'decide' ? T.rps.decide : T.rps.start;
    hands.replaceChildren(hand('rock', 'you'), hand('rock', 'him'));
    words.textContent = T.rps.pick;
    picks.hidden = false;
    show(true);
  }
  function reveal(t, done) {
    timers.clear();
    show(true);
    after = done;
    picks.hidden = true;
    hands.className = 'hands shaking';
    T.rps.count.forEach((word, i) => timers.after(SHAKE_MS * i, () => { words.textContent = word; sound('shake'); }));
    timers.after(SHAKE_MS * 3, () => open(t));
  }
  function open(t) {
    timers.clear();
    hands.className = 'hands';
    const { yours, his } = t.last;
    hands.replaceChildren(hand(yours, 'you'), hand(his, 'him'));
    if (t.winner) hands.classList.add(`won-${t.winner}`);
    const start = t.about === 'start';
    words.textContent = !t.winner ? T.rps.same : t.winner === 'you' ? (start ? T.rps.you : T.rps.youWin) : (start ? T.rps.him : T.rps.himWins);
    say(`${T.rps.against(T.rps.picks[yours], T.rps.picks[his])}. ${words.textContent}`);
    sound('snap');
    timers.after(1500, finish);
  }
  function finish() { timers.clear(); const act = after; after = null; act?.(); }
  el.addEventListener('click', (e) => { if (after && !e.target.closest('button')) finish(); });

  return {
    el, askFor, reveal,
    get busy() { return !!after; },
    hide() { show(false); },
    destroy() { timers.clear(); after = null; },
  };
}

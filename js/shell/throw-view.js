// throw-view.js
// Rock Paper Scissors as a face-off: both fists shake three times and open
// together. A tap skips the shaking.

import { button, h } from './dom.js';
import { createTimers } from './motion.js';
import { T } from '../text.js';
import { PICKS } from './throw.js';

const SHAKE_MS = 330;
export const REVEAL_MS = SHAKE_MS * 3 + 1500; // how long a face-off takes

// images/hands.webp has the three gestures across, his hand below yours.
const hand = (pick, who) => h('i', { class: `hand ${who}`, 'aria-hidden': 'true', style: `background-position:${PICKS.indexOf(pick) * 50}% ${who === 'you' ? 0 : 100}%` });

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

// demo.js
// How to play, shown with the game's own rules and view: a finger makes real
// moves on a small board, over and over. A game's demo is { create(), moves }.

import { calm, h } from './dom.js';
import { createTimers } from './motion.js';

const STEP_MS = 1150;
const REACH_MS = 520; // how long the finger takes to get there

export function createDemo(game) {
  const box = h('div', { class: 'table' });
  const finger = h('span', { class: 'finger' });
  const el = h('div', { class: `demo game-${game.id}`, 'aria-hidden': 'true', inert: true }, box, finger);
  const timers = createTimers();
  let view = null;

  function stop() { timers.clear(); view?.destroy(); view = null; }

  function begin() {
    if (view) stop();
    box.replaceChildren();
    box.className = 'table';
    let state = game.demo.create();
    const quiet = () => {};
    view = game.mount(box, { state, round: { seed: 'demo', moves: [] }, onMove: () => false, tell: quiet, say: quiet, sound: quiet, ask: quiet, image: game.demo.image?.() });
    view.update(state);
    const step = (n) => {
      if (!el.isConnected) { stop(); return; }
      const move = game.demo.moves[n];
      if (!move) { finger.classList.remove('there'); timers.after(1900, begin); return; }
      const spot = move.who === 'him' ? null : view.spot(move);
      finger.classList.toggle('there', !!spot && !calm());
      if (spot) {
        const at = spot.getBoundingClientRect ? spot.getBoundingClientRect() : spot;
        const whole = el.getBoundingClientRect();
        const [x, y] = [at.left - whole.left + at.width / 2, at.top - whole.top + at.height / 2];
        const [dx, dy] = { left: [-46, 0], right: [46, 0], up: [0, -46], down: [0, 46] }[move.dir] || [0, 0];
        finger.style.transform = `translate(${x - dx}px, ${y - dy}px)`;
        if (dx || dy) timers.after(REACH_MS - 120, () => { finger.style.transform = `translate(${x + dx}px, ${y + dy}px)`; });
      }
      timers.after(REACH_MS, () => {
        finger.classList.add('press');
        timers.after(160, () => finger.classList.remove('press'));
        state = game.reduce(state, move);
        view.update(state);
      });
      timers.after(STEP_MS + (calm() ? 700 : 0), () => step(n + 1));
    };
    timers.after(700, () => step(0));
  }
  // It has to be on the page first, or nothing has a size.
  requestAnimationFrame(begin);
  return el;
}

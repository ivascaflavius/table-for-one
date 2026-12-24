// waiter.js
// Your opponent: a polite clockwork gentleman. He says little, always in
// writing, and nothing he says is needed to play.

import { draw, h } from './dom.js';
import { T } from '../text.js';

const PORTRAIT = '<span class="portrait"><img src="images/waiter-face.webp" alt="" draggable="false"><svg class="cog" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l1.700 3.300 3.700-.8.500 3.700 3.600 1-1.600 3.300 1.600 3.300-3.600 1-.5 3.700-3.700-.8-1.700 3.300-1.700-3.300-3.700.8-.5-3.700-3.600-1L4.100 12 2.500 8.700l3.600-1 .5-3.700 3.700.8z" fill="#d9ac52" stroke="#4a2d04" stroke-width="1.300"/><circle cx="12" cy="12" r="3" fill="#4a2d04"/></svg></span>';

export function createWaiter(seed) {
  const words = h('p', { class: 'words' });
  const el = h('div', { class: 'waiter' }, draw(PORTRAIT), words);
  let count = [...seed].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  return {
    el,
    /** kind: hello, good, lost, won, drew. A different line each time. */
    says(kind) { words.textContent = T.waiter[kind][count++ % T.waiter[kind].length]; },
    tells(text) { words.textContent = text; },
    thinks(on, level) { el.classList.toggle('thinking', on); el.style.setProperty('--speed', `${[2.4, 1.6, 0.8][level]}s`); },
    bows() { el.classList.add('bowing'); },
    straightens() { el.classList.remove('bowing'); },
  };
}

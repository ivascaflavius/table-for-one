// waiter.js
// Your opponent: a polite clockwork gentleman. He says little, always in
// writing, and nothing he says is needed to play.

import { draw, h } from './dom.js';
import { T } from '../text.js';

const PORTRAIT = `<svg viewBox="0 0 80 80" aria-hidden="true" stroke="#2e211a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  <circle cx="40" cy="40" r="37" fill="#e6d9c0" stroke="#b48a3c" stroke-width="4"/>
  <g class="figure"><path d="M14 76c1-14 11-20 26-20s25 6 26 20z" fill="#2e211a"/><path d="M31 56l9 14 9-14-9-3z" fill="#fffaf0"/><path d="M33 60l7 4 7-4v9l-7-3-7 3z" fill="#a8382c"/><path d="M34 48h12v9l-6 4-6-4z" fill="#c79a4b"/>
  <path d="M23 30c0-15 34-15 34 0v12c0 9-8 14-17 14s-17-5-17-14z" fill="#e3c57c"/><path d="M22 28c-1-16 9-18 18-18s19 2 18 18c-6-7-11-9-18-9s-12 2-18 9z" fill="#4a3426"/>
  <g class="eyes"><circle cx="32.500" cy="34" r="5" fill="#fffaf0"/><circle cx="47.500" cy="34" r="5" fill="#fffaf0"/><circle class="pupil" cx="32.500" cy="34" r="2" fill="#2e211a"/><circle class="pupil" cx="47.500" cy="34" r="2" fill="#2e211a"/></g>
  <path d="M37.500 34h5M40 36v4" fill="none"/><path d="M40 43c-3-2-8-1-10 2 4 2 8 1 10-1 2 2 6 3 10 1-2-3-7-4-10-2z" fill="#4a3426"/><path d="M36 49.500h8" fill="none"/>
  <g class="cog"><path d="M57 38h7M60.500 34.500v7M58 35.500l5 5M63 35.500l-5 5" stroke="#8c6a26" stroke-width="3"/><circle cx="60.500" cy="38" r="2.500" fill="#e3c57c"/></g></g></svg>`;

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

// icons.js
// Small signs beside words, in the colour of the text, and an emblem for each game.

import { draw } from './dom.js';

const SIGNS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-4"/>',
  hint: '<path d="M9 18h6M10 21h4M8.5 14.5a6 6 0 1 1 7 0c-.8.6-1 1.500-1 2.500h-5c0-1-.2-1.900-1-2.500z"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  star: '<path d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3.100-5.600 3.100 1.200-6.200L3 9.500l6.300-.8z" fill="currentColor" stroke-width="1"/>',
  gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',
  book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13"/>',
  info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 7.600v.1" stroke-width="2.400"/>',
  day: '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
  tick: '<path d="M5 12.500l4.500 4.500L19 7.500" stroke-width="2.800"/>',
  share: '<path d="M12 15V4M8 7.500L12 4l4 3.500M6 11v8h12v-8"/>',
  mark: '<path d="M7 21V4M7 5c4-2 6 2 10 0v8c-4 2-6-2-10 0"/>',
  lift: '<path d="M4 17h16M6 17a6 6 0 0 1 12 0M12 8V3M9.500 5.500L12 3l2.500 2.500"/>',
  edges: '<rect x="4" y="4" width="16" height="16" rx="1.500" stroke-width="3"/>',
  ghost: '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z" stroke-dasharray="2.500 2.500"/><circle cx="12" cy="12" r="2.500"/>',
  look: '<rect x="3.500" y="5" width="17" height="14" rx="1.500"/><path d="M4 16l5-5 4 4 2.500-2.500L20 17"/><circle cx="15.500" cy="9" r="1.200"/>',
  turn: '<path d="M19 8a8 8 0 1 0 1 5"/><path d="M20 4v5h-5"/>',
  take: '<circle cx="12" cy="12" r="8"/><path d="M8.500 12h7" stroke-width="2.600"/>',
  swap: '<path d="M4 9h14l-3.500-3.500M20 15H6l3.500 3.500"/>',
  photo: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.200"/>',
  bin: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13"/>',
  mute: '<path d="M4 9.500h3.500L12 6v12l-4.500-3.500H4zM16 9.500l5 5M21 9.500l-5 5"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  menu: '<path d="M4 20h16M6 20V10l6-5 6 5v10M10 20v-5h4v5"/>',
  again: '<path d="M19 8a8 8 0 1 0 1 5"/><path d="M20 4v5h-5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke-width="2.600"/>',
  save: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>',
  load: '<path d="M12 16V5M7.500 9L12 4.500 16.500 9M5 20h14"/>',
  copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="1.500"/><path d="M15.500 8.500v-4h-11v11h4"/>',
  paste: '<path d="M8.500 5H6v15h12V5h-2.500"/><path d="M9 3.500h6v3.500H9zM9 12h6M9 15.500h4"/>',
  people: '<circle cx="8.500" cy="8" r="3.200"/><path d="M2.500 19c.4-4 2.600-6 6-6s5.600 2 6 6M15 5.200a3.200 3.200 0 0 1 0 5.700M17 13.400c2.600.6 4 2.500 4.400 5.600"/>',
  person: '<circle cx="12" cy="8" r="3.800"/><path d="M4.500 20c.5-4.600 3.200-7 7.500-7s7 2.400 7.500 7"/>',
  code: '<path d="M8.500 7L3.500 12l5 5M15.500 7l5 5-5 5"/>',
  dice: '<rect x="4.500" y="4.500" width="15" height="15" rx="3"/><path d="M9 9v.1M15 9v.1M12 12v.1M9 15v.1M15 15v.1" stroke-width="2.600"/>',
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>',
};
export const icon = (name) => draw(`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SIGNS[name]}</svg>`);

/** The picture that stands for a game. */
export const emblem = (game) => draw(`<img class="emblem" src="images/emblem-${game}.webp" alt="" width="64" height="64" draggable="false">`);

const BEAN = '<path d="M12 3c5 0 8 4 8 9s-3 9-8 9-8-4-8-9 3-9 8-9z" fill="#5a2f1a" stroke="#2b140a" stroke-width="1.500"/><path d="M12 4c-3 4 3 8 0 16" fill="none" stroke="#c08a5e" stroke-width="1.800"/>';
/** A cup with one, two or three coffee beans, for how strong it is. */
export const cupIcon = (level) => draw(`<span class="cup" aria-hidden="true"><img src="images/cup.webp" alt="" draggable="false"><span class="beans">${`<svg viewBox="0 0 24 24">${BEAN}</svg>`.repeat(level + 1)}</span></span>`);
/** The mark on a finished painting. */
export const seal = (level) => draw(`<span class="seal" aria-hidden="true">${`<svg viewBox="0 0 24 24">${BEAN}</svg>`.repeat(level + 1)}</span>`);

export function stars(n, of = 3) {
  const box = draw('<span class="stars" aria-hidden="true"></span>');
  for (let i = 0; i < of; i++) {
    const star = icon('star');
    if (i < n) star.classList.add('on');
    box.append(star);
  }
  return box;
}

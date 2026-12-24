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
  cat: '<path d="M5 20V8l3 3h8l3-3v12z"/>',
  mute: '<path d="M4 9.500h3.500L12 6v12l-4.500-3.500H4zM16 9.500l5 5M21 9.500l-5 5"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  menu: '<path d="M4 20h16M6 20V10l6-5 6 5v10M10 20v-5h4v5"/>',
  again: '<path d="M19 8a8 8 0 1 0 1 5"/><path d="M20 4v5h-5"/>',
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>',
};
export const icon = (name) => draw(`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SIGNS[name]}</svg>`);

const INK = '#3a281f';
const EMBLEMS = {
  pipes: '<path d="M6 44h18V20h34" stroke="#3a281f" stroke-width="13" stroke-linecap="butt"/><path d="M6 44h18V20h34" stroke="#c67a45" stroke-width="8" stroke-linecap="butt"/><path d="M6 42h16V18h36" stroke="#eab489" stroke-width="2" stroke-linecap="butt"/><path d="M33 12h7v16h-7z" fill="#d8b04f"/><circle cx="46" cy="44" r="12" fill="#fffaf0"/><path d="M46 44l5-6M37 47a9 9 0 0 1 18 0" stroke="#a8382c"/>',
  spill: '<ellipse cx="32" cy="50" rx="25" ry="6" fill="#d9cdb8"/><path d="M15 47c0-14 7-22 17-22s17 8 17 22z" fill="#8fb0a5"/><circle cx="32" cy="22" r="4" fill="#d8b04f"/><path d="M22 42c1-6 3-9 7-11" stroke="#fffaf0" stroke-width="3"/><path d="M50 10c4 5 5 8 2 10s-6-1-5-4 2-4 3-6z" fill="#7a4a2b"/>',
  jigsaw: '<path d="M10 12h16c-3-7 11-7 8 0h16v16c7-3 7 11 0 8v18H34c3-7-11-7-8 0H10V36c7 3 7-11 0-8z" fill="#c9883b"/><path d="M12 50l12-13 8 8 6-6 10 11z" fill="#4f7d6a"/><circle cx="38" cy="23" r="5" fill="#fff3c9"/>',
  blocks: '<rect x="7" y="9" width="50" height="46" rx="4" fill="#7b5236"/><rect x="12" y="14" width="24" height="10" rx="2" fill="#d9b483"/><rect x="42" y="14" width="10" height="22" rx="2" fill="#b98a57"/><rect x="12" y="42" width="24" height="8" rx="2" fill="#b98a57"/><circle cx="18" cy="33" r="4.500" fill="#e5bd55"/><path d="M22 33h14M32 33v4M36 33v4" stroke="#e5bd55" stroke-width="3.500"/>',
  change: '<circle cx="24" cy="38" r="17" fill="#d8b04f"/><circle cx="24" cy="38" r="12" fill="#ecd083"/><circle cx="45" cy="21" r="13" fill="#b9bdb8"/><circle cx="45" cy="21" r="9" fill="#dfe2dc"/><path d="M24 32v12M20.500 34.500L24 32M42 18h5l-5 6h6" />',
  memory: '<rect x="9" y="14" width="25" height="36" rx="4" fill="#2f5d4c" transform="rotate(-9 21 32)"/><path d="M15 25l12 12M27 23L16 39" stroke="#d8b04f" stroke-width="2"/><rect x="29" y="13" width="26" height="38" rx="4" fill="#fffaf0" transform="rotate(7 42 32)"/><path d="M35 31h13v5a6 6 0 0 1-13 0zM48 32c5 0 4 6-1 6" fill="#c67a45"/>',
  noughts: '<path d="M24 8v48M40 8v48M8 24h48M8 40h48" stroke="#8d7c69" stroke-width="3"/><path d="M11 11l9 9M20 11l-9 9" stroke="#a8382c" stroke-width="5"/><circle cx="32" cy="32" r="5" stroke="#2f5d4c" stroke-width="4.500"/><path d="M44 44l9 9M53 44l-9 9" stroke="#a8382c" stroke-width="5"/>',
  four: '<rect x="6" y="12" width="52" height="42" rx="5" fill="#2f5d4c"/><g><circle cx="17" cy="43" r="5.500" fill="#d8b04f"/><circle cx="32" cy="43" r="5.500" fill="#a8382c"/><circle cx="47" cy="43" r="5.500" fill="#d8b04f"/><circle cx="17" cy="25" r="5.500" fill="#efe6d4"/><circle cx="32" cy="25" r="5.500" fill="#d8b04f"/><circle cx="47" cy="25" r="5.500" fill="#efe6d4"/></g>',
};
export const emblem = (game) => draw(`<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${EMBLEMS[game]}</svg>`);

// A cup that's fuller for a stronger level.
export const cupIcon = (level) => draw(`<svg class="cup" viewBox="0 0 48 40" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><path d="M34 14h4a6 6 0 0 1 0 12h-5" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M8 9h27v10a12 12 0 0 1-12 12h-3A12 12 0 0 1 8 19z" fill="#fffaf0"/><path d="${['M9.500 23h24a12 12 0 0 1-10.500 8h-3a12 12 0 0 1-10.500-8z', 'M8 17h27v2a12 12 0 0 1-12 12h-3A12 12 0 0 1 8 19z', 'M8 11h27v8a12 12 0 0 1-12 12h-3A12 12 0 0 1 8 19z'][level]}" fill="${['#c79a66', '#94603a', '#4c2c1b'][level]}"/><path d="M8 9h27v10a12 12 0 0 1-12 12h-3A12 12 0 0 1 8 19zM5 36h33" fill="none" stroke="currentColor" stroke-width="2.200"/></svg>`);

export function stars(n, of = 3) {
  const box = draw('<span class="stars" aria-hidden="true"></span>');
  for (let i = 0; i < of; i++) {
    const star = icon('star');
    if (i < n) star.classList.add('on');
    box.append(star);
  }
  return box;
}

// share.js
// A finished round as a link to the same board, and the way back.

import { isSeed } from './rng.js';
import { LEVELS } from './round.js';

export function linkFor(round, count, base) {
  const parts = { g: round.game, l: round.level + 1, s: round.seed, v: round.maker };
  if (Number.isFinite(count)) parts.r = count;
  return `${base}?${new URLSearchParams(parts)}`;
}

/** What a link asks for, or null when it isn't one or makes no sense. */
export function readLink(search, isGame) {
  const parts = new URLSearchParams(search);
  const [game, level, seed, maker] = [parts.get('g'), Number(parts.get('l')) - 1, parts.get('s'), Number(parts.get('v'))];
  if (!game || !isGame(game) || !LEVELS.includes(level) || !Number.isInteger(maker)) return null;
  // A jigsaw's seed is "picture-cut".
  if (typeof seed !== 'string' || seed.startsWith('my') || !seed.split('-').every(isSeed) || seed.length > 40) return null;
  const count = parts.has('r') ? Number(parts.get('r')) : NaN;
  return { game, level, seed, maker, count: Number.isInteger(count) && count >= 0 && count < 1e6 ? count : null };
}

/** Returns 'shared', 'copied', 'cancelled' or 'failed'. Call it straight from the tap. */
export async function send({ title, text, url }, { nav = navigator, touch = matchMedia('(pointer: coarse)').matches } = {}) {
  if (touch && nav.share) {
    try {
      await nav.share({ title, text, url });
      return 'shared';
    } catch (err) { if (err.name === 'AbortError') return 'cancelled'; }
  }
  try {
    await nav.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch (err) { return 'failed'; }
}

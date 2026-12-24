// throw.js
// Rock Paper Scissors with the waiter, inside a game's own state. His choices
// come from the round's seed, so they're settled before you choose.

import { pickOne, randomFrom } from './rng.js';

export const PICKS = ['rock', 'paper', 'scissors'];
const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

/** `about` tells several throws of one round apart. */
export const createThrow = (seed, about) => ({ about, seed, attempt: 1, last: null, winner: null });

export function choose(t, yours) {
  if (t.winner || !PICKS.includes(yours)) return t;
  const his = pickOne(PICKS, randomFrom(`throw ${t.seed} ${t.about} ${t.attempt}`));
  const last = { yours, his };
  if (yours === his) return { ...t, attempt: t.attempt + 1, last };
  return { ...t, last, winner: BEATS[yours] === his ? 'you' : 'him' };
}

/** Who starts when nothing else decides: a coin. */
export const tossed = (seed, about) => (randomFrom(`coin ${seed} ${about}`)() < 0.5 ? 'you' : 'him');

// daily.js
// Today's table: one puzzle a day, the same for everyone. Pure: the date comes
// in from outside.

import { randomFrom, shuffled } from './rng.js';

export const PUZZLES = ['pipes', 'spill', 'jigsaw', 'blocks', 'change', 'memory'];
export const DAILY_LEVEL = 1;

const pad = (n) => String(n).padStart(2, '0');
/** "2026-12-24", by the clock on the device. */
export const dayOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const today = () => dayOf(new Date());

const numberOf = (day) => Math.round(Date.parse(`${day}T12:00:00Z`) / 864e5 - 0.5);
const orderOf = (week) => shuffled(PUZZLES, randomFrom(`daily ${week}`));

/** Every six days each puzzle comes up once, and never the same one twice in a row. */
export function gameOn(day) {
  const n = numberOf(day);
  const week = Math.floor(n / PUZZLES.length);
  const order = orderOf(week);
  if (orderOf(week - 1).at(-1) === order[0]) [order[0], order[1]] = [order[1], order[0]];
  return order[n - week * PUZZLES.length];
}

/** On days with the jigsaw, for those who can't see pictures. */
export const insteadOn = (day) => (gameOn(day) === 'jigsaw' ? 'memory' : null);

export const seedOn = (game, day) => game.dailySeed?.(day, DAILY_LEVEL) ?? `d${day.replaceAll('-', '')}`;

/** The days of a month as rows of a calendar that starts on Monday; null for the gaps. */
export function monthGrid(year, month) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  return [...Array(lead).fill(null), ...Array.from({ length }, (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`)];
}

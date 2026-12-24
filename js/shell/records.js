// records.js
// Stars and best results. Pure: a book goes in, a new one comes out. Kept on
// this device only.

import { LEVELS } from './round.js';

export const GAMES = ['pipes', 'spill', 'jigsaw', 'blocks', 'change', 'memory', 'noughts', 'four'];
export const MOST_STARS = GAMES.length * LEVELS.length * 3;

// What a lower or higher number means. Games that aren't here have no best number.
const BETTER = { pipes: 'low', blocks: 'low', memory: 'low', change: 'high', spill: 'low' };
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const emptyBook = () => ({ v: 1, games: {}, drawers: {}, album: {}, days: {}, guides: [], seenStars: 0 });
const emptyLine = () => ({ stars: 0, best: null, rounds: 0, wins: 0, draws: 0, losses: 0 });

export const lineOf = (book, game, level) => book.games[game]?.[level] || emptyLine();
export const starsOf = (book, game) => LEVELS.reduce((sum, level) => sum + lineOf(book, game, level).stars, 0);
export const totalStars = (book) => GAMES.reduce((sum, game) => sum + starsOf(book, game), 0);

export const isBetter = (game, value, best) => Number.isFinite(value) && (best === null || (BETTER[game] === 'low' ? value < best : value > best)) && game in BETTER;

/**
 * result: { stars, best, outcome }. `best` is the number to compare, or null
 * when this round doesn't count for it. `outcome` is win, draw or loss, only
 * against the waiter.
 */
export function addResult(book, { game, level, result, seed = null, day = null, today = null }) {
  const line = lineOf(book, game, level);
  const better = isBetter(game, result.best, line.best);
  const next = {
    ...line,
    stars: Math.max(line.stars, result.stars),
    best: better ? result.best : line.best,
    rounds: line.rounds + 1,
    wins: line.wins + (result.outcome === 'win' ? 1 : 0),
    draws: line.draws + (result.outcome === 'draw' ? 1 : 0),
    losses: line.losses + (result.outcome === 'loss' ? 1 : 0),
  };
  const out = { ...book, games: { ...book.games, [game]: { ...book.games[game], [level]: next } } };
  if (game === 'blocks' && result.stars) out.drawers = { ...book.drawers, [level]: [...new Set([...(book.drawers[level] || []), Number(seed)])] };
  if (game === 'jigsaw' && result.stars) {
    const picture = pictureOf(seed);
    if (!picture.startsWith('my')) out.album = { ...book.album, [picture]: [...new Set([...(book.album[picture] || []), level])].sort() };
  }
  // The first finished try at a day's puzzle is the one that counts.
  const counts = day && day === today && !(day in book.days);
  if (counts) out.days = { ...book.days, [day]: result.stars };
  return { book: out, news: { better: better && line.rounds > 0, first: line.rounds === 0, newStars: next.stars - line.stars, today: !!counts } };
}

/** A jigsaw's seed is "picture-cut". */
export const pictureOf = (seed) => String(seed).split('-')[0];

const whole = (n, most = 1e9) => (Number.isInteger(n) && n >= 0 && n <= most ? n : 0);
const list = (value, ok) => (Array.isArray(value) ? [...new Set(value.filter(ok))].slice(0, 500) : []);
const entries = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : []);

/** Makes a trustworthy book from whatever was saved or restored. */
export function cleanBook(raw) {
  const book = emptyBook();
  if (!raw || typeof raw !== 'object') return book;
  for (const game of GAMES) {
    for (const level of LEVELS) {
      const line = raw.games?.[game]?.[level];
      if (!line || typeof line !== 'object') continue;
      book.games[game] = { ...book.games[game], [level]: {
        stars: whole(line.stars, 3), best: game in BETTER && Number.isFinite(line.best) && line.best >= 0 ? line.best : null,
        rounds: whole(line.rounds), wins: whole(line.wins), draws: whole(line.draws), losses: whole(line.losses),
      } };
    }
  }
  for (const [level, done] of entries(raw.drawers)) if (LEVELS.includes(Number(level))) book.drawers[level] = list(done, (n) => Number.isInteger(n) && n >= 0 && n < 1000);
  for (const [picture, done] of entries(raw.album)) if (/^[a-z]{1,20}$/.test(picture)) book.album[picture] = list(done, (n) => LEVELS.includes(n));
  for (const [day, stars] of entries(raw.days)) if (DAY.test(day)) book.days[day] = whole(stars, 3);
  book.guides = list(raw.guides, (id) => GAMES.includes(id));
  book.seenStars = whole(raw.seenStars, MOST_STARS);
  return book;
}

/** Joins two books, keeping the better of everything. */
export function mergeBooks(a, b) {
  const out = emptyBook();
  for (const game of GAMES) {
    for (const level of LEVELS) {
      if (!a.games[game]?.[level] && !b.games[game]?.[level]) continue;
      const [x, y] = [lineOf(a, game, level), lineOf(b, game, level)];
      const most = (key) => Math.max(x[key], y[key]);
      const best = y.best !== null && isBetter(game, y.best, x.best) ? y.best : x.best;
      out.games[game] = { ...out.games[game], [level]: { stars: most('stars'), best, rounds: most('rounds'), wins: most('wins'), draws: most('draws'), losses: most('losses') } };
    }
  }
  for (const key of ['drawers', 'album']) {
    for (const id of new Set([...Object.keys(a[key]), ...Object.keys(b[key])])) out[key][id] = [...new Set([...(a[key][id] || []), ...(b[key][id] || [])])].sort((m, n) => m - n);
  }
  for (const day of new Set([...Object.keys(a.days), ...Object.keys(b.days)])) out.days[day] = Math.max(a.days[day] ?? 0, b.days[day] ?? 0);
  out.guides = [...new Set([...a.guides, ...b.guides])];
  out.seenStars = Math.max(a.seenStars, b.seenStars);
  return out;
}

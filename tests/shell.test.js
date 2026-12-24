import test from 'node:test';
import assert from 'node:assert/strict';
import { backAction } from '../js/shell/navigation.js';
import { addResult, cleanBook, emptyBook, lineOf, mergeBooks, totalStars } from '../js/shell/records.js';
import { readBackup, writeBackup } from '../js/shell/backup.js';
import { PUZZLES, gameOn, insteadOn, monthGrid } from '../js/shell/daily.js';
import { linkFor, readLink } from '../js/shell/share.js';
import { ARRIVALS, arrivedBetween, nextArrival, weatherOn } from '../js/shell/cafe.js';
import { MOST_STARS } from '../js/shell/records.js';

const days = (from, n) => Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T12:00:00Z`) + i * 864e5).toISOString().slice(0, 10));

test('Back does the right thing everywhere', () => {
  const says = [['menu', null], ['menu', 'about'], ['game', null], ['today', null], ['play', null], ['play', 'pause'], ['play', 'settings'], ['play', 'result']].map(([screen, dialog]) => backAction({ screen, dialog }));
  assert.deepEqual(says, ['exit', 'close-dialog', 'up', 'up', 'pause', 'resume', 'close-dialog', 'leave-result']);
});

test('a better result is kept, a worse one changes nothing but the count', () => {
  let { book, news } = addResult(emptyBook(), { game: 'memory', level: 1, result: { stars: 2, best: 24 } });
  assert.deepEqual([news.newStars, news.better, news.first], [2, false, true]);
  ({ book, news } = addResult(book, { game: 'memory', level: 1, result: { stars: 1, best: 30 } }));
  assert.deepEqual([news.newStars, news.better], [0, false]);
  assert.deepEqual([lineOf(book, 'memory', 1).best, lineOf(book, 'memory', 1).rounds, totalStars(book)], [24, 2, 2]);
  ({ book, news } = addResult(book, { game: 'memory', level: 1, result: { stars: 3, best: 18 } }));
  assert.deepEqual([news.newStars, news.better, totalStars(book)], [1, true, 3]);
});

test('for coins more is better, and a round with hints sets no record', () => {
  let { book } = addResult(emptyBook(), { game: 'change', level: 0, result: { stars: 1, best: 500 } });
  ({ book } = addResult(book, { game: 'change', level: 0, result: { stars: 1, best: 900 } }));
  assert.equal(lineOf(book, 'change', 0).best, 900);
  ({ book } = addResult(book, { game: 'pipes', level: 0, result: { stars: 2, best: null } }));
  assert.equal(lineOf(book, 'pipes', 0).best, null);
});

test('only the first finished try counts for the day, and only on that day', () => {
  const one = addResult(emptyBook(), { game: 'pipes', level: 1, result: { stars: 1, best: 9 }, day: '2026-12-24', today: '2026-12-24' });
  assert.equal(one.news.today, true);
  const two = addResult(one.book, { game: 'pipes', level: 1, result: { stars: 3, best: 5 }, day: '2026-12-24', today: '2026-12-24' });
  assert.deepEqual([two.news.today, two.book.days['2026-12-24']], [false, 1]);
});

test('solved drawers and finished pictures are remembered, own photos are not', () => {
  let { book } = addResult(emptyBook(), { game: 'blocks', level: 2, result: { stars: 1, best: 30 }, seed: '7' });
  ({ book } = addResult(book, { game: 'jigsaw', level: 0, result: { stars: 1, best: null }, seed: 'reef-abc' }));
  ({ book } = addResult(book, { game: 'jigsaw', level: 0, result: { stars: 1, best: null }, seed: 'my1-abc' }));
  assert.deepEqual([book.drawers, book.album], [{ 2: [7] }, { reef: [0] }]);
});

test('a backup comes back the same, joins with what is there, and nonsense is refused', () => {
  const { book } = addResult(emptyBook(), { game: 'memory', level: 1, result: { stars: 2, best: 24 }, day: '2026-12-24', today: '2026-12-24' });
  assert.deepEqual(cleanBook(readBackup(writeBackup(book))), book);
  const { book: other } = addResult(emptyBook(), { game: 'memory', level: 1, result: { stars: 1, best: 20 } });
  assert.deepEqual([lineOf(mergeBooks(book, other), 'memory', 1).stars, lineOf(mergeBooks(book, other), 'memory', 1).best], [2, 20]);
  for (const bad of ['', '{}', '[]', 'null', '{"game":"chess","book":{"v":1}}']) assert.equal(readBackup(bad), null);
  const wild = cleanBook({ v: 1, games: { memory: { 1: { stars: 99, best: -4, rounds: 'x' } }, hack: { 0: { stars: 3 } } }, days: { nope: 3 }, album: { '<b>': [1] }, guides: ['x'] });
  assert.deepEqual([totalStars(wild), wild.days, wild.album, wild.guides], [0, {}, {}, []]);
});

test('each day has a puzzle, all six come round, and never the same twice running', () => {
  const games = days('2026-12-24', 400).map(gameOn);
  for (let i = 1; i < games.length; i++) assert.notEqual(games[i], games[i - 1], `${i}`);
  for (const id of PUZZLES) assert.ok(games.filter((g) => g === id).length > 55, id);
  const jigsaw = days('2026-12-24', 30).find((d) => gameOn(d) === 'jigsaw');
  assert.equal(insteadOn(jigsaw), 'memory');
});

test('a calendar month starts on the right weekday', () => {
  const grid = monthGrid(2026, 11); // December 2026 starts on a Tuesday
  assert.deepEqual([grid[0], grid[1], grid.at(-1), grid.length], [null, '2026-12-01', '2026-12-31', 32]);
});

test('a link leads to the same board, and a bad one nowhere', () => {
  const isGame = (id) => ['pipes', 'jigsaw'].includes(id);
  const read = (url) => readLink(new URL(url).search, isGame);
  assert.deepEqual(read(linkFor({ game: 'pipes', level: 1, seed: 'k3f9x2', maker: 1 }, 18, 'https://x.y/')), { game: 'pipes', level: 1, seed: 'k3f9x2', maker: 1, count: 18 });
  assert.equal(read('https://x.y/?g=jigsaw&l=2&s=reef-abc&v=1').seed, 'reef-abc');
  for (const bad of ['', '?g=chess&l=1&s=a&v=1', '?g=pipes&l=9&s=a&v=1', '?g=pipes&l=1&s=<b>&v=1', '?g=pipes&l=1&v=1', '?g=jigsaw&l=1&s=my1-abc&v=1', '?g=pipes&l=1&s=a&v=x']) assert.equal(read(`https://x.y/${bad}`), null, bad);
  assert.equal(read('https://x.y/?g=pipes&l=1&s=a&v=1&r=-5').count, null);
});

test('stars bring everything into the café, in order', () => {
  assert.equal(ARRIVALS.at(-1).at, MOST_STARS);
  for (let i = 1; i < ARRIVALS.length; i++) assert.ok(ARRIVALS[i].at > ARRIVALS[i - 1].at);
  assert.deepEqual(arrivedBetween(2, 8), ['lamp', 'plant']);
  assert.deepEqual([nextArrival(0).id, nextArrival(MOST_STARS)], ['lamp', null]);
});

test('the weather lasts all day, and snow is for the winter', () => {
  const seen = new Set(days('2026-03-01', 270).map(weatherOn));
  assert.deepEqual([...seen].sort(), ['clouds', 'rain', 'sun']);
  assert.ok(days('2026-12-01', 60).some((d) => weatherOn(d) === 'snow'));
});

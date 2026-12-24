import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import jigsaw, { nextSeed } from '../js/games/jigsaw/index.js';
import { PICTURES, large, small } from '../js/games/jigsaw/album.js';
import { cut } from '../js/games/jigsaw/cut.js';
import { compact, homeOf } from '../js/games/jigsaw/rules.js';
import { emptyBook } from '../js/shell/records.js';
import { T } from '../js/text.js';
import { checkRound } from './helpers.js';

const file = (path) => new URL(`../${path}`, import.meta.url);

test('a piece clicks in near its place, but only the right way up', () => {
  const s = jigsaw.create({ level: 2, seed: 'reef-abc' });
  const home = homeOf(s, 9);
  const near = { type: 'put', piece: 9, x: home.x + 0.3, y: home.y - 0.3, turn: 0 };
  assert.equal(jigsaw.reduce(s, near).pieces[9].placed, true);
  assert.equal(jigsaw.reduce(s, { ...near, turn: 1 }).pieces[9].placed, false);
  assert.equal(jigsaw.reduce(s, { ...near, x: home.x + 0.5 }).pieces[9].placed, false);
  const done = jigsaw.reduce(s, near);
  assert.equal(jigsaw.reduce(done, near), done, 'a placed piece stays');
  const plain = jigsaw.create({ level: 0, seed: 'reef-abc' });
  assert.equal(jigsaw.reduce(plain, { type: 'tray', piece: 0, turn: 1 }), plain, 'no turning on Mild');
});

test('stars depend on the help that was used', () => {
  let s = jigsaw.create({ level: 0, seed: 'reef-abc' });
  for (let i = 0; i < 12; i++) { assert.equal(jigsaw.result(s), null); s = jigsaw.reduce(s, { type: 'put', piece: i, ...homeOf(s, i), turn: 0 }); }
  assert.deepEqual([jigsaw.result(s).stars, jigsaw.result({ ...s, ghost: true }).stars, jigsaw.result(s, { hints: 1 }).stars], [3, 2, 1]);
});

test('hints alone finish any level', () => {
  for (const level of [0, 1, 2]) {
    let s = jigsaw.create({ level, seed: 'myw3-abc' });
    assert.ok(s.cols >= s.rows, 'a wide photo is cut the other way');
    while (!jigsaw.result(s)) s = jigsaw.reduce(s, jigsaw.hint(s).move);
  }
});

test('a saved round holds only where each piece ended up', () => {
  const move = (piece, x) => ({ type: 'put', piece, x, y: 1, turn: 0 });
  assert.deepEqual(compact([move(1, 1), { type: 'ghost' }, move(2, 1), move(1, 2)]), [{ type: 'ghost' }, move(2, 1), move(1, 2)]);
  checkRound(jigsaw, { level: 1, seed: 'tram-abc' }, [move(5, 0.2), { type: 'ghost' }, move(5, 3.9), { type: 'tray', piece: 5, turn: 0 }, move(6, 3)]);
});

test('neighbours follow the same cut, and every outline closes', () => {
  const s = jigsaw.create({ level: 2, seed: 'reef-abc' });
  const shape = cut(s, 100, 90);
  const text = ([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`;
  const points = Array.from({ length: 48 }, (_, i) => { const { start, curves } = shape(i); return [start, ...curves].map(text); });
  points.forEach((list, i) => {
    assert.equal(list[0], list.at(-1), `piece ${i} is open`);
    assert.equal((list.length - 1) % 3, 0);
    // The side shared with the right-hand neighbour has at least the knob's points in common.
    if (i % s.cols < s.cols - 1) assert.ok(list.filter((p) => points[i + 1].includes(p)).length >= 13, `${i} right`);
    if (i + s.cols < 48) assert.ok(list.filter((p) => points[i + s.cols].includes(p)).length >= 13, `${i} below`);
  });
});

test('a surprise is a picture not finished on this level yet; a choice stays', () => {
  const book = { ...emptyBook(), album: Object.fromEntries(PICTURES.slice(1).map((p) => [p, [1]])) };
  assert.match(nextSeed({ level: 1, book, wish: null }), new RegExp(`^${PICTURES[0]}-`));
  assert.match(nextSeed({ level: 1, book, wish: 'tram' }), /^tram-/);
  assert.match(nextSeed({ level: 1, book, wish: 'gone' }), new RegExp(`^${PICTURES[0]}-`));
  for (const bad of ['reef', 'nope-abc', 'reef-', 'reef-a-b', 'my-a', '-']) assert.ok(!jigsaw.isValidSeed(bad), bad);
  assert.ok(jigsaw.isValidSeed(jigsaw.dailySeed('2026-12-24')));
});

test('every painting is there in both sizes, named, light enough, and carries no hidden data', () => {
  assert.deepEqual(Object.keys(T.g.jigsaw.pictures).sort(), [...PICTURES].sort());
  assert.equal(readdirSync(file('pictures')).length, PICTURES.length * 2);
  for (const picture of PICTURES) {
    for (const [path, most] of [[large(picture), 300_000], [small(picture), 25_000]]) {
      assert.ok(existsSync(file(path)), path);
      const bytes = readFileSync(file(path));
      assert.ok(bytes.length <= most, `${path}: ${bytes.length}`);
      for (const word of ['EXIF', 'XMP ', 'ICCP', 'Exif']) assert.ok(!bytes.includes(word), `${path}: ${word}`);
    }
  }
});

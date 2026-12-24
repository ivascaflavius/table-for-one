import { T } from '../../text.js';
import { h } from '../../shell/dom.js';
import { icon, seal } from '../../shell/icons.js';
import { getBook, loadRound, saveRound } from '../../shell/profile.js';
import { newSeed as newCut, pickOne, randomFrom } from '../../shell/rng.js';
import { load, store } from '../../shell/save.js';
import { PICTURES, large, small } from './album.js';
import { MOST, addPhoto, ownPhotos, readPhotos, removePhoto } from './photos.js';
import { demo } from './demo.js';
import { compact, create, hint, isOwn, isValidSeed, pictureIn, reduce, result } from './rules.js';
import { mount } from './view.js';

const t = T.g.jigsaw;
let image = null; // the picture of the round being played
let example = null; // the one in how to play
const materials = {}; // what the frame and the tray are made of

async function fetchPicture(src) {
  const picture = new Image();
  picture.src = src;
  await picture.decode();
  return picture;
}
async function prepareMaterials() {
  await Promise.all(['brass', 'mahogany', 'felt'].map(async (name) => { materials[name] ??= await fetchPicture(`images/${name}.webp`); }));
}
async function prepareDemo() {
  [example] = await Promise.all([example || fetchPicture(small('harbour')), prepareMaterials()]);
}
const ready = readPhotos();

export const srcOf = (picture, size = large) => (isOwn(picture) ? ownPhotos().find(({ id }) => id === picture)?.url : size(picture));

async function prepare({ seed }) {
  await ready;
  [image] = await Promise.all([fetchPicture(srcOf(pictureIn(seed)) || 'missing'), prepareMaterials()]);
}

/** The chosen picture, or one that hasn't been finished on this level. */
export function nextSeed({ level, book, wish, random = Math.random }) {
  const known = wish && (PICTURES.includes(wish) || ownPhotos().some(({ id }) => id === wish));
  const open = PICTURES.filter((picture) => !book.album[picture]?.includes(level));
  return `${known ? wish : pickOne(open.length ? open : PICTURES, random)}-${newCut(random)}`;
}

function nameOf(picture) {
  return isOwn(picture) ? t.myPhoto(ownPhotos().findIndex(({ id }) => id === picture) + 1) : t.pictures[picture];
}

function album(app) {
  const wish = load('wish.jigsaw', null);
  const choose = (picture) => { store('wish.jigsaw', picture); app.close(); };
  const card = (picture) => h('button', { type: 'button', class: 'painting', 'aria-pressed': String(wish === picture), onclick: () => choose(picture) },
    h('img', { src: srcOf(picture, small), alt: '', width: 240, height: 320, loading: 'lazy' }), h('span', {}, nameOf(picture)),
    h('span', { class: 'stamps' }, (getBook().album[picture] || []).map((level) => seal(level)), h('span', { class: 'hidden' }, (getBook().album[picture] || []).map((level) => T.levels[level]).join(', '))));
  const picker = h('input', { type: 'file', accept: 'image/*', class: 'hidden', tabindex: -1, onchange: async (e) => {
    const [file] = e.target.files;
    if (!file) return;
    try { store('wish.jigsaw', await addPhoto(file)); app.close(); } catch (err) { app.open('note', { title: t.name, text: t.mineBad }); }
  } });
  const remove = (id) => app.ask(t.removeAsk, async () => {
    await removePhoto(id);
    const round = loadRound('jigsaw');
    if (round && pictureIn(round.seed) === id) saveRound('jigsaw', null);
    if (load('wish.jigsaw', null) === id) store('wish.jigsaw', null);
    app.render();
  });
  return [
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn quiet', 'aria-pressed': String(!wish), onclick: () => choose(null) }, t.surprise),
      h('button', { type: 'button', class: 'btn quiet', onclick: () => (ownPhotos().length >= MOST ? app.open('note', { title: t.name, text: t.mineFull }) : picker.click()) }, icon('photo'), t.mine)),
    picker,
    ownPhotos().length > 0 && h('div', { class: 'album' }, ownPhotos().map(({ id }) => h('div', { class: 'own' }, card(id), h('button', { type: 'button', class: 'btn quiet round', 'aria-label': `${t.remove}: ${nameOf(id)}`, onclick: () => remove(id) }, icon('bin'))))),
    h('div', { class: 'album' }, PICTURES.map(card)),
    h('p', { class: 'soft' }, t.mineNote),
  ];
}

export default {
  id: 'jigsaw',
  makerVersion: 1,
  demo: { ...demo, image: () => example },
  create,
  reduce,
  result,
  hint,
  compact,
  isValidSeed,
  nextSeed,
  prepare,
  prepareDemo,
  hintMoves: true,
  hintText: () => t.hint,
  dailySeed: (day) => `${pickOne(PICTURES, randomFrom(`picture ${day}`))}-d${day.replaceAll('-', '')}`,
  canUndo: false,
  status: (s) => t.status(s.done, s.pieces.length),
  done: (s) => t.done(s.pieces.length),
  title: T.result.picture,
  soundFor: (before, after, move) => (after.done > before.done ? 'snap' : move.type === 'ghost' ? 'tap' : 'card'),
  mount: (root, ctx) => mount(root, { ...ctx, image: ctx.image || image, materials }),

  /** On the game's page: which picture comes next, and the way into the album. */
  extras: (app) => {
    const wish = load('wish.jigsaw', null);
    const known = wish && (PICTURES.includes(wish) || ownPhotos().some(({ id }) => id === wish)) ? wish : null;
    return h('button', { type: 'button', class: 'next-picture', onclick: () => app.open('list', { title: t.choose, items: () => album(app) }) },
      known ? h('img', { src: srcOf(known, small), alt: '', width: 48, height: 64 }) : h('span', { class: 'mystery' }, '?'),
      h('span', {}, h('small', {}, t.choose), h('b', {}, known ? nameOf(known) : t.surprise)), icon('next'));
  },
};

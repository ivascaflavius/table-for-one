// main.js
// Which screen is shown, and what happens between them. The screens are drawn
// in screens/, the games live in games/, the words in text/.

import { APP_VERSION } from './version.js';
import { T, language } from './text.js';
import { getSettings } from './shell/settings.js';
import { h } from './shell/dom.js';
import { icon } from './shell/icons.js';
import { createNavigation } from './shell/navigation.js';
import { keepAwake, preventAccidents, watchTouches } from './shell/phone.js';
import { playSound, setMusic, startAudio } from './shell/audio.js';
import { arrivedBetween } from './shell/cafe.js';
import { createRound, isValidRound } from './shell/round.js';
import { totalStars } from './shell/records.js';
import { finishRound, getBook, loadRound, saveBook, saveRound } from './shell/profile.js';
import { newSeed } from './shell/rng.js';
import { DAILY_LEVEL, seedOn, today } from './shell/daily.js';
import { readLink } from './shell/share.js';
import { load, store } from './shell/save.js';
import { loadPictures } from './shell/pictures.js';
import * as Updates from './shell/updates.js';
import { isGame, loadGame } from './games/index.js';
import { createPlay } from './screens/play.js';
import { isEvening, screens } from './screens/screens.js';
import { dialogs } from './screens/dialogs.js';

const app = {
  screen: 'menu', // menu | game | play | today | records
  game: null, // the id of the game that's open
  play: null, // the running play screen
  dialogs: [], // the last one is on top: { name, ... }
  render, go, open, close, ask, openGame, startRound, continueRound, startToday, again, leaveRound, restart, applyLook, savedRound, say,
};

let drawn = null; // the screen that was drawn last
let light = null; // whether it was evening then
let shown = null; // the dialog that was drawn last
let opener = null; // what to give the focus back to when the dialogs close

// ---------------------------------------------------------------- drawing

// For screen readers: what changed by itself, or as a result.
function say(text) { document.getElementById('said').textContent = text; }

// With the name of its group, as several settings have the same Yes and No.
const keyOf = (el) => el && [el.closest('[role=group]')?.getAttribute('aria-label'), el.getAttribute('aria-label') || el.textContent].filter(Boolean).join(': ');

/** Changes what's inside an element without touching what stays, so that it doesn't flicker. */
function refill(el, children) {
  const wanted = children.flat(Infinity).filter(Boolean);
  for (const old of [...el.childNodes]) if (!wanted.includes(old)) old.remove();
  let next = el.firstChild;
  for (const child of wanted) { if (child === next) next = next.nextSibling; else el.insertBefore(child, next); }
}

function drawScreen(root, dialog) {
  if (app.screen === 'play') {
    if (root.firstElementChild !== app.play.el) root.replaceChildren(app.play.el);
    return;
  }
  // What lies behind a dialog waits until it closes. Only the light changes at once.
  if (dialog && drawn === app.screen && light === isEvening()) return;
  light = isEvening();
  const place = drawn === app.screen ? root.querySelector('.scroll')?.scrollTop : 0;
  const children = screens[app.screen](app);
  if (drawn === app.screen && root.firstElementChild) refill(root.firstElementChild, children);
  else root.replaceChildren(h('div', { class: `screen ${app.screen}`, tabindex: -1 }, children));
  const scroll = root.querySelector('.scroll');
  if (scroll && place) scroll.scrollTop = place;
}

function drawDialog(overlay, dialog) {
  if (!dialog) { overlay.replaceChildren(); return; }
  // The same dialog drawn again, after a choice: stay where the reader was.
  const same = dialog === shown;
  const place = same ? overlay.querySelector('.scroll').scrollTop : 0;
  const { title, body = [], end = [], kind = '', page = false } = dialogs[dialog.name](app, dialog);
  // A page takes the whole screen, on the bare table. Anything else is a card on top.
  const inside = page ? [
    h('header', { class: 'bar end' }, h('span', { class: 'round' }), h('h1', {}, title), h('button', { type: 'button', class: 'btn quiet round', 'aria-label': T.back, onclick: app.close }, icon('back'))),
    h('div', { class: 'scroll' }, h('div', { class: 'paper' }, body)),
  ] : [h('h2', {}, title), h('div', { class: 'scroll' }, body), h('div', { class: 'row end' }, end)];
  const look = `sheet ${kind}${page ? ' page' : ''}${same ? ' steady' : ''}`;
  if (same) {
    const sheet = overlay.querySelector('.sheet');
    sheet.className = look;
    sheet.replaceChildren(...inside);
  } else {
    const sheet = h('div', { class: look, role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, inside);
    if (overlay.firstElementChild) overlay.firstElementChild.replaceChildren(sheet); else overlay.append(h('div', { class: 'backdrop' }, sheet));
  }
  overlay.querySelector('.scroll').scrollTop = place;
}

function render() {
  const root = document.getElementById('app');
  const overlay = document.getElementById('overlay');
  const dialog = app.dialogs.at(-1) || null;
  const active = document.activeElement;
  const focused = overlay.contains(active) || root.contains(active) ? active : null;
  const wanted = keyOf(focused);
  if (dialog && !shown) opener = { el: focused, key: wanted };

  drawScreen(root, dialog);
  drawDialog(overlay, dialog);
  root.inert = !!dialog;
  // What a page covers isn't drawn at all, so that it can't shine through.
  root.classList.toggle('behind-page', !!overlay.querySelector('.page'));

  // Redrawing replaces the button that was just used, so hand the focus on.
  if (dialog) {
    if (dialog !== shown || !overlay.contains(document.activeElement)) {
      const buttons = [...overlay.querySelectorAll('button, a, input, textarea')];
      ((dialog === shown && buttons.find((b) => keyOf(b) === wanted)) || buttons.filter((b) => b.closest('.end')).at(-1) || buttons.at(-1)).focus({ preventScroll: true });
    }
  } else if (shown || app.screen !== drawn || !root.contains(document.activeElement)) {
    const key = shown ? opener?.key : wanted;
    const back = shown && opener?.el?.isConnected ? opener.el : app.screen === drawn && key && [...root.querySelectorAll('button, a')].find((b) => keyOf(b) === key);
    (back || root.querySelector('.screen')).focus({ preventScroll: true });
  }
  shown = dialog;
  drawn = app.screen;
  const playing = app.screen === 'play' && !dialog;
  if (app.play) { if (playing) app.play.resume(); else app.play.pause(); }
  keepAwake(playing ? 5 : 0);
  setMusic(playing || app.screen === 'menu' || app.screen === 'game');
  navigation.refresh();
}

function go(screen) {
  showing++;
  if (screen !== 'play' && app.play) { app.play.destroy(); app.play = null; }
  app.screen = screen;
  app.dialogs = [];
  render();
}
function open(name, details = {}) { app.dialogs = [...app.dialogs, { name, ...details }]; render(); }
function close() { showing++; app.dialogs = app.dialogs.slice(0, -1); render(); }
/** A question with one way to say yes. */
function ask({ title, text, yes }, act) { open('ask', { title, text, yes, act }); }

// ---------------------------------------------------------------- rounds

function savedRound(id) {
  const round = loadRound(id);
  return round && round.game === id ? round : null;
}

function openGame(id) {
  app.game = id;
  go('game');
  // Some pages show more once the game itself has arrived.
  loadGame(id).then((game) => { loadPictures(game.images).catch(() => {}); if (game.extras && app.screen === 'game' && app.game === id) render(); }, () => {});
}

let showing = 0; // goes up when a board is asked for, and when somebody leaves instead
async function show(game, round) {
  const mine = ++showing;
  const waiting = setTimeout(() => { if (mine === showing) { app.dialogs = [{ name: 'wait' }]; render(); } }, 150);
  try {
    await Promise.all([game.prepare?.(round), loadPictures(game.images)]);
  } catch (err) {
    if (mine === showing) { app.dialogs = [{ name: 'note', text: T.g.jigsaw.missing }]; render(); }
    return;
  } finally { clearTimeout(waiting); }
  if (mine !== showing) return; // left in the meantime
  app.play?.destroy();
  app.game = game.id;
  app.play = createPlay({
    game, round, say, ask,
    level: T.levels[round.level],
    onSave: (next) => saveRound(game.id, next),
    onPause: () => open('pause'),
    onOver: (last, state, result) => over(game, last, state, result),
  });
  go('play');
}

// The first round of each game starts with how to play it.
function explained(game, act) {
  const book = getBook();
  if (!getSettings().guides || book.guides.includes(game.id)) { act(); return; }
  open('how', { game, act: () => { saveBook({ ...getBook(), guides: [...getBook().guides, game.id] }); act(); } });
}

/** details: { level, seed, options, day }. Asks first if an unfinished round would be lost. */
async function startRound(id, { level, seed = null, options = {}, day = null, sure = false }) {
  if (!sure && savedRound(id)?.moves.length) { ask(T.replace, () => startRound(id, { level, seed, options, day, sure: true })); return; }
  const game = await loadGame(id);
  store(`level.${id}`, level);
  const round = createRound(game, { level, day, seed: seed ?? game.nextSeed?.({ level, book: getBook(), wish: load(`wish.${id}`, null) }) ?? newSeed(), options: { ...game.nextOptions?.(), ...options } });
  explained(game, () => show(game, round));
}

async function continueRound(id) {
  const game = await loadGame(id);
  const round = savedRound(id);
  if (!isValidRound(game, round)) {
    saveRound(id, null);
    open('note', { text: T.roundLost });
    return;
  }
  show(game, round);
}

async function startToday(id) {
  const saved = savedRound(id);
  if (saved?.day === today()) { continueRound(id); return; }
  const game = await loadGame(id);
  startRound(id, { level: DAILY_LEVEL, seed: seedOn(game, today()), day: today() });
}

function over(game, round, state, result) {
  const before = totalStars(getBook());
  const news = finishRound({ game: game.id, level: round.level, result, seed: round.seed, day: round.day, today: today() });
  const arrived = arrivedBetween(before, totalStars(getBook()));
  if (arrived.length) store('fresh', arrived);
  open('result', { game, round, state, result, news, arrived });
}

const newBoard = (round, options = {}) => ({ level: round.level, options, sure: true });
/** Another round of the same kind. */
function again({ game, round, result, state }) { startRound(game.id, newBoard(round, game.againOptions?.(round, result, state))); }
function restart() {
  const { round } = app.play;
  loadGame(round.game).then((game) => show(game, { ...round, moves: [], hints: 0, undone: 0, ms: 0 }));
}
function leaveRound() { const { game } = app; go('game'); app.game = game; }

// ---------------------------------------------------------------- the rest

function applyLook() {
  const { theme, tableTop } = getSettings();
  const root = document.documentElement;
  if (theme === 'auto') delete root.dataset.theme;
  else root.dataset.theme = theme;
  root.dataset.table = tableTop;
}

function act(action) {
  if (action === 'pause') open('pause');
  else if (action === 'up') go('menu');
  else if (action === 'leave-result') leaveRound();
  else if (app.dialogs.at(-1)?.name === 'how' && app.dialogs.at(-1).act) go(app.screen);
  else close();
}

const navigation = createNavigation({ where: () => ({ screen: app.screen, dialog: app.dialogs.at(-1)?.name || null }), act });

document.documentElement.lang = language;
document.documentElement.dataset.version = APP_VERSION; // for errors.js
window.addEventListener('app-broken', () => { keepAwake(0); setMusic(false); });
window.addEventListener('save-failed', () => open('note', { text: T.notSaved }));
applyLook();
preventAccidents();
watchTouches();
startAudio();
document.addEventListener('click', (e) => { if (e.target.closest('.btn, .tile, .level') && !e.target.closest('.tools')) playSound('tap'); });
// Not on 'blur', which also fires for a select, the developer tools or a
// click on another window.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (app.screen === 'play' && !app.dialogs.length && !app.play.over) open('pause'); } else if (app.screen === 'menu') { Updates.lookForUpdate(); if (!app.dialogs.length) render(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  if (app.dialogs.length) act(app.dialogs.at(-1).name === 'result' ? 'leave-result' : 'close-dialog');
  else if (app.screen === 'play') open('pause');
  else if (app.screen !== 'menu') go('menu');
});
// The large pictures arrive quietly, for playing offline: only once the jigsaw
// has been opened or the game is installed, and not on a connection that saves data.
setTimeout(async () => {
  const wanted = Updates.isInstalled() || getBook().guides.includes('jigsaw');
  if (!wanted || navigator.connection?.saveData || !navigator.serviceWorker?.controller) return;
  const { PICTURES, large } = await import('./games/jigsaw/album.js');
  for (const picture of PICTURES) await fetch(large(picture)).catch(() => {});
}, 8000);

// The café has a painting for the day and one for the evening.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (app.screen === 'menu') render(); });

Updates.startUpdates(() => { if (app.screen === 'menu' && !app.dialogs.length) render(); });

// A link from somebody else: straight to their board, and out of the address.
const link = readLink(location.search, isGame);
if (new URLSearchParams(location.search).has('g')) history.replaceState(null, '', location.pathname);
render();
if (link) {
  loadGame(link.game).then((game) => {
    app.game = link.game;
    const fits = link.maker === game.makerVersion && (!game.isValidSeed || game.isValidSeed(link.seed, link.level));
    open('invited', { game, link, fits });
  });
}

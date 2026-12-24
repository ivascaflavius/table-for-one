// screens.js
// Everything but the round itself. Each function returns what's on the screen.

import { T } from '../text.js';
import { button, h } from '../shell/dom.js';
import { cupIcon, emblem, icon, stars } from '../shell/icons.js';
import { cafe, nextArrival } from '../shell/cafe.js';
import { getBook } from '../shell/profile.js';
import { LEVELS } from '../shell/round.js';
import { GAMES, MOST_STARS, lineOf, starsOf, totalStars } from '../shell/records.js';
import { DAILY_LEVEL, gameOn, insteadOn, monthGrid, today } from '../shell/daily.js';
import { load, store } from '../shell/save.js';
import { getSettings, saveSettings } from '../shell/settings.js';
import { playSound } from '../shell/audio.js';
import * as Updates from '../shell/updates.js';
import { LIST, isGame, ready } from '../games/index.js';

export function bestText(id, line) {
  if (!line.rounds) return T.best.none;
  if (id === 'noughts' || id === 'four') return T.best.waiter(line.wins, line.draws, line.losses);
  return line.best === null ? T.best.rounds(line.rounds) : T.best[id](line.best);
}

const bar = (app, title) => h('header', { class: 'bar' }, h('button', { type: 'button', class: 'btn quiet round', 'aria-label': T.back, onclick: () => app.go('menu') }, icon('back')), h('h1', {}, title), h('span', { class: 'round' }));

function tile(app, { id }) {
  const got = starsOf(getBook(), id);
  const open = app.savedRound(id)?.moves.length;
  return h('button', { type: 'button', class: 'tile', onclick: () => app.openGame(id), 'aria-label': [T.g[id].name, T.starsOf(got, 9), open && T.unfinished].filter(Boolean).join(', ') },
    emblem(id), h('span', { class: 'name' }, T.g[id].name), h('span', { class: 'got' }, icon('star'), `${got}/9`), !!open && h('span', { class: 'open' }));
}

function todayCard(app) {
  const id = gameOn(today());
  if (!isGame(id) || LIST.length < GAMES.length) return null;
  const done = today() in getBook().days;
  return h('button', { type: 'button', class: 'tile wide', onclick: () => app.go('today') },
    emblem(id), h('span', { class: 'name' }, h('small', {}, T.today.title), done ? T.today.done(T.g[id].name) : T.today.ready(T.g[id].name)), done ? icon('tick') : icon('next'));
}

export const isEvening = () => { const { theme } = getSettings(); return theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); };

// The café is a large picture that moves. It's made once and kept for as long as
// it would look the same, or it would flicker whenever the menu is drawn again.
let room = null; // { looks, el }
function theCafe(options) {
  const looks = JSON.stringify(options);
  if (room?.looks !== looks) room = { looks, el: h('div', { class: 'cafe' }, h('div', { class: 'sign', 'aria-hidden': 'true' }, h('span', {}, T.title)), cafe({ ...options, onCat: () => playSound('purr') })) };
  // Next time, nothing in it is new.
  room.looks = JSON.stringify({ ...options, fresh: [] });
  return room.el;
}

// Samsung Internet's dark mode recolours the page, and a page can't tell when it
// does. So everybody there gets this note, until they put it away.
const coloursNote = (app) => /SamsungBrowser/.test(navigator.userAgent) && getSettings().coloursNote && h('div', { class: 'paper remark' },
  h('p', {}, h('b', {}, T.colours.title), ' ', T.colours.text), h('div', { class: 'row' }, button([icon('tick'), T.gotIt], () => { saveSettings({ coloursNote: false }); app.render(); }, 'quiet small')));

let calendar = null; // the month being looked at: [year, month]

export const screens = {
  menu(app) {
    const total = totalStars(getBook());
    const next = nextArrival(total);
    const fresh = load('fresh', []);
    if (fresh.length) store('fresh', null);
    return [
      h('h1', { class: 'hidden' }, T.title),
      theCafe({ stars: total, day: today(), evening: isEvening(), fresh }),
      h('div', { class: 'scroll' }, coloursNote(app), h('div', { class: 'tiles' }, todayCard(app), LIST.map((game) => tile(app, game))),
        button([icon('star'), next ? T.cafe.next(next.at - total, T.cafe.things[next.id]) : T.cafe.all], () => app.open('cafe'), 'quiet chip')),
      h('nav', { class: 'foot' },
        // Only here, so an update never interrupts anything.
        Updates.updateReady() && h('div', { class: 'row' }, button([icon('again'), T.update], async () => { if (!await Updates.switchToUpdate()) app.open('note', { title: T.update, text: T.otherTab }); })),
        h('div', { class: 'row' },
          button([icon('book'), T.records], () => app.go('records'), 'quiet'),
          button([icon('gear'), T.settings], () => app.open('settings'), 'quiet'),
          button([icon('info'), T.about], () => app.open('about'), 'quiet'))),
    ];
  },

  game(app) {
    const id = app.game;
    const t = T.g[id];
    const book = getBook();
    const level = load(`level.${id}`, 1);
    const saved = app.savedRound(id);
    const open = saved?.moves.length ? saved : null;
    const start = () => app.startRound(id, { level });
    return [
      bar(app, t.name),
      h('div', { class: 'scroll' },
        h('div', { class: 'intro' }, emblem(id), h('p', {}, t.line)),
        h('div', { class: 'levels', role: 'group' }, LEVELS.map((n) => {
          const line = lineOf(book, id, n);
          return h('button', { type: 'button', class: 'level', 'aria-pressed': String(n === level), onclick: () => { store(`level.${id}`, n); app.render(); } },
            cupIcon(n), h('span', { class: 'what' }, h('b', {}, T.levels[n]), h('small', {}, t.levels[n]), h('small', { class: 'best' }, bestText(id, line))), stars(line.stars), h('span', { class: 'hidden' }, T.stars(line.stars)));
        })),
        ready[id]?.extras?.(app, level),
        button([icon('book'), T.how], () => app.open('how', { id }), 'quiet')),
      h('div', { class: 'row foot' },
        open ? [button([icon('again'), T.newRound], start, 'quiet'), button([icon('play'), T.carryOn, h('small', {}, T.levels[open.level])], () => app.continueRound(id))] : button([icon('play'), T.play], start, 'big')),
    ];
  },

  today(app) {
    const day = today();
    const id = gameOn(day);
    const { days } = getBook();
    const other = insteadOn(day);
    calendar ??= day.split('-').map(Number).slice(0, 2);
    const [year, month] = calendar;
    const move = (by) => { const date = new Date(year, month - 1 + by, 1); calendar = [date.getFullYear(), date.getMonth() + 1]; app.render(); };
    const now = day.startsWith(`${year}-${String(month).padStart(2, '0')}`);
    return [
      bar(app, T.today.title),
      h('div', { class: 'scroll' },
        h('div', { class: 'intro' }, emblem(id), h('p', {}, h('b', {}, `${T.g[id].name} · ${T.levels[DAILY_LEVEL]}`)), h('p', { class: 'soft' }, T.today.note)),
        h('div', { class: 'calendar' },
          h('div', { class: 'month' },
            h('button', { type: 'button', class: 'btn quiet round', 'aria-label': T.today.before, onclick: () => move(-1) }, icon('back')),
            h('b', {}, T.today.month(T.today.months[month - 1], year)),
            h('button', { type: 'button', class: 'btn quiet round', 'aria-label': T.today.after, disabled: now, onclick: () => move(1) }, icon('next'))),
          h('div', { class: 'days' }, T.today.weekdays.map((name) => h('small', { 'aria-hidden': 'true' }, name)),
            monthGrid(year, month - 1).map((d) => {
              if (!d) return h('span');
              const got = days[d] ?? null;
              return h('span', { class: `day${got !== null ? ' done' : ''}${d === day ? ' now' : ''}`, role: 'img', 'aria-label': T.today.day(Number(d.slice(8)), got) }, Number(d.slice(8)), got !== null && h('i', {}, '★'.repeat(got) || '·'));
            }))),
        other && button([icon('swap'), T.today.other], () => app.startToday(other), 'quiet')),
      h('div', { class: 'row foot' }, button([icon('play'), day in days ? T.today.again : T.today.play], () => app.startToday(id), 'big')),
    ];
  },

  records(app) {
    const book = getBook();
    return [
      bar(app, T.records),
      h('div', { class: 'scroll' },
        h('p', { class: 'total' }, icon('star'), T.recordsPage.total(totalStars(book), MOST_STARS)),
        LIST.map(({ id }) => h('section', { class: 'record' }, emblem(id), h('div', {}, h('h2', {}, T.g[id].name),
          LEVELS.map((n) => { const line = lineOf(book, id, n); return h('p', {}, h('b', {}, T.levels[n]), stars(line.stars), h('small', {}, bestText(id, line))); })))),
        h('p', { class: 'soft' }, T.recordsPage.note)),
      h('div', { class: 'row foot' }, button([icon('save'), T.recordsPage.backup], () => app.open('backup'), 'quiet')),
    ];
  },
};

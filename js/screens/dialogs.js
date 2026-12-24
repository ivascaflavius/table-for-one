// dialogs.js
// What opens on top of a screen. Each function returns { title, body, end }:
// only the body scrolls. The last button of `end` gets the focus. With `page` it
// fills the screen and has a way back instead of `end`.

import { loadPictures } from '../shell/pictures.js';
import { APP_VERSION } from '../version.js';
import { LANGUAGES, T, language } from '../text.js';
import { button, h } from '../shell/dom.js';
import { icon, stars } from '../shell/icons.js';
import { getSettings, saveSettings } from '../shell/settings.js';
import { getBook, restoreBook } from '../shell/profile.js';
import { totalStars } from '../shell/records.js';
import { ARRIVALS, hasArrived } from '../shell/cafe.js';
import { playSound, updateSound } from '../shell/audio.js';
import { linkFor, send } from '../shell/share.js';
import { readBackup, writeBackup } from '../shell/backup.js';
import { createDemo } from '../shell/demo.js';
import * as Updates from '../shell/updates.js';
import { loadGame } from '../games/index.js';

const PROFILE = 'https://github.com/ivascaflavius';
const SITE = 'https://ivascaflavius.github.io';
const link = (sign, label, href) => h('a', { class: 'btn quiet', href, target: '_blank', rel: 'noopener' }, icon(sign), label);

const choices = (label, options, chosen, pick) => h('div', { class: 'choice', role: 'group', 'aria-label': label }, h('span', {}, label),
  h('div', { class: 'row' }, Object.entries(options).map(([id, name]) => button(name, () => pick(id), 'quiet small', { 'aria-pressed': String(id === String(chosen)) }))));

const mute = (app) => button([icon('mute'), T.mute], () => { saveSettings({ muted: !getSettings().muted }); updateSound(); app.render(); }, 'quiet', { 'aria-pressed': String(getSettings().muted) });

const volumes = () => Object.entries(T.volumes).map(([id, label]) => h('label', { class: 'volume' }, h('span', {}, label), h('input', {
  type: 'range', min: 0, max: 100, step: 5, value: getSettings()[id],
  oninput: (e) => { saveSettings({ [id]: Number(e.target.value) }); updateSound(); },
  onchange: () => { if (id === 'sound') playSound('tap'); },
})));

const thingPicture = (id) => !['lights', 'cloth'].includes(id) && h('img', { src: `images/${id}.webp`, alt: '' });
const closing = (app, label = T.close) => [button([icon('close'), label], app.close, 'quiet')];

/** Sends a finished round, and says how that went on the button itself. */
async function shareRound(app, dialog) {
  const { game, round, state, result } = dialog;
  const url = linkFor(round, result.count, `${SITE}/table-for-one/`);
  const text = T.share[game.id](result.count);
  dialog.sent = await send({ title: T.title, text, url });
  dialog.text = `${text} ${url}`;
  if (app.dialogs.at(-1) !== dialog) return;
  app.render();
  if (dialog.sent === 'copied') setTimeout(() => { dialog.sent = null; if (app.dialogs.at(-1) === dialog) app.render(); }, 2000);
  return state;
}

// The game's code may still be on its way: the words are there at once, and the
// moving picture joins them.
function howBody(id) {
  const stage = h('div', { class: 'stage' });
  loadGame(id).then(async (game) => { await Promise.all([game.prepareDemo?.(), loadPictures(game.images)]); if (stage.isConnected) stage.replaceChildren(createDemo(game)); }).catch(() => {});
  return [stage, h('ol', { class: 'steps' }, T.g[id].how.map((line) => h('li', {}, line)))];
}

export const dialogs = {
  pause: (app) => ({
    title: T.paused,
    body: [
      button([icon('book'), T.how], () => app.open('how', { id: app.game }), 'quiet'),
      button([icon('again'), T.restart], () => app.ask(T.restartAsk, app.restart), 'quiet'),
      button([icon('gear'), T.settings], () => app.open('settings'), 'quiet'),
      mute(app),
      button([icon('menu'), T.menu], () => app.go('menu'), 'quiet'),
    ],
    end: [button([icon('play'), T.resume], app.close, 'big')],
  }),

  result(app, dialog) {
    const { game, round, state, result, news, arrived } = dialog;
    const canShare = !result.outcome && !round.seed.startsWith('my');
    return {
      kind: 'result',
      title: result.outcome ? T.result[result.outcome] : game.title,
      body: [
        h('div', { class: 'big-stars', role: 'img', 'aria-label': result.stars ? T.stars(result.stars) : T.result.noStars }, stars(result.stars)),
        !result.stars && h('p', {}, T.result.noStars),
        h('p', { class: 'lead' }, game.done(state, round)),
        !result.outcome && h('p', { class: 'soft' }, T.result.time(round.ms / 1000)),
        news.better && h('p', { class: 'good' }, T.result.better),
        news.today && h('p', { class: 'good' }, T.result.today),
        arrived.map((id) => h('p', { class: 'arrived' }, thingPicture(id), h('span', {}, T.result.arrived(T.cafe.things[id])))),
        dialog.sent === 'failed' && h('label', { class: 'copy' }, T.result.copyThis, h('textarea', { readonly: true, rows: 3 }, dialog.text)),
      ],
      end: [
        button([icon('menu'), T.menu], () => app.go('menu'), 'quiet'),
        canShare && button([icon(dialog.sent === 'copied' ? 'tick' : 'share'), dialog.sent === 'copied' ? T.result.copied : T.result.share], () => shareRound(app, dialog), 'quiet'),
        round.level < 2 && result.stars > 0 && button([icon('next'), T.next], () => app.startRound(game.id, { level: round.level + 1, sure: true }), 'quiet'),
        button([icon('again'), T.again], () => app.again(dialog)),
      ],
    };
  },

  how: (app, { id, game, act }) => ({
    kind: 'how',
    title: T.g[id || game.id].name,
    body: howBody(id || game.id),
    end: [button(act ? [icon('play'), T.play] : [icon('tick'), T.gotIt], () => { if (act) act(); else app.close(); })],
  }),

  ask: (app, { title, text, yes, act }) => ({
    title,
    body: [h('p', {}, text)],
    end: [button([icon('close'), T.cancel], app.close, 'quiet'), button([icon('tick'), yes], () => { app.close(); act(); })],
  }),
  note: (app, { title = T.title, text }) => ({ title, body: [h('p', {}, text)], end: closing(app) }),
  // A list a game brings itself: the drawers, the album.
  list: (app, { title, items }) => ({ kind: 'tall', title, body: items(), end: closing(app) }),
  wait: (app) => ({ title: T.title, body: [h('p', {}, T.g.jigsaw.loading)], end: closing(app, T.cancel) }),

  invited: (app, { game, link: from, fits }) => ({
    title: T.g[game.id].name,
    body: [
      h('p', {}, fits ? T.share.invited : T.share.gone),
      h('p', { class: 'soft' }, T.levels[from.level]),
      fits && from.count !== null && game.shared && h('p', {}, T.share.result(game.shared(from.count))),
      !fits && h('p', {}, T.share.newOne),
    ],
    end: [button([icon('close'), T.close], app.close, 'quiet'), button([icon('play'), T.play], () => { app.close(); app.startRound(game.id, { level: from.level, seed: fits ? from.seed : null }); })],
  }),

  cafe: (app) => {
    const total = totalStars(getBook());
    return {
      page: true,
      title: T.cafe.title,
      body: [h('p', { class: 'soft' }, T.cafe.note), h('ul', { class: 'arrivals' }, ARRIVALS.map(({ at, id }) => h('li', { class: hasArrived(id, total) ? 'here' : '' },
        thingPicture(id) || h('span'), h('span', {}, T.cafe.things[id]), icon(hasArrived(id, total) ? 'tick' : 'star'), h('small', {}, hasArrived(id, total) ? T.cafe.here : T.cafe.away(at)))))],
    };
  },

  settings: (app) => {
    const now = getSettings();
    const total = totalStars(getBook());
    const set = (change) => { saveSettings(change); app.applyLook(); updateSound(); app.render(); };
    const yesNo = { true: T.on, false: T.off };
    return {
      page: true,
      title: T.settings,
      body: [
        choices(T.language, LANGUAGES, language, (id) => { saveSettings({ language: id }); location.reload(); }),
        choices(T.theme, T.themes, now.theme, (theme) => set({ theme })),
        hasArrived('cloth', total) && choices(T.tableTop, T.tableTops, now.tableTop, (tableTop) => set({ tableTop })),
        ...volumes(),
        hasArrived('gramophone', total) && choices(T.tunes, T.tuneNames, now.tunes, (tunes) => set({ tunes })),
        choices(T.mute, yesNo, now.muted, (id) => set({ muted: id === 'true' })),
        choices(T.throwsSetting, yesNo, now.throws, (id) => set({ throws: id === 'true' })),
        choices(T.guidesSetting, yesNo, now.guides, (id) => set({ guides: id === 'true' })),
        Updates.canInstall() && h('div', { class: 'row' }, button([icon('save'), T.install], () => (Updates.isApple() ? app.open('note', { title: T.install, text: T.installApple }) : Updates.install()), 'quiet')),
      ],
    };
  },

  about: () => ({
    page: true,
    title: T.about,
    body: [
      h('p', {}, T.aboutPage.author),
      link('people', T.aboutPage.duels, `${SITE}/dozen-duels/`), link('person', T.aboutPage.profile, PROFILE), link('code', T.aboutPage.source, `${PROFILE}/table-for-one`),
      h('p', {}, T.aboutPage.privacy), h('p', {}, T.aboutPage.license), h('p', { class: 'soft' }, T.aboutPage.font), h('p', { class: 'soft' }, T.aboutPage.version(APP_VERSION)),
    ],
  }),

  backup(app, dialog) {
    const text = writeBackup(getBook());
    const restore = (from) => {
      const book = readBackup(from);
      if (book) restoreBook(book);
      dialog.said = book ? T.recordsPage.restored : T.recordsPage.bad;
      app.render();
    };
    const file = h('input', { type: 'file', accept: '.json,application/json,text/plain', class: 'hidden', tabindex: -1, onchange: async (e) => { if (e.target.files[0]) restore(await e.target.files[0].text()); } });
    const pasted = h('textarea', { rows: 2, 'aria-label': T.recordsPage.paste, placeholder: T.recordsPage.paste });
    return {
      page: true,
      title: T.recordsPage.backup,
      body: [
        h('p', { class: 'soft' }, T.recordsPage.backupNote),
        button([icon('save'), T.recordsPage.save], () => {
          const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
          h('a', { href: url, download: 'table-for-one-backup.json' }).click();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }, 'quiet'),
        button(dialog.copied ? [icon('tick'), T.result.copied] : [icon('copy'), T.recordsPage.copy], async () => {
          try { await navigator.clipboard.writeText(text); dialog.copied = true; } catch (err) { dialog.said = text; }
          app.render();
        }, 'quiet'),
        button([icon('load'), T.recordsPage.restore], () => file.click(), 'quiet'), file,
        pasted, button([icon('paste'), T.recordsPage.restorePasted], () => restore(pasted.value), 'quiet'),
        dialog.said && h('p', { class: 'good', role: 'status' }, dialog.said),
      ],
    };
  },
};

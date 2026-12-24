// play.js
// The screen a round is played on: the same frame for every game. The board
// itself belongs to the game's own view.

import { T } from '../text.js';
import { button, h } from '../shell/dom.js';
import { icon } from '../shell/icons.js';
import { createTimers } from '../shell/motion.js';
import { play, stateOf, undo, undoTo } from '../shell/round.js';
import { playSound } from '../shell/audio.js';

const MESSAGE_MS = 6000;

/**
 * onSave(round) after every change, onOver(round, state, result) at the end,
 * onPause() when the player asks for it, ask({title, text, yes}, act) for a question.
 */
export function createPlay({ game, round: begun, level, onSave, onOver, onPause, ask, say }) {
  const timers = createTimers();
  let round = begun;
  let state = stateOf(game, round);
  let over = false;
  let paused = false;
  let since = performance.now();
  let messageTimer = null;
  let waiting = null;

  const status = h('div', { class: 'status' });
  const message = h('div', { class: 'message' });
  const table = h('div', { class: 'table' });
  const undoButton = button([icon('undo'), T.undo], takeBack, 'tool');
  const hintButton = button([icon('hint'), T.hint], showHint, 'tool');
  const tools = h('div', { class: 'tools' }, game.canUndo && undoButton, game.hint && hintButton);
  const el = h('div', { class: `screen play game-${game.id}`, tabindex: -1 },
    h('header', { class: 'bar' }, h('h1', {}, T.g[game.id].name, h('small', {}, level)), status),
    message, table, tools);

  // Time only counts while the round is really being played.
  function clock() {
    const now = performance.now();
    if (!paused && !over && !document.hidden) round = { ...round, ms: round.ms + Math.min(now - since, 120000) };
    since = now;
  }

  function tell(text, ms = MESSAGE_MS) {
    timers.cancel(messageTimer);
    message.textContent = text;
    message.classList.toggle('there', !!text);
    if (text) { say(text); if (ms) messageTimer = timers.after(ms, () => tell(game.note?.(state) || '', 0)); }
  }

  function show(extra) {
    status.textContent = game.status(state, round);
    view.update(state, extra);
    undoButton.disabled = undoTo(game, round, state) < 0;
    hintButton.disabled = over;
  }

  function act(move, extra) {
    if (over || paused) return false;
    clock();
    const before = state;
    const next = play(game, round, state, move);
    if (next.state === state) return false;
    ({ round, state } = next);
    if (extra?.hint) round = { ...round, hints: round.hints + 1 };
    const sound = game.soundFor?.(before, state, move);
    if (sound) playSound(sound);
    const words = game.sayFor?.(before, state, move);
    if (words) say(words);
    settle(extra);
    return true;
  }

  function settle(extra) {
    const result = game.result(state, round);
    if (result) over = true;
    show(extra);
    if (!result) { onSave(round); wakeWaiter(); return; }
    tell('', 0);
    const ms = view.finish?.(result) ?? 600;
    playSound(result.stars ? 'win' : 'lose');
    onSave(null);
    timers.after(matchMedia('(prefers-reduced-motion: reduce)').matches ? 500 : ms, () => onOver(round, state, result));
  }

  // Against the waiter: he moves by himself, after a moment.
  function wakeWaiter() {
    timers.cancel(waiting);
    if (over || paused || !game.waiterMove || !game.waiterReady(state)) return;
    waiting = timers.after(game.waiterPause(state), () => act(game.waiterMove(state, round)));
  }

  function takeBack() {
    if (over || paused) return;
    clock();
    const next = undo(game, round, state);
    if (next.state === state) return;
    timers.cancel(waiting);
    ({ round, state } = next);
    playSound('back');
    tell(game.note?.(state) || '', 0);
    show({ undone: true });
    onSave(round);
    wakeWaiter();
  }

  function showHint() {
    if (over || paused) return;
    const hint = game.hint(state);
    if (!hint) return;
    if (game.hintMoves) act(hint.move, { hint: true, hinted: hint.cells });
    else {
      round = { ...round, hints: round.hints + 1 };
      onSave(round);
      playSound('tap');
      show({ hinted: hint.cells, hint });
    }
    if (!over) tell(game.hintText(hint), 9000);
  }

  const view = game.mount(table, {
    state, round, onMove: act, tell, say, sound: playSound,
    ask: (question, yes) => ask(question, yes),
  });
  if (view.tools) tools.append(...view.tools);
  tools.append(button([icon('pause'), T.pause], onPause, 'tool'));
  show();
  tell(game.note?.(state) || '', 0);
  wakeWaiter();

  return {
    el,
    get over() { return over; },
    get round() { clock(); return round; },
    get state() { return state; },
    pause() {
      if (paused || over) return;
      clock();
      paused = true;
      timers.cancel(waiting);
      onSave(round);
      view.pause?.();
    },
    resume() {
      if (!paused) return;
      paused = false;
      since = performance.now();
      wakeWaiter();
    },
    destroy() { timers.clear(); view.destroy(); },
  };
}

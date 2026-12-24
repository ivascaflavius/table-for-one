// The coin tray. Swipe anywhere around it.

import { button, draw, h } from '../../shell/dom.js';
import { icon } from '../../shell/icons.js';
import { createTimers } from '../../shell/motion.js';
import { T } from '../../text.js';
import { COSTS, canAfford, goalsReached, isStuck } from './rules.js';

const SLIDE_MS = 120;
const FAR = 26; // how many pixels make a swipe

const kind = (value) => Math.min(12, Math.log2(value));
const face = (value) => h('span', { class: 'coin', style: `background-position:${(kind(value) * 100) / 12}% 0` });

// The tip jar, with a coin in it for each tip.
const JAR = (n) => `<svg viewBox="0 0 44 52" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<ellipse cx="${[14, 29, 21][i % 3] + (i > 2 ? 1 : 0)}" cy="${43 - Math.floor(i / 3) * 9 - (i % 3 === 2 ? 4 : 0)}" rx="8.500" ry="4" fill="#e4b94c" stroke="#6b4a12" stroke-width="1.300"/>`).join('')}<path d="M10 6h24v5c5 2 7 5 7 10v22c0 4-2 6-6 6H9c-4 0-6-2-6-6V21c0-5 2-8 7-10z" fill="#dff1ee" fill-opacity=".3" stroke="#e9f5f2" stroke-width="1.800"/><path d="M9 5h26" stroke="#c79a4b" stroke-width="5" stroke-linecap="round"/><path d="M9 22v18" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".8"/></svg>`;

export function mount(root, { onMove, tell, ask, state: first }) {
  const t = T.g.change;
  const { size } = first;
  const timers = createTimers();
  const floor = h('div', { class: 'floor' }, Array.from({ length: size * size }, () => h('i')));
  const board = h('div', { class: 'board change', tabindex: 0, role: 'group', 'aria-label': t.board, style: `--cols:${size};--rows:${size}` }, floor);
  const goals = h('div', { class: 'goals' });
  const finish = button(T.finish, () => (goalsReached(state) === 3 || isStuck(state) ? onMove({ type: 'finish' }) : ask(t.finishAsk, () => onMove({ type: 'finish' }))), 'small');
  root.classList.add('with-goals');
  root.append(h('div', { class: 'goal-row' }, goals, finish), board);
  let state = first;
  let picking = null; // take | swap
  let chosen = null; // the first of two to swap
  const shown = new Map(); // coin id -> element

  // ---- tips
  const jar = h('span', { class: 'jar' });
  const help = (type, sign, label) => {
    const el = button([icon(sign), label, h('small', {}, '●'.repeat(COSTS[type]))], () => {
      if (type === 'undo') { stopPicking(); onMove({ type }); return; }
      if (picking === type) { stopPicking(); return; }
      picking = type;
      chosen = null;
      tell(type === 'take' ? t.pickTake : t.pickSwap, 0);
      show();
    }, 'tool', { 'aria-label': `${label}, ${t.costs(COSTS[type])}` });
    return el;
  };
  const helps = first.helps ? { undo: help('undo', 'undo', t.helpUndo), take: help('take', 'take', t.helpTake), swap: help('swap', 'swap', t.helpSwap) } : {};
  function stopPicking() { if (!picking) return; picking = null; chosen = null; tell('', 0); show(); }

  function pick(cell) {
    if (!state.coins.some((coin) => coin.cell === cell)) return;
    if (picking === 'take') { picking = null; tell('', 0); onMove({ type: 'take', cell }); return; }
    if (chosen === null) { chosen = cell; show(); return; }
    const move = { type: 'swap', a: chosen, b: cell };
    chosen = null;
    if (cell === move.a) { show(); return; }
    if (onMove(move)) { picking = null; tell('', 0); }
    show();
  }

  // ---- swiping
  let press = null;
  const go = (dir) => { if (picking) stopPicking(); onMove({ type: 'swipe', dir }); };
  const down = (e) => { if (!e.button && !e.target.closest('button:not(.piece)')) press = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
  const move = (e) => {
    if (press?.id !== e.pointerId || picking) return;
    const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < FAR) return;
    press = null;
    go(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
  };
  const up = (e) => {
    if (press?.id !== e.pointerId) return;
    press = null;
    if (!picking) return;
    const box = floor.getBoundingClientRect();
    const [x, y] = [Math.floor(((e.clientX - box.left) / box.width) * size), Math.floor(((e.clientY - box.top) / box.height) * size)];
    if (x >= 0 && x < size && y >= 0 && y < size) pick(y * size + x);
  };
  root.addEventListener('pointerdown', down);
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', () => { press = null; });

  // Keys work wherever the focus is, but not behind a dialog. While picking,
  // they move between the coins.
  let cursor = 0;
  const keys = (e) => {
    const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
    if (document.querySelector('.sheet') || !root.isConnected) return;
    if (picking && (dir || e.key === 'Enter' || e.key === ' ')) {
      if (!dir && document.activeElement !== board) return;
      e.preventDefault();
      if (!dir) { pick(cursor); return; }
      const [x, y] = [cursor % size, Math.floor(cursor / size)];
      cursor = { left: x ? cursor - 1 : cursor, right: x < size - 1 ? cursor + 1 : cursor, up: y ? cursor - size : cursor, down: y < size - 1 ? cursor + size : cursor }[dir];
      board.focus();
      show();
    } else if (dir) { e.preventDefault(); go(dir); }
  };
  document.addEventListener('keydown', keys);

  // ---- drawing
  const place = (el, cell) => { el.style.setProperty('--x', cell % size); el.style.setProperty('--y', Math.floor(cell / size)); };
  function show() {
    for (const [type, el] of Object.entries(helps)) { el.disabled = !canAfford(state, type); el.setAttribute('aria-pressed', String(picking === type)); }
    jar.replaceChildren(draw(JAR(state.tips)), `${t.tips} ${state.tips}`);
    board.classList.toggle('picking', !!picking);
    for (const [id, el] of shown) { const coin = state.coins.find((c) => c.id === id); el.classList.toggle('chosen', !!coin && coin.cell === chosen); el.classList.toggle('cursor', !!picking && !!coin && coin.cell === cursor && document.activeElement === board); }
    const reached = goalsReached(state);
    goals.replaceChildren(...state.goals.map((goal, i) => h('span', { class: `goal${i < reached ? ' done' : ''}` }, face(goal), i < reached && icon('tick'))), ...(state.helps ? [jar] : []));
    finish.hidden = !reached && !isStuck(state);
  }

  function update(next) {
    const before = state;
    state = next;
    timers.clear();
    root.querySelectorAll('.leaving').forEach((el) => el.remove());
    const make = (coin, extra = '') => { const el = h('div', { class: `piece ${extra}` }, face(coin.value)); place(el, coin.cell); floor.append(el); return el; };
    const gone = new Map(next.gone.map((coin) => [coin.id, coin]));
    const now = new Set(next.coins.map((coin) => coin.id));
    for (const [id, el] of shown) {
      if (now.has(id)) continue;
      shown.delete(id);
      if (gone.has(id)) { place(el, gone.get(id).cell); el.classList.add('leaving'); timers.after(SLIDE_MS, () => el.remove()); } else el.remove();
    }
    for (const coin of next.coins) {
      const el = shown.get(coin.id);
      if (el) place(el, coin.cell);
      else shown.set(coin.id, make(coin, next === before ? '' : coin.joined && next.gone.length ? 'joined' : coin.id === next.fresh ? 'fresh' : ''));
    }
    show();
    const reached = goalsReached(next);
    if (next !== before) {
      if (isStuck(next)) tell(t.stuckHelp, 0);
      else if (reached === 3 && goalsReached(before) < 3) tell(t.reached, 0);
      else if (isStuck(before)) tell('', 0);
    }
    board.setAttribute('aria-label', `${t.board} ${Array.from({ length: size }, (_, y) => t.row(Array.from({ length: size }, (__, x) => next.coins.find((c) => c.cell === y * size + x)?.value))).join('; ')}`);
  }
  update(first);

  return {
    update,
    tools: Object.values(helps),
    spot: () => board,
    finish() { board.classList.add('won'); return 1000; },
    destroy() { timers.clear(); document.removeEventListener('keydown', keys); },
  };
}

// The Tic-Tac-Toe board.

import { arrowKeys, draw, h } from '../../shell/dom.js';
import { createTimers } from '../../shell/motion.js';
import { createVersus } from '../../shell/versus.js';
import { T } from '../../text.js';

export const RECAP_MS = 1700; // how long a finished round stays in view
const MARKS = {
  you: '<svg viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke-linecap="round"><g stroke="#4d130c" stroke-width="13"><path d="M16 16l28 28M44 16L16 44"/></g><g stroke="#c4473a" stroke-width="8"><path class="s1" d="M16 16l28 28"/><path class="s2" d="M44 16L16 44"/></g></svg>',
  him: '<svg viewBox="0 0 60 60" aria-hidden="true" fill="none"><circle cx="30" cy="30" r="15" stroke="#5a4212" stroke-width="13"/><circle class="s1" cx="30" cy="30" r="15" stroke="#e3bd58" stroke-width="8"/></svg>',
};

export function mount(root, ctx) {
  const t = T.g.noughts;
  const { onMove, tell } = ctx;
  const timers = createTimers();
  let state = ctx.state;
  let recap = false;
  const cells = Array.from({ length: 9 }, (_, cell) => h('button', { type: 'button', class: 'cell', onclick: () => {
    if (recap) { endRecap(); return; }
    onMove({ type: 'place', cell, who: 'you' });
  } }));
  const board = h('div', { class: 'board felt noughts', style: '--cols:3;--rows:3' }, cells);
  const versus = createVersus(root, board, ctx);
  arrowKeys(board, cells, 3);

  function paint(marks, line) {
    cells.forEach((el, i) => {
      const who = marks[i] || '';
      if (el.dataset.who !== who) { el.dataset.who = who; el.replaceChildren(...(who ? [draw(MARKS[who])] : [])); }
      el.classList.toggle('line', !!line?.includes(i));
      el.setAttribute('aria-label', t.cell(Math.floor(i / 3) + 1, (i % 3) + 1, { you: t.you, him: t.him }[who] || t.free));
    });
    board.classList.toggle('mine', state.phase === 'play' && state.turn === 'you' && !recap);
  }
  function endRecap() {
    timers.clear();
    recap = false;
    paint(state.phase === 'throw' ? state.last.board : state.board, null);
    if (state.phase === 'throw') versus.ask();
  }

  function update(next, { undone = false } = {}) {
    const ended = next.last !== state.last && !undone ? next.last : null;
    state = next;
    timers.clear();
    versus.update(next);
    recap = !!ended && next.phase !== 'done';
    paint(ended ? ended.board : next.phase === 'play' ? next.board : next.last?.board || next.board, ended?.line);
    if (!recap) return;
    tell(ended.winner === 'you' ? t.roundWon : ended.winner ? t.roundLost : t.roundDrawn, 2600);
    if (ended.winner === 'you') versus.waiter.says('good');
    timers.after(RECAP_MS, endRecap);
  }
  update(state);

  return {
    update,
    spot: (move) => cells[move.cell],
    finish: (result) => versus.end(state, result.outcome),
    destroy() { timers.clear(); versus.destroy(); },
  };
}

// The drawer. Blocks are dragged along their length.

import { draw, h } from '../../shell/dom.js';
import { T } from '../../text.js';
import { SIZE, room } from './rules.js';

const KEY = '<svg viewBox="0 0 120 60" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#4a3210" stroke-width="13"><circle cx="28" cy="30" r="14"/><path d="M42 30h64M88 30v14M102 30v14"/></g><g stroke="#f0cb67" stroke-width="7"><circle cx="28" cy="30" r="14"/><path d="M42 30h64M88 30v14M102 30v14"/></g></svg>';

export function mount(root, { onMove, state: first }) {
  const t = T.g.blocks;
  const floor = h('div', { class: 'floor' });
  const board = h('div', { class: 'board blocks', style: `--cols:${SIZE};--rows:${SIZE}` }, floor, h('div', { class: 'gap' }));
  const target = h('div', { class: 'target', hidden: true });
  root.append(board);
  let state = first;
  let drag = null; // { n, id, from, at, low, high }

  const blocks = first.blocks.map(({ long, across }, n) => {
    const el = h('button', { type: 'button', class: `block ${across ? 'across' : 'down'} long${long} wood${n % 4}${n ? '' : ' key'}`, style: `--long:${long}` }, !n && draw(KEY));
    el.addEventListener('pointerdown', (e) => {
      if (drag || e.button) return;
      const [low, high] = room(state.blocks, n);
      const at = across ? state.blocks[n].x : state.blocks[n].y;
      drag = { n, id: e.pointerId, from: across ? e.clientX : e.clientY, start: at, at, low, high, cell: floor.clientWidth / SIZE };
      el.setPointerCapture(e.pointerId);
      el.classList.add('held');
    });
    el.addEventListener('pointermove', (e) => {
      if (drag?.n !== n || e.pointerId !== drag.id) return;
      drag.at = Math.max(drag.low, Math.min(drag.high, drag.start + ((across ? e.clientX : e.clientY) - drag.from) / drag.cell));
      el.style.setProperty(across ? '--x' : '--y', drag.at);
    });
    const drop = (e) => {
      if (drag?.n !== n || e.pointerId !== drag.id) return;
      const to = Math.round(drag.at);
      drag = null;
      el.classList.remove('held');
      if (!onMove({ type: 'slide', block: n, to })) place(el, state.blocks[n]);
    };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', (e) => { if (drag?.n === n && drag.id === e.pointerId) { drag = null; el.classList.remove('held'); place(el, state.blocks[n]); } });
    el.addEventListener('keydown', (e) => {
      const by = across ? { ArrowLeft: -1, ArrowRight: 1 }[e.key] : { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!by) return;
      e.preventDefault();
      onMove({ type: 'slide', block: n, to: (across ? state.blocks[n].x : state.blocks[n].y) + by });
    });
    return el;
  });
  floor.append(target, ...blocks);

  function place(el, { x, y }) { el.style.setProperty('--x', x); el.style.setProperty('--y', y); }

  function update(next, { hint = null } = {}) {
    state = next;
    blocks.forEach((el, n) => {
      const block = next.blocks[n];
      place(el, block);
      el.classList.toggle('hinted', hint?.move.block === n);
      el.setAttribute('aria-label', `${n ? t.block(n) : t.key}, ${t.at(block.y + 1, block.x + 1, block.across)}`);
    });
    target.hidden = !hint;
    if (hint) {
      const { long, across, x, y } = next.blocks[hint.move.block];
      target.style.cssText = `--x:${across ? hint.move.to : x};--y:${across ? y : hint.move.to};--w:${across ? long : 1};--h:${across ? 1 : long}`;
    }
  }
  update(first);

  return {
    update,
    spot: (move) => blocks[move.block],
    finish() { board.classList.add('out'); return 1100; },
    destroy() {},
  };
}

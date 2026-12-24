// The jigsaw table: one canvas with the board and the tray on it.

import { button, calm, h, watchSize } from '../../shell/dom.js';
import { icon } from '../../shell/icons.js';
import { T } from '../../text.js';
import { cut, pathOf } from './cut.js';
import { fits, homeOf, isEdge } from './rules.js';

const ROOM = 0.32; // how much of a piece its knobs may stick out
const QUARTER = Math.PI / 2;
const WALL = 9; // of the box the loose pieces lie in

export function mount(root, { onMove, tell, say, ask, state: first, image, materials }) {
  const t = T.g.jigsaw;
  const canvas = h('canvas', { class: 'jigsaw', tabindex: 0, role: 'application', 'aria-label': t.board });
  const look = h('button', { type: 'button', class: 'look', hidden: true, 'aria-label': T.close, onclick: () => { look.hidden = true; } });
  let ctx = canvas.getContext('2d');
  // The piece being dragged is a picture of its own above the board, so that
  // only it has to move and the rest isn't painted again.
  const carried = h('div', { class: 'carried', hidden: true });
  root.append(canvas, carried, look);

  let state = first;
  let lay = null; // the sizes of everything, in CSS pixels
  let art = []; // each piece, drawn once: { canvas, path }
  let scroll = 0;
  let speed = 0;
  let edges = false;
  let chosen = null; // tapped, or chosen with the keys
  let held = null; // { piece, x, y, k, near } in pixels while dragged
  let backdrop = null; // the frame, the cloth and the box, painted once
  let tiny = new Map(); // the pieces as they lie in the box, with their shadows
  let press = null;
  let keys = null; // { c, r } while a piece is carried with the keys
  let frame = 0;
  let glow = null; // { piece, until }
  let finished = 0;
  const moving = new Map(); // piece -> where it was, to glide from
  const dpr = Math.min(2, devicePixelRatio || 1);

  const inTray = () => state.tray.filter((i) => !state.pieces[i].placed && !state.pieces[i].at && held?.piece !== i && (!edges || isEdge(state, i)));
  const loose = () => state.pieces.map((p, i) => i).filter((i) => state.pieces[i].at && !state.pieces[i].placed && held?.piece !== i);

  // ---- sizes
  function measure(width, height) {
    if (!width || !height) return;
    const side = width > height;
    const tray = Math.round(Math.max(76, Math.min(150, (side ? width : height) * 0.2)));
    const rim = Math.round(Math.max(12, Math.min(26, Math.min(width, height) * 0.042))); // the gilded frame
    const around = 2 * rim + 4;
    const [roomW, roomH] = [side ? width - tray - around - 12 : width - around, side ? height - around - 6 : height - tray - around - 12];
    const ratio = image.width / image.height;
    const boardW = Math.min(roomW, roomH * ratio);
    const boardH = boardW / ratio;
    const [w, hh] = [boardW / state.cols, boardH / state.rows];
    const slot = tray - 10;
    lay = {
      width, height, side, rim, boardW, boardH, w, h: hh, slot,
      x: side ? rim + 2 + (roomW - boardW) / 2 : (width - boardW) / 2, y: side ? (height - boardH) / 2 - 2 : rim + 2 + (roomH - boardH) / 2,
      tray: side ? { x: width - tray - 2, y: 2, w: tray, h: height - 4 } : { x: 2, y: height - tray - 2, w: width - 4, h: tray },
      small: Math.min(1, (slot * 0.94) / (Math.max(w, hh) * (1 + ROOM * 1.55))),
    };
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    drawPieces();
    tiny = new Map();
    drawBackdrop();
    draw();
  }

  function drawPieces() {
    const { w, h: ph, boardW, boardH } = lay;
    const shape = cut(state, w, ph);
    const out = Math.min(w, ph) * ROOM;
    art = state.pieces.map((_, i) => {
      const [x, y] = [(i % state.cols) * w - out, Math.floor(i / state.cols) * ph - out];
      const [cw, ch] = [w + 2 * out, ph + 2 * out];
      const one = Object.assign(document.createElement('canvas'), { width: Math.ceil(cw * dpr), height: Math.ceil(ch * dpr) });
      const c = one.getContext('2d');
      const path = pathOf(shape(i), -x, -y, dpr);
      c.save();
      c.clip(path);
      c.drawImage(image, -x * dpr, -y * dpr, boardW * dpr, boardH * dpr);
      // Cardboard: light from the top left, shade at the bottom right.
      c.lineWidth = 3 * dpr;
      c.strokeStyle = 'rgb(255 255 255 / .4)';
      c.translate(dpr, dpr);
      c.stroke(path);
      c.strokeStyle = 'rgb(0 0 0 / .35)';
      c.translate(-2 * dpr, -2 * dpr);
      c.stroke(path);
      c.restore();
      c.lineWidth = dpr * 0.9;
      c.strokeStyle = 'rgb(40 24 12 / .75)';
      c.stroke(path);
      return { canvas: one, w: cw, h: ch, path };
    });
  }

  // A painted frame around a space. Its corners keep their shape and the sides
  // stretch between them. `thick` and `corner` are measured in the picture.
  function framed(x, y, w, hh, rim, art, thick, corner) {
    const [left, top, wide, high] = [x - rim, y - rim, w + 2 * rim, hh + 2 * rim];
    ctx.save();
    ctx.shadowColor = 'rgb(0 0 0 / .55)'; ctx.shadowBlur = 14 * dpr; ctx.shadowOffsetY = 7 * dpr;
    ctx.fillStyle = '#2a160b';
    ctx.fillRect(left + 2, top + 5, wide - 4, high - 4);
    ctx.restore();
    const c = (corner * rim) / thick;
    const size = art.width;
    const cuts = [0, corner, size - corner, size];
    const [across, down] = [[left, left + c, left + wide - c, left + wide], [top, top + c, top + high - c, top + high]];
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) {
      if (r !== 1 || q !== 1) ctx.drawImage(art, cuts[q], cuts[r], cuts[q + 1] - cuts[q], cuts[r + 1] - cuts[r], across[q], down[r], across[q + 1] - across[q], down[r + 1] - down[r]);
    }
  }
  // Green cloth, sunk a little deeper than what's around it.
  function lined(x, y, w, hh, dark = 0) {
    ctx.drawImage(materials.felt, 0, 0, materials.felt.width, Math.min(materials.felt.height, (materials.felt.width * hh) / w), x, y, w, hh);
    if (dark) { ctx.fillStyle = `rgb(0 0 0 / ${dark})`; ctx.fillRect(x, y, w, hh); }
    const shadow = ctx.createLinearGradient(0, y, 0, y + 16);
    shadow.addColorStop(0, 'rgb(0 0 0 / .55)'); shadow.addColorStop(1, 'rgb(0 0 0 / 0)');
    ctx.fillStyle = shadow; ctx.fillRect(x, y, w, 16);
  }
  function drawBackdrop() {
    const { x, y, boardW, boardH, tray } = lay;
    backdrop = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
    const onScreen = ctx;
    ctx = backdrop.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    framed(x, y, boardW, boardH, lay.rim, materials['frame-gilded'], 66, 144);
    lined(x, y, boardW, boardH);
    framed(tray.x + WALL, tray.y + WALL, tray.w - 2 * WALL, tray.h - 2 * WALL, WALL, materials['frame-mahogany'], 63, 68);
    lined(tray.x + WALL, tray.y + WALL, tray.w - 2 * WALL, tray.h - 2 * WALL, 0.35);
    ctx = onScreen;
  }
  function inBox(i) {
    const { turn } = state.pieces[i];
    const key = `${i}/${turn}`;
    if (!tiny.has(key)) {
      const { canvas: one, w, h: ph } = art[i];
      const side = Math.ceil((Math.hypot(w, ph) * lay.small + 8) * dpr);
      const small = Object.assign(document.createElement('canvas'), { width: side, height: side });
      const c = small.getContext('2d');
      c.scale(dpr, dpr);
      c.translate(side / dpr / 2, side / dpr / 2);
      c.shadowColor = 'rgb(0 0 0 / .5)'; c.shadowBlur = 3 * dpr; c.shadowOffsetY = 1.5 * dpr;
      c.rotate(turn * QUARTER);
      c.drawImage(one, (-w / 2) * lay.small, (-ph / 2) * lay.small, w * lay.small, ph * lay.small);
      tiny.set(key, small);
    }
    return tiny.get(key);
  }
  function put(i, x, y, k = 1, lift = 0) {
    const { canvas: one, w, h: ph } = art[i];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(state.pieces[i].turn * QUARTER);
    if (lift) { ctx.shadowColor = 'rgb(0 0 0 / .5)'; ctx.shadowBlur = lift * dpr; ctx.shadowOffsetY = lift * 0.6 * dpr; }
    ctx.drawImage(one, (-w / 2) * k, (-ph / 2) * k, w * k, ph * k);
    ctx.restore();
  }
  const middle = (at) => ({ x: lay.x + at.x * lay.w, y: lay.y + at.y * lay.h });
  const slotAt = (n) => (lay.side ? { x: lay.tray.x + lay.tray.w / 2, y: lay.tray.y + lay.slot * (n + 0.5) + 5 - scroll } : { x: lay.tray.x + lay.slot * (n + 0.5) + 5 - scroll, y: lay.tray.y + lay.tray.h / 2 });
  const longest = () => Math.max(0, inTray().length * lay.slot + 10 - (lay.side ? lay.tray.h : lay.tray.w));

  // ---- drawing, only while something moves
  function draw() { if (!frame && lay) frame = requestAnimationFrame(paint); }
  function paint(now) {
    frame = 0;
    let more = false;
    const { x, y, boardW, boardH, tray } = lay;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lay.width, lay.height);

    ctx.drawImage(backdrop, 0, 0, lay.width, lay.height);
    if (state.ghost) { ctx.globalAlpha = 0.26; ctx.drawImage(image, x, y, boardW, boardH); ctx.globalAlpha = 1; }

    state.pieces.forEach((p, i) => {
      if (!p.placed || moving.get(i)?.slow) return;
      let { x: px, y: py } = middle(homeOf(state, i));
      const from = moving.get(i);
      if (from) {
        const part = Math.min(1, (now - from.since) / 130);
        px = from.x + (px - from.x) * part;
        py = from.y + (py - from.y) * part;
        if (part < 1) more = true; else moving.delete(i);
      }
      put(i, px, py);
    });
    if (glow) {
      const left = (glow.until - now) / 450;
      if (left > 0) {
        const { w, h: ph, path } = art[glow.piece];
        const at = middle(homeOf(state, glow.piece));
        ctx.save();
        ctx.translate(at.x - w / 2, at.y - ph / 2);
        ctx.scale(1 / dpr, 1 / dpr);
        ctx.globalAlpha = left;
        ctx.lineWidth = 5 * dpr;
        ctx.strokeStyle = '#ffe7a3';
        ctx.stroke(path);
        ctx.restore();
        more = true;
      } else glow = null;
    }
    for (const i of loose()) { const at = middle(state.pieces[i].at); put(i, at.x, at.y, 1, 4); if (chosen === i) ringAt(at, lay.w); }

    if (finished) {
      const part = Math.min(1, (now - finished) / 700);
      ctx.globalAlpha = part;
      ctx.drawImage(image, x, y, boardW, boardH);
      ctx.globalAlpha = 1;
      if (part < 1) more = true;
    } else {
      ctx.save();
      ctx.beginPath(); ctx.rect(tray.x + WALL, tray.y + WALL, tray.w - 2 * WALL, tray.h - 2 * WALL);
      ctx.clip();
      inTray().forEach((i, n) => {
        const at = slotAt(n);
        const along = lay.side ? at.y : at.x;
        if (along < -lay.slot || along > (lay.side ? lay.height : lay.width) + lay.slot) return;
        if (chosen === i) ringAt(at, lay.slot * 0.96);
        const small = inBox(i);
        const half = small.width / dpr / 2;
        ctx.drawImage(small, at.x - half, at.y - half, 2 * half, 2 * half);
      });
      ctx.restore();
    }
    for (const [i, from] of moving) {
      if (!from.slow || !state.pieces[i].placed) continue;
      const to = middle(homeOf(state, i));
      const part = Math.min(1, (now - from.since) / 380);
      const ease = 1 - (1 - part) ** 3;
      put(i, from.x + (to.x - from.x) * ease, from.y + (to.y - from.y) * ease, lay.small + (1 - lay.small) * ease, 8 * (1 - part));
      if (part >= 1) moving.delete(i);
      more = true;
    }
    if (keys && chosen !== null) {
      ctx.strokeStyle = '#ffe7a3';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + keys.c * lay.w, y + keys.r * lay.h, lay.w, lay.h);
    }
    // Close enough to click in: its place lights up.
    if (held?.near) {
      const { w, h: ph, path } = art[held.piece];
      const at = middle(homeOf(state, held.piece));
      ctx.save();
      ctx.translate(at.x - w / 2, at.y - ph / 2);
      ctx.scale(1 / dpr, 1 / dpr);
      ctx.fillStyle = 'rgb(255 231 163 / .3)'; ctx.fill(path);
      ctx.strokeStyle = 'rgb(255 231 163 / .9)'; ctx.lineWidth = 2.5 * dpr; ctx.stroke(path);
      ctx.restore();
    }

    if (Math.abs(speed) > 0.3 && !press) {
      scroll = Math.max(0, Math.min(longest(), scroll + speed));
      speed *= 0.94;
      more = true;
    }
    if (more) draw();
  }
  function ringAt({ x, y }, size) {
    ctx.fillStyle = 'rgb(255 231 163 / .35)';
    ctx.strokeStyle = '#ffe7a3';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - size / 2, y - size / 2, size, size, 8); ctx.fill(); ctx.stroke();
  }

  // ---- fingers and the mouse
  const inside = ({ x, y, w, h: hh }, px, py) => px >= x && px <= x + w && py >= y && py <= y + hh;
  function looseAt(px, py) {
    return loose().reverse().find((i) => { const at = middle(state.pieces[i].at); const [a, b] = state.pieces[i].turn % 2 ? [lay.h, lay.w] : [lay.w, lay.h]; return Math.abs(px - at.x) < a * 0.56 && Math.abs(py - at.y) < b * 0.56; });
  }
  const trayAt = (px, py) => (inside(lay.tray, px, py) ? inTray()[Math.floor(((lay.side ? py - lay.tray.y : px - lay.tray.x) - 5 + scroll) / lay.slot)] : undefined);
  const spotOf = (e) => { const box = canvas.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; };

  function pickUp(piece, k, x, y) {
    held = { piece, k, x, y, near: false };
    const { canvas: one, w, h: ph } = art[piece];
    const copy = Object.assign(document.createElement('canvas'), { width: one.width, height: one.height });
    copy.getContext('2d').drawImage(one, 0, 0);
    copy.style.cssText = `width:${w}px;height:${ph}px;margin:${-ph / 2}px 0 0 ${-w / 2}px;--turn:${state.pieces[piece].turn * 90}deg;--from:${k}`;
    carried.replaceChildren(copy);
    carried.hidden = false;
    carry(x, y);
    draw(); // once, without it
  }
  function carry(x, y) {
    held.x = x;
    held.y = y;
    carried.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    const near = fits(state, held.piece, { x: (x - lay.x) / lay.w, y: (y - lay.y) / lay.h, turn: state.pieces[held.piece].turn });
    if (near !== held.near) { held.near = near; draw(); }
  }
  function letGo() { held = null; carried.hidden = true; carried.replaceChildren(); }

  function drop(piece, px, py) {
    const { turn } = state.pieces[piece];
    if (inside(lay.tray, px, py)) { onMove({ type: 'tray', piece, turn }); return; }
    const round = (n) => Math.round(n * 1000) / 1000;
    onMove({ type: 'put', piece, x: round(Math.max(0, Math.min(state.cols, (px - lay.x) / lay.w))), y: round(Math.max(0, Math.min(state.rows, (py - lay.y) / lay.h))), turn });
  }
  function turnPiece(piece) {
    const p = state.pieces[piece];
    const turn = (p.turn + 1) % 4;
    onMove(p.at ? { type: 'put', piece, ...p.at, turn } : { type: 'tray', piece, turn });
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (press || e.button || !lay || finished) return;
    const [x, y] = spotOf(e);
    const piece = looseAt(x, y) ?? trayAt(x, y);
    press = { id: e.pointerId, x, y, piece, fromTray: inside(lay.tray, x, y), scroll, at: scroll, moved: false, high: e.pointerType === 'touch' ? 34 : 0 };
    speed = 0;
    keys = null;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (press?.id !== e.pointerId) return;
    const [x, y] = spotOf(e);
    const [dx, dy] = [x - press.x, y - press.y];
    if (!held && !press.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      press.moved = true;
      // From the tray, only a move towards the board picks a piece up. The rest scrolls.
      const [out, along] = lay.side ? [-dx, Math.abs(dy)] : [-dy, Math.abs(dx)];
      if (press.piece !== undefined && (!press.fromTray || out > along * 0.8 || !longest())) {
        chosen = null;
        pickUp(press.piece, press.fromTray ? lay.small : 1, x, y - press.high);
        return;
      }
    }
    if (held) { carry(x, y - press.high); return; }
    if (press.fromTray) {
      const next = Math.max(0, Math.min(longest(), press.scroll - (lay.side ? dy : dx)));
      speed = next - scroll;
      if (inside(lay.tray, x, y)) scroll = next;
      // Turning towards the board, or leaving the tray, still picks it up.
      const [out, along] = lay.side ? [-dx, Math.abs(dy)] : [-dy, Math.abs(dx)];
      if (press.piece !== undefined && ((out > 30 && out > along * 1.5) || (out > 0 && !inside(lay.tray, x, y)))) pickUp(press.piece, lay.small, x, y - press.high);
    }
    draw();
  });
  canvas.addEventListener('pointerup', (e) => {
    if (press?.id !== e.pointerId) return;
    const [x, y] = spotOf(e);
    const { piece, moved } = press;
    press = null;
    if (held) {
      const { piece: dropped, x: hx, y: hy } = held;
      letGo();
      moving.set(dropped, { x: hx, y: hy, since: performance.now() });
      drop(dropped, hx, inside(lay.tray, x, y) ? y : hy);
      scroll = Math.min(scroll, longest());
    } else if (!moved) {
      if (piece !== undefined) { chosen = piece; if (state.turned) turnPiece(piece); } else if (chosen !== null && inside({ x: lay.x, y: lay.y, w: lay.boardW, h: lay.boardH }, x, y)) {
        const to = middle({ x: Math.floor((x - lay.x) / lay.w) + 0.5, y: Math.floor((y - lay.y) / lay.h) + 0.5 });
        const what = chosen;
        chosen = null;
        moving.set(what, { x: to.x, y: to.y - 12, since: performance.now() });
        drop(what, to.x, to.y);
      }
    }
    draw();
  });
  canvas.addEventListener('pointercancel', () => { press = null; letGo(); draw(); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); scroll = Math.max(0, Math.min(longest(), scroll + e.deltaY + e.deltaX)); draw(); }, { passive: false });

  // ---- keys
  function reveal(piece) {
    const n = inTray().indexOf(piece);
    const view = lay.side ? lay.tray.h : lay.tray.w;
    if (n >= 0) scroll = Math.max(0, Math.min(longest(), Math.min(n * lay.slot, Math.max(scroll, (n + 1) * lay.slot - view + 10))));
  }
  canvas.addEventListener('keydown', (e) => {
    if (!lay || finished) return;
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const all = [...inTray(), ...loose()];
    if (by && keys) {
      keys = { c: Math.max(0, Math.min(state.cols - 1, keys.c + by[0])), r: Math.max(0, Math.min(state.rows - 1, keys.r + by[1])) };
      say(t.place(keys.r + 1, keys.c + 1));
    } else if (by) {
      const n = Math.max(0, Math.min(all.length - 1, all.indexOf(chosen) + (by[0] || by[1])));
      chosen = all[n] ?? null;
      reveal(chosen);
      say(t.piece(n + 1, all.length));
    } else if (e.key.toLowerCase() === 't' && chosen !== null && state.turned) turnPiece(chosen);
    else if ((e.key === 'Enter' || e.key === ' ') && chosen !== null) {
      if (!keys) { keys = { c: 0, r: 0 }; say(t.place(1, 1)); } else {
        const { c, r } = keys;
        const what = chosen;
        keys = null;
        const before = state.done;
        onMove({ type: 'put', piece: what, x: c + 0.5, y: r + 0.5, turn: state.pieces[what].turn });
        say(state.done > before ? t.right : t.wrong);
        if (state.done > before) chosen = null;
      }
    } else if (e.key === 'Escape' && keys) keys = null;
    else return;
    e.preventDefault();
    draw();
  });

  // ---- tools
  const edgeButton = button([icon('edges'), t.edges], () => { edges = !edges; scroll = 0; edgeButton.setAttribute('aria-pressed', String(edges)); draw(); }, 'tool', { 'aria-pressed': 'false' });
  const ghostButton = button([icon('ghost'), t.ghost], () => ask(t.ghostAsk, () => onMove({ type: 'ghost' })), 'tool');
  const lookButton = button([icon('look'), t.look], () => { look.hidden = !look.hidden; }, 'tool');
  const whole = h('canvas', { width: image.width, height: image.height });
  whole.getContext('2d').drawImage(image, 0, 0);
  look.append(whole);

  const stop = watchSize(root, measure);
  const dark = matchMedia('(prefers-color-scheme: dark)');
  dark.addEventListener('change', draw);

  function update(next) {
    const placed = next.pieces.findIndex((p, i) => p.placed && !state.pieces[i].placed);
    if (placed >= 0 && next !== state) { glow = calm() ? null : { piece: placed, until: performance.now() + 450 }; if (chosen === placed) chosen = null; }
    // One that wasn't dragged, but placed by a hint: let it glide out of the tray.
    if (placed >= 0 && next !== state && lay && !calm() && !moving.has(placed)) {
      const n = inTray().indexOf(placed);
      const from = state.pieces[placed].at ? middle(state.pieces[placed].at) : n < 0 ? null : slotAt(n);
      if (from) moving.set(placed, { ...from, since: performance.now(), slow: true });
    }
    state = next;
    ghostButton.disabled = state.ghost;
    // Once only inner pieces are left, showing the edges would show nothing.
    if (edges && lay && !inTray().length) { edges = false; edgeButton.setAttribute('aria-pressed', 'false'); }
    if (lay) scroll = Math.min(scroll, longest());
    draw();
  }

  return {
    update,
    tools: [edgeButton, ghostButton, lookButton],
    /** Where a piece goes, for the finger in how to play. */
    spot(move) {
      if (!lay) return canvas;
      const box = canvas.getBoundingClientRect();
      const at = middle(homeOf(state, move.piece));
      return { left: box.left + at.x, top: box.top + at.y, width: 0, height: 0 };
    },
    finish() { finished = performance.now(); look.hidden = true; tell('', 0); draw(); return 1700; },
    destroy() { cancelAnimationFrame(frame); stop(); dark.removeEventListener('change', draw); },
  };
}

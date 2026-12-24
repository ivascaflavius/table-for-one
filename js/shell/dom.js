// dom.js
// Making elements.

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) el.addEventListener(name.slice(2), value);
    else el.setAttribute(name, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c || c === 0));
  return el;
}

/** Drawings written in the code. Never call it with text that came from outside. */
export function draw(markup) {
  const box = document.createElement('template');
  box.innerHTML = markup.trim();
  return box.content.firstElementChild;
}

export const button = (label, onclick, kind = '', props = {}) => h('button', { type: 'button', class: `btn ${kind}`, onclick, ...props }, label);

/** Calls back with the size of an element, now and whenever it changes. Returns a function that stops it. */
export function watchSize(el, callback) {
  const observer = new ResizeObserver(([entry]) => callback(entry.contentRect.width, entry.contentRect.height));
  observer.observe(el);
  return () => observer.disconnect();
}

/**
 * Arrow keys move between the squares of a board, and only one of them is a
 * stop for Tab. `cells` are buttons, row by row.
 */
export function arrowKeys(board, cells, cols) {
  const stop = (i) => cells.forEach((cell, n) => { cell.tabIndex = n === i ? 0 : -1; });
  stop(0);
  board.addEventListener('focusin', (e) => { const i = cells.indexOf(e.target); if (i >= 0) stop(i); });
  board.addEventListener('keydown', (e) => {
    const i = cells.indexOf(document.activeElement);
    const width = typeof cols === 'function' ? cols() : cols;
    if (i < 0) return;
    const to = { ArrowLeft: i % width ? i - 1 : i, ArrowRight: i % width < width - 1 ? i + 1 : i, ArrowUp: i - width, ArrowDown: i + width }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    cells[to]?.focus();
  });
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

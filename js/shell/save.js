// save.js
// Everything kept in the browser goes through here, under one prefix: other
// games share this github.io address and its storage.

const PREFIX = 'tableForOne.';
let failed = false;

export function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(PREFIX + key));
    return value ?? fallback;
  } catch (err) { return fallback; } // blocked, or damaged
}

export function store(key, value) {
  try {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (err) { // full or blocked: it can still be played
    if (!failed) globalThis.dispatchEvent?.(new Event('save-failed'));
    failed = true;
  }
}

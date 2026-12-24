// rng.js
// Chance that can be repeated: the same text always gives the same numbers.

export function randomFrom(text) {
  let a = 2166136261;
  for (const c of String(text)) a = Math.imul(a ^ c.codePointAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pickOne = (list, random) => list[Math.floor(random() * list.length)];
export const between = (from, to, random) => from + Math.floor(random() * (to - from + 1));

export function shuffled(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A new seed, short enough for a link. */
export const newSeed = (random = Math.random) => Array.from({ length: 6 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(random() * 32)]).join('');
export const isSeed = (text) => typeof text === 'string' && /^[a-z0-9]{1,16}$/.test(text);

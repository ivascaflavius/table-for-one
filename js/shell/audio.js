// audio.js
// Effects and music, made in the browser, so there's nothing to download.
// Browsers allow sound only after a tap or a key, and the sound system sleeps
// whenever there's nothing to hear, or it keeps using the battery.

import { getSettings } from './settings.js';

const STEP = 0.46; // seconds between the beats of the music
const AHEAD = 0.7; // how far ahead notes are planned, so a busy page never makes it stumble
const FADE = 0.4;
const REPEAT = 0.05; // the same effect again sooner than this only adds loudness
let ctx = null;
let effects = null;
let music = null;
let noise = null;
let touched = false;
let wanted = false;
let timer = null;
let sleep = null;
let step = 0;
let nextAt = 0;
const last = {}; // when each effect was last heard

function start() {
  if (!ctx) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    ctx = new Context();
    // Where the browser allows it, play alongside the person's own music.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    const limiter = ctx.createDynamicsCompressor(); // keeps stacked sounds from clipping
    limiter.threshold.value = -14;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.connect(ctx.destination);
    effects = ctx.createGain();
    music = ctx.createGain();
    music.gain.value = 0;
    effects.connect(limiter);
    // Soft on top, as if it came from across the room.
    const far = ctx.createBiquadFilter();
    far.type = 'lowpass';
    far.frequency.value = 2400;
    music.connect(far).connect(limiter);
  }
  clearTimeout(sleep);
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return true;
}

function tone(out, freq, { at = ctx.currentTime, to = freq, type = 'triangle', gain = 0.3, long = 0.2 } = {}) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + long);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, at + long);
  osc.connect(env).connect(out);
  osc.start(at);
  osc.stop(at + long + 0.05);
}

// A short breath of noise: steam, a card, felt.
function hiss(out, { at = ctx.currentTime, freq = 1800, to = freq, q = 0.8, gain = 0.2, long = 0.15 } = {}) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  source.buffer = noise;
  source.loop = true;
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + long);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + long * 0.2);
  env.gain.exponentialRampToValueAtTime(0.0001, at + long);
  source.connect(filter).connect(env).connect(out);
  source.start(at);
  source.stop(at + long + 0.05);
}

const soon = (seconds) => ctx.currentTime + seconds;
// Porcelain: two high notes that don't quite belong together.
const clink = (freq, gain = 0.12, at = ctx.currentTime) => { tone(effects, freq, { at, type: 'sine', gain, long: 0.35 }); tone(effects, freq * 1.52, { at, type: 'sine', gain: gain * 0.5, long: 0.22 }); };
const knock = (freq, gain = 0.3) => { tone(effects, freq, { to: freq * 0.6, type: 'sine', gain, long: 0.09 }); hiss(effects, { freq: freq * 5, gain: gain * 0.35, long: 0.04 }); };

const SOUNDS = {
  tap: () => knock(320, 0.18),
  back: () => knock(230, 0.2),
  card: () => hiss(effects, { freq: 1400, to: 3200, gain: 0.22, long: 0.1 }),
  pair: () => { clink(880); clink(1175, 0.12, soon(0.1)); },
  pipe: () => { knock(190, 0.3); tone(effects, 760, { to: 700, type: 'sine', gain: 0.07, long: 0.12 }); },
  whistle: () => { hiss(effects, { freq: 2500, gain: 0.14, long: 1 }); tone(effects, 1100, { to: 1480, type: 'sine', gain: 0.12, long: 0.9 }); },
  lift: () => clink(1250 + Math.random() * 200, 0.08),
  mark: () => knock(420, 0.2),
  spill: () => { clink(620, 0.2); clink(930, 0.14, soon(0.06)); hiss(effects, { freq: 900, to: 300, gain: 0.3, long: 0.5 }); },
  slide: () => hiss(effects, { freq: 420, to: 300, q: 1.6, gain: 0.35, long: 0.14 }),
  coins: () => hiss(effects, { freq: 3600, gain: 0.07, long: 0.08 }),
  join: () => { clink(1568, 0.1); clink(2093, 0.08, soon(0.05)); },
  tip: () => [1319, 1760, 2217].forEach((freq, i) => clink(freq, 0.09, soon(i * 0.07))),
  snap: () => { knock(520, 0.25); tone(effects, 990, { type: 'sine', gain: 0.08, at: soon(0.03), long: 0.15 }); },
  drop: () => { knock(260, 0.32); },
  shake: () => hiss(effects, { freq: 700, gain: 0.18, long: 0.09 }),
  purr: () => { for (let i = 0; i < 22; i++) tone(effects, 62, { at: soon(i * 0.065), type: 'triangle', gain: 0.2 + 0.1 * Math.sin(i / 3.5), long: 0.06 }); },
  win: () => [523, 659, 784, 1047].forEach((freq, i) => tone(effects, freq, { at: soon(0.1 + i * 0.11), long: 0.45, gain: 0.2 })),
  lose: () => [392, 330, 262].forEach((freq, i) => tone(effects, freq, { at: soon(0.1 + i * 0.16), long: 0.4, gain: 0.18 })),
};

export function playSound(name) {
  const { muted, sound } = getSettings();
  if (!touched || muted || !sound || document.hidden || !start()) return;
  if (ctx.currentTime - last[name] < REPEAT) return;
  last[name] = ctx.currentTime;
  if (!SOUNDS[name]) return;
  effects.gain.value = sound / 100;
  SOUNDS[name]();
  if (!timer) sleepSoon();
}

// A slow waltz, a beat at a time. A bass note, two soft chords, and a tune put
// together from bars that fit the chord under them, so it never repeats
// exactly. Pure, so it can be tested.
const A3 = 220;
const note = (n) => A3 * 2 ** (n / 12); // steps from A
const CHORDS = {
  piano: [[3, 7, 10], [0, 3, 7], [5, 8, 12], [-2, 2, 5], [3, 7, 10], [-4, 0, 3], [5, 8, 12], [-2, 2, 5]],
  gramophone: [[0, 3, 7], [0, 3, 7], [5, 8, 12], [0, 3, 7], [-4, 0, 3], [5, 8, 12], [-5, -1, 2], [0, 3, 7]],
};
const BARS = [[2, null, 1], [0, 1, 2], [2, null, null], [null, 2, 1], [1, null, 0], [2, 1, 2], [null, null, null], [0, null, 2]];
export function beat(n, tunes = 'piano') {
  const bar = Math.floor(n / 3);
  const place = n % 3;
  const chord = CHORDS[tunes][bar % 8];
  const slow = tunes === 'gramophone';
  const notes = place === 0
    ? [{ freq: note(chord[0] - 12), long: 1.5, gain: 0.26 }]
    : chord.slice(1).map((step) => ({ freq: note(step), long: slow ? 0.3 : 0.5, gain: 0.07 }));
  // Which bar of tune comes now depends on two rounds of different length.
  const shape = BARS[(bar * 5 + Math.floor(bar / 8) * 3 + (bar % 7)) % BARS.length];
  const step = shape[place];
  if (step !== null) notes.push({ freq: note(chord[step] + 12), long: slow ? 0.75 : 1, gain: slow ? 0.12 : 0.13, tune: true });
  return notes;
}

function plan() {
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  for (; nextAt < ctx.currentTime + AHEAD; nextAt += STEP, step++) {
    const { tunes } = getSettings();
    beat(step, tunes).forEach(({ freq, long, gain, tune }) => {
      if (tunes === 'gramophone' && tune) { // an accordion: two reeds a little apart
        tone(music, freq * 0.997, { at: nextAt, long, gain: gain * 0.5, type: 'sawtooth' });
        tone(music, freq * 1.004, { at: nextAt, long, gain: gain * 0.5, type: 'sawtooth' });
      } else {
        tone(music, freq, { at: nextAt, long, gain });
        if (tune) tone(music, freq * 2, { at: nextAt, long: long * 0.5, gain: gain * 0.25, type: 'sine' });
      }
    });
  }
}

function fadeTo(level) {
  const now = ctx.currentTime;
  music.gain.cancelScheduledValues(now);
  music.gain.setValueAtTime(music.gain.value, now);
  music.gain.linearRampToValueAtTime(level, now + FADE);
}

function sleepSoon() {
  clearTimeout(sleep);
  sleep = setTimeout(() => { if (!timer) ctx.suspend().catch(() => {}); }, 1500);
}

// Call after anything that decides whether there's sound: a setting, or the
// page being hidden or shown.
export function updateSound() {
  const { muted, music: level } = getSettings();
  if (wanted && touched && !muted && level && !document.hidden) {
    if (!start()) return;
    fadeTo((level / 100) * 0.6);
    if (!timer) { plan(); timer = setInterval(plan, 200); }
  } else if (ctx) {
    clearInterval(timer);
    timer = null;
    fadeTo(0);
    sleepSoon();
  }
}

/** The café always has music, except while a round is paused. Settings are the
    exception to that, or their music slider couldn't be heard. */
export const hasMusic = (dialogs) => !dialogs.includes('pause') || dialogs.at(-1) === 'settings';

export function setMusic(on) {
  if (wanted === on) return;
  wanted = on;
  updateSound();
}

export function startAudio() {
  ['pointerup', 'keydown'].forEach((type) => document.addEventListener(type, () => { if (!touched) { touched = true; updateSound(); } }, { capture: true }));
  document.addEventListener('visibilitychange', updateSound);
}

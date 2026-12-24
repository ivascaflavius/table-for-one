// settings.js

import { load, store } from './save.js';

const DEFAULTS = {
  theme: 'auto', // auto | light | dark
  language: null,
  sound: 80, music: 35, muted: false,
  tunes: 'piano', // piano | gramophone, once it has arrived
  tableTop: 'wood', // wood | cloth, once it has arrived
  throws: true, // Rock Paper Scissors decides who starts
  guides: true, // show how to play before the first round of each game
  coloursNote: true, // the note about Samsung Internet's dark mode, until it's dismissed
};

const saved = load('settings', {});
let settings = { ...DEFAULTS, ...(typeof saved === 'object' ? saved : {}) };
if (!['wood', 'cloth'].includes(settings.tableTop)) settings.tableTop = settings.tableTop === 'green' ? 'cloth' : 'wood'; // names from before 1.1
export const getSettings = () => settings;

export function saveSettings(change) {
  settings = { ...settings, ...change };
  store('settings', settings);
}

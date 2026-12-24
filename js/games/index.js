// The list of all games. A game's own code loads when it's opened.

export const LIST = [
  { id: 'pipes', load: () => import('./steam-pipes/index.js') },
  { id: 'spill', load: () => import('./dont-spill/index.js') },
  { id: 'jigsaw', load: () => import('./jigsaw/index.js') },
  { id: 'blocks', load: () => import('./sliding-blocks/index.js') },
  { id: 'change', load: () => import('./small-change/index.js') },
  { id: 'memory', load: () => import('./memory/index.js') },
  { id: 'noughts', load: () => import('./tic-tac-toe/index.js') },
  { id: 'four', load: () => import('./four-in-a-row/index.js') },
];

const loaded = {};
export const ready = {}; // games whose code has arrived, for what only they show on their page
export async function loadGame(id) {
  const entry = LIST.find((game) => game.id === id);
  loaded[id] ??= entry.load().then((module) => { ready[id] = module.default; return module.default; }, (err) => { delete loaded[id]; throw err; });
  return loaded[id];
}
export const isGame = (id) => LIST.some((game) => game.id === id);

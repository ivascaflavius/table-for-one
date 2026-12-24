// The list of all games. A game's own code loads when it's opened.

export const LIST = [
  { id: 'pipes', load: () => import('./steam-pipes/index.js') },
  { id: 'memory', load: () => import('./memory/index.js') },
];

const loaded = {};
export async function loadGame(id) {
  const entry = LIST.find((game) => game.id === id);
  loaded[id] ??= entry.load().then((module) => module.default, (err) => { delete loaded[id]; throw err; });
  return loaded[id];
}
export const isGame = (id) => LIST.some((game) => game.id === id);

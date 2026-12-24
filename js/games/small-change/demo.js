const swipe = (dir) => ({ type: 'swipe', dir });
export const demo = {
  create: () => ({
    seed: 'demo', size: 4, goals: [128, 256, 512], helps: true, gone: [], fresh: null, nextId: 50, swipes: 0, tips: 0, top: 16, before: null, finished: false,
    coins: [[0, 16], [3, 16], [5, 4], [9, 4], [10, 8], [15, 2]].map(([cell, value], i) => ({ id: i + 1, cell, value })),
  }),
  moves: [swipe('left'), swipe('up'), swipe('left'), swipe('down')],
};

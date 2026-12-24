const put = (piece) => ({ type: 'put', piece, x: (piece % 2) + 0.6, y: Math.floor(piece / 2) + 0.4, turn: 0 });
export const demo = {
  create: () => ({
    cols: 2, rows: 3, turned: false, cut: 'demo-b', ghost: false, done: 2, tray: [3, 4, 2, 5],
    pieces: [0, 1, 2, 3, 4, 5].map((i) => ({ at: i < 2 ? { x: i + 0.5, y: 0.5 } : null, turn: 0, placed: i < 2 })),
  }),
  moves: [put(3), put(4), put(2), put(5)],
};

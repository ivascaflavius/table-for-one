const lift = (cell) => ({ type: 'lift', cell });
const mark = (cell) => ({ type: 'mark', cell });
export const demo = {
  create: () => ({ cols: 5, rows: 4, full: [8, 15], lifted: [0, 1, 2, 5, 6, 7, 10, 11, 12], marks: [], spilled: [] }),
  moves: [mark(8), lift(13), mark(15), lift(16), lift(17), lift(3), lift(4), lift(9)],
};

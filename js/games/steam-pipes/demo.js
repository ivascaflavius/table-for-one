const pipe = (mask, more = {}) => ({ kind: 'pipe', mask, ...more });
const turn = (cell) => ({ type: 'turn', cell });
export const demo = {
  create: () => ({
    cols: 3, boiler: 7, pressure: 6, last: null, moves: 0, target: 4, solved: false, route: [7, 4, 5, 2], turns: Array(9).fill(0), answer: [3, 5, 4, 5, 6, 9, 3, 1, 9],
    pieces: [pipe(3), pipe(5), { kind: 'gauge', mask: 2, need: 3 }, pipe(5), pipe(3), pipe(12), pipe(3), { kind: 'boiler', mask: 1 }, pipe(9)],
  }),
  moves: [turn(4), turn(5), turn(2)],
};

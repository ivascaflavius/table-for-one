import { read } from './rules.js';
const slide = (block, to) => ({ type: 'slide', block, to });
export const demo = {
  create: () => ({ blocks: read('....a.....a.KKb.a...b...ccc.....dd..'), fewest: 4, moves: 0, solved: false }),
  moves: [slide(1, 3), slide(2, 0), slide(0, 4)],
};

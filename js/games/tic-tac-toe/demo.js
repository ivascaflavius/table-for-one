import { create } from './rules.js';
const place = (who, cell) => ({ type: 'place', who, cell });
export const demo = {
  create: () => create({ level: 0, seed: 'demo', options: { starter: 'you' } }),
  moves: [place('you', 4), place('him', 1), place('you', 0), place('him', 8), place('you', 3), place('him', 2), place('you', 5)],
};

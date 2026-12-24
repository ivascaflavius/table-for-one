import { create } from './rules.js';
const drop = (who, col) => ({ type: 'drop', who, col });
export const demo = {
  create: () => create({ level: 0, seed: 'demo', options: { starter: 'you' } }),
  moves: [drop('you', 3), drop('him', 2), drop('you', 4), drop('him', 3), drop('you', 5), drop('him', 2), drop('you', 6)],
};

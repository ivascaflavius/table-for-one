const flip = (card) => ({ type: 'flip', card });
export const demo = {
  create: () => ({ cards: ['cat', 'tram', 'tram', 'cat'], open: [], found: [], turns: 0, great: 3, good: 4 }),
  moves: [flip(0), flip(1), flip(2), flip(1), flip(0), flip(3)],
};

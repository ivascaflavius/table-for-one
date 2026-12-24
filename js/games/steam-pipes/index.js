import { T } from '../../text.js';
import { demo } from './demo.js';
import { create } from './make.js';
import { hint, reduce, result } from './rules.js';
import { mount } from './view.js';

const t = T.g.pipes;
export default {
  id: 'pipes',
  makerVersion: 1,
  images: ['pipes', 'fittings', 'frame-brass'],
  demo,
  create,
  reduce,
  result,
  hint,
  hintMoves: true, // the hint is a move, not only a pointer
  hintText: () => t.hint,
  canUndo: true,
  status: (s) => t.status(s.moves, s.target),
  note: (s) => (s.pieces.some((piece) => piece.valve) ? t.valves : ''),
  done: (s) => t.done(s.moves, s.target),
  title: T.result.solved,
  soundFor: (before, after) => (after.solved ? 'whistle' : 'pipe'),
  mount,
};

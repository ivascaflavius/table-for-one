// profile.js
// The player's book of results and unfinished rounds, as saved on this device.

import { load, store } from './save.js';
import { addResult, cleanBook, mergeBooks } from './records.js';

let book = cleanBook(load('book', null));
export const getBook = () => book;
export function saveBook(next) {
  book = next;
  store('book', book);
}

export function finishRound(details) {
  const { book: next, news } = addResult(book, details);
  saveBook(next);
  return news;
}
export const restoreBook = (other) => saveBook(mergeBooks(book, cleanBook(other)));

// One unfinished round for each game.
export const loadRound = (game) => load(`round.${game}`, null);
export const saveRound = (game, round) => store(`round.${game}`, round);

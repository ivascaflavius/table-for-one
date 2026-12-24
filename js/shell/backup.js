// backup.js
// The book of results as text to keep somewhere else.

const NAME = 'table-for-one';

export const writeBackup = (book) => JSON.stringify({ game: NAME, book });

/** The book in a backup, or null if it isn't one. records.js still cleans it. */
export function readBackup(text) {
  try {
    const { game, book } = JSON.parse(String(text).trim());
    return game === NAME && book && typeof book === 'object' && !Array.isArray(book) && book.v === 1 ? book : null;
  } catch (err) { return null; }
}

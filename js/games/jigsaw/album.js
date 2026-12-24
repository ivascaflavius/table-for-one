// The paintings in the album, in the order they hang. To add one, see
// tools/prepare-pictures.py; its name also goes into both text files.
export const PICTURES = ['harbour', 'pastry', 'forest', 'clockmaker', 'canal', 'spices', 'alps', 'library', 'village', 'reef', 'lavender', 'tram'];
export const large = (picture) => `pictures/${picture}.webp`;
export const small = (picture) => `pictures/${picture}-small.webp`;

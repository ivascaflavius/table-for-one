// pictures.js
// Fetches and unpacks a game's pictures before its board is shown, so that
// nothing appears late.

const asked = {};
export const pictures = {}; // the ones that have arrived, by name

export function loadPictures(names = []) {
  return Promise.all(names.map((name) => {
    asked[name] ??= (async () => {
      const picture = new Image();
      picture.src = `images/${name}.webp`;
      await picture.decode();
      pictures[name] = picture;
    })().catch((err) => { delete asked[name]; throw err; });
    return asked[name];
  }));
}

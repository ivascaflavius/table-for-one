// photos.js
// The player's own photos, kept in this browser and sent nowhere.

import { load, store } from '../../shell/save.js';

const NAME = 'table-for-one-photos';
export const MOST = 12;
const LONG = 1600;

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function run(mode, act) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const change = db.transaction('photos', mode);
      const request = act(change.objectStore('photos'));
      change.oncomplete = () => resolve(request.result);
      change.onerror = () => reject(change.error);
      change.onabort = () => reject(change.error);
    });
  } finally { db.close(); }
}

let photos = []; // { id, blob, url }
export const ownPhotos = () => photos;
export async function readPhotos() {
  try {
    const saved = await run('readonly', (all) => all.getAll());
    photos.forEach(({ url }) => URL.revokeObjectURL(url));
    photos = saved.map((photo) => ({ ...photo, url: URL.createObjectURL(photo.blob) }));
  } catch (err) { photos = []; } // a private window: the album still works
  return photos;
}

/** Turned the right way up, cut to 3:4 or 4:3 and scaled down. Drawing it again also drops all hidden data. */
export async function addPhoto(file) {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const wide = image.width > image.height;
  const ratio = wide ? 4 / 3 : 3 / 4;
  const w = Math.min(image.width, image.height * ratio);
  const h = w / ratio;
  const k = Math.min(1, LONG / Math.max(w, h));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) });
  canvas.getContext('2d').drawImage(image, (image.width - w) / 2, (image.height - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise((resolve, reject) => { canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('empty'))), 'image/jpeg', 0.88); });
  const number = load('photoNumber', 0) + 1;
  store('photoNumber', number);
  const id = `my${wide ? 'w' : ''}${number}`;
  await run('readwrite', (all) => all.put({ id, blob }));
  await readPhotos();
  return id;
}

export async function removePhoto(id) {
  await run('readwrite', (all) => all.delete(id));
  await readPhotos();
}

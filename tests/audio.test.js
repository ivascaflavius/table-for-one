import test from 'node:test';
import assert from 'node:assert/strict';
import { beat, hasMusic } from '../js/shell/audio.js';

for (const tunes of ['piano', 'gramophone']) {
  test(`the ${tunes} stays gentle, in range, and never stops for long`, () => {
    let quiet = 0;
    for (let n = 0; n < 600; n++) {
      const notes = beat(n, tunes);
      quiet = notes.length ? 0 : quiet + 1;
      assert.ok(quiet < 3, `silent at ${n}`);
      assert.ok(notes.reduce((sum, { gain }) => sum + gain, 0) <= 0.5);
      for (const { freq } of notes) assert.ok(freq > 60 && freq < 1200, `${freq}`);
    }
  });
}

test('only a paused round is without music', () => {
  for (const dialogs of [[], ['result'], ['settings'], ['about'], ['cafe'], ['how'], ['pause', 'settings']]) assert.ok(hasMusic(dialogs), `${dialogs}`);
  for (const dialogs of [['pause'], ['pause', 'how'], ['pause', 'ask']]) assert.ok(!hasMusic(dialogs), `${dialogs}`);
});

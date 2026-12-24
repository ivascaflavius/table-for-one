// A misspelled import only shows up as a blank page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('../js/', import.meta.url);
const files = readdirSync(root, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js'));
const names = (text) => new Set([...text.matchAll(/export (?:async )?(?:const|let|function|class) (\w+)/g)].map((m) => m[1]));

test('every import leads to a file that exports that name', () => {
  for (const file of files) {
    const here = new URL(file, root);
    const text = readFileSync(here, 'utf8');
    for (const [, what, from] of text.matchAll(/import\s+(?:([^'"]*?)\s+from\s+)?['"](\.[^'"]+)['"]/g)) {
      const target = new URL(from, here);
      assert.ok(existsSync(target), `${file}: ${from}`);
      const there = names(readFileSync(target, 'utf8'));
      const wanted = /\{([^}]*)\}/.exec(what || '')?.[1].split(',').map((n) => n.trim().split(' as ')[0]).filter(Boolean) || [];
      for (const name of wanted) assert.ok(there.has(name), `${file}: ${name} isn't in ${from}`);
    }
    for (const [, from] of text.matchAll(/import\('(\.[^']+)'\)/g)) assert.ok(existsSync(new URL(from, here)), `${file}: ${from}`);
  }
});

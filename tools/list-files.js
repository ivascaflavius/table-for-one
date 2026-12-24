// Writes the list of files in sw.js. Run after adding or removing one:
//   node tools/list-files.js
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const files = (dir, ok) => readdirSync(new URL(dir, root), { recursive: true }).map((f) => `${dir}${f.replaceAll('\\', '/')}`).filter(ok).sort();
const now = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  ...files('fonts/', (f) => f.endsWith('.woff2')), ...files('icons/', (f) => f.endsWith('.png')), ...files('images/', (f) => f.endsWith('.webp')), ...files('js/', (f) => f.endsWith('.js')),
  ...files('pictures/', (f) => f.endsWith('-small.webp'))];
const sw = readFileSync(new URL('sw.js', root), 'utf8');
writeFileSync(new URL('sw.js', root), sw.replace(/const FILES = \[[^\]]*\];/, `const FILES = [\n${now.map((f) => `  '${f}',\n`).join('')}];`));
console.log(`${now.length} files`);

// Lists every file the app needs and stamps the cache name with their content, so devices pick up changes.
// Run: node tools/build-offline-list.mjs   (the tests fail if you forget)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const walk = (d) => readdirSync(root + d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${d}/${f.name}`) : [`${d}/${f.name}`]));
export function build() {
  const files = ['index.html', 'manifest.webmanifest', ...['css', 'js', 'data', 'icons'].flatMap(walk)].sort();
  const hash = createHash('sha256'); for (const f of files) hash.update(f).update(readFileSync(root + f, 'utf8').replace(/\r\n/g, '\n'));
  const sw = readFileSync(root + 'sw.js', 'utf8');
  return sw.replace(/^const CACHE = .*$/m, `const CACHE = 'tutor-${hash.digest('hex').slice(0, 12)}';`).replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(['./', ...files])};`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(root + 'sw.js', build()); console.log('sw.js updated'); }

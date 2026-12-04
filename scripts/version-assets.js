import { readFile, readdir, writeFile } from 'node:fs/promises';

const version = process.argv[2] ?? String(Date.now());
if (!/^[\w.-]+$/.test(version)) throw new Error('Invalid asset version');
const root = new URL('../', import.meta.url);
const modules = (await readdir(new URL('src/', root))).filter(name => name.endsWith('.js'));
const files = ['index.html', ...modules.map(name => 'src/' + name)];
const references = /(['"])(\.\/[^'"\s?]+\.(?:js|css))(\?v=[\w.-]+)?\1/g;
for (const file of files) {
  const url = new URL(file, root);
  const old = await readFile(url, 'utf8');
  const next = old.replace(references, (_, quote, path) => quote + path + '?v=' + version + quote);
  if (next !== old) await writeFile(url, next);
}
console.log('Asset version:', version);

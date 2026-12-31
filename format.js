#!/usr/bin/env node
// Lays the code out evenly, one step per line. Changes how it reads, never what it does.
//
//   npx -p prettier@3 node format.js            every source file here
//   npx -p prettier@3 node format.js <folder>   the src, lan and cloud files of a private campaign
//   ... --check                                 change nothing; fail if a file is not laid out
//
// Prettier does the work. The files in src/ are pieces of a page: they hold /*@data ...*/ where a value belongs, which is not JavaScript yet,
// so those are swapped for a name while Prettier looks at the file.
'use strict';
const fs = require('fs'),
  path = require('path');
const args = process.argv.slice(2),
  check = args.includes('--check'),
  dir = path.resolve(args.find(a => !a.startsWith('--')) || __dirname);

function findPrettier() {
  const near = (process.env.PATH || '')
    .split(path.delimiter)
    .filter(p => p.endsWith('.bin'))
    .map(path.dirname); // where npx put it
  try {
    return require(require.resolve('prettier', { paths: [__dirname, ...near] }));
  } catch (e) {
    console.error('Prettier is missing. Run: npx -p prettier@3 node format.js');
    process.exit(1);
  }
}

const SKIP = new Set(['node_modules', 'generated', 'archive', 'vendor', 'data', 'out', 'test-results', '.git']);
const walk = d =>
  fs.existsSync(d)
    ? fs
        .readdirSync(d, { withFileTypes: true })
        .flatMap(e => (SKIP.has(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
    : [];
const OPTIONS = { printWidth: 140, singleQuote: true, arrowParens: 'avoid', trailingComma: 'none' };
const INLINE = /\/\*@(?:data|json|b64) [^\s*]+\*\//g;

async function layOut(prettier, file, text) {
  const held = [];
  const code = text.replace(/\r\n/g, '\n').replace(INLINE, m => '__held' + (held.push(m) - 1) + '__');
  const out = await prettier.format(code, { ...OPTIONS, parser: file.endsWith('.css') ? 'css' : 'babel' });
  return out.replace(/__held(\d+)__/g, (m, i) => held[i]);
}

async function main() {
  const prettier = findPrettier(),
    files = walk(dir).filter(f => /\.(js|css)$/.test(f)),
    bad = [];
  for (const f of files) {
    const was = fs.readFileSync(f, 'utf8');
    try {
      const now = await layOut(prettier, f, was);
      if (now === was) continue;
      if (check) bad.push(path.relative(dir, f));
      else fs.writeFileSync(f, now);
    } catch (e) {
      bad.push(path.relative(dir, f) + ': ' + e.message.split('\n')[0]);
    }
  }
  if (bad.length) {
    console.error((check ? 'Not laid out:\n  ' : 'Could not read:\n  ') + bad.join('\n  '));
    process.exit(1);
  }
  console.log(files.length + ' files are laid out.');
}
main();

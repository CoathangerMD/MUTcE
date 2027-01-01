#!/usr/bin/env node
// Builds MUTcE from src/. No dependencies, Node 16 or newer.
//
//   node build.js           write index.html, lan/index.html, lan/server.js and mutce-lan.zip
//   node build.js --check   write nothing; fail if any of them is out of date
//   node build.js --private <folder>
//                           a campaign of your own: files in <folder>/src (and <folder>/lan) stand in for the ones here with the
//                           same path. The result goes to <folder>/out, ready for the LAN table or for Cloudflare; the files of its own
//                           are never written to. The folder has to be outside this repository, which is public.
//
// Both pages come from src/page.html, the LAN server from src/server/lan.js. Source files may hold these directives, inside a comment of their own language:
//   @include path [n]    the line is replaced by that file, from its line n on (path from the repository root)
//   @if solo | @if lan   lines up to @else or @end are kept for that page only
//   @data path           inside a line: the file's text without its line breaks (JSON kept one entry per line)
//   @json path           inside a line: the file's JSON without its layout
//   @b64 path            inside a line: the file as base64 (pictures)
'use strict';
const fs = require('fs'),
  path = require('path'),
  zlib = require('zlib');
const { stripSecret } = require('./src/strip-secret.js');
const ROOT = __dirname,
  at = f => path.join(ROOT, f);
let OWN = null; // the private folder, while one is being built
const from = f => (OWN && fs.existsSync(path.join(OWN, f)) ? path.join(OWN, f) : at(f));
const text = f => fs.readFileSync(from(f), 'utf8').replace(/\r\n/g, '\n'); // git on Windows may check files out with CRLF

const LINE = /^\s*(?:\/\*|\/\/|<!--)@(include|if|else|end)\b ?([^\s*]*?)(?: (\d+))?\s*(?:\*\/|-->)?$/;
const INLINE = /\/\*@(data|json|b64) ([^\s*]+)\*\//g;

function render(file, page, stack = [], first = 1) {
  if (stack.includes(file)) throw new Error('Include loop: ' + [...stack, file].join(' > '));
  const out = [],
    where = n => file + ':' + (n + first);
  let cond = null; // { keep, line }
  text(file)
    .replace(/\n$/, '')
    .split('\n')
    .slice(first - 1)
    .forEach((l, n) => {
      const m = LINE.exec(l);
      if (m && m[1] === 'if') {
        if (cond) throw new Error(where(n) + ': @if inside @if');
        if (m[2] !== 'solo' && m[2] !== 'lan') throw new Error(where(n) + ': @if needs solo or lan');
        cond = { keep: m[2] === page, line: n };
        return;
      }
      if (m && m[1] === 'else') {
        if (!cond) throw new Error(where(n) + ': @else without @if');
        cond.keep = !cond.keep;
        return;
      }
      if (m && m[1] === 'end') {
        if (!cond) throw new Error(where(n) + ': @end without @if');
        cond = null;
        return;
      }
      if (cond && !cond.keep) return;
      if (m) {
        out.push(render(m[2], page, [...stack, file], +m[3] || 1));
        return;
      }
      out.push(
        l.includes('/*@')
          ? l.replace(INLINE, (x, kind, f) =>
              kind === 'data'
                ? text(f).replace(/\n/g, '')
                : kind === 'json'
                  ? JSON.stringify(JSON.parse(text(f)))
                  : fs.readFileSync(from(f)).toString('base64')
            )
          : l
      );
    });
  if (cond) throw new Error(where(cond.line) + ': @if without @end');
  return out.join('\n');
}

function buildPage(page) {
  const s = render('src/page.html', page) + '\n';
  const left = /(?:\/\*|\/\/|<!--)@(?:include|if|else|end|data|json|b64)\b.{0,60}/.exec(s);
  if (left) throw new Error('Directive left in the ' + page + ' page: ' + left[0]);
  // Players can read the LAN page's source, so the systems only the GM may know of are taken out. The server sends them to those who may see them.
  return page === 'lan' ? stripSecret(s, JSON.parse(text('lan/secret-systems.json'))) : s;
}

// A server program. A private one of your own can include the same rules: buildServer(file, folder).
function buildServer(file, dir) {
  const was = OWN;
  if (dir) OWN = path.resolve(dir);
  try {
    return render(file, 'lan') + '\n';
  } finally {
    OWN = was;
  }
}

// ---------- the LAN download ----------
const ZIPPED = [
  'LICENSE',
  'README.md',
  'RULES-EDITIONS.md',
  'compact-tools.js',
  'index.html',
  'pregen-jobs.json',
  'secret-systems.json',
  'server.js',
  'sidejobs.js',
  'start.bat',
  'start.sh'
];
const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc32 = b => {
  let c = 0xffffffff;
  for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function zip(files) {
  // fixed dates, so the same files always give the same entries
  const DATE = (46 << 9) | (12 << 5) | 30,
    parts = [],
    dir = [];
  let off = 0; // 2026-12-30
  for (const [name, text] of files) {
    const body = Buffer.from(text); // sizes and checksums count bytes, not letters
    const n = Buffer.from(name),
      z = zlib.deflateRawSync(body, { level: 9 }),
      h = Buffer.alloc(30),
      c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(8, 8);
    h.writeUInt16LE(DATE, 12);
    h.writeUInt32LE(crc32(body), 14);
    h.writeUInt32LE(z.length, 18);
    h.writeUInt32LE(body.length, 22);
    h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(0x0314, 4);
    h.copy(c, 6, 4, 30);
    c.writeUInt32LE(((name.endsWith('.sh') ? 0o100755 : 0o100644) << 16) >>> 0, 38);
    c.writeUInt32LE(off, 42);
    parts.push(h, n, z);
    dir.push(c, n);
    off += 30 + n.length + z.length;
  }
  const d = Buffer.concat(dir),
    e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0);
  e.writeUInt16LE(files.length, 8);
  e.writeUInt16LE(files.length, 10);
  e.writeUInt32LE(d.length, 12);
  e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, d, e]);
}
function unzip(b) {
  // name -> contents, for --check: compares what is inside, since zlib versions pack differently
  const o = {};
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) return o;
  for (let i = 0, p = b.readUInt32LE(e + 16); i < b.readUInt16LE(e + 10); i++) {
    const n = b.readUInt16LE(p + 28),
      name = b.toString('utf8', p + 46, p + 46 + n),
      h = b.readUInt32LE(p + 42),
      s = h + 30 + b.readUInt16LE(h + 26) + b.readUInt16LE(h + 28),
      z = b.slice(s, s + b.readUInt32LE(p + 20));
    o[name] = b.readUInt16LE(p + 10) ? zlib.inflateRawSync(z) : z;
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return o;
}

function build() {
  const solo = Buffer.from(buildPage('solo')),
    lan = Buffer.from(buildPage('lan')),
    server = Buffer.from(OWN && fs.existsSync(path.join(OWN, 'lan/server.js')) ? text('lan/server.js') : buildServer('src/server/lan.js'));
  const files = ZIPPED.map(f => [
    'lan/' + f,
    f === 'index.html'
      ? lan
      : f === 'server.js'
        ? server
        : Buffer.from(f === 'start.bat' ? fs.readFileSync(from('lan/' + f)) : text('lan/' + f))
  ]);
  return { solo, lan, server, files };
}
function buildPrivate(dir) {
  dir = path.resolve(dir);
  if (!fs.existsSync(path.join(dir, 'src'))) throw new Error('No src folder in ' + dir);
  const real = fs.realpathSync(dir),
    rel = path.relative(fs.realpathSync(ROOT), real);
  if (!rel || (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel)))
    throw new Error('The private folder must be outside this repository, or it could be published with it.');
  const files = [];
  const walk = d =>
    fs
      .readdirSync(path.join(dir, d), { withFileTypes: true })
      .forEach(e => (e.isDirectory() ? walk(d + '/' + e.name) : files.push(d + '/' + e.name)));
  walk('src');
  ZIPPED.filter(f => f !== 'index.html' && fs.existsSync(path.join(dir, 'lan', f))).forEach(f => files.push('lan/' + f));
  const odd = files.filter(f => !fs.existsSync(at(f))); // most likely a slip in a name; harmless if a private file includes it
  OWN = dir;
  try {
    const { solo, files: lan } = build(),
      out = path.join(dir, 'out');
    fs.mkdirSync(path.join(out, 'lan'), { recursive: true });
    fs.writeFileSync(path.join(out, 'index.html'), solo);
    lan.forEach(([n, b]) => fs.writeFileSync(path.join(out, n), b));
  } finally {
    OWN = null;
  }
  return { files, odd };
}
// The page as a table sends it: the planets apart. For a server that has files on Cloudflare instead of lan/server.js to do it.
const pageParts = new Function(fs.readFileSync(at('src/server/page-parts.js'), 'utf8') + '\nreturn pageParts;')();
module.exports = { build, buildPrivate, buildPage, buildServer, pageParts, render, zip, unzip };

if (require.main === module && process.argv.includes('--private')) {
  try {
    const dir = process.argv[process.argv.indexOf('--private') + 1];
    if (!dir) throw new Error('Name the folder: node build.js --private <folder>');
    const { files, odd } = buildPrivate(dir);
    console.log(
      'Built ' +
        path.join(path.resolve(dir), 'out') +
        ' with ' +
        files.length +
        ' file(s) of its own.' +
        (odd.length ? ' Without a counterpart here: ' + odd.join(', ') : '')
    );
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
} else if (require.main === module) {
  const { solo, lan, server, files } = build(),
    have = f => (fs.existsSync(at(f)) ? fs.readFileSync(at(f)) : Buffer.alloc(0));
  if (process.argv.includes('--check')) {
    const z = unzip(have('mutce-lan.zip')),
      norm = b => b.toString('utf8').replace(/\r\n/g, '\n');
    const old = [
      ['index.html', norm(have('index.html')) === norm(solo)],
      ['lan/index.html', norm(have('lan/index.html')) === norm(lan)],
      ['lan/server.js', norm(have('lan/server.js')) === norm(server)],
      ['mutce-lan.zip', Object.keys(z).length === files.length && files.every(([n, b]) => z[n] && norm(z[n]) === norm(b))]
    ]
      .filter(x => !x[1])
      .map(x => x[0]);
    if (old.length) {
      console.error('Out of date: ' + old.join(', ') + '. Run: node build.js');
      process.exit(1);
    }
    console.log('Everything is up to date.');
  } else {
    fs.writeFileSync(at('index.html'), solo);
    fs.writeFileSync(at('lan/index.html'), lan);
    fs.writeFileSync(at('lan/server.js'), server);
    fs.writeFileSync(at('mutce-lan.zip'), zip(files));
    console.log(
      'Built index.html (' + solo.length + ' bytes), lan/index.html (' + lan.length + ' bytes), lan/server.js and mutce-lan.zip.'
    );
  }
}

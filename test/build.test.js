// The build itself, and that all three versions are made from the same files. Nothing to install.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  vm = require('vm'),
  zlib = require('zlib'),
  cp = require('child_process');
const { build, buildPrivate, buildServer, zip, unzip } = require('../build.js');
const ROOT = path.join(__dirname, '..'),
  read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const { solo, lan, files } = build(),
  pages = { solo: String(solo), lan: String(lan) };

for (const [name, s] of Object.entries(pages))
  test(name + ' page: whole, and every script parses', () => {
    assert.match(s, /^<!DOCTYPE html>/);
    assert.match(s, /<\/html>\n$/);
    const js = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    assert.ok(js.length >= 3);
    js.forEach(x => new vm.Script(x));
    const data = [...s.matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    assert.ok(data.length === 1 && Object.keys(data[0]).length > 2000);
  });

test('every file in src is used', () => {
  const used = new Set(['src/page.html', 'src/strip-secret.js', 'src/server/lan.js']),
    all = [];
  const walk = d =>
    fs
      .readdirSync(path.join(ROOT, d), { withFileTypes: true })
      .forEach(e => (e.isDirectory() ? walk(d + '/' + e.name) : all.push(d + '/' + e.name)));
  walk('src');
  all
    .filter(f => /\.(html|js|css)$/.test(f))
    .forEach(f => {
      for (const m of read(f).matchAll(/@(?:include|data|json|b64) (src\/[^\s*]+?)(?:-->|\*\/|\s)/g)) used.add(m[1]);
    });
  assert.deepEqual(
    all.filter(f => !used.has(f)),
    []
  );
});

test('secret systems are nowhere in the LAN page', () => {
  assert.ok(pages.solo.includes('Jardine')); // the single-user page has them
  JSON.parse(read('lan/secret-systems.json')).forEach(({ s: { n } }) => assert.ok(!pages.lan.includes(n), n));
});

test('LAN download: holds what the lan folder holds', () => {
  const z = unzip(zip(files));
  assert.deepEqual(Object.keys(z).sort(), files.map(f => f[0]).sort());
  files.forEach(([n, b]) => assert.ok(z[n].equals(b), n));
});

test('the shared table rules need nothing of the host, so any server can include them', () => {
  // run by themselves, with only what rules.js says a host brings
  const js = buildServer('src/server/rules.js') + ';({ tidyDB, sjAct, sjView, inView, secState, allowed })';
  const r = vm.runInNewContext(js, { rnd: () => 0, hex: n => 'a'.repeat(2 * n), SECRETS: [] });
  const DB = {};
  r.tidyDB(DB);
  r.sjAct(DB, { role: 'gm', name: 'GM' }, { act: 'post', title: 'Guard duty' });
  assert.equal(r.sjView(DB, { role: 'player', name: 'Ann' }).posts[0].title, 'Guard duty');
  assert.equal(r.allowed({ role: 'player', name: 'Ann', pilotId: 'x' }, { t: 'pset', id: 'x', f: 'wallet', v: 1 }), false);
});

test('a zip is whole: sizes and checksums are right, for text with accents too', { skip: !zlib.crc32 && 'needs Node 22' }, () => {
  const z = zip([...files, ['note.txt', 'Örebro – ’Mech']]);
  let n = 0;
  for (let p = z.readUInt32LE(z.length - 6); z.readUInt32LE(p) === 0x02014b50; n++) {
    const at = z.readUInt32LE(p + 42),
      from = at + 30 + z.readUInt16LE(at + 26) + z.readUInt16LE(at + 28),
      body = zlib.inflateRawSync(z.subarray(from, from + z.readUInt32LE(p + 20)));
    assert.equal(z.readUInt32LE(p + 24), body.length);
    assert.equal(z.readUInt32LE(p + 16), zlib.crc32(body));
    p += 46 + z.readUInt16LE(p + 28);
  }
  assert.equal(n, files.length + 1);
  assert.equal(String(unzip(z)['note.txt']), 'Örebro – ’Mech');
});

test('online table: packs the same page and server as the LAN table', () => {
  cp.execFileSync(process.execPath, ['build.js'], { cwd: path.join(ROOT, 'online') });
  const f = read('online/generated/files.js'),
    packed = JSON.parse(f.slice(f.indexOf('{'), f.lastIndexOf(';')));
  assert.ok(packed['index.html'] === read('lan/index.html'));
  assert.ok(packed['sidejobs.js'] === read('lan/sidejobs.js'));
  assert.ok(read('online/generated/table.js').includes(read('lan/server.js').replace(/^'use strict';\s*/, '')));
});

test('private build: own files win, nothing lands in the repository, and a folder inside it is refused', t => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-own-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  fs.mkdirSync(path.join(d, 'src/data'), { recursive: true });
  const o = JSON.parse(read('src/data/owners.json'));
  o.Melville = 'JF';
  fs.writeFileSync(path.join(d, 'src/data/owners.json'), JSON.stringify(o));
  fs.mkdirSync(path.join(d, 'lan'));
  fs.writeFileSync(path.join(d, 'lan/pregen-jobs.json'), '[]');
  fs.writeFileSync(path.join(d, 'lan/index.html'), 'old page');
  buildPrivate(d);
  assert.equal(fs.readFileSync(path.join(d, 'lan/index.html'), 'utf8'), 'old page'); // what was there is left alone
  assert.equal(fs.readFileSync(path.join(d, 'out/lan/pregen-jobs.json'), 'utf8'), '[]');
  assert.ok(fs.existsSync(path.join(d, 'out/lan/server.js')));
  for (const f of ['index.html', 'lan/index.html']) {
    assert.ok(fs.readFileSync(path.join(d, 'out', f), 'utf8').includes('"Melville":"JF"'));
    assert.ok(!read(f).includes('"Melville":"JF"'));
  }
  assert.ok(String(build().solo) === pages.solo);
  assert.throws(() => buildPrivate(ROOT), /outside this repository/);
});

test('the licence and its notice go along with everything people download', () => {
  const line = 'Required Notice: Copyright (c) 2026 CoathangerMD (https://github.com/CoathangerMD/MUTcE)',
    zipped = unzip(fs.readFileSync(path.join(ROOT, 'mutce-lan.zip')));
  assert.equal(read('LICENSE'), read('lan/LICENSE'));
  assert.match(read('LICENSE'), /PolyForm Noncommercial License 1\.0\.0/);
  for (const [name, s] of [
    ['LICENSE', read('LICENSE')],
    ['index.html', read('index.html')],
    ['lan/index.html', read('lan/index.html')],
    ['lan/server.js', read('lan/server.js')],
    ['zip', zipped['lan/LICENSE'].toString()]
  ])
    assert.ok(s.includes(line), name);
});

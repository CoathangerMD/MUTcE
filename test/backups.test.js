// Automatic backups: which are kept, and that the LAN and the online table really keep them, hand them out and fall back on them.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const { ROOT, KEY, PIN, WR, sleep, caller, onlineTable, sqlite } = require('./lib/tables.js');
const oldBackups = new Function(fs.readFileSync(path.join(ROOT, 'src/server/rules/backups.js'), 'utf8') + '\nreturn oldBackups;')();
const tmp = t => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-bk-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
};

test('after 60 evenings of 15 backups: the newest 30, and the last one of 30 evenings', () => {
  let all = [];
  for (let e = 0; e < 60; e++)
    for (let n = 0; n < 15; n++) {
      all.unshift({ id: e + '.' + n, day: e });
      const gone = new Set(oldBackups(all, 30));
      all = all.filter(b => !gone.has(b.id));
    }
  assert.deepEqual(
    all.slice(0, 30).map(b => b.id),
    [59, 58].flatMap(e => Array.from({ length: 15 }, (_, n) => e + '.' + (14 - n)))
  );
  assert.deepEqual(
    all.slice(30).map(b => b.id),
    Array.from({ length: 28 }, (_, n) => 57 - n + '.14')
  );
  assert.deepEqual(oldBackups([], 30), []);
});

test('LAN table: clears out by that rule, and leaves files of somebody’s own alone', t => {
  const dir = tmp(t),
    bk = path.join(dir, 'backups'),
    every = new Map();
  fs.mkdirSync(bk);
  const old = [];
  for (let d = 1; d <= 28; d++)
    for (const h of ['1900', '2000', '2100']) old.push('campaign-202501' + String(d).padStart(2, '0') + '-' + h + '.json');
  [...old, 'campaign-before-the-heist.json', 'notes.json'].forEach(f => fs.writeFileSync(path.join(bk, f), '{}'));
  let handler;
  const real = require('module').createRequire(path.join(ROOT, 'lan/server.js')),
    http = { createServer: f => ((handler = f), { on() {}, listen() {} }) };
  new Function(
    'require',
    'process',
    '__dirname',
    'setInterval',
    'console',
    fs.readFileSync(path.join(ROOT, 'lan/server.js'), 'utf8') + '\n;setInterval.edit(() => { dirtyForBackup = true; });'
  )(
    n => (n === 'http' ? http : real(n)),
    { env: { DATA_DIR: dir, GM_PIN: PIN, PORT: '0' }, on() {}, exit() {} },
    path.join(ROOT, 'lan'),
    Object.assign((f, ms) => (every.set(ms, f), { unref() {} }), { edit: f => every.set('edit', f) }),
    { log() {}, error: (...a) => assert.fail(a.join(' ')) }
  );
  assert.ok(handler);
  every.get('edit')();
  every.get(600000)();
  const left = fs.readdirSync(bk).sort(),
    mine = left.filter(f => /^campaign-\d/.test(f));
  assert.ok(left.includes('notes.json') && left.includes('campaign-before-the-heist.json'));
  assert.equal(mine.length, 30 + 18, 'today’s, 29 more, and the last one of each day before');
  assert.ok(mine.includes('campaign-20250101-2100.json') && !mine.includes('campaign-20250101-2000.json'));
  assert.ok(JSON.parse(fs.readFileSync(path.join(bk, mine.pop()), 'utf8')).state.pilots);
});

test(
  'online table: backups are listed, handed out, kept over a restart, and used when the campaign is damaged',
  { skip: (!fs.existsSync(WR) && 'run "npm install" in the online folder first') || (!sqlite && 'needs Node 22') },
  async t => {
    // the same server, making a backup every second and a half instead of every ten minutes
    const lan = path.join(tmp(t), 'lan'),
      dir = tmp(t);
    fs.cpSync(path.join(ROOT, 'lan'), lan, { recursive: true, filter: f => !/[\\/]data$/.test(f) });
    const f = path.join(lan, 'server.js'),
      s = fs.readFileSync(f, 'utf8');
    assert.ok(s.includes('setInterval(backup, 10 * 60 * 1000)'));
    fs.writeFileSync(f, s.replace('setInterval(backup, 10 * 60 * 1000)', 'setInterval(backup, 1500)'));
    const gmGet = (base, q) => fetch(base + '/__export' + q, { headers: { 'x-table-key': KEY, 'x-gm-pin': PIN } });
    const list = async base => (await (await gmGet(base, '?backups')).text()).split('\n').filter(Boolean);
    const pilots = async table => {
      const call = caller(table.base, table.cookie),
        gm = (await call('/api/join', null, { role: 'gm', pin: PIN })).d.token;
      return { call, gm, names: (await call('/api/state', gm)).d.state.pilots.map(p => p.name) };
    };
    let a = await onlineTable(t, { lan, dir }),
      { call, gm } = await pilots(a);
    const p = {
      id: 'bk1',
      name: 'Ämilie',
      gunnery: 4,
      piloting: 5,
      mech: { name: '', url: '' },
      wallet: 0,
      kills: 0,
      missions: 0,
      quirks: [],
      injuries: [],
      log: [],
      bio: 'x'.repeat(5000)
    };
    assert.equal((await call('/api/patch', gm, { ops: [{ t: 'padd', p }] })).status, 200);
    await sleep(4000);
    const names = await list(a.base);
    assert.match(names[0], /^campaign-\d{8}-\d{4}\.json$/);
    const saved = await (await gmGet(a.base, '?backup=' + names[0])).json();
    assert.equal(saved.state.pilots[0].name, 'Ämilie');
    assert.equal((await gmGet(a.base, '?backup=../campaign.json')).status, 404);
    assert.equal((await fetch(a.base + '/__export?backups', { headers: { Cookie: a.cookie } })).status, 403, 'not without the codes');
    await a.stop();

    a = await onlineTable(t, { lan, dir });
    assert.deepEqual((await pilots(a)).names, ['Ämilie']);
    assert.ok((await list(a.base)).includes(names[0]));
    await a.stop();

    const files = fs
      .readdirSync(dir, { recursive: true })
      .map(x => path.join(dir, x))
      .filter(x => x.endsWith('.sqlite'));
    let hit = 0;
    for (const x of files) {
      const db = new sqlite.DatabaseSync(x);
      try {
        hit += db.prepare("DELETE FROM _cf_KV WHERE key = 'c:data/campaign.json#0'").run().changes;
      } catch (e) {}
      db.close();
    }
    assert.equal(hit, 1);
    a = await onlineTable(t, { lan, dir });
    assert.deepEqual((await pilots(a)).names, ['Ämilie'], 'from the newest backup');
  }
);

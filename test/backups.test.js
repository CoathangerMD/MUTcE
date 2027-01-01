// Automatic backups: which are kept, and that the LAN and the online table really keep them, hand them out and fall back on them.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const { ROOT, KEY, PIN, WR, chromium, sleep, caller, lanTable, onlineTable, seat, sqlite } = require('./lib/tables.js');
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
    const root = tmp(t), // a copy of its own: other tests may be using the online folder at this moment
      lan = path.join(root, 'lan'),
      dir = tmp(t);
    fs.cpSync(path.join(ROOT, 'lan'), lan, { recursive: true, filter: f => !/[\\/]data$/.test(f) });
    fs.cpSync(path.join(ROOT, 'online'), path.join(root, 'online'), {
      recursive: true,
      filter: f => !/[\\/](node_modules|generated|\.wrangler)$/.test(f)
    });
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
    let a = await onlineTable(t, { root, dir }),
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
    // waits until the newest backup holds this pilot
    const until = async name => {
      for (let i = 0; i < 60; i++) {
        const l = await list(a.base);
        if (l.length && (await (await gmGet(a.base, '?backup=' + l[0])).json()).state.pilots.some(p => p.name === name)) return l;
        await sleep(500);
      }
      assert.fail('no backup with ' + name + ': ' + a.log.join('').slice(-1500));
    };
    const names = await until('Ämilie');
    assert.match(names[0], /^campaign-\d{8}-\d{4}\.json$/);
    const saved = await (await gmGet(a.base, '?backup=' + names[0])).json();
    assert.equal(saved.state.pilots[0].name, 'Ämilie');
    assert.equal((await gmGet(a.base, '?backup=../campaign.json')).status, 404);
    assert.equal((await fetch(a.base + '/__export?backups', { headers: { Cookie: a.cookie } })).status, 403, 'not without the codes');
    const l = (await call('/api/admin/backups', gm)).d.backups;
    assert.equal(l[0].id, names[0]);
    assert.ok(Math.abs(l[0].t - Date.now()) < 5 * 60e3, 'its time');
    assert.equal((await call('/api/admin/backup?id=' + names[0], gm)).d.pilots[0].name, 'Ämilie');

    await a.stop();

    a = await onlineTable(t, { root, dir });
    ({ call, gm } = await pilots(a));
    // what is restored can be older than the backup of this minute, which the restore itself makes
    assert.equal((await call('/api/patch', gm, { ops: [{ t: 'pset', id: 'bk1', f: 'name', v: 'Changed' }] })).status, 200);
    const again = await call('/api/admin/restore', gm, { id: names[0] });
    assert.deepEqual([again.status, again.d], [200, { ok: true }]);
    assert.deepEqual((await pilots(a)).names, [saved.state.pilots[0].name]);
    await until('Ämilie');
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
    a = await onlineTable(t, { root, dir });
    assert.deepEqual((await pilots(a)).names, ['Ämilie'], 'from the newest backup');
  }
);

test('the GM looks into a backup and takes the table back to it', { skip: !chromium && 'Playwright is not installed' }, async t => {
  const dir = tmp(t),
    bk = path.join(dir, 'backups'),
    mk = (id, name) => ({
      id,
      name,
      gunnery: 4,
      piloting: 5,
      mech: { name: '', url: '' },
      wallet: 0,
      kills: 0,
      missions: 0,
      quirks: [],
      injuries: [],
      log: [],
      bio: ''
    });
  // as a table is: a campaign in play, and copies of it from last month, one of them broken
  let a = await lanTable(t, null, { dir }),
    call = caller(a.base);
  let gm = (await call('/api/join', null, { role: 'gm', pin: PIN })).d.token;
  await call('/api/patch', gm, { ops: [mk('p1', 'Ämilie'), mk('p2', 'Lost Bo')].map(p => ({ t: 'padd', p })) });
  await call('/api/patch', gm, { ops: [{ t: 'madd', m: { id: 'm1', title: 'Old raid' } }] });
  const pl = (await call('/api/join', null, { name: 'Tester', pilotId: 'p1' })).d.token;
  await call('/api/intel', gm, { act: 'save', kind: 'report', item: { id: 'r1', title: 'Depot', shared: true } });
  await sleep(700);
  await a.stop();
  const was = JSON.parse(fs.readFileSync(path.join(dir, 'campaign.json'), 'utf8'));
  fs.writeFileSync(
    path.join(bk, 'campaign-20260105-2140.json'),
    JSON.stringify({ ...was, gmPin: 'OLD PIN', gmToken: 'x'.repeat(32), players: {} })
  );
  fs.writeFileSync(path.join(bk, 'campaign-20260105-2030.json'), '{"state":');
  a = await lanTable(t, null, { dir });
  call = caller(a.base);
  await call('/api/patch', gm, {
    ops: [
      { t: 'pdel', id: 'p2' },
      { t: 'mdel', id: 'm1' },
      { t: 'pset', id: 'p1', f: 'name', v: 'Renamed' }
    ]
  });
  await call('/api/intel', gm, { act: 'del', kind: 'report', id: 'r1' });
  assert.equal((await call('/api/state', gm)).d.state.pilots.length, 1);

  // players get none of it
  for (const [p, b] of [
    ['/api/admin/backups'],
    ['/api/admin/backup?id=campaign-20260105-2140.json'],
    ['/api/admin/restore', { id: 'campaign-20260105-2140.json' }]
  ]) {
    assert.equal((await call(p, pl, b)).status, 403, p);
    assert.equal((await call(p, null, b)).status, 401, p);
  }
  for (const id of ['../campaign.json', 'campaign.json', '', 'campaign-20250101-0000.json'])
    assert.equal((await call('/api/admin/backup?id=' + encodeURIComponent(id), gm)).status, 404, id);
  assert.equal((await call('/api/admin/restore', gm, { id: 'campaign-20260105-2030.json' })).status, 500);
  assert.ok(!JSON.stringify((await call('/api/admin/backup?id=campaign-20260105-2140.json', gm)).d).includes('OLD PIN'));

  const b = await chromium.launch();
  t.after(() => b.close());
  const g = await seat(b, a, gm),
    p = await seat(b, a, pl);
  assert.equal(await p.locator('#tablebar button', { hasText: 'Backups' }).count(), 0);
  await g.locator('#tablebar button', { hasText: 'Backups' }).click();
  await g.locator('.bkup-day button').first().waitFor();
  assert.equal(await g.locator('.bkup-day').count(), 1);
  await g.locator('.bkup-day button').nth(1).click();
  await g.locator('#bkup .err', { hasText: 'cannot be read' }).waitFor();
  await g.getByRole('button', { name: 'Back to the list' }).click();
  await g.locator('.bkup-day button').first().click();
  await g.locator('#bkup', { hasText: '2 pilots, 1 mission' }).waitFor();
  assert.match(await g.locator('#bkup').innerText(), /no longer at the table: Lost Bo\.[^]*no longer at the table: Old raid\./);
  const [d] = await Promise.all([g.waitForEvent('download'), g.getByRole('button', { name: 'Download' }).click()]);
  assert.match(d.suggestedFilename(), /^mutce-backup-\d{8}-\d{4}\.json$/);
  assert.equal(JSON.parse(fs.readFileSync(await d.path(), 'utf8')).pilots[1].name, 'Lost Bo');
  await g.getByRole('button', { name: 'Restore this backup' }).click();
  assert.equal((await call('/api/state', gm)).d.state.pilots.length, 1, 'not without asking twice');
  await g.getByRole('button', { name: 'Yes, restore it' }).click();
  await g.locator('#bkup', { hasText: 'The table is back at' }).waitFor();
  for (const x of [g, p]) {
    await x.waitForFunction(() => S.pilots.length === 2 && S.pilots[0].name === 'Ämilie' && S.missions.length === 1, null, {
      timeout: 8000
    });
    await x.waitForFunction(() => /Lost Bo/i.test($('#app').innerText), null, { timeout: 4000 });
  }
  const s = (await call('/api/state', pl)).d;
  assert.equal(s.intel.reports.length, 1);
  assert.equal(s.you.pilotId, 'p1', 'still in the seat');
  assert.equal((await call('/api/join', null, { role: 'gm', pin: PIN })).status, 200, 'the code of today');
  // editing goes on, and the way back is there
  await p.evaluate(() => {
    S.pilots[0].bio = 'after';
    save();
  });
  await g.waitForFunction(() => S.pilots[0].bio === 'after', null, { timeout: 8000 });
  const l = (await call('/api/admin/backups', gm)).d.backups;
  assert.equal(l.length, 3);
  assert.equal((await call('/api/admin/backup?id=' + l[0].id, gm)).d.pilots[0].name, 'Renamed');
  await g.keyboard.press('Escape');
  assert.ok(await g.locator('#bkup').isHidden());
  assert.deepEqual([...g.errors, ...p.errors], []);
});

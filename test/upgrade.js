// Updating a table people already play at:  npm run test:upgrade -- path/to/older/MUTcE [campaign file]
// The older version saves a campaign, this one takes over the same storage, and then the older one gets it back. All three versions.
// The older version is a whole folder of MUTcE, for example from "git worktree add ../older b67035e". Nothing in it is changed but online/generated.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const { ROOT, PIN, KEY, WR, chromium, sleep, caller, lanTable, onlineTable, seat, wav } = require('./lib/tables.js');
const OLD = process.argv[2] && path.resolve(process.argv[2]);
if (!OLD || !fs.existsSync(path.join(OLD, 'lan/server.js'))) {
  console.error('Which older version? npm run test:upgrade -- path/to/older/MUTcE [campaign file]');
  process.exit(2);
}
const mk = (id, name, more) => ({
  id,
  name,
  gunnery: 4,
  piloting: 5,
  mech: { name: 'Atlas AS7-D', url: '' },
  wallet: 1200,
  kills: 1,
  missions: 1,
  quirks: [],
  injuries: [],
  log: [],
  bio: 'Line\nbreak “quoted” Ünï <b>&',
  ...more
});
const raw = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : null,
  file = raw
    ? raw.state || raw
    : {
        pilots: [mk('p1', 'Ämilie “Ace” Ortiz'), mk('p2', 'Bo', { kia: true }), mk('p3', 'Cy', { gunnery: 8 })],
        kills: [{ id: 'k1', name: 'Mad Cat', value: 75, done: true }],
        missions: [
          {
            id: 'm1',
            title: 'Raid',
            date: '3050-06-01',
            sys: 'Melville',
            status: 'success',
            payout: 250000,
            objectives: [{ text: 'Hold', done: true }],
            pilots: ['p1']
          },
          { id: 'm2', title: 'Somewhere old', date: '3049-01-10', sys: 'Galatea', pilots: ['p1', 'p3'] }
        ],
        company: { name: 'Testers', rules: 'tw', campDate: '3050-06-15', blackout: false }
      },
  KEEP = ['pilots', 'kills', 'missions', 'company'],
  mp3 = Buffer.concat([Buffer.from('ID3\x04\0\0\0\0\0\0', 'latin1'), Buffer.alloc(2.5e6, 7)]);
// everything that was there has to be there still, unchanged; a newer version may add to it
function lost(want, got, at = '') {
  if (Array.isArray(want))
    return !Array.isArray(got) || got.length !== want.length
      ? [at + ' has ' + (got && got.length) + ' entries, not ' + want.length]
      : want.flatMap((x, i) => lost(x, got[i], at + '[' + i + ']'));
  if (want && typeof want === 'object')
    return !got || typeof got !== 'object' ? [at + ' is gone'] : Object.keys(want).flatMap(k => lost(want[k], got[k], at + '.' + k));
  return Object.is(want, got) ? [] : [at + ' changed'];
}
const tmp = t => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-up-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
};
// opens every pilot, mission and tab, so that a page error would show
const tour = p =>
  p.evaluate(async () => {
    const bad = [],
      rest = () => new Promise(r => setTimeout(r, 40)),
      look = n => $('#app').innerText.trim().length < 20 && bad.push(n);
    for (const [tab, sel, l] of [
      ['pilots', 'sel', S.pilots],
      ['missions', 'msel', S.missions]
    ])
      for (const x of l) {
        S.tab = tab;
        S[sel] = x.id;
        render();
        await rest();
        look(tab + ' ' + x.id);
      }
    for (const n of [...document.querySelectorAll('#tabs button')].map(x => x.textContent)) {
      [...document.querySelectorAll('#tabs button')].find(y => y.textContent === n).click();
      await rest();
      look(n);
    }
    return bad;
  });

test('single-user page', async t => {
  const dir = tmp(t),
    f = path.join(dir, 'index.html'),
    c = await chromium.launchPersistentContext(path.join(dir, 'browser')),
    errors = [];
  t.after(() => c.close());
  const open = async root => {
      fs.copyFileSync(path.join(root, 'index.html'), f); // the new file is put over the old one
      const p = await c.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto('file://' + f);
      return p;
    },
    state = p => p.evaluate(k => JSON.parse(JSON.stringify(Object.fromEntries(k.map(x => [x, S[x]])))), KEEP),
    sound = p =>
      p.evaluate(async () => {
        const id = S.missions[0].audio.b.id,
          db = await new Promise((ok, no) => {
            const names = indexedDB.databases();
            names.then(l => {
              const r = indexedDB.open(l[0].name);
              r.onsuccess = () => ok(r.result);
              r.onerror = no;
            });
          }),
          st = db.objectStoreNames[0],
          n = await new Promise(ok => {
            const r = db.transaction(st).objectStore(st).get(id);
            r.onsuccess = () =>
              ok(r.result ? r.result.size || (r.result.b && r.result.b.size) || JSON.stringify(Object.keys(r.result)) : 0);
          });
        db.close();
        return n;
      });
  let p = await open(OLD);
  await p.evaluate(s => {
    Object.assign(S, s);
    save();
    render();
  }, file);
  await p.reload();
  await p.evaluate(
    b64 => auLoad(S.missions[0], 'b', new File([Uint8Array.from(atob(b64), x => x.charCodeAt(0))], 'brief.wav')),
    wav().toString('base64')
  );
  await p.reload();
  const before = await state(p),
    heard = await sound(p);
  assert.ok(before.pilots.length && before.missions[0].audio.b.id && heard);
  await p.close();
  await t.test('the campaign and its recording are there after the update', async () => {
    p = await open(ROOT);
    assert.deepEqual(lost(before, await state(p)), []);
    assert.deepEqual(await sound(p), heard);
    assert.deepEqual(await tour(p), []);
    await p.reload();
    assert.deepEqual(lost(before, await state(p)), []);
    await p.close();
  });
  await t.test('and the older version can still read it', async () => {
    p = await open(OLD);
    assert.deepEqual(lost(before, await state(p)), []);
    assert.deepEqual(await tour(p), []);
    assert.deepEqual(errors, []);
  });
});

async function table(t, start, dump) {
  const dir = tmp(t);
  let a = await start(OLD, dir),
    call = caller(a.base, a.cookie);
  const gm = (await call('/api/join', null, { role: 'gm', pin: PIN })).d.token,
    ok = async (p, k, b) => {
      const r = await call(p, k, b);
      assert.equal(r.status, 200, p + ' ' + JSON.stringify(b || '').slice(0, 80) + ': ' + JSON.stringify(r.d).slice(0, 200));
      return r.d;
    };
  assert.ok(gm);
  const b = await chromium.launch();
  t.after(() => b.close());
  const g = await seat(b, a, gm, true);
  await g.setInputFiles('#imp', { name: 'campaign.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await g.click('#iry');
  for (let i = 0; ; i++) {
    const s = (await call('/api/state', gm)).d.state;
    if (s.pilots.length === file.pilots.length && s.missions.length === file.missions.length) break;
    assert.ok(i < 80, 'not restored: ' + JSON.stringify([s.pilots, s.missions]).slice(0, 600));
    await sleep(250);
  }
  const who = file.pilots.find(x => !x.kia && !x.mia),
    pl = (await ok('/api/join', null, { name: 'Tester', pilotId: who.id })).token;
  await ok('/api/chat', pl, { ch: 'table', text: 'Grüße from the old version' });
  await ok('/api/chat', pl, { ch: 'gm', text: 'a whisper' });
  await ok('/api/pop', gm, { to: '*', text: 'Read me' });
  await ok('/api/roll', pl, { n: 2, label: 'To hit' }).catch(() => {}); // only there to have a roll in the log
  await ok('/api/sidejobs', pl, { act: 'submit', title: 'Stolen crate', plan: 'Go in quietly', goal: 'GOAL-A' });
  const up = await fetch(a.base + '/api/audio?id=rec0000001', {
    method: 'POST',
    headers: { 'x-token': gm, 'Content-Type': 'audio/mpeg', ...(a.cookie ? { Cookie: a.cookie } : {}) },
    body: mp3
  });
  assert.equal(up.status, 200);
  await g.evaluate(() => {
    S.missions[0].audio = { b: { id: 'rec0000001', n: 'brief.mp3', s: 2500010, t: 'audio/mpeg' } };
    save();
  });
  await sleep(2500);
  await g.context().close();
  const before = await dump(a, dir);
  assert.ok(before.state.missions[0].audio.b.id && before.players && Object.keys(before.players).length);
  await a.stop();

  const check = async root => {
    a = await start(root, dir);
    call = caller(a.base, a.cookie);
    assert.deepEqual(lost({ ...before, rev: 0 }, { ...(await dump(a, dir)), rev: 0 }), []);
    const s = await ok('/api/state', gm); // the tokens on people's devices still count
    assert.equal(s.state.pilots.length, file.pilots.length);
    assert.ok(JSON.stringify((await ok('/api/state', pl)).sidejobs).includes('GOAL-A'));
    const r = await fetch(a.base + '/api/audio/rec0000001', { headers: { 'x-token': pl, ...(a.cookie ? { Cookie: a.cookie } : {}) } });
    assert.ok(Buffer.from(await r.arrayBuffer()).equals(mp3), 'the recording');
    for (const k of [gm, pl]) {
      const p = await seat(b, a, k);
      assert.deepEqual(await tour(p), []);
      assert.deepEqual(p.errors, []);
      await p.context().close();
    }
    await sleep(1500);
    assert.deepEqual(lost({ ...before.state }, (await dump(a, dir)).state), [], 'looking around changed nothing');
    await a.stop();
  };
  await t.test('everything is there after the update, and everyone is still signed in', () => check(ROOT));
  await t.test('and the older version can still read it', () => check(OLD));
}
test('LAN table', t =>
  table(
    t,
    (root, dir) => lanTable(t, null, { root, dir }),
    (a, dir) => JSON.parse(fs.readFileSync(path.join(dir, 'campaign.json'), 'utf8'))
  ));
test('online table', { skip: !fs.existsSync(WR) && 'run "npm install" in the online folder first' }, t =>
  table(
    t,
    (root, dir) => onlineTable(t, { root, dir }),
    async a => (await fetch(a.base + '/__export', { headers: { 'x-table-key': KEY, 'x-gm-pin': PIN } })).json()
  )
);

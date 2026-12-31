// A real campaign through all three versions:  npm run test:save -- path/to/file.json
// Takes a file from "Archive records" or a table's campaign.json (also /__export). Only copies are used; the file is never changed.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const { ROOT, PIN, WR, chromium, sleep, caller, lanTable, onlineTable, seat } = require('./lib/tables.js');
if (!process.argv[2]) {
  console.error('Which file? npm run test:save -- path/to/file.json');
  process.exit(2);
}
const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')),
  table = raw.state && Array.isArray(raw.state.pilots),
  file = table ? { ...raw.state, gmPilots: (raw.gm && raw.gm.pilots) || [] } : raw;
if (!Array.isArray(file.pilots)) {
  console.error('That is not a campaign file.');
  process.exit(2);
}
const KEEP = ['pilots', 'kills', 'missions', 'company'],
  buffer = Buffer.from(JSON.stringify(file)),
  upload = { name: 'campaign.json', mimeType: 'application/json', buffer };
// everything in the file has to be there afterwards, unchanged; the page may add fields the file did not have
function lost(want, got, at = '') {
  if (Array.isArray(want))
    return !Array.isArray(got) || got.length !== want.length
      ? [at + ' has ' + (got && got.length) + ' entries, not ' + want.length]
      : want.flatMap((x, i) => lost(x, got[i], at + '[' + i + ']'));
  if (want && typeof want === 'object')
    return !got || typeof got !== 'object' ? [at + ' is gone'] : Object.keys(want).flatMap(k => lost(want[k], got[k], at + '.' + k));
  return Object.is(want, got) ? [] : [at + ' changed'];
}
const whole = (got, where) =>
  assert.deepEqual(
    KEEP.filter(k => file[k]).flatMap(k => lost(file[k], got[k], k)),
    [],
    where
  );
// opens every tab, pilot, mission and tool; a page error on any of them is caught by the caller
const tour = p =>
  p.evaluate(async () => {
    const bad = [],
      look = n => {
        render();
        if ($('#app').innerText.trim().length < 20) bad.push(n);
      },
      rest = () => new Promise(r => setTimeout(r, 30));
    for (const x of S.pilots) {
      S.tab = 'pilots';
      S.sel = x.id;
      look('pilot ' + x.id);
      await rest();
    }
    for (const x of S.missions) {
      S.tab = 'missions';
      S.msel = x.id;
      look('mission ' + x.id);
      await rest();
    }
    for (const x of ['dice', 'hit', 'rain', 'psr']) {
      S.tab = 'tools';
      S.tool = x;
      look(x);
      await rest();
    }
    for (const x of document.querySelectorAll('#tabs button')) {
      const n = x.textContent;
      [...document.querySelectorAll('#tabs button')].find(y => y.textContent === n).click();
      await rest();
      if ($('#app').innerText.trim().length < 20) bad.push('tab ' + n);
    }
    return bad;
  });
const download = async (p, sel) => {
  const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)]);
  return JSON.parse(fs.readFileSync(await d.path(), 'utf8'));
};

test('campaign in the single-user page', async t => {
  const b = await chromium.launch(),
    p = await (await b.newContext({ acceptDownloads: true })).newPage(),
    errors = [];
  t.after(() => b.close());
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.setInputFiles('#imp', upload);
  await p.click('#iry');
  const st = () => p.evaluate(() => JSON.parse(JSON.stringify(S)));
  await t.test('restores whole, and is still whole after a reload', async () => {
    whole(await st(), 'restored');
    await p.reload();
    whole(await st(), 'reloaded');
  });
  await t.test('every pilot, mission, tool and tab opens', async () => {
    assert.deepEqual(await tour(p), []);
    assert.deepEqual(errors, []);
  });
  await t.test('looking around changed nothing, and it archives whole', async () => whole(await download(p, '#exp'), 'archived'));
});

async function atTable(t, tb) {
  const call = caller(tb.base, tb.cookie),
    b = await chromium.launch();
  t.after(() => b.close());
  const gm = (await call('/api/join', null, { role: 'gm', pin: PIN })).d.token,
    g = await seat(b, tb, gm, true),
    state = async k => (await call('/api/state', k)).d;
  await t.test('the GM restores it and it reaches the server whole', async () => {
    await g.setInputFiles('#imp', upload);
    await g.click('#iry');
    let bad;
    for (let i = 0; i < 60; i++) {
      const s = (await state(gm)).state;
      bad = KEEP.filter(k => file[k]).flatMap(k => lost(file[k], s[k], k));
      if (!bad.length) break;
      await sleep(250);
    }
    assert.deepEqual(bad, []);
  });
  const who = file.pilots.find(x => !x.kia && !x.mia);
  let pl;
  await t.test('a player takes a pilot and never gets the GM’s pilots', async () => {
    pl = (await call('/api/join', null, { name: 'Tester', pilotId: who.id })).d.token;
    assert.ok(pl);
    const s = JSON.stringify(await state(pl));
    (file.gmPilots || []).forEach(x => assert.ok(!s.includes('"' + x.id + '"')));
    const k = await g.evaluate(() => S.gmPilots.map(x => x.id));
    assert.deepEqual(
      k,
      (file.gmPilots || []).map(x => x.id),
      'the GM has them'
    );
  });
  await t.test('every pilot, mission, tool and tab opens for both, and nothing changes', async () => {
    const p = await seat(b, tb, pl);
    assert.deepEqual(await tour(g), []);
    assert.deepEqual(await tour(p), []);
    assert.deepEqual([...g.errors, ...p.errors], []);
    await sleep(1000);
    whole((await state(gm)).state, 'after the tour');
  });
  await t.test('an edit by the GM arrives and leaves the rest alone', async () => {
    const p = await seat(b, tb, pl),
      w = (Number(who.wallet) || 0) + 1;
    await g.evaluate(
      ([id, w]) => {
        S.pilots.find(x => x.id === id).wallet = w;
        save();
      },
      [who.id, w]
    );
    await p.waitForFunction(([id, w]) => S.pilots.find(x => x.id === id).wallet === w, [who.id, w], { timeout: 15000 });
    await g.evaluate(
      ([id, w]) => {
        S.pilots.find(x => x.id === id).wallet = w;
        save();
      },
      [who.id, who.wallet]
    );
    await p.waitForFunction(([id, w]) => S.pilots.find(x => x.id === id).wallet === w, [who.id, who.wallet], { timeout: 15000 });
    whole((await state(gm)).state, 'after the edit');
  });
  await t.test('it archives and exports whole', async () => {
    whole(await download(g, '#exp'), 'archive');
    whole(await download(g, 'button:has-text("Export to single-user")'), 'export');
  });
}
test('campaign at the LAN table', async t => atTable(t, await lanTable(t)));
test('campaign at the online table', { skip: !fs.existsSync(WR) && 'run "npm install" in the online folder first' }, async t =>
  atTable(t, await onlineTable(t))
);
if (table)
  test('the table campaign file loads as it is', async t => {
    const tb = await lanTable(t, raw),
      call = caller(tb.base);
    const gm = (await call('/api/join', null, { role: 'gm', pin: PIN })).d.token;
    assert.ok(gm);
    whole((await call('/api/state', gm)).d.state, 'loaded');
  });

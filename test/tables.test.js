// The LAN table and the online table, put through the same evening: a GM and a player sign in, edit, and are kept to what they may see.
// The online half runs on Cloudflare's own local runtime and needs "npm install" in the online folder; it is skipped without it.
'use strict';
const test = require('node:test'),
  assert = require('node:assert'),
  fs = require('fs'),
  path = require('path');
const { ROOT, PIN, WR, chromium, sleep, caller, lanTable, onlineTable, seat } = require('./lib/tables.js'),
  postings = require('./lib/postings.js');
const SECRET = JSON.parse(fs.readFileSync(path.join(ROOT, 'lan/secret-systems.json'), 'utf8')).map(x => x.s.n);

async function evening(t, table) {
  const { base, cookie } = table,
    call = caller(base, cookie);
  await t.test('serves the page with its added scripts, without the secret systems', async () => {
    const { status, d } = await call('/');
    assert.equal(status, 200);
    assert.match(d, /Compact Field Tools/);
    assert.match(d, /Local Postings tab/);
    SECRET.forEach(n => assert.ok(!d.includes(n), n));
  });
  await t.test('sends the planets as a file of their own, which a device keeps', async () => {
    const get = (p, h) => fetch(base + p, { headers: { ...(cookie ? { Cookie: cookie } : {}), ...h } }),
      page = await get('/'),
      html = await page.text(),
      name = /<script src="(planets-[\w-]+\.js)">/.exec(html)[1];
    assert.ok(!html.includes('id="planet-data">{'));
    assert.equal((await get('/', { 'If-None-Match': page.headers.get('etag') })).status, 304);
    const r = await get('/' + name),
      js = await r.text(),
      whole = fs.readFileSync(path.join(ROOT, 'lan/index.html'), 'utf8');
    assert.match(r.headers.get('cache-control'), /immutable/);
    assert.match(r.headers.get('content-type'), /javascript/);
    const w = {};
    new Function('window', js)(w);
    assert.ok(whole.includes('id="planet-data">' + w.PLANETS + '</script>'), 'the very same planets');
    SECRET.forEach(n => assert.ok(!js.includes(n), n));
    const was = await get('/planets-0-0.js'); // asked for by a page from before an update
    assert.equal(await was.text(), js);
    assert.equal(was.headers.get('cache-control'), 'no-store');
  });
  await t.test(
    'a page whose planets did not arrive fetches itself again',
    { skip: !chromium && 'Playwright is not installed' },
    async () => {
      const b = await chromium.launch();
      try {
        const c = await b.newContext(),
          p = await c.newPage(),
          errors = [];
        if (cookie) await c.addCookies([{ name: cookie.split('=')[0], value: cookie.split('=')[1], url: base }]);
        p.on('pageerror', e => errors.push(e.message));
        let asked = 0;
        await p.route('**/planets-*', r => (asked++ ? r.continue() : r.abort()));
        await p.goto(base + '/');
        await p.waitForFunction(() => window.__whole && window.PLANETS, null, { timeout: 20000 });
        assert.equal(asked, 2);
        assert.equal(await p.evaluate(() => sessionStorage.getItem('mutceHalf')), null);
        assert.ok(await p.evaluate(() => ATLAS.find('Terra') || ATLAS.sn('Terra')));
        assert.deepEqual(errors, []);
      } finally {
        await b.close();
      }
    }
  );
  let gm, pl;
  await t.test('sign in', async () => {
    assert.equal((await call('/api/join', null, { role: 'gm', pin: '0000' })).status, 403);
    gm = (await call('/api/join', null, { role: 'gm', pin: PIN })).d.token;
    assert.ok(gm);
    const pilot = {
      id: 'tst1',
      name: 'Test Pilot',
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
    };
    const r = await call('/api/patch', gm, { ops: [{ t: 'padd', p: pilot }] });
    assert.equal(r.status, 200);
    assert.ok(
      (await call('/api/state', gm)).d.state.pilots.some(p => p.id === 'tst1'),
      'pilot added'
    );
    pl = (await call('/api/join', null, { name: 'Tester', pilotId: 'tst1' })).d;
    assert.equal(pl.pilotId, 'tst1');
    pl = pl.token;
  });
  await t.test('a player edits their own biography, not their wallet', async () => {
    await call('/api/patch', pl, { ops: [{ t: 'pset', id: 'tst1', f: 'bio', v: 'Hello' }] });
    await call('/api/patch', pl, { ops: [{ t: 'pset', id: 'tst1', f: 'wallet', v: 1e6 }] });
    const p = (await call('/api/state', gm)).d.state.pilots.find(x => x.id === 'tst1');
    assert.equal(p.bio, 'Hello');
    assert.equal(p.wallet, 0);
  });
  await t.test('secret systems: the GM gets them, a player does not', async () => {
    const g = JSON.stringify((await call('/api/state', gm)).d),
      p = JSON.stringify((await call('/api/state', pl)).d);
    SECRET.forEach(n => {
      assert.ok(g.includes(n), n);
      assert.ok(!p.includes(n), n);
    });
  });
  await t.test('private intel stays private', async () => {
    const r = await call('/api/intel', gm, { act: 'save', kind: 'report', item: { id: 'r1', title: 'Hidden depot', shared: false } });
    assert.equal(r.status, 200);
    assert.equal((await call('/api/state', gm)).d.intel.reports.length, 1);
    assert.equal((await call('/api/state', pl)).d.intel.reports.length, 0);
  });
  await t.test(
    'the page runs for a GM and a player, and edits arrive live',
    { skip: !chromium && 'Playwright is not installed' },
    async () => {
      const b = await chromium.launch();
      try {
        const g = await seat(b, table, gm),
          p = await seat(b, table, pl);
        assert.equal(await p.locator('#tabs button', { hasText: 'Combat Ledger' }).count(), 0, 'a player has no Combat Ledger');
        for (const x of [g, p])
          for (const n of ['Operations', 'Star Atlas', 'Personnel']) {
            await x.locator('#tabs button', { hasText: n }).first().click();
            await sleep(150);
            assert.ok((await x.locator('#app').innerText()).length > 20, n);
          }
        await g.evaluate(() => {
          S.pilots[0].name = 'Renamed';
          save();
        });
        await p.waitForFunction(() => S.pilots[0].name === 'Renamed', null, { timeout: 15000 });
        assert.deepEqual([...g.errors, ...p.errors], []);
      } finally {
        await b.close();
      }
    }
  );
  await t.test('archive, export to single-user, purge and restore', { skip: !chromium && 'Playwright is not installed' }, async () => {
    const b = await chromium.launch();
    try {
      const g = await seat(b, table, gm);
      const get = async sel => {
        const [d] = await Promise.all([g.waitForEvent('download'), g.click(sel)]);
        return JSON.parse(fs.readFileSync(await d.path(), 'utf8'));
      };
      await g.evaluate(() => {
        S.pilots[0].wallet = 1234;
        S.kills.push({ id: 'k1', pilotId: 'tst1', target: 'Locust', tons: 20 });
        save();
      });
      const want = x => ({ name: x.name, wallet: x.wallet, bio: x.bio });
      for (let i = 0; i < 40 && (await call('/api/state', gm)).d.state.pilots[0].wallet !== 1234; i++) await sleep(100);
      const file = await get('#exp'),
        solo = await get('button:has-text("Export to single-user")');
      for (const f of [file, solo])
        assert.deepEqual(want(f.pilots.find(x => x.id === 'tst1')), { name: 'Renamed', wallet: 1234, bio: 'Hello' });
      const s = await (await b.newContext()).newPage(),
        errs = [];
      s.on('pageerror', e => errs.push(e.message));
      await s.goto('file://' + path.join(ROOT, 'index.html'));
      await s.setInputFiles('#imp', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(solo)) });
      await s.click('#iry');
      assert.deepEqual(want(await s.evaluate(() => S.pilots.find(x => x.id === 'tst1'))), { name: 'Renamed', wallet: 1234, bio: 'Hello' });
      assert.equal(await s.evaluate(() => S.kills.length), solo.kills.length);
      assert.deepEqual(errs, []);
      const until = async (f, m) => {
        for (let i = 0; i < 100; i++) {
          if (f((await call('/api/state', gm)).d.state)) return;
          await sleep(100);
        }
        assert.fail(m);
      };
      await g.click('#rstb');
      await g.click('#rsy');
      await until(x => !x.pilots.length, 'the purge did not reach the server');
      await g.setInputFiles('#imp', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
      await g.click('#iry');
      await until(
        x => x.pilots.some(q => q.id === 'tst1' && q.wallet === 1234 && q.bio === 'Hello') && x.kills.length === file.kills.length,
        'the restored campaign did not reach the server'
      );
      assert.deepEqual(g.errors, []);
    } finally {
      await b.close();
    }
  });
  await t.test('Local Postings', async t => {
    const tok = { gm },
      mk = (id, g, p) => ({
        id,
        name: id,
        gunnery: g,
        piloting: p,
        mech: { name: '', url: '' },
        wallet: 0,
        kills: 0,
        missions: 0,
        quirks: [],
        injuries: [],
        log: [],
        bio: ''
      });
    const r = await call('/api/patch', gm, { ops: [mk('sja', 3, 5), mk('sjb', 4, 4), mk('sjc', 8, 5)].map(p => ({ t: 'padd', p })) });
    assert.equal(r.status, 200);
    for (const k of ['a', 'b', 'c']) {
      tok[k] = (await call('/api/join', null, { name: 'Seat ' + k, pilotId: 'sj' + k })).d.token;
      assert.ok(tok[k]);
    }
    await postings(t, {
      act: async (who, b) => {
        const r = await call('/api/sidejobs', tok[who], b);
        return { status: r.status, view: r.d.sidejobs, error: r.d.error };
      },
      view: async who => (await call('/api/state', tok[who])).d.sidejobs
    });
    assert.equal((await call('/api/sidejobs', null, { act: 'week', from: 1 })).status, 401);
    assert.equal((await call('/api/pregen', tok.a)).status, 403);
    assert.equal((await call('/api/pregen', gm)).status, 200);
  });
}
test('LAN table', async t => {
  await evening(t, await lanTable(t));
});

test('online table', { skip: !fs.existsSync(WR) && 'run "npm install" in the online folder first' }, async t => {
  const table = await onlineTable(t);
  assert.equal((await (await fetch(table.base + '/')).text()).includes('TOOL_THEME'), false, 'no table without the invite link');
  assert.equal(table.joined, 302);
  await evening(t, table);
});

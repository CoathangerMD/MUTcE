// The LAN table and the online table, put through the same evening: a GM and a player sign in, edit, and are kept to what they may see.
// The online half runs on Cloudflare's own local runtime and needs "npm install" in the online folder; it is skipped without it.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), PIN = '4321', KEY = 'test-key';
const SECRET = JSON.parse(fs.readFileSync(path.join(ROOT, 'lan/secret-systems.json'), 'utf8')).map(x => x.s.n);
let chromium = null; try { chromium = require('playwright').chromium; } catch (e) { }
const freePort = () => new Promise(ok => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function up(url, child, log) {
  for (let i = 0; i < 240; i++) { if (child.exitCode !== null) break; try { await fetch(url); return; } catch (e) { await sleep(250); } }
  throw new Error('The table did not start.\n' + log.join(''));
}
function run(cmd, args, opt) {
  const log = [], c = cp.spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opt });
  c.stdout.on('data', d => log.push(String(d))); c.stderr.on('data', d => log.push(String(d))); return [c, log];
}

async function evening(t, base, cookie) {
  const call = async (p, token, json) => {
    const r = await fetch(base + p, { method: json ? 'POST' : 'GET', headers: { ...(cookie ? { Cookie: cookie } : {}), ...(token ? { 'x-token': token } : {}), ...(json ? { 'Content-Type': 'application/json' } : {}) }, body: json && JSON.stringify(json) });
    const s = await r.text(); let d = s; try { d = JSON.parse(s); } catch (e) { } return { status: r.status, d };
  };
  await t.test('serves the page with its added scripts, without the secret systems', async () => {
    const { status, d } = await call('/'); assert.equal(status, 200);
    assert.match(d, /Compact Field Tools/); assert.match(d, /Local Postings tab/); SECRET.forEach(n => assert.ok(!d.includes(n), n));
  });
  let gm, pl;
  await t.test('sign in', async () => {
    assert.equal((await call('/api/join', null, { role: 'gm', pin: '0000' })).status, 403);
    gm = (await call('/api/join', null, { role: 'gm', pin: PIN })).d.token; assert.ok(gm);
    const pilot = { id: 'tst1', name: 'Test Pilot', gunnery: 4, piloting: 5, mech: { name: '', url: '' }, wallet: 0, kills: 0, missions: 0, quirks: [], injuries: [], log: [], bio: '' };
    const r = await call('/api/patch', gm, { ops: [{ t: 'padd', p: pilot }] }); assert.equal(r.status, 200);
    assert.ok((await call('/api/state', gm)).d.state.pilots.some(p => p.id === 'tst1'), 'pilot added');
    pl = (await call('/api/join', null, { name: 'Tester', pilotId: 'tst1' })).d; assert.equal(pl.pilotId, 'tst1'); pl = pl.token;
  });
  await t.test('a player edits their own biography, not their wallet', async () => {
    await call('/api/patch', pl, { ops: [{ t: 'pset', id: 'tst1', f: 'bio', v: 'Hello' }] });
    await call('/api/patch', pl, { ops: [{ t: 'pset', id: 'tst1', f: 'wallet', v: 1e6 }] });
    const p = (await call('/api/state', gm)).d.state.pilots.find(x => x.id === 'tst1'); assert.equal(p.bio, 'Hello'); assert.equal(p.wallet, 0);
  });
  await t.test('secret systems: the GM gets them, a player does not', async () => {
    const g = JSON.stringify((await call('/api/state', gm)).d), p = JSON.stringify((await call('/api/state', pl)).d);
    SECRET.forEach(n => { assert.ok(g.includes(n), n); assert.ok(!p.includes(n), n); });
  });
  await t.test('private intel stays private', async () => {
    const r = await call('/api/intel', gm, { act: 'save', kind: 'report', item: { id: 'r1', title: 'Hidden depot', shared: false } }); assert.equal(r.status, 200);
    assert.equal((await call('/api/state', gm)).d.intel.reports.length, 1); assert.equal((await call('/api/state', pl)).d.intel.reports.length, 0);
  });
  await t.test('the page runs for a GM and a player, and edits arrive live', { skip: !chromium && 'Playwright is not installed' }, async () => {
    const b = await chromium.launch();
    try {
      const open = async token => {
        const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); if (cookie) { const [name, ...v] = cookie.split('='); await c.addCookies([{ name, value: v.join('='), url: base }]); }
        await c.addInitScript(k => { try { localStorage.setItem('mercToken', k); localStorage.setItem('mutceHere', Date.now() + '|Tester'); } catch (e) { } }, token);
        const p = await c.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message)); await p.goto(base + '/');
        await p.waitForFunction(() => ME && S.pilots.length > 0 && es && es.readyState === 1, null, { timeout: 30000 }); return p;
      };
      const g = await open(gm), p = await open(pl);
      assert.equal(await p.locator('#tabs button', { hasText: 'Combat Ledger' }).count(), 0, 'a player has no Combat Ledger');
      for (const x of [g, p]) for (const n of ['Operations', 'Star Atlas', 'Personnel']) { await x.locator('#tabs button', { hasText: n }).first().click(); await sleep(150); assert.ok((await x.locator('#app').innerText()).length > 20, n); }
      await g.evaluate(() => { S.pilots[0].name = 'Renamed'; save(); });
      await p.waitForFunction(() => S.pilots[0].name === 'Renamed', null, { timeout: 15000 });
      assert.deepEqual([...g.errors, ...p.errors], []);
    } finally { await b.close(); }
  });
}

test('LAN table', async t => {
  const port = await freePort(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-')), [c, log] = run(process.execPath, ['server.js'], { cwd: path.join(ROOT, 'lan'), env: { ...process.env, PORT: port, DATA_DIR: dir, GM_PIN: PIN } });
  t.after(() => { c.kill(); fs.rmSync(dir, { recursive: true, force: true }); });
  const base = 'http://127.0.0.1:' + port; await up(base, c, log); await evening(t, base);
});

const WR = path.join(ROOT, 'online/node_modules/wrangler/bin/wrangler.js');
test('online table', { skip: !fs.existsSync(WR) && 'run "npm install" in the online folder first' }, async t => {
  const port = await freePort(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-'));
  const [c, log] = run(process.execPath, [WR, 'dev', '--port', String(port), '--ip', '127.0.0.1', '--persist-to', dir, '--var', 'GM_PIN:' + PIN, '--var', 'TABLE_KEY:' + KEY], { cwd: path.join(ROOT, 'online'), env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
  t.after(async () => { c.kill('SIGINT'); await Promise.race([new Promise(r => c.once('exit', r)), sleep(5000).then(() => c.kill('SIGKILL'))]); fs.rmSync(dir, { recursive: true, force: true }); });
  const base = 'http://127.0.0.1:' + port; await up(base, c, log);
  assert.equal((await fetch(base + '/')).status === 200 && (await (await fetch(base + '/')).text()).includes('TOOL_THEME'), false, 'no table without the invite link');
  const j = await fetch(base + '/join/' + KEY, { redirect: 'manual' }); assert.equal(j.status, 302);
  await evening(t, base, j.headers.get('set-cookie').split(';')[0]);
});

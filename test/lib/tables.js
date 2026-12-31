// Starts the LAN table or the online table on a free port with an empty (or given) campaign. Shared by the tests.
'use strict';
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  net = require('net'),
  cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..'),
  PIN = '4321',
  KEY = 'test-key',
  WR = path.join(ROOT, 'online/node_modules/wrangler/bin/wrangler.js');
let chromium = null;
try {
  chromium = require('playwright').chromium;
} catch (e) {}
let sqlite = null;
try {
  sqlite = process.getBuiltinModule('node:sqlite');
} catch (e) {}
const freePort = () =>
  new Promise(ok => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => ok(p));
    });
  });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function up(url, child, log) {
  for (let i = 0; i < 240; i++) {
    if (child.exitCode !== null) break;
    try {
      await fetch(url);
      return;
    } catch (e) {
      await sleep(250);
    }
  }
  throw new Error('The table did not start.\n' + log.join(''));
}
function run(cmd, args, opt) {
  const log = [],
    c = cp.spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opt });
  c.stdout.on('data', d => log.push(String(d)));
  c.stderr.on('data', d => log.push(String(d)));
  return [c, log];
}

// One request to a table. json makes it a POST.
const caller = (base, cookie) => async (p, token, json) => {
  const r = await fetch(base + p, {
    method: json ? 'POST' : 'GET',
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(token ? { 'x-token': token } : {}),
      ...(json ? { 'Content-Type': 'application/json' } : {})
    },
    body: json && JSON.stringify(json)
  });
  const s = await r.text();
  let d = s;
  try {
    d = JSON.parse(s);
  } catch (e) {}
  return { status: r.status, d };
};
// campaign: a whole table campaign to start from (it is copied, never changed)
async function lanTable(t, campaign) {
  const port = await freePort(),
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-'));
  if (campaign) fs.writeFileSync(path.join(dir, 'campaign.json'), JSON.stringify(campaign));
  const [c, log] = run(process.execPath, ['server.js'], {
    cwd: path.join(ROOT, 'lan'),
    env: { ...process.env, PORT: port, DATA_DIR: dir, GM_PIN: PIN }
  });
  t.after(async () => {
    const gone = new Promise(r => c.once('exit', r));
    if (c.exitCode === null) {
      c.kill();
      await gone;
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }); // it may still be writing
  const base = 'http://127.0.0.1:' + port;
  await up(base, c, log);
  return { base, cookie: '', log };
}
// lan: another LAN folder to build it from; dir: storage of a table that ran before
async function onlineTable(t, { lan, dir: given } = {}) {
  const port = await freePort(),
    dir = given || fs.mkdtempSync(path.join(os.tmpdir(), 'mutce-'));
  const [c, log] = run(
    process.execPath,
    [WR, 'dev', '--port', String(port), '--ip', '127.0.0.1', '--persist-to', dir, '--var', 'GM_PIN:' + PIN, '--var', 'TABLE_KEY:' + KEY],
    { cwd: path.join(ROOT, 'online'), env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', ...(lan ? { MUTCE_LAN: lan } : {}) } }
  );
  const stop = async () => {
    if (c.exitCode !== null || c.signalCode) return;
    const gone = new Promise(r => c.once('exit', r));
    c.kill('SIGINT');
    await Promise.race([gone, sleep(5000).then(() => c.kill('SIGKILL'))]);
  };
  t.after(async () => {
    await stop();
    if (!given) fs.rmSync(dir, { recursive: true, force: true });
  });
  const base = 'http://127.0.0.1:' + port;
  await up(base, c, log);
  const j = await fetch(base + '/join/' + KEY, { redirect: 'manual' });
  return { base, cookie: (j.headers.get('set-cookie') || '').split(';')[0], joined: j.status, log, stop };
}
// A signed-in page at a table, once the campaign is there and live updates run.
async function seat(browser, { base, cookie }, token, empty) {
  const c = await browser.newContext({ viewport: { width: 1200, height: 900 }, acceptDownloads: true });
  if (cookie) {
    const [name, ...v] = cookie.split('=');
    await c.addCookies([{ name, value: v.join('='), url: base }]);
  }
  await c.addInitScript(k => {
    try {
      localStorage.setItem('mercToken', k);
      localStorage.setItem('mutceHere', Date.now() + '|Tester');
    } catch (e) {}
  }, token);
  const p = await c.newPage();
  p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message));
  p.on('dialog', d => d.accept());
  await p.goto(base + '/');
  await p.waitForFunction(e => typeof ME !== 'undefined' && ME && (e || S.pilots.length > 0) && es && es.readyState === 1, empty, {
    timeout: 30000
  });
  return p;
}
module.exports = { ROOT, PIN, KEY, WR, chromium, sleep, caller, lanTable, onlineTable, seat, sqlite };

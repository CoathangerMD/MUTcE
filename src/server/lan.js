'use strict';
// Built from src/server/lan.js and src/server/rules/ by build.js. Make changes there, or the next build undoes them.
// Mercenary Unit Threat & Capability Evaluation: LAN table server.
// Required Notice: Copyright (c) 2026 CoathangerMD (https://github.com/CoathangerMD/MUTcE)
// Free for any noncommercial use: https://polyformproject.org/licenses/noncommercial/1.0.0
// One GM and up to eight players share one campaign. No dependencies, Node 16 or newer.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
let zlib = null;
try {
  zlib = require('zlib');
} catch (e) {} // the online table has none: its host packs the page itself

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'campaign.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const PAGE = path.join(__dirname, 'index.html');
//@include src/server/rules.js
const AUDIO_DIR = path.join(DATA_DIR, 'audio');
// ---------- data ----------
fs.mkdirSync(BACKUP_DIR, { recursive: true });
const rnd = n => crypto.randomInt(n);
const hex = n => crypto.randomBytes(n).toString('hex');
let DB = {
  rev: 0,
  state: { pilots: [], kills: [], company: {}, missions: [] },
  meta: { sector: String(1 + rnd(36)).padStart(2, '0'), file: String(rnd(1000000)).padStart(6, '0') },
  gmPin: String(1000 + rnd(9000)),
  gmToken: hex(16),
  players: {} // 'p_' + lowercase name -> { name, token, pilotId }
};
try {
  const r = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if (!r || !r.state || !Array.isArray(r.state.pilots)) throw new Error('it is not a campaign');
  DB = Object.assign(DB, r);
  console.log('Loaded campaign from ' + DB_FILE + ' (' + DB.state.pilots.length + ' pilots)');
} catch (e) {
  if (fs.existsSync(DB_FILE)) {
    // The file exists but could not be read. Keep it safe instead of overwriting it.
    const keep = DB_FILE.replace('.json', '.unreadable-' + Date.now() + '.json');
    try {
      fs.copyFileSync(DB_FILE, keep);
    } catch (e2) {}
    console.log('WARNING: ' + DB_FILE + ' could not be read (' + e.message + ').\n         A copy was kept as ' + keep + '.');
    // The newest backup that can be read is better than an empty table.
    let old = [];
    try {
      old = fs
        .readdirSync(BACKUP_DIR)
        .filter(f => /^campaign-.*\.json$/.test(f))
        .sort()
        .reverse();
    } catch (e2) {}
    const from = old.find(f => {
      try {
        const r = JSON.parse(fs.readFileSync(path.join(BACKUP_DIR, f), 'utf8'));
        if (!r || !r.state || !Array.isArray(r.state.pilots)) return false;
        DB = Object.assign(DB, r);
        return true;
      } catch (e2) {
        return false;
      }
    });
    console.log(
      from ? '         Using the newest backup instead: ' + from : '         No backup could be read either. Starting a new campaign.'
    );
  } else console.log('Starting a new campaign.');
}
if (process.env.GM_PIN) DB.gmPin = String(process.env.GM_PIN);

let saveTimer = null,
  dirtyForBackup = false,
  badSave = false;
// Tells the GM when the campaign cannot be stored (a full disk, say), and again when it can.
function saveBad(on) {
  if (badSave === on) return;
  badSave = on;
  broadcastGm('savebad', { on });
}
// A campaign that writes in a few milliseconds is on disk before the change is confirmed, so a power cut loses nothing. A bigger one, or a slow
// disk, is written at most every 0.4 seconds, and the online table at most once a second (its host counts what is written). One failed write is
// tried again quietly (a virus scanner can hold the file for a moment).
const clockMs = process.hrtime
  ? () => {
      const t = process.hrtime();
      return t[0] * 1e3 + t[1] / 1e6;
    }
  : null;
let saveMs = 0,
  saveFails = 0,
  lastSave = 0;
function saveNow() {
  saveTimer = null;
  lastSave = Date.now();
  try {
    const t = clockMs ? clockMs() : 0,
      tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(DB));
    fs.renameSync(tmp, DB_FILE);
    if (clockMs) saveMs = saveMs * 0.7 + (clockMs() - t) * 0.3;
    saveFails = 0;
    saveBad(false);
  } catch (e) {
    if (++saveFails >= 3) {
      console.error('Save failed, trying again in 5 seconds:', e.message);
      saveBad(true);
    }
    saveTimer = setTimeout(saveNow, saveFails >= 3 ? 5000 : 250 * saveFails);
  }
}
function persist() {
  dirtyForBackup = true;
  if (saveTimer) return;
  if (clockMs && saveMs < 6 && !saveFails) saveNow();
  else saveTimer = setTimeout(saveNow, clockMs ? 400 : Math.max(0, lastSave + 1000 - Date.now()));
}
const BACKUP_NAME = /^campaign-(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)\.json$/, // anything else in the folder is somebody's own
  backupNames = () =>
    fs
      .readdirSync(BACKUP_DIR)
      .filter(f => BACKUP_NAME.test(f))
      .sort()
      .reverse();
// says whether what is there now is safe
function backup() {
  if (!dirtyForBackup) return true;
  dirtyForBackup = false;
  try {
    const d = new Date(),
      p = n => String(n).padStart(2, '0');
    const name = 'campaign-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.json';
    fs.writeFileSync(path.join(BACKUP_DIR, name), JSON.stringify(DB));
    oldBackups(
      backupNames().map(f => ({ id: f, day: f.slice(9, 17) })),
      30
    ).forEach(f => fs.unlinkSync(path.join(BACKUP_DIR, f)));
    audioSweep();
    return true;
  } catch (e) {
    console.error('Backup failed:', e.message);
    dirtyForBackup = true;
    return false;
  }
}
setInterval(backup, 10 * 60 * 1000).unref();

// ---------- live connections ----------
const clients = new Set(); // { res, token }
let ROLLS = []; // recent rolls, memory only
let GMROLLS = []; // private GM rolls, memory only, GM seat only
const online = token => [...clients].some(c => c.token === token);
// A device that stays connected but stops reading would pile up everything it misses. It is let go, and catches up when it comes back.
const STALLED = 40 * 1024 * 1024;
function send(c, evt, data) {
  if (c.res.writableLength > STALLED) {
    c.res.destroy();
    return;
  }
  try {
    c.res.write('event: ' + evt + '\ndata: ' + JSON.stringify(data) + '\n\n');
  } catch (e) {}
}
function broadcast(evt, data) {
  clients.forEach(c => send(c, evt, data));
}
function broadcastGm(evt, data) {
  clients.forEach(c => {
    if (c.role === 'gm') send(c, evt, data);
  });
} // private: GM connections only
function seats() {
  return {
    gmOnline: online(DB.gmToken),
    players: Object.values(DB.players).map(p => ({ name: p.name, pilotId: p.pilotId || null, online: online(p.token) }))
  };
}
const pushSeats = () => {
  broadcast('seats', seats());
  popPush();
};
// Sent when a device connects and every 20 seconds: how far the table is. A page that has missed something, or stops hearing this, catches up.
const beat = me => {
  let chat = '';
  for (let i = DB.chat.length - 1; i >= 0 && !chat; i--) if (chatVisible(me, DB.chat[i])) chat = DB.chat[i].id;
  return { rev: DB.rev, chat, roll: ROLLS.length ? ROLLS[ROLLS.length - 1].id : '' };
};
// A change that involves a hidden system goes to players as an empty patch, and they reload their masked copy.
function patchOut(ops, by, sec) {
  clients.forEach(c => {
    const gm = c.role === 'gm';
    send(c, 'patch', { rev: DB.rev, ops: gm || !sec ? ops : [], by: gm || !sec ? by : '' });
    if (sec) {
      const me = who(c.token);
      if (me) send(c, 'secret', { systems: secView(DB, me), sync: !gm });
    }
  });
}

// ---------- table chat ----------
// Channels: 'table' (everyone) and 'w:p_<name>' (a private thread between one player and the GM).
// Players can only read the table and their own thread; the GM sees every thread.
const chatVisible = (me, m) => m.ch === 'table' || me.role === 'gm' || m.ch === 'w:' + pkey(me.name);
function trimChat() {
  // newest 500 table lines and newest 200 per private thread
  const cnt = {},
    keep = [];
  for (let i = DB.chat.length - 1; i >= 0; i--) {
    const m = DB.chat[i],
      lim = m.ch === 'table' ? 500 : 200;
    cnt[m.ch] = (cnt[m.ch] || 0) + 1;
    if (cnt[m.ch] <= lim) keep.push(m);
  }
  DB.chat = keep.reverse();
}
const sendChat = m =>
  clients.forEach(c => {
    if (m.ch === 'table' || c.role === 'gm' || m.ch === 'w:' + c.key) send(c, 'chat', m);
  });
const chatRate = new Map(); // token -> recent send times

// ---------- pop-ups from the GM ----------
// A text window the GM opens on the screen of one player, several or everybody. It waits for a player who is away and stays until it is tapped.
// Players only ever receive the ones meant for them, and only until they have read them. The GM sees who has read what.
const popView = me => {
  if (me.role !== 'gm') {
    const k = pkey(me.name);
    return DB.pops.filter(p => p.to.includes(k) && !p.seen[k]).map(p => ({ id: p.id, t: p.t, text: p.text }));
  }
  return DB.pops.map(p => ({
    id: p.id,
    t: p.t,
    text: p.text,
    to: p.to.filter(k => Object.prototype.hasOwnProperty.call(DB.players, k)).map(k => ({ name: DB.players[k].name, seen: p.seen[k] || 0 }))
  }));
};
function popPush() {
  clients.forEach(c => {
    const me = who(c.token);
    if (!me) return;
    const v = popView(me),
      s = JSON.stringify(v);
    if (s !== c.popLast) {
      c.popLast = s;
      send(c, 'pops', v);
    }
  });
}

const PAGE_EXTRAS = ['compact-tools.js', 'sidejobs.js'].map(f => path.join(__dirname, f)); // page scripts added to index.html when it is served
const PREGEN_FILE = path.join(__dirname, 'pregen-jobs.json'); // ready-made postings for the GM. Edit it freely; it is read each time the list is opened.
function sjPush() {
  clients.forEach(c => {
    const me = who(c.token);
    if (!me) return;
    const v = sjView(DB, me),
      s = JSON.stringify(v);
    if (s === c.sjLast) return; // a secret job changing causes no traffic to the other players
    c.sjLast = s;
    send(c, 'sidejobs', v);
  });
}
let SECRETS = []; // star atlas systems hidden from players until the GM reveals them
try {
  SECRETS = JSON.parse(fs.readFileSync(path.join(__dirname, 'secret-systems.json'), 'utf8'));
} catch (e) {
  console.error('secret-systems.json is missing or damaged, so the hidden star systems are left off the atlas:', e.message);
}
{
  const n = tidyDB(DB);
  if (n[0]) console.log('Repaired ' + n[0] + ' badly shaped mission field(s) in the saved campaign.');
  if (n[1]) console.log('Repaired ' + n[1] + ' badly shaped pilot field(s) in the saved campaign.');
}
function inPush() {
  clients.forEach(c => {
    const me = who(c.token);
    if (!me) return;
    const v = inView(DB, me),
      s = JSON.stringify(v);
    if (s === c.inLast) return; // a GM-only change causes no traffic to the players
    c.inLast = s;
    send(c, 'intel', v);
  });
}
// ---------- auth ----------
function who(token) {
  if (!token) return null;
  if (token === DB.gmToken) return { role: 'gm', name: 'GM', pilotId: null };
  for (const p of Object.values(DB.players)) if (p.token === token) return { role: 'player', name: p.name, pilotId: p.pilotId || null };
  return null;
}
const pinFails = new Map(); // client address -> timestamps of recent wrong codes
function pinList(ip) {
  const now = Date.now();
  let l = pinFails.get(ip) || [];
  l = l.filter(t => now - t <= 60000);
  if (l.length) pinFails.set(ip, l);
  else pinFails.delete(ip);
  return l;
}
const pinLocked = ip => pinList(ip).length >= 5;
const pinFail = ip => {
  const l = pinList(ip);
  l.push(Date.now());
  pinFails.set(ip, l);
};

// ---------- applying changes ----------
function applyOp(op) {
  const S = DB.state;
  if (!op || typeof op !== 'object') return false;
  switch (op.t) {
    case 'pset': {
      if (typeof op.id !== 'string' || typeof op.f !== 'string' || BAD_KEYS.has(op.f)) return false;
      const p = S.pilots.find(x => x.id === op.id);
      if (!p) return false;
      if ('v' in op && !fieldOk(op.f, op.v)) return false;
      settle(op, p[op.f], v => fieldOk(op.f, v));
      if ('v' in op) p[op.f] = op.v;
      else delete p[op.f];
      return true;
    }
    case 'padd': {
      const p = op.p;
      if (!pilotOk(p) || S.pilots.some(x => x.id === p.id)) return false;
      S.pilots.push(p);
      return true;
    }
    case 'pdel': {
      if (!S.pilots.some(x => x.id === op.id)) return false;
      S.pilots = S.pilots.filter(x => x.id !== op.id);
      let freed = false;
      Object.values(DB.players).forEach(pl => {
        if (pl.pilotId === op.id) {
          pl.pilotId = null;
          freed = true;
        }
      });
      if (freed) setTimeout(pushSeats, 0);
      return true;
    }
    case 'madd': {
      const m = op.m;
      if (!missionOk(m) || S.missions.length >= 5000 || S.missions.some(x => x.id === m.id)) return false;
      S.missions.push(m);
      return true;
    }
    case 'mset': {
      if (typeof op.id !== 'string' || typeof op.f !== 'string' || BAD_KEYS.has(op.f)) return false;
      const m = S.missions.find(x => x.id === op.id);
      if (!m) return false;
      if ('v' in op && !mFieldOk(op.f, op.v)) return false;
      settle(op, m[op.f], v => mFieldOk(op.f, v));
      if ('v' in op) m[op.f] = op.v;
      else delete m[op.f];
      return true;
    }
    case 'mdel': {
      if (!S.missions.some(x => x.id === op.id)) return false;
      S.missions = S.missions.filter(x => x.id !== op.id);
      return true;
    }
    case 'kills':
      if (!Array.isArray(op.v) || op.v.length > 50000) return false;
      settle(op, S.kills, v => Array.isArray(v) && v.length <= 50000);
      S.kills = op.v;
      return true;
    case 'cset': {
      if (typeof op.f !== 'string' || BAD_KEYS.has(op.f)) return false;
      if (op.f === 'rules' && op.v !== 'core' && op.v !== 'tw') return false; // rules edition: 2026 Core or Total Warfare
      if (op.f === 'campDate' && !(op.v === '' || (typeof op.v === 'string' && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(op.v)))) return false; // campaign date that drives the star atlas phase
      if (op.f === 'atlasShow' && !(Array.isArray(op.v) && op.v.length <= 40 && op.v.every(n => isStr(n, 80)))) return false; // secret systems the GM has revealed
      if (op.f === 'poi' && !(Array.isArray(op.v) && op.v.length <= 40 && op.v.every(p => isObj(p) && isStr(p.s, 80) && p.s.length > 0)))
        return false; // atlas points of interest, GM only
      settle(op, S.company[op.f], v => !Array.isArray(v) || v.length <= 40);
      if ('v' in op) S.company[op.f] = op.v;
      else delete S.company[op.f];
      return true;
    }
  }
  return false;
}

// ---------- mission audio: one file for the sound and one small one that says what it is ----------
const audioInfo = id => {
  try {
    const r = JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, id + '.json'), 'utf8'));
    return isObj(r) && isStr(r.t, 40) && Number.isInteger(r.s) ? r : null;
  } catch (e) {
    return null;
  }
};
const audioNote = (id, r) => fs.writeFileSync(path.join(AUDIO_DIR, id + '.json'), JSON.stringify(r));
// Recordings no mission uses are marked, and dropped two weeks later.
function audioSweep() {
  let l = [];
  try {
    l = fs.readdirSync(AUDIO_DIR);
  } catch (e) {
    return;
  }
  const live = audioIds(DB),
    now = Date.now();
  l.filter(f => /^[a-z0-9]{8,32}\.json$/.test(f)).forEach(f => {
    const id = f.slice(0, -5),
      r = audioInfo(id);
    if (!r) return;
    try {
      if (live.has(id)) {
        if (r.gone) audioNote(id, { t: r.t, s: r.s });
      } else if (!r.gone) audioNote(id, { t: r.t, s: r.s, gone: now });
      else if (now - r.gone > AUDIO_KEEP) [f, id + '.bin'].forEach(x => fs.rmSync(path.join(AUDIO_DIR, x), { force: true }));
    } catch (e) {}
  });
}
function audioSave(req, res, id) {
  const no = (code, error) => {
      req.resume();
      json(res, code, { error });
    },
    big = 'A recording can be at most ' + AUDIO_MAX / 1048576 + ' MB.';
  if (!audioId(id)) return no(400, 'Bad recording number.');
  if (Number(req.headers['content-length'] || 0) > AUDIO_MAX) return no(413, big);
  const parts = [];
  let n = 0,
    over = false;
  req.on('data', c => {
    n += c.length;
    if (n > AUDIO_MAX) {
      if (!over) {
        over = true;
        parts.length = 0;
        json(res, 413, { error: big });
        setTimeout(() => req.destroy(), 300);
      }
    } else parts.push(c);
  });
  req.on('error', () => {});
  req.on('end', () => {
    if (over) return;
    const u = Buffer.concat(parts),
      t = n > 16 ? audioKind(u) : '',
      was = audioInfo(id);
    if (!t) return json(res, 415, { error: 'That is not a sound file. Use MP3, M4A, WAV or OGG.' });
    if (was) return was.s === n ? json(res, 200, { ok: true, t }) : json(res, 409, { error: 'That recording number is taken.' });
    const f = path.join(AUDIO_DIR, id + '.bin');
    try {
      fs.mkdirSync(AUDIO_DIR, { recursive: true });
      fs.writeFileSync(f + '.tmp', u);
      fs.renameSync(f + '.tmp', f);
      audioNote(id, { t, s: n, gone: Date.now() });
    } catch (e) {
      try {
        fs.rmSync(f + '.tmp', { force: true });
      } catch (x) {}
      console.error('Audio not saved: ' + e.message);
      return json(res, 507, { error: 'The table could not store the recording. Its disk may be full.' });
    }
    json(res, 200, { ok: true, t });
    audioSweep();
  });
}
function audioSend(req, res, me, id) {
  const r = audioId(id) && (me.role === 'gm' || audioIds(DB).has(id)) ? audioInfo(id) : null,
    f = r && path.join(AUDIO_DIR, id + '.bin');
  let size = -1;
  try {
    if (f) size = fs.statSync(f).size;
  } catch (e) {}
  if (size < 1) return json(res, 404, { error: 'No such recording.' });
  const g = audioRange(req.headers.range, size),
    H = {
      'Content-Type': r.t,
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, max-age=31536000, immutable'
    };
  if (g === false) {
    res.writeHead(416, { 'Content-Range': 'bytes */' + size });
    return res.end();
  }
  const [a, b] = g || [0, size - 1];
  H['Content-Length'] = b - a + 1;
  if (g) H['Content-Range'] = 'bytes ' + a + '-' + b + '/' + size;
  res.writeHead(g ? 206 : 200, H);
  const st = fs.createReadStream(f, { start: a, end: b });
  st.on('error', () => res.destroy());
  res.on('close', () => st.destroy());
  st.pipe(res);
}

// ---------- http helpers ----------
function body(req) {
  return new Promise((resolve, reject) => {
    // Needs a JSON content type, which a web page on another site cannot send without our consent.
    if (!/^application\/json/i.test(req.headers['content-type'] || '')) {
      req.resume();
      return reject(new Error('Send JSON.'));
    }
    let n = 0;
    const chunks = [];
    req.on('data', c => {
      n += c.length;
      if (n > MAX_BODY) {
        reject(new Error('too large'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        const t = Buffer.concat(chunks).toString('utf8') || '{}';
        if (tooDeep(t)) throw new Error('That data is nested too deeply.');
        const b = JSON.parse(t);
        if (!isObj(b)) throw new Error('Send a JSON object.');
        resolve(b);
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}
function json(res, code, obj) {
  const s = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(s);
}
const BOOT = { id: hex(6), rev: DB.rev }; // tells a page that the table was restarted, and how far it was then
const fullState = me => {
  const o = {
    boot: BOOT,
    sidejobs: sjView(DB, me),
    intel: inView(DB, me),
    secret: secView(DB, me),
    rev: DB.rev,
    state: secState(DB, me),
    meta: DB.meta,
    you: me,
    seats: seats(),
    rolls: ROLLS,
    chat: DB.chat.filter(m => chatVisible(me, m)),
    pops: popView(me)
  };
  if (me.role === 'gm') {
    o.gmRolls = GMROLLS;
    o.gmPilots = DB.gm.pilots;
  } // players never receive these
  return o;
};

// The page with its extra scripts. While somebody copies a new index.html over the old one it can be missing, locked or half written:
// then the last whole one is served, and the table goes on.
let lastPage = '';
function pageNow() {
  try {
    const page = fs.readFileSync(PAGE, 'utf8'),
      end = page.lastIndexOf('<script>window.__whole'),
      cut = end > 0 ? end : page.lastIndexOf('</body>');
    if (cut < 0 || !/<\/html>\s*$/.test(page)) throw new Error('index.html is not complete');
    lastPage =
      page.slice(0, cut) +
      PAGE_EXTRAS.filter(f => fs.existsSync(f))
        .map(f => '<script>\n' + fs.readFileSync(f, 'utf8') + '\n</script>\n')
        .join('') +
      page.slice(cut);
  } catch (e) {
    console.error('The page could not be read (' + e.message + ').' + (lastPage ? ' Serving the last good copy.' : ''));
  }
  return lastPage;
}

//@include src/server/page-parts.js
// The page is over 4 MB. Packed it is a quarter of that, which matters on weak Wi-Fi with nine devices, and a device that has this very page already
// is told so instead of getting it again.
let PACK = { whole: '', page: null, planets: null, name: '' };
const pack = (text, type) => ({ text, type, gz: zlib ? zlib.gzipSync(text, { level: 6 }) : null, tag: 'W/"' + fingerprint(text) + '"' });
function packed(whole) {
  if (PACK.whole !== whole) {
    const { page, planets, name } = pageParts(whole);
    PACK = { whole, page: pack(page, 'text/html'), planets: planets ? pack(planets, 'text/javascript') : null, name };
  }
  return PACK;
}
function sendPacked(req, res, p, cache) {
  const H = { 'Content-Type': p.type + '; charset=utf-8', 'Cache-Control': cache, Vary: 'Accept-Encoding', ETag: p.tag };
  if (req.headers['if-none-match'] === p.tag) {
    res.writeHead(304, H);
    return res.end();
  }
  if (p.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    H['Content-Encoding'] = 'gzip';
    H['Content-Length'] = p.gz.length;
    res.writeHead(200, H);
    return res.end(p.gz);
  }
  res.writeHead(200, H);
  return res.end(p.text);
}

// ---------- server ----------
const server = http.createServer(async (req, res) => {
  let url; // a malformed address gets an error page; unhandled, it would stop the server for everyone
  try {
    url = new URL(req.url, 'http://x');
  } catch (e) {
    res.writeHead(400);
    return res.end('Bad request');
  }
  const token = req.headers['x-token'] || url.searchParams.get('token') || '';
  try {
    const planets = PLANETS_NAME.test(url.pathname);
    if (req.method === 'GET' && (planets || url.pathname === '/' || url.pathname === '/index.html')) {
      const page = pageNow();
      if (!page) {
        res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '3' });
        return res.end('The table page (index.html) cannot be read right now. If you are updating the table, reload in a few seconds.');
      }
      const p = packed(page);
      if (!planets) return sendPacked(req, res, p.page, 'no-cache');
      // A page from just before an update asks for the planets by their old name. It gets those of today, but does not keep them under that name.
      if (p.planets)
        return sendPacked(req, res, p.planets, url.pathname === '/' + p.name ? 'private, max-age=31536000, immutable' : 'no-store');
    }
    if (req.method === 'GET' && url.pathname === '/api/lobby') {
      const claimed = new Set(
        Object.values(DB.players)
          .map(p => p.pilotId)
          .filter(Boolean)
      );
      const s = seats();
      return json(res, 200, {
        full: Object.keys(DB.players).length >= MAX_PLAYERS,
        max: MAX_PLAYERS,
        seats: s.players.map(p => {
          const pi = DB.state.pilots.find(x => x.id === p.pilotId) || {};
          return { name: p.name, online: p.online, pilotName: pi.name || '', pilotMia: !!pi.mia };
        }),
        pilots: DB.state.pilots
          .filter(p => !p.kia)
          .map(p => ({ id: p.id, name: p.name || 'Unnamed', claimed: claimed.has(p.id), mia: !!p.mia }))
      });
    }
    if (req.method === 'POST' && url.pathname === '/api/join') {
      const b = await body(req);
      if (b.role === 'gm') {
        const ip = req.socket.remoteAddress || '?';
        if (pinLocked(ip)) return json(res, 429, { error: 'Too many wrong codes from this device. Wait a minute.' });
        if (normPin(b.pin) !== normPin(DB.gmPin)) {
          pinFail(ip);
          const left = Math.max(0, 5 - pinList(ip).length);
          return json(res, 403, {
            error:
              'Wrong GM code. Use the code shown in the host window.' +
              (left
                ? ' (' + left + ' ' + (left === 1 ? 'try' : 'tries') + ' left, then a one-minute wait.)'
                : ' Wait a minute before trying again.')
          });
        }
        const r = { token: DB.gmToken, role: 'gm', name: 'GM', pilotId: null };
        setTimeout(pushSeats, 0);
        return json(res, 200, r);
      }
      const name = cleanName(b.name);
      if (!name) return json(res, 400, { error: 'Enter a name.' });
      if (readsAsGm(name)) return json(res, 400, { error: 'That name is reserved. Pick another.' });
      const key = pkey(name);
      let pl = DB.players[key] || DB.players[pkey(String(b.name).trim().slice(0, 24))]; // the second form finds seats made before names were cleaned
      if (!pl) {
        if (Object.keys(DB.players).length >= MAX_PLAYERS)
          return json(res, 409, { error: 'The table is full (' + MAX_PLAYERS + ' players). Ask the GM to free a seat.' });
        let pilotId = null;
        if (b.pilotId) {
          if (!DB.state.pilots.some(p => p.id === b.pilotId)) return json(res, 400, { error: 'That pilot no longer exists.' });
          if (Object.values(DB.players).some(p => p.pilotId === b.pilotId))
            return json(res, 409, { error: 'That pilot is already taken.' });
          if (DB.state.pilots.find(p => p.id === b.pilotId).mia)
            return json(res, 409, { error: 'That pilot is listed as missing in action. Ask the GM to mark them recovered.' });
          pilotId = b.pilotId;
        }
        pl = DB.players[key] = { name, token: hex(16), pilotId };
        persist();
      }
      setTimeout(pushSeats, 0);
      return json(res, 200, { token: pl.token, role: 'player', name: pl.name, pilotId: pl.pilotId || null });
    }

    const me = who(token);
    if (!url.pathname.startsWith('/api/')) {
      res.writeHead(404);
      return res.end('Not found');
    }
    if (!me) return json(res, 401, { error: 'Not signed in.' });

    if (req.method === 'GET' && url.pathname === '/api/state') return json(res, 200, fullState(me));

    if (req.method === 'GET' && url.pathname === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-store',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no'
      });
      res.write('retry: 2000\n\n');
      const c = { res, token, role: me.role, key: me.role === 'player' ? pkey(me.name) : '' };
      clients.add(c);
      {
        const v = sjView(DB, me);
        c.sjLast = JSON.stringify(v);
        send(c, 'sidejobs', v);
      } // catches up after a dropped link
      {
        const v = inView(DB, me);
        c.inLast = JSON.stringify(v);
        send(c, 'intel', v);
      }
      {
        const v = popView(me);
        c.popLast = JSON.stringify(v);
        send(c, 'pops', v);
      }
      if (c.role === 'gm') send(c, 'savebad', { on: badSave });
      send(c, 'hb', beat(me));
      const hb = setInterval(() => send(c, 'hb', beat(me)), 20000);
      req.on('close', () => {
        clearInterval(hb);
        clients.delete(c);
        setTimeout(pushSeats, 0);
      });
      setTimeout(pushSeats, 0);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/patch') {
      const b = await body(req);
      const ops = Array.isArray(b.ops) ? b.ops : [];
      const ok = [];
      const secB = secIds(DB);
      for (const op of ops) if (allowed(me, op) && applyOp(op)) ok.push(op);
      if (ok.length) {
        DB.rev++;
        persist();
        const sec = secTouch(DB, ok, secB);
        patchOut(ok, String(b.cid || ''), sec);
        if (sec) {
          inPush();
          sjPush();
        }
      }
      return json(res, 200, { rev: DB.rev, resync: ok.length < ops.length });
    }

    if (req.method === 'POST' && url.pathname === '/api/chat') {
      const b = await body(req);
      const text = typeof b.text === 'string' ? b.text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim() : '';
      if (!text || text.length > CHAT_TEXT) return json(res, 400, { error: 'A message must be 1 to ' + CHAT_TEXT + ' characters.' });
      let ch = b.ch === 'table' ? 'table' : null;
      if (!ch) {
        if (me.role === 'player' && b.ch === 'gm') ch = 'w:' + pkey(me.name);
        else if (
          me.role === 'gm' &&
          typeof b.ch === 'string' &&
          /^w:p_/.test(b.ch) &&
          Object.prototype.hasOwnProperty.call(DB.players, b.ch.slice(2))
        )
          ch = b.ch;
      }
      if (!ch) return json(res, 400, { error: 'Unknown chat channel.' });
      const now = Date.now(),
        recent = (chatRate.get(token) || []).filter(x => now - x < 10000);
      if (recent.length >= 8) return json(res, 429, { error: 'Slow down: too many messages.' });
      recent.push(now);
      chatRate.set(token, recent);
      const m = { id: hex(6), t: now, ch, name: me.name, role: me.role, text };
      DB.chat.push(m);
      trimChat();
      persist();
      sendChat(m);
      return json(res, 200, { ok: true, id: m.id });
    }

    if (req.method === 'POST' && url.pathname === '/api/chat/delete') {
      if (me.role !== 'gm') return json(res, 403, { error: 'Only the GM can delete chat messages.' });
      const b = await body(req);
      if (typeof b.id !== 'string' || !DB.chat.some(m => m.id === b.id)) return json(res, 404, { error: 'No such message.' });
      DB.chat = DB.chat.filter(m => m.id !== b.id);
      persist();
      broadcast('chatdel', { id: b.id });
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && url.pathname === '/api/pop') {
      if (me.role !== 'gm') return json(res, 403, { error: 'Only the GM can send pop-ups.' });
      const b = await body(req),
        text = typeof b.text === 'string' ? b.text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim() : '';
      if (!text || text.length > CHAT_TEXT) return json(res, 400, { error: 'A pop-up must be 1 to ' + CHAT_TEXT + ' characters.' });
      const want = Array.isArray(b.to) ? b.to.filter(n => typeof n === 'string').map(pkey) : [],
        to = Object.keys(DB.players).filter(k => b.to === '*' || want.includes(k));
      if (!to.length) return json(res, 400, { error: b.to === '*' ? 'Nobody has a seat at the table yet.' : 'Choose who should see it.' });
      const p = { id: hex(6), t: Date.now(), text, to, seen: {} };
      DB.pops.push(p);
      DB.pops = DB.pops.slice(-POP_KEEP);
      persist();
      popPush();
      return json(res, 200, { ok: true, id: p.id, to: to.map(k => DB.players[k].name) });
    }

    if (req.method === 'POST' && url.pathname === '/api/pop/seen') {
      // a player has tapped it away
      const b = await body(req),
        k = pkey(me.name),
        p = me.role === 'player' && DB.pops.find(x => x.id === b.id);
      if (p && p.to.includes(k) && !p.seen[k]) {
        p.seen[k] = Date.now();
        persist();
        popPush();
      }
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && url.pathname === '/api/pop/delete') {
      // the GM takes it back: it goes from every screen
      if (me.role !== 'gm') return json(res, 403, { error: 'Only the GM can take a pop-up back.' });
      const b = await body(req);
      if (!DB.pops.some(p => p.id === b.id)) return json(res, 404, { error: 'No such pop-up.' });
      DB.pops = DB.pops.filter(p => p.id !== b.id);
      persist();
      popPush();
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && url.pathname === '/api/roll') {
      const b = await body(req);
      const text = String(b.text || '').slice(0, 400),
        kind = String(b.kind || '').slice(0, 20);
      if (!text) return json(res, 400, { error: 'empty' });
      const r = { id: hex(4), t: Date.now(), name: me.name, role: me.role, kind, text };
      if (b.priv === true) {
        // A private roll is never made public: anyone but the GM is refused instead of being downgraded.
        if (me.role !== 'gm') return json(res, 403, { error: 'Only the GM can make private rolls.' });
        r.priv = true;
        GMROLLS.push(r);
        if (GMROLLS.length > 60) GMROLLS = GMROLLS.slice(-60);
        broadcastGm('roll', r);
        return json(res, 200, { ok: true });
      }
      ROLLS.push(r);
      if (ROLLS.length > 60) ROLLS = ROLLS.slice(-60);
      broadcast('roll', r);
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && url.pathname === '/api/audio') {
      if (me.role !== 'gm') {
        req.resume();
        return json(res, 403, { error: 'Only the GM can load audio.' });
      }
      return audioSave(req, res, url.searchParams.get('id') || '');
    }
    if (req.method === 'GET' && url.pathname.startsWith('/api/audio/')) return audioSend(req, res, me, url.pathname.slice(11));

    if (req.method === 'GET' && url.pathname === '/api/pregen') {
      if (me.role !== 'gm') return json(res, 403, { error: 'Only the GM can do that.' });
      if (!fs.existsSync(PREGEN_FILE)) return json(res, 404, { error: 'pregen-jobs.json is not in the lan folder.' });
      let list;
      try {
        list = JSON.parse(fs.readFileSync(PREGEN_FILE, 'utf8'));
      } catch (e) {
        return json(res, 400, { error: 'pregen-jobs.json could not be read. Check it for a missing comma or quote.' });
      }
      return json(res, 200, { jobs: (Array.isArray(list) ? list : []).filter(x => isObj(x) && typeof x.title === 'string').slice(0, 500) });
    }

    if (req.method === 'POST' && url.pathname === '/api/intel') {
      const b = await body(req);
      if (!isObj(b)) return json(res, 400, { error: 'Unknown intel action.' });
      try {
        inAct(DB, me, b);
      } catch (e) {
        if (!e.code) throw e;
        return json(res, e.code, { error: e.message });
      }
      persist();
      inPush();
      return json(res, 200, { ok: true, intel: inView(DB, me) });
    }

    if (req.method === 'POST' && url.pathname === '/api/sidejobs') {
      const b = await body(req);
      if (!isObj(b)) return json(res, 400, { error: 'Unknown side job action.' });
      try {
        sjAct(DB, me, b);
      } catch (e) {
        if (!e.code) throw e;
        return json(res, e.code, { error: e.message });
      }
      persist();
      sjPush();
      return json(res, 200, { ok: true, sidejobs: sjView(DB, me) });
    }

    if (req.method === 'POST' && url.pathname === '/api/gmpilots') {
      if (me.role !== 'gm') return json(res, 403, { error: 'Only the GM can edit GM pilots.' });
      const b = await body(req);
      const list = isObj(b) ? cleanGmPilots(b.pilots) : null;
      if (!list) return json(res, 400, { error: 'pilots must be a list' });
      DB.gm.pilots = list;
      persist();
      return json(res, 200, { ok: true, count: list.length });
    }

    if (req.method === 'POST' && url.pathname === '/api/seat') {
      if (me.role !== 'gm') return json(res, 403, { error: 'GM only.' });
      const b = await body(req);
      const pl = DB.players[pkey(b.name)];
      if (!pl) return json(res, 404, { error: 'No such player.' });
      if (b.remove) delete DB.players[pkey(b.name)];
      else {
        const pid = b.pilotId || null;
        if (pid && !DB.state.pilots.some(p => p.id === pid)) return json(res, 400, { error: 'No such pilot.' });
        if (pid && Object.values(DB.players).some(p => p !== pl && p.pilotId === pid))
          return json(res, 409, { error: 'That pilot is assigned to another player.' });
        pl.pilotId = pid;
      }
      persist();
      pushSeats();
      return json(res, 200, { ok: true });
    }

    if (url.pathname.startsWith('/api/admin/')) {
      if (me.role !== 'gm') return json(res, 403, { error: 'GM only.' });
      if (req.method === 'GET' && url.pathname === '/api/admin/backups')
        return json(res, 200, {
          backups: backupNames().map(f => {
            const [, y, m, d, h, mi] = BACKUP_NAME.exec(f);
            return { id: f, t: new Date(y, m - 1, d, h, mi).getTime() };
          })
        });
      const look = req.method === 'GET' && url.pathname === '/api/admin/backup';
      if (look || (req.method === 'POST' && url.pathname === '/api/admin/restore')) {
        const id = look ? url.searchParams.get('id') : (await body(req)).id;
        if (!backupNames().includes(id)) return json(res, 404, { error: 'That backup is no longer there.' });
        let b = null;
        try {
          b = JSON.parse(await fs.promises.readFile(path.join(BACKUP_DIR, id), 'utf8'));
        } catch (e) {}
        if (!isCampaign(b)) return json(res, 500, { error: 'That backup cannot be read. Try another one.' });
        if (look) return json(res, 200, backupFile(b));
        dirtyForBackup = true;
        if (!backup()) return json(res, 500, { error: 'Nothing was changed: the campaign as it is now could not be saved first.' });
        replaceCampaign(DB, b);
        persist();
        broadcast('resync', {});
        return json(res, 200, { ok: true });
      }
    }

    json(res, 404, { error: 'Unknown request.' });
  } catch (e) {
    if (res.headersSent) return res.destroy(); // too late for an error page, and trying would stop the server
    json(res, 400, { error: String(e.message || e) });
  }
});

server.on('error', e => {
  if (e.code === 'EADDRINUSE')
    console.error(
      '\nPort ' +
        PORT +
        ' is already in use. Another copy of the server may still be running.\nClose it, or pick another port (see the README).\n'
    );
  else console.error('\nServer error: ' + e.message + '\n');
  process.exit(1);
});
server.listen(PORT, '0.0.0.0', () => {
  console.log('\n=== Mercenary Evaluation: LAN table is running ===');
  const nets = os.networkInterfaces();
  Object.values(nets)
    .flat()
    .filter(n => n && n.family === 'IPv4' && !n.internal)
    .forEach(n => console.log('  Players open:  http://' + n.address + ':' + PORT));
  console.log('  This machine:  http://localhost:' + PORT);
  console.log('  Type the whole address, including http:// (Brave and some other browsers try https:// first).');
  console.log('  GM code:       ' + DB.gmPin + '   (keep it to yourself)');
  console.log('  Data file:     ' + DB_FILE + '\n');
});
const bye = () => {
  try {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(DB));
    fs.renameSync(tmp, DB_FILE);
  } catch (e) {}
  process.exit(0);
};
// SIGHUP is what Windows and terminals send when the console window is closed.
['SIGINT', 'SIGTERM', 'SIGHUP'].forEach(sig => process.on(sig, bye));

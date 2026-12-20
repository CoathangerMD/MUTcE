'use strict';
// Mercenary Unit Threat & Capability Evaluation: LAN table server.
// One GM and up to five players share one campaign. No dependencies, Node 16 or newer.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'campaign.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const PAGE = path.join(__dirname, 'index.html');
const MAX_PLAYERS = 5;
const MAX_BODY = 12 * 1024 * 1024;
// Pilot fields a player may change on their own pilot. Everything else is GM only.
const PLAYER_FIELDS = new Set(['name', 'bio', 'past', 'pic', 'quirks', 'injuries', 'mech']);
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'id']);

// ---------- value checks ----------
// The page assumes these fields have a fixed shape. A wrong shape (from a buggy or tampered
// client) would break every connected page, so the server refuses it.
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v, max) => typeof v === 'string' && v.length <= max;
const optStr = (v, max) => v === undefined || isStr(v, max);
// Limits only guard against absurd values; the page itself puts no length limit on text, so these are
// generous (the 12 MB request limit is the real ceiling).
const T = 2e6;
const FIELD_OK = {
  name: v => isStr(v, 5000),
  bio: v => isStr(v, T),
  past: v => isStr(v, T),
  pic: v => v === '' || (isStr(v, 9e6) && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(v)),
  quirks: v => Array.isArray(v) && v.length <= 500 && v.every(q => isObj(q) && optStr(q.name, 20000) && optStr(q.desc, T)),
  injuries: v => Array.isArray(v) && v.length <= 20 && v.every(q => isObj(q) && (q.on === undefined || typeof q.on === 'boolean') && optStr(q.note, 20000)),
  mech: v => isObj(v) && optStr(v.name, 20000) && optStr(v.url, 20000),
  mia: v => typeof v === 'boolean',
  miaDate: v => isStr(v, 40),
  miaNote: v => isStr(v, T),
  log: v => Array.isArray(v) && v.length <= 5000,
  killLog: v => Array.isArray(v) && v.length <= 50000
};
const fieldOk = (f, v) => !Object.prototype.hasOwnProperty.call(FIELD_OK, f) || FIELD_OK[f](v);
const pilotOk = p => isObj(p) && isStr(p.id, 64) && Object.keys(p).every(k => !BAD_KEYS.has(k) || k === 'id') && Object.keys(p).every(k => fieldOk(k, p[k]));
// ---------- campaign missions ----------
const MISSION_STATUS = ['planned', 'active', 'success', 'partial', 'failure', 'aborted'];
const numOrBlank = v => v === '' || (typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e15);
const strArr = (v, n) => Array.isArray(v) && v.length <= n && v.every(x => typeof x === 'string' && x.length <= 64);
const MISSION_OK = {
  title: v => isStr(v, 5000), employer: v => isStr(v, 5000), location: v => isStr(v, 5000), type: v => isStr(v, 500),
  date: v => isStr(v, 500), threat: v => isStr(v, 5000), briefing: v => isStr(v, T), debrief: v => isStr(v, T), losses: v => isStr(v, T),
  status: v => MISSION_STATUS.includes(v),
  payout: numOrBlank, salvage: numOrBlank, destroyed: numOrBlank,
  seq: v => typeof v === 'number' && isFinite(v) && v >= 0 && v < 1e9,
  objectives: v => Array.isArray(v) && v.length <= 200 && v.every(o => isObj(o) && optStr(o.text, 20000) && (o.done === undefined || typeof o.done === 'boolean')),
  pilots: v => strArr(v, 500), creditedTo: v => strArr(v, 500),
  kind: v => v === 'operation', opId: v => isStr(v, 64),
  // Star atlas mission site: system and planet names, a landing note, and a latitude/longitude pin.
  sys: v => isStr(v, 500), pl: v => isStr(v, 500), land: v => isStr(v, 5000),
  lat: v => typeof v === 'number' && isFinite(v) && Math.abs(v) <= 10, lon: v => typeof v === 'number' && isFinite(v) && Math.abs(v) <= 10
};
const mFieldOk = (f, v) => !Object.prototype.hasOwnProperty.call(MISSION_OK, f) || MISSION_OK[f](v);
const missionOk = m => isObj(m) && isStr(m.id, 64) && m.id.length > 0 && Object.keys(m).every(k => k === 'id' || (!BAD_KEYS.has(k) && mFieldOk(k, m[k])));
function repairMissions(list) {
  let fixed = 0;
  list.forEach(m => { Object.keys(m).forEach(k => { if (k !== 'id' && !mFieldOk(k, m[k])) { delete m[k]; fixed++; } }); });
  return fixed;
}
// Drop badly shaped fields from data already on disk (the page fills in defaults).
function repairPilots(list) {
  let fixed = 0;
  list.forEach(p => { if (!isObj(p)) return; Object.keys(p).forEach(k => { if (!fieldOk(k, p[k])) { delete p[k]; fixed++; } }); });
  return fixed;
}

fs.mkdirSync(BACKUP_DIR, { recursive: true });

// ---------- data ----------
const rnd = n => crypto.randomInt(n);
const pkey = name => 'p_' + String(name || '').trim().toLowerCase();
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
  if (r && r.state && Array.isArray(r.state.pilots)) DB = Object.assign(DB, r);
  console.log('Loaded campaign from ' + DB_FILE + ' (' + DB.state.pilots.length + ' pilots)');
} catch (e) {
  if (fs.existsSync(DB_FILE)) {
    // The file exists but could not be read. Keep it safe instead of overwriting it.
    const keep = DB_FILE.replace('.json', '.unreadable-' + Date.now() + '.json');
    try { fs.copyFileSync(DB_FILE, keep); } catch (e2) { }
    console.log('WARNING: ' + DB_FILE + ' could not be read (' + e.message + ').\n         A copy was kept as ' + keep + '. Starting a new campaign.');
  } else console.log('Starting a new campaign.');
}
if (process.env.GM_PIN) DB.gmPin = String(process.env.GM_PIN);
if (!isObj(DB.state.company)) DB.state.company = {};
DB.state.pilots = DB.state.pilots.filter(p => isObj(p) && typeof p.id === 'string');
if (!Array.isArray(DB.state.missions)) DB.state.missions = [];
DB.state.missions = DB.state.missions.filter(m => isObj(m) && typeof m.id === 'string' && m.id);
{ const n = repairMissions(DB.state.missions); if (n) console.log('Repaired ' + n + ' badly shaped mission field(s) in the saved campaign.'); }
{ const n = repairPilots(DB.state.pilots); if (n) console.log('Repaired ' + n + ' badly shaped pilot field(s) in the saved campaign.'); }
if (!Array.isArray(DB.state.kills)) DB.state.kills = [];

// ---------- GM pilots (GM seat only) ----------
// Kept OUTSIDE DB.state on purpose: DB.state is sent to every player, DB.gm never is.
const clampN = n => Math.max(0, Math.min(12, Math.round(Number(n) || 0)));
const cleanGmPilots = v => !Array.isArray(v) ? null : v.slice(0, 60)
  .filter(p => isObj(p) && isStr(p.id, 60) && p.id)
  .map(p => ({ id: p.id, name: isStr(p.name, 200) ? p.name : 'GM pilot', gunnery: clampN(p.gunnery), piloting: clampN(p.piloting), gm: true }));
if (!isObj(DB.gm)) DB.gm = {};
DB.gm.pilots = cleanGmPilots(DB.gm.pilots) || [];

let saveTimer = null, dirtyForBackup = false;
function persist() {
  dirtyForBackup = true;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const tmp = DB_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(DB));
      fs.renameSync(tmp, DB_FILE);
    } catch (e) { console.error('Save failed:', e.message); }
  }, 400);
}
function backup() {
  if (!dirtyForBackup) return;
  dirtyForBackup = false;
  try {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const name = 'campaign-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.json';
    fs.writeFileSync(path.join(BACKUP_DIR, name), JSON.stringify(DB));
    const files = fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith('.json')).sort();
    files.slice(0, Math.max(0, files.length - 30)).forEach(f => fs.unlinkSync(path.join(BACKUP_DIR, f)));
  } catch (e) { console.error('Backup failed:', e.message); }
}
setInterval(backup, 10 * 60 * 1000).unref();

// ---------- live connections ----------
const clients = new Set(); // { res, token }
let ROLLS = []; // recent rolls, memory only
let GMROLLS = []; // private GM rolls, memory only, GM seat only
const online = token => [...clients].some(c => c.token === token);
function send(c, evt, data) { try { c.res.write('event: ' + evt + '\ndata: ' + JSON.stringify(data) + '\n\n'); } catch (e) { } }
function broadcast(evt, data) { clients.forEach(c => send(c, evt, data)); }
function broadcastGm(evt, data) { clients.forEach(c => { if (c.role === 'gm') send(c, evt, data); }); } // private: GM connections only
function seats() {
  return {
    gmOnline: online(DB.gmToken),
    players: Object.values(DB.players).map(p => ({ name: p.name, pilotId: p.pilotId || null, online: online(p.token) }))
  };
}
const pushSeats = () => broadcast('seats', seats());

// ---------- table chat ----------
// Channels: 'table' (everyone) and 'w:p_<name>' (a private thread between one player and the GM).
// Players can only read the table and their own thread; the GM sees every thread.
const CHAT_TEXT = 1000;
if (!Array.isArray(DB.chat)) DB.chat = [];
DB.chat = DB.chat.filter(m => isObj(m) && isStr(m.id, 40) && isStr(m.ch, 80) && isStr(m.name, 200) && isStr(m.text, CHAT_TEXT) && typeof m.t === 'number').slice(-2500);
const chatVisible = (me, m) => m.ch === 'table' || me.role === 'gm' || m.ch === 'w:' + pkey(me.name);
function trimChat() { // newest 500 table lines and newest 200 per private thread
  const cnt = {}, keep = [];
  for (let i = DB.chat.length - 1; i >= 0; i--) { const m = DB.chat[i], lim = m.ch === 'table' ? 500 : 200; cnt[m.ch] = (cnt[m.ch] || 0) + 1; if (cnt[m.ch] <= lim) keep.push(m); }
  DB.chat = keep.reverse();
}
const sendChat = m => clients.forEach(c => { if (m.ch === 'table' || c.role === 'gm' || m.ch === 'w:' + c.key) send(c, 'chat', m); });
const chatRate = new Map(); // token -> recent send times

// ---------- auth ----------
function who(token) {
  if (!token) return null;
  if (token === DB.gmToken) return { role: 'gm', name: 'GM', pilotId: null };
  for (const p of Object.values(DB.players)) if (p.token === token) return { role: 'player', name: p.name, pilotId: p.pilotId || null };
  return null;
}
const pinFails = new Map(); // client address -> timestamps of recent wrong codes
function pinList(ip) {
  const now = Date.now(); let l = pinFails.get(ip) || [];
  l = l.filter(t => now - t <= 60000);
  if (l.length) pinFails.set(ip, l); else pinFails.delete(ip);
  return l;
}
const pinLocked = ip => pinList(ip).length >= 5;
// Phone keyboards and autofill can add a trailing space, dashes or full-width / Arabic digits to the GM code. Compare the cleaned forms.
const normPin = v => String(v == null ? '' : v).normalize('NFKC').replace(/[\s\-_.]/g, '').toLowerCase();
const pinFail = ip => { const l = pinList(ip); l.push(Date.now()); pinFails.set(ip, l); };

// ---------- applying changes ----------
function allowed(me, op) {
  if (me.role === 'gm') return true;
  return op.t === 'pset' && op.id === me.pilotId && PLAYER_FIELDS.has(op.f);
}
function applyOp(op) {
  const S = DB.state;
  if (!op || typeof op !== 'object') return false;
  switch (op.t) {
    case 'pset': {
      if (typeof op.id !== 'string' || typeof op.f !== 'string' || BAD_KEYS.has(op.f)) return false;
      const p = S.pilots.find(x => x.id === op.id); if (!p) return false;
      if ('v' in op && !fieldOk(op.f, op.v)) return false;
      if ('v' in op) p[op.f] = op.v; else delete p[op.f];
      return true;
    }
    case 'padd': {
      const p = op.p;
      if (!pilotOk(p) || S.pilots.some(x => x.id === p.id)) return false;
      S.pilots.push(p); return true;
    }
    case 'pdel': {
      if (!S.pilots.some(x => x.id === op.id)) return false;
      S.pilots = S.pilots.filter(x => x.id !== op.id);
      let freed = false;
      Object.values(DB.players).forEach(pl => { if (pl.pilotId === op.id) { pl.pilotId = null; freed = true; } });
      if (freed) setTimeout(pushSeats, 0);
      return true;
    }
    case 'madd': {
      const m = op.m;
      if (!missionOk(m) || S.missions.length >= 5000 || S.missions.some(x => x.id === m.id)) return false;
      S.missions.push(m); return true;
    }
    case 'mset': {
      if (typeof op.id !== 'string' || typeof op.f !== 'string' || BAD_KEYS.has(op.f)) return false;
      const m = S.missions.find(x => x.id === op.id); if (!m) return false;
      if ('v' in op && !mFieldOk(op.f, op.v)) return false;
      if ('v' in op) m[op.f] = op.v; else delete m[op.f];
      return true;
    }
    case 'mdel': {
      if (!S.missions.some(x => x.id === op.id)) return false;
      S.missions = S.missions.filter(x => x.id !== op.id); return true;
    }
    case 'kills': if (!Array.isArray(op.v) || op.v.length > 50000) return false; S.kills = op.v; return true;
    case 'cset': {
      if (typeof op.f !== 'string' || BAD_KEYS.has(op.f)) return false;
      if (op.f === 'rules' && op.v !== 'core' && op.v !== 'tw') return false; // rules edition: 2026 Core or Total Warfare
      if (op.f === 'campDate' && !(op.v === '' || (typeof op.v === 'string' && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(op.v)))) return false; // campaign date that drives the star atlas phase
      if (op.f === 'poi' && !(Array.isArray(op.v) && op.v.length <= 40 && op.v.every(p => isObj(p) && isStr(p.s, 80) && p.s.length > 0))) return false; // atlas points of interest, GM only
      if ('v' in op) S.company[op.f] = op.v; else delete S.company[op.f];
      return true;
    }
  }
  return false;
}

// ---------- http helpers ----------
function body(req) {
  return new Promise((resolve, reject) => {
    // Needs a JSON content type, which a web page on another site cannot send without our consent.
    if (!/^application\/json/i.test(req.headers['content-type'] || '')) { req.resume(); return reject(new Error('Send JSON.')); }
    let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > MAX_BODY) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function json(res, code, obj) {
  const s = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(s);
}
const fullState = me => {
  const o = { rev: DB.rev, state: DB.state, meta: DB.meta, you: me, seats: seats(), rolls: ROLLS, chat: DB.chat.filter(m => chatVisible(me, m)) };
  if (me.role === 'gm') { o.gmRolls = GMROLLS; o.gmPilots = DB.gm.pilots; } // players never receive these
  return o;
};

// ---------- server ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const token = req.headers['x-token'] || url.searchParams.get('token') || '';
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(PAGE));
    }
    if (req.method === 'GET' && url.pathname === '/api/lobby') {
      const claimed = new Set(Object.values(DB.players).map(p => p.pilotId).filter(Boolean));
      const s = seats();
      return json(res, 200, {
        full: Object.keys(DB.players).length >= MAX_PLAYERS,
        seats: s.players.map(p => { const pi = DB.state.pilots.find(x => x.id === p.pilotId) || {}; return { name: p.name, online: p.online, pilotName: pi.name || '', pilotMia: !!pi.mia }; }),
        pilots: DB.state.pilots.filter(p => !p.kia).map(p => ({ id: p.id, name: p.name || 'Unnamed', claimed: claimed.has(p.id), mia: !!p.mia }))
      });
    }
    if (req.method === 'POST' && url.pathname === '/api/join') {
      const b = await body(req);
      if (b.role === 'gm') {
        const ip = req.socket.remoteAddress || '?';
        if (pinLocked(ip)) return json(res, 429, { error: 'Too many wrong codes from this device. Wait a minute.' });
        if (normPin(b.pin) !== normPin(DB.gmPin)) {
          pinFail(ip); const left = Math.max(0, 5 - pinList(ip).length);
          return json(res, 403, { error: 'Wrong GM code. Use the code shown in the host window.' + (left ? ' (' + left + ' ' + (left === 1 ? 'try' : 'tries') + ' left, then a one-minute wait.)' : ' Wait a minute before trying again.') });
        }
        const r = { token: DB.gmToken, role: 'gm', name: 'GM', pilotId: null };
        setTimeout(pushSeats, 0); return json(res, 200, r);
      }
      const name = String(b.name || '').trim().slice(0, 24);
      if (!name) return json(res, 400, { error: 'Enter a name.' });
      if (name.toLowerCase() === 'gm') return json(res, 400, { error: 'That name is reserved. Pick another.' });
      const key = pkey(name);
      let pl = DB.players[key];
      if (!pl) {
        if (Object.keys(DB.players).length >= MAX_PLAYERS) return json(res, 409, { error: 'The table is full (' + MAX_PLAYERS + ' players). Ask the GM to free a seat.' });
        let pilotId = null;
        if (b.pilotId) {
          if (!DB.state.pilots.some(p => p.id === b.pilotId)) return json(res, 400, { error: 'That pilot no longer exists.' });
          if (Object.values(DB.players).some(p => p.pilotId === b.pilotId)) return json(res, 409, { error: 'That pilot is already taken.' });
          if (DB.state.pilots.find(p => p.id === b.pilotId).mia) return json(res, 409, { error: 'That pilot is listed as missing in action. Ask the GM to mark them recovered.' });
          pilotId = b.pilotId;
        }
        pl = DB.players[key] = { name, token: hex(16), pilotId };
        persist();
      }
      setTimeout(pushSeats, 0);
      return json(res, 200, { token: pl.token, role: 'player', name: pl.name, pilotId: pl.pilotId || null });
    }

    const me = who(token);
    if (!url.pathname.startsWith('/api/')) { res.writeHead(404); return res.end('Not found'); }
    if (!me) return json(res, 401, { error: 'Not signed in.' });

    if (req.method === 'GET' && url.pathname === '/api/state') return json(res, 200, fullState(me));

    if (req.method === 'GET' && url.pathname === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 2000\n\n');
      const c = { res, token, role: me.role, key: me.role === 'player' ? pkey(me.name) : '' };
      clients.add(c);
      const hb = setInterval(() => { try { res.write(': hb\n\n'); } catch (e) { } }, 20000);
      req.on('close', () => { clearInterval(hb); clients.delete(c); setTimeout(pushSeats, 0); });
      setTimeout(pushSeats, 0);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/patch') {
      const b = await body(req);
      const ops = Array.isArray(b.ops) ? b.ops : [];
      const ok = [];
      for (const op of ops) if (allowed(me, op) && applyOp(op)) ok.push(op);
      if (ok.length) { DB.rev++; persist(); broadcast('patch', { rev: DB.rev, ops: ok, by: String(b.cid || '') }); }
      return json(res, 200, { rev: DB.rev, resync: ok.length < ops.length });
    }

    if (req.method === 'POST' && url.pathname === '/api/chat') {
      const b = await body(req);
      const text = typeof b.text === 'string' ? b.text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim() : '';
      if (!text || text.length > CHAT_TEXT) return json(res, 400, { error: 'A message must be 1 to ' + CHAT_TEXT + ' characters.' });
      let ch = b.ch === 'table' ? 'table' : null;
      if (!ch) {
        if (me.role === 'player' && b.ch === 'gm') ch = 'w:' + pkey(me.name);
        else if (me.role === 'gm' && typeof b.ch === 'string' && /^w:p_/.test(b.ch) && Object.prototype.hasOwnProperty.call(DB.players, b.ch.slice(2))) ch = b.ch;
      }
      if (!ch) return json(res, 400, { error: 'Unknown chat channel.' });
      const now = Date.now(), recent = (chatRate.get(token) || []).filter(x => now - x < 10000);
      if (recent.length >= 8) return json(res, 429, { error: 'Slow down: too many messages.' });
      recent.push(now); chatRate.set(token, recent);
      const m = { id: hex(6), t: now, ch, name: me.name, role: me.role, text };
      DB.chat.push(m); trimChat(); persist(); sendChat(m);
      return json(res, 200, { ok: true, id: m.id });
    }

    if (req.method === 'POST' && url.pathname === '/api/chat/delete') {
      if (me.role !== 'gm') return json(res, 403, { error: 'Only the GM can delete chat messages.' });
      const b = await body(req);
      if (typeof b.id !== 'string' || !DB.chat.some(m => m.id === b.id)) return json(res, 404, { error: 'No such message.' });
      DB.chat = DB.chat.filter(m => m.id !== b.id); persist(); broadcast('chatdel', { id: b.id });
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && url.pathname === '/api/roll') {
      const b = await body(req);
      const text = String(b.text || '').slice(0, 400), kind = String(b.kind || '').slice(0, 20);
      if (!text) return json(res, 400, { error: 'empty' });
      const r = { id: hex(4), t: Date.now(), name: me.name, role: me.role, kind, text };
      if (b.priv === true) {
        // A private roll is never made public: anyone but the GM is refused instead of being downgraded.
        if (me.role !== 'gm') return json(res, 403, { error: 'Only the GM can make private rolls.' });
        r.priv = true;
        GMROLLS.push(r); if (GMROLLS.length > 60) GMROLLS = GMROLLS.slice(-60);
        broadcastGm('roll', r);
        return json(res, 200, { ok: true });
      }
      ROLLS.push(r); if (ROLLS.length > 60) ROLLS = ROLLS.slice(-60);
      broadcast('roll', r);
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && url.pathname === '/api/gmpilots') {
      if (me.role !== 'gm') return json(res, 403, { error: 'Only the GM can edit GM pilots.' });
      const b = await body(req);
      const list = isObj(b) ? cleanGmPilots(b.pilots) : null;
      if (!list) return json(res, 400, { error: 'pilots must be a list' });
      DB.gm.pilots = list; persist();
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
        if (pid && Object.values(DB.players).some(p => p !== pl && p.pilotId === pid)) return json(res, 409, { error: 'That pilot is assigned to another player.' });
        pl.pilotId = pid;
      }
      persist(); pushSeats();
      return json(res, 200, { ok: true });
    }

    json(res, 404, { error: 'Unknown request.' });
  } catch (e) {
    json(res, 400, { error: String(e.message || e) });
  }
});

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error('\nPort ' + PORT + ' is already in use. Another copy of the server may still be running.\nClose it, or pick another port (see the README).\n');
  else console.error('\nServer error: ' + e.message + '\n');
  process.exit(1);
});
server.listen(PORT, '0.0.0.0', () => {
  console.log('\n=== Mercenary Evaluation: LAN table is running ===');
  const nets = os.networkInterfaces();
  Object.values(nets).flat().filter(n => n && n.family === 'IPv4' && !n.internal).forEach(n => console.log('  Players open:  http://' + n.address + ':' + PORT));
  console.log('  This machine:  http://localhost:' + PORT);
  console.log('  Type the whole address, including http:// (Brave and some other browsers try https:// first).');
  console.log('  GM code:       ' + DB.gmPin + '   (keep it to yourself)');
  console.log('  Data file:     ' + DB_FILE + '\n');
});
const bye = () => {
  try { const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(DB)); fs.renameSync(tmp, DB_FILE); } catch (e) { }
  process.exit(0);
};
// SIGHUP is what Windows and terminals send when the console window is closed.
['SIGINT', 'SIGTERM', 'SIGHUP'].forEach(sig => process.on(sig, bye));

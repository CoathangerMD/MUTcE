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
// The rules of the table: what a value may look like, who may see and change what. The LAN server, the online table (which runs the LAN server)
// and a private Cloudflare server all include this one file, so they cannot drift apart. Nothing in here touches a disk or a connection.
// The host has to bring: rnd(n) a random number below n, hex(n) n random bytes as text, SECRETS the list of hidden systems.
const MAX_PLAYERS = 8;
const MAX_BODY = 12 * 1024 * 1024;
// Pilot fields a player may change on their own pilot. Everything else is GM only.
const PLAYER_FIELDS = new Set(['name', 'bio', 'past', 'quirks', 'injuries', 'mech']); // no 'pic': only the GM sets pilot pictures
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'id']);

// ---------- value checks ----------
// The page assumes these fields have a fixed shape. A wrong shape (from a buggy or tampered
// client) would break every connected page, so the server refuses it.
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v, max) => typeof v === 'string' && v.length <= max;
const optStr = (v, max) => v === undefined || isStr(v, max);
// Nothing the page sends is nested deeper than a few levels. Thousands of levels stop JSON.stringify, and with it every save.
const MAX_DEPTH = 40;
function tooDeep(t) {
  let d = 0,
    q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    if (q) {
      if (c === 92) i++;
      else if (c === 34) q = false;
    } else if (c === 34) q = true;
    else if (c === 91 || c === 123) {
      if (++d > MAX_DEPTH) return true;
    } else if (c === 93 || c === 125) d--;
  }
  return false;
}
// Seat names: no invisible letters, and nothing that reads as "GM".
const cleanName = v =>
  typeof v !== 'string'
    ? ''
    : Array.from(
        v
          .normalize('NFKC')
          .replace(/[\p{C}\p{Zl}\p{Zp}\u034f\u115f\u1160\u2800\u3164\ufe00-\ufe0f]/gu, '')
          .replace(/\s+/g, ' ')
          .trim()
      )
        .slice(0, 24)
        .join('')
        .trim();
const readsAsGm = n =>
  n
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/[\u0262\u050d\u13c0\uab90]/g, 'g')
    .replace(/[\u1d0d\u043c\u03bc\u13b7\uab87]/g, 'm') === 'gm';
// Most text a player can store in one field (about 50,000 words). The whole campaign has to fit in the server's memory.
const PLAYER_MAX = 300000;
const smallEnough = v => {
  try {
    return v === undefined || JSON.stringify(v).length <= PLAYER_MAX;
  } catch (e) {
    return false;
  }
};
// Limits only guard against absurd values; the page itself puts no length limit on text, so these are
// generous (the 12 MB request limit is the real ceiling).
const T = 2e6;
const numLike = v => v === '' || v === null || ((typeof v === 'number' || typeof v === 'string') && Number.isFinite(Number(v))); // older campaigns hold some numbers as text
const FIELD_OK = {
  name: v => isStr(v, 5000),
  bio: v => isStr(v, T),
  past: v => isStr(v, T),
  pic: v => v === '' || (isStr(v, 9e6) && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(v)),
  quirks: v => Array.isArray(v) && v.length <= 500 && v.every(q => isObj(q) && optStr(q.name, 20000) && optStr(q.desc, T)),
  injuries: v =>
    Array.isArray(v) &&
    v.length <= 20 &&
    v.every(q => isObj(q) && (q.on === undefined || typeof q.on === 'boolean') && optStr(q.note, 20000)),
  mech: v => isObj(v) && optStr(v.name, 20000) && optStr(v.url, 20000),
  mia: v => typeof v === 'boolean',
  miaDate: v => isStr(v, 40),
  miaNote: v => isStr(v, T),
  miaMission: v => isStr(v, 64),
  kiaMission: v => isStr(v, 64),
  unit: v => isStr(v, 5000),
  kiaDate: v => isStr(v, 40),
  kiaNote: v => isStr(v, T),
  gunnery: numLike,
  piloting: numLike,
  wallet: numLike,
  kills: numLike,
  missions: numLike,
  career: numLike,
  killCash: numLike,
  log: v => Array.isArray(v) && v.length <= 5000,
  killLog: v => Array.isArray(v) && v.length <= 50000
};
const fieldOk = (f, v) => !Object.prototype.hasOwnProperty.call(FIELD_OK, f) || FIELD_OK[f](v);
const pilotOk = p =>
  isObj(p) && isStr(p.id, 64) && Object.keys(p).every(k => !BAD_KEYS.has(k) || k === 'id') && Object.keys(p).every(k => fieldOk(k, p[k]));
const pkey = name =>
  'p_' +
  String(name || '')
    .trim()
    .toLowerCase();
// Phone keyboards and autofill can add a trailing space, dashes or full-width / Arabic digits to the GM code. Compare the cleaned forms.
const normPin = v =>
  String(v == null ? '' : v)
    .normalize('NFKC')
    .replace(/[\s\-_.]/g, '')
    .toLowerCase();
// Who may change what. Everything is open to the GM.
function allowed(me, op) {
  if (me.role === 'gm') return true;
  return isObj(op) && op.t === 'pset' && op.id === me.pilotId && PLAYER_FIELDS.has(op.f) && smallEnough(op.v);
}
const CHAT_TEXT = 1000;
const POP_KEEP = 40;
// ---------- GM pilots (GM seat only) ----------
// Kept OUTSIDE DB.state on purpose: DB.state is sent to every player, DB.gm never is.
const clampN = n => Math.max(0, Math.min(12, Math.round(Number(n) || 0)));
const cleanGmPilots = v =>
  !Array.isArray(v)
    ? null
    : v
        .slice(0, 60)
        .filter(p => isObj(p) && isStr(p.id, 60) && p.id)
        .map(p => ({
          id: p.id,
          name: isStr(p.name, 200) ? p.name : 'GM pilot',
          gunnery: clampN(p.gunnery),
          piloting: clampN(p.piloting),
          gm: true
        }));
// ---------- mission audio ----------
// A mission holds only a description of each recording (b: briefing, d: debrief). The sound is stored apart from the campaign.
const AUDIO_MAX = 25 * 1024 * 1024; // one recording
const AUDIO_KEEP = 14 * 24 * 3600 * 1000; // a recording no mission uses any more is kept this long, for a restored backup
const audioId = v => typeof v === 'string' && /^[a-z0-9]{8,32}$/.test(v);
const audioRef = v =>
  isObj(v) &&
  audioId(v.id) &&
  Object.keys(v).every(k => ['id', 'n', 'd', 's', 't', 'w'].includes(k)) &&
  optStr(v.n, 200) &&
  optStr(v.t, 40) &&
  optStr(v.w, 600) &&
  [v.d, v.s].every(x => x === undefined || (typeof x === 'number' && isFinite(x) && x >= 0 && x < 1e9));
const audioOk = v => isObj(v) && Object.keys(v).every(k => (k === 'b' || k === 'd') && audioRef(v[k]));
// What kind of sound file it is, from its first bytes. Anything else is refused, so the table never serves other content.
function audioKind(u) {
  const s = (i, t) => [...t].every((c, j) => u[i + j] === c.charCodeAt(0));
  if (s(0, 'ID3') || (u[0] === 255 && (u[1] & 0xe6) === 0xe2)) return 'audio/mpeg';
  if (s(4, 'ftyp')) return 'audio/mp4';
  if (s(0, 'OggS')) return 'audio/ogg';
  if (s(0, 'RIFF') && s(8, 'WAVE')) return 'audio/wav';
  if (s(0, 'fLaC')) return 'audio/flac';
  if (u[0] === 255 && (u[1] & 0xf6) === 0xf0) return 'audio/aac';
  if (u[0] === 0x1a && u[1] === 0x45 && u[2] === 0xdf && u[3] === 0xa3) return 'audio/webm';
  return '';
}
const audioIds = DB => {
  const o = new Set();
  (DB.state.missions || []).forEach(m => {
    if (isObj(m) && isObj(m.audio))
      ['b', 'd'].forEach(k => {
        if (isObj(m.audio[k]) && audioId(m.audio[k].id)) o.add(m.audio[k].id);
      });
  });
  return o;
};
// "bytes=100-199", "bytes=100-" or "bytes=-100". null: send it all. false: not possible.
function audioRange(h, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h || '');
  if (!m || (!m[1] && !m[2])) return null;
  const a = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])),
    b = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
  return a <= b && a < size ? [a, b] : false;
}
// ---------- end of mission audio ----------
// ---------- campaign missions ----------
const MISSION_STATUS = ['planned', 'active', 'success', 'partial', 'failure', 'aborted'];
const numOrBlank = v => v === '' || (typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e15);
const strArr = (v, n) => Array.isArray(v) && v.length <= n && v.every(x => typeof x === 'string' && x.length <= 64);
const MISSION_OK = {
  title: v => isStr(v, 5000),
  employer: v => isStr(v, 5000),
  location: v => isStr(v, 5000),
  type: v => isStr(v, 500),
  date: v => isStr(v, 500),
  threat: v => isStr(v, 5000),
  briefing: v => isStr(v, T),
  debrief: v => isStr(v, T),
  losses: v => isStr(v, T),
  status: v => MISSION_STATUS.includes(v),
  payout: numOrBlank,
  salvage: numOrBlank,
  destroyed: numOrBlank,
  seq: v => typeof v === 'number' && isFinite(v) && v >= 0 && v < 1e9,
  objectives: v =>
    Array.isArray(v) &&
    v.length <= 200 &&
    v.every(o => isObj(o) && optStr(o.text, 20000) && (o.done === undefined || typeof o.done === 'boolean')),
  pilots: v => strArr(v, 500),
  creditedTo: v => strArr(v, 500),
  kind: v => v === 'operation',
  opId: v => isStr(v, 64),
  audio: audioOk,
  // Star atlas mission site: system and planet names, a landing note, and a latitude/longitude pin.
  sys: v => isStr(v, 500),
  pl: v => isStr(v, 500),
  land: v => isStr(v, 5000),
  lat: v => typeof v === 'number' && isFinite(v) && Math.abs(v) <= 10,
  lon: v => typeof v === 'number' && isFinite(v) && Math.abs(v) <= 10
};
const mFieldOk = (f, v) => !Object.prototype.hasOwnProperty.call(MISSION_OK, f) || MISSION_OK[f](v);
const missionOk = m =>
  isObj(m) && isStr(m.id, 64) && m.id.length > 0 && Object.keys(m).every(k => k === 'id' || (!BAD_KEYS.has(k) && mFieldOk(k, m[k])));
function repairMissions(list) {
  let fixed = 0;
  list.forEach(m => {
    Object.keys(m).forEach(k => {
      if (k !== 'id' && !mFieldOk(k, m[k])) {
        delete m[k];
        fixed++;
      }
    });
  });
  return fixed;
}
// Drop badly shaped fields from data already on disk (the page fills in defaults).
function repairPilots(list) {
  let fixed = 0;
  list.forEach(p => {
    if (!isObj(p)) return;
    Object.keys(p).forEach(k => {
      if (!fieldOk(k, p[k])) {
        delete p[k];
        fixed++;
      }
    });
  });
  return fixed;
}
// ---------- side jobs ----------
// Kept OUTSIDE DB.state, like the GM pilots: DB.state goes to every player, and side jobs can be secret.
// Players only ever receive the result of sjView(), which leaves out other players' secret jobs and
// every trace of the GM's side (modifiers, dice, vetoes, held results).
const SJ_RULES = { base: 6, clean: 11, mixed: 8, cap: 3 };
// Each player who joins an open job adds their own bonus for the skill used: all of it ('full') or half, rounded up ('half'). Never below 0.
const sjHelp = (DB, skill) => {
  const b = Math.max(0, SJ_RULES.base - skill);
  return DB.sidejobs.help === 'half' ? Math.ceil(b / 2) : b;
};
const sjSkill = (p, kind) => {
  const v = p && p[kind];
  return v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v);
}; // bonus = base - skill; 11+ clean, 8-10 complication, 7 or less goes wrong; GM total limited to +/-cap
const SJ_TIERS = ['bad', 'mixed', 'clean'];
const SJ_TEXT = { title: 120, goal: 2000, plan: 4000, risk: 1000, bail: 1000 };
function sjNormalize(DB) {
  if (!isObj(DB.sidejobs)) DB.sidejobs = {};
  const sj = DB.sidejobs;
  if (!Array.isArray(sj.jobs)) sj.jobs = [];
  sj.jobs = sj.jobs.filter(j => isObj(j) && isStr(j.id, 40) && isStr(j.by, 80) && isStr(j.status, 20));
  if (sj.help !== 'half') sj.help = 'full';
  if (typeof sj.show !== 'boolean') sj.show = true; // GM switch: can players see Local Postings at all
  sj.jobs.forEach(j => {
    j.helpers = Array.isArray(j.helpers) ? j.helpers.filter(isObj) : [];
  });
  if (!Array.isArray(sj.posts)) sj.posts = []; // the GM's job board
  sj.posts = sj.posts.filter(p => isObj(p) && isStr(p.id, 40) && isStr(p.title, 200));
  if (!Number.isInteger(sj.week) || sj.week < 1) sj.week = 1;
  if (!Number.isInteger(sj.limit) || sj.limit < 1) sj.limit = 1;
  if (typeof sj.open !== 'boolean') sj.open = true;
}
// Joining someone else's job uses up a job for the week, the same as filing one.
const sjIn = (j, key) => j.helpers.some(x => x.by === key);
const sjUsed = (DB, key) =>
  DB.sidejobs.jobs.filter(j => (j.by === key || sjIn(j, key)) && j.week === DB.sidejobs.week && j.status !== 'declined').length;
// Places used on a posting. A declined or withdrawn job gives its place back. places 0 = no limit.
const sjTakers = (DB, id) => DB.sidejobs.jobs.filter(j => j.post && j.post.id === id && j.status !== 'declined');
const sjLeft = (DB, p) => (p.places ? Math.max(0, p.places - (p.gone || 0) - sjTakers(DB, p.id).length) : null);
// Hidden system names in what the GM wrote: postings, questions, reports and the name of a posted job.
function sjMask(rx, out) {
  if (!rx) return out;
  out.posts = secMask(rx, out.posts);
  out.jobs.forEach(v => {
    ['post', 'question', 'report'].forEach(k => {
      if (v[k] !== undefined) v[k] = secMask(rx, v[k]);
    });
    if (v.post) v.title = secMask(rx, v.title);
  });
  return out;
}
function sjView(DB, me) {
  const sj = DB.sidejobs,
    out = { week: sj.week, open: sj.open, limit: sj.limit, help: sj.help, show: sj.show, rules: SJ_RULES, jobs: [], posts: [] };
  if (me.role === 'gm') {
    out.jobs = sj.jobs;
    out.posts = sj.posts.map(p =>
      Object.assign({}, p, { left: sjLeft(DB, p), takers: sjTakers(DB, p.id).map(j => ({ name: j.byName, secret: j.secret })) })
    );
    return out;
  }
  if (!sj.show)
    return { show: false, week: sj.week, open: false, limit: sj.limit, help: sj.help, rules: SJ_RULES, used: 0, jobs: [], posts: [] }; // hidden: players get nothing
  const key = sjKey(me);
  out.used = sjUsed(DB, key);
  // A secret job still uses a place, so others can see that a posting is taken, but not by whom.
  out.posts = sj.posts.map(p => {
    const t = sjTakers(DB, p.id);
    return {
      id: p.id,
      title: p.title,
      kind: p.kind,
      brief: p.brief,
      pay: p.pay,
      places: p.places,
      left: sjLeft(DB, p),
      mine: t.some(j => j.by === key && j.week === sj.week),
      takers: t.filter(j => !j.secret || j.by === key).map(j => j.byName)
    };
  });
  sj.jobs.forEach(j => {
    const mine = j.by === key;
    if (!mine && j.secret) return;
    const v = {
      id: j.id,
      mine,
      byName: j.byName,
      pilotName: j.pilotName,
      mech: j.mech,
      week: j.week,
      date: j.date,
      secret: j.secret,
      title: j.title,
      kind: j.kind,
      goal: j.goal,
      plan: j.plan,
      risk: j.risk,
      bail: j.bail
    };
    v.helpers = j.helpers.map(x => ({ byName: x.byName, pilotId: x.pilotId, pilotName: x.pilotName, mech: x.mech, note: x.note }));
    if (sjIn(j, key)) v.joined = true;
    if (j.post) v.post = j.post;
    // "rolled" and "held" look the same to players, so nobody can tell that a result is being delayed.
    v.status = j.status === 'rolled' || j.status === 'held' ? 'locked' : j.status;
    if (mine && (j.status === 'returned' || j.status === 'declined')) v.question = j.question || '';
    if (j.status === 'published') {
      v.tier = j.tier;
      v.report = j.report;
    }
    out.jobs.push(v);
  });
  return sjMask(secRx(DB), out);
}
const sjFail = (code, msg) => {
  const e = new Error(msg);
  e.code = code;
  return e;
};
function sjAct(DB, me, b) {
  const sj = DB.sidejobs,
    gm = me.role === 'gm',
    key = gm ? '' : sjKey(me);
  const txt = (v, n) =>
    typeof v === 'string'
      ? v
          .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
          .trim()
          .slice(0, n)
      : '';
  const find = () => {
    const j = sj.jobs.find(x => x.id === b.id);
    if (!j || (!gm && j.by !== key)) throw sjFail(404, 'That side job no longer exists.');
    return j;
  };
  const gmOnly = () => {
    if (!gm) throw sjFail(403, 'Only the GM can do that.');
  };
  const need = (j, ...st) => {
    if (!st.includes(j.status)) throw sjFail(409, 'That side job has moved on. Check its current status.');
  };
  if (!gm && !sj.show) throw sjFail(403, 'The GM has hidden Local Postings.');
  switch (b.act) {
    // ----- players -----
    case 'submit': {
      // a new job, or a change to one the GM has not rolled yet
      if (gm) throw sjFail(403, 'Side jobs are filed by players.');
      const f = {};
      Object.keys(SJ_TEXT).forEach(k => {
        f[k] = txt(b[k], SJ_TEXT[k]);
      });
      f.kind = b.kind === 'piloting' ? 'piloting' : 'gunnery';
      const old = b.id ? find() : null,
        offer = !b.id && b.post ? sj.posts.find(x => x.id === b.post) : null;
      if (!b.id && b.post && !offer) throw sjFail(404, 'That posting has been taken down.');
      if (old && old.post) {
        f.title = old.title;
        f.kind = old.kind;
      } // the GM sets the name and type of a posted job
      if (offer) {
        f.title = offer.title;
        f.kind = offer.kind;
        f.post = { id: offer.id, brief: offer.brief, pay: offer.pay };
        f.notes = offer.notes || '';
      } // notes are for the GM only: sjView() never sends them to players
      if (!f.title || !f.plan)
        throw sjFail(400, f.post || (old && old.post) ? 'Say how you will do it.' : 'Give the job a name and say how you will do it.');
      if (b.id) {
        const j = find();
        if (!['submitted', 'returned'].includes(j.status)) throw sjFail(409, 'This job is already in motion and can no longer be changed.');
        Object.assign(j, f);
        if (b.secret === false) j.secret = false; // opening up is fine, hiding again is not
        j.status = 'submitted';
        j.rev++;
        return;
      }
      if (!sj.open) throw sjFail(409, 'The GM is not taking jobs right now.');
      if (sjUsed(DB, key) >= sj.limit)
        throw sjFail(409, 'You have used your side job' + (sj.limit > 1 ? 's' : '') + ' for this downtime week.');
      const p = DB.state.pilots.find(x => x.id === me.pilotId);
      if (!p) throw sjFail(400, 'You need a pilot first. Ask the GM.');
      if (p.kia || p.mia) throw sjFail(409, 'Your pilot is not available for jobs.');
      if (offer && sjTakers(DB, offer.id).some(j => j.by === key && j.week === sj.week))
        throw sjFail(409, 'You have already taken this job.');
      if (offer && sjLeft(DB, offer) === 0) throw sjFail(409, 'Someone else just took the last place on that job.');
      if (sj.jobs.length >= 3000) throw sjFail(409, 'The side job log is full. Ask the GM to delete old entries.');
      sj.jobs.push(
        Object.assign(
          {
            id: hex(6),
            by: key,
            byName: me.name,
            pilotId: p.id,
            pilotName: p.name || 'Unnamed',
            mech: (isObj(p.mech) && p.mech.name) || '',
            week: sj.week,
            date: typeof DB.state.company.campDate === 'string' ? DB.state.company.campDate : '',
            secret: b.secret !== false,
            helpers: [],
            status: 'submitted',
            rev: 1,
            t: Date.now()
          },
          f
        )
      );
      return;
    }
    case 'reveal': {
      const j = find();
      if (gm) throw sjFail(403, 'Only the player can open up their job.');
      j.secret = false;
      j.rev++;
      return;
    }
    case 'join': {
      // another player's open job, until the GM rolls it
      if (gm) throw sjFail(403, 'Jobs are joined by players.');
      const j = sj.jobs.find(x => x.id === b.id && (!x.secret || x.by === key));
      if (!j) throw sjFail(404, 'That job no longer exists.');
      if (j.by === key || sjIn(j, key)) throw sjFail(409, 'You are already on this job.');
      need(j, 'submitted', 'returned');
      if (!sj.open) throw sjFail(409, 'The GM is not taking jobs right now.');
      if (j.week !== sj.week) throw sjFail(409, 'That job is from an earlier week.');
      if (sjUsed(DB, key) >= sj.limit) throw sjFail(409, 'You have no jobs left for this downtime week.');
      const p = DB.state.pilots.find(x => x.id === me.pilotId);
      if (!p) throw sjFail(400, 'You need a pilot first. Ask the GM.');
      if (p.kia || p.mia) throw sjFail(409, 'Your pilot is not available for jobs.');
      j.helpers.push({
        by: key,
        byName: me.name,
        pilotId: p.id,
        pilotName: p.name || 'Unnamed',
        mech: (isObj(p.mech) && p.mech.name) || '',
        note: txt(b.note, 1000)
      });
      j.rev++;
      return;
    }
    case 'leave': {
      const j = sj.jobs.find(x => x.id === b.id && sjIn(x, key));
      if (!j) throw sjFail(404, 'You are not on that job.');
      need(j, 'submitted', 'returned');
      j.helpers = j.helpers.filter(x => x.by !== key);
      j.rev++;
      return;
    }
    case 'withdraw': {
      const j = find();
      if (gm) gmOnly();
      need(j, 'submitted', 'returned');
      sj.jobs = sj.jobs.filter(x => x !== j);
      return;
    }
    // ----- GM -----
    case 'return':
    case 'decline': {
      gmOnly();
      const j = find();
      need(j, 'submitted', 'returned');
      const q = txt(b.question, 2000);
      if (b.act === 'return' && !q) throw sjFail(400, 'Write the question first.');
      j.question = q;
      j.status = b.act === 'return' ? 'returned' : 'declined';
      j.rev++;
      return;
    }
    case 'roll': {
      // one roll per job, ever. Modifiers are fixed in the same step.
      gmOnly();
      const j = find();
      need(j, 'submitted');
      if (b.rev !== j.rev) throw sjFail(409, 'This job just changed, or someone joined or left. Read it again before rolling.');
      const mods = (Array.isArray(b.mods) ? b.mods : [])
        .slice(0, 12)
        .map(m => ({ v: Math.round(Number(isObj(m) && m.v) || 0), why: txt(isObj(m) ? m.why : '', 200) }))
        .filter(m => m.v || m.why);
      const mod = mods.reduce((a, m) => a + m.v, 0);
      if (Math.abs(mod) > SJ_RULES.cap) throw sjFail(400, 'GM modifiers can total at most +' + SJ_RULES.cap + ' or -' + SJ_RULES.cap + '.');
      const p = DB.state.pilots.find(x => x.id === j.pilotId);
      if (!p) throw sjFail(400, 'That pilot is no longer on the roster.');
      const kind = b.kind === 'piloting' ? 'piloting' : 'gunnery',
        skill = sjSkill(p, kind);
      if (skill == null) throw sjFail(400, (p.name || 'This pilot') + ' has no ' + kind + ' skill on file.');
      const d = [1 + rnd(6), 1 + rnd(6)],
        nat = d[0] + d[1],
        bonus = SJ_RULES.base - skill;
      const helpers = j.helpers.map(x => {
        const k = sjSkill(
          DB.state.pilots.find(q => q.id === x.pilotId),
          kind
        );
        return { name: x.pilotName, skill: k, bonus: k == null ? 0 : sjHelp(DB, k) };
      });
      const help = helpers.reduce((a, x) => a + x.bonus, 0),
        total = nat + bonus + help + mod;
      const tier = nat === 2 ? 'bad' : nat === 12 ? 'clean' : total >= SJ_RULES.clean ? 'clean' : total >= SJ_RULES.mixed ? 'mixed' : 'bad';
      j.kind = kind;
      j.roll = { d, kind, skill, bonus, helpers, help, mods, mod, total, tier, t: Date.now() };
      j.status = 'rolled';
      j.rev++;
      return;
    }
    case 'hold': {
      gmOnly();
      const j = find();
      need(j, 'rolled', 'held');
      j.status = 'held';
      j.report = txt(b.report, 20000);
      j.rev++;
      return;
    }
    case 'publish': {
      gmOnly();
      const j = find();
      need(j, 'rolled', 'held');
      const ruling = ['stand', 'soften', 'void'].includes(b.ruling) ? b.ruling : 'stand',
        i = SJ_TIERS.indexOf(j.roll.tier);
      if (ruling === 'soften' && i === 2) throw sjFail(400, 'A clean success cannot be softened.');
      j.ruling = ruling;
      j.delayed = j.status === 'held';
      j.tier = ruling === 'void' ? 'void' : ruling === 'soften' ? SJ_TIERS[i + 1] : j.roll.tier;
      j.report = txt(b.report, 20000);
      j.status = 'published';
      j.rev++;
      return;
    }
    case 'report': {
      gmOnly();
      const j = find();
      need(j, 'published');
      j.report = txt(b.report, 20000);
      j.rev++;
      return;
    }
    case 'post': {
      // a new posting on the board, or a change to one. Jobs already taken keep the terms they were taken on.
      gmOnly();
      const f = {
        title: txt(b.title, 120),
        brief: txt(b.brief, 4000),
        pay: txt(b.pay, 1000),
        notes: txt(b.notes, 4000),
        kind: b.kind === 'piloting' ? 'piloting' : 'gunnery',
        places: Number.isInteger(b.places) && b.places >= 0 && b.places <= 10 ? b.places : 1
      };
      if (!f.title) throw sjFail(400, 'Give the posting a name.');
      if (b.id) {
        const p = sj.posts.find(x => x.id === b.id);
        if (!p) throw sjFail(404, 'That posting no longer exists.');
        Object.assign(p, f);
        return;
      }
      if (sj.posts.length >= 100) throw sjFail(409, 'The board is full. Take some postings down first.');
      sj.posts.push(Object.assign({ id: hex(6), t: Date.now() }, f));
      return;
    }
    case 'unpost': {
      gmOnly();
      if (!sj.posts.some(x => x.id === b.id)) throw sjFail(404, 'That posting no longer exists.');
      sj.posts = sj.posts.filter(x => x.id !== b.id);
      return;
    }
    case 'delete': {
      gmOnly();
      const j = find();
      if (j.post && j.status !== 'declined') {
        const p = sj.posts.find(x => x.id === j.post.id);
        if (p) p.gone = (p.gone || 0) + 1;
      } // clearing the log does not reopen a finished job
      sj.jobs = sj.jobs.filter(x => x !== j);
      return;
    }
    case 'week': {
      gmOnly();
      if (b.from !== sj.week) throw sjFail(409, 'The week has already been advanced.');
      sj.week++;
      sj.open = true;
      return;
    }
    case 'settings': {
      gmOnly();
      if (typeof b.open === 'boolean') sj.open = b.open;
      if (b.help === 'full' || b.help === 'half') sj.help = b.help;
      if (typeof b.show === 'boolean') sj.show = b.show;
      if (Number.isInteger(b.limit) && b.limit >= 1 && b.limit <= 10) sj.limit = b.limit;
      return;
    }
  }
  throw sjFail(400, 'Unknown side job action.');
}
const sjKey = me => pkey(me.name); // whose posting it is: a seat goes by its name
// ---------- Intel: reports and atlas markers ----------
// Kept OUTSIDE DB.state, like side jobs: DB.state goes to every player, and intel can be GM-only.
// Players only ever receive inView(), which holds just the items the GM has shared.
const IN_KINDS = ['base', 'depot', 'enemy', 'blast'];
const IN_MAX = 1000;
const inFail = (code, msg) => {
  const e = new Error(msg);
  e.code = code;
  return e;
};
const inDate = v => v === '' || (typeof v === 'string' && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(v));
const inStr = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n) : '');
function inNormalize(DB) {
  if (!isObj(DB.intel)) DB.intel = {};
  const I = DB.intel;
  if (!Array.isArray(I.reports)) I.reports = [];
  if (!Array.isArray(I.markers)) I.markers = [];
  I.reports = I.reports.filter(r => isObj(r) && typeof r.id === 'string').slice(0, IN_MAX);
  I.markers = I.markers.filter(m => isObj(m) && typeof m.id === 'string').slice(0, IN_MAX);
}
function inView(DB, me) {
  const I = DB.intel,
    gm = me.role === 'gm';
  if (gm) return { reports: I.reports, markers: I.markers };
  // A shared contact on a hidden system stays back until the GM reveals that system; shared reports have its name blanked.
  const rx = secRx(DB),
    out = {
      reports: I.reports.filter(r => r.shared === true),
      markers: I.markers.filter(m => m.shared === true && !(rx && rx.test(m.sys + ' ' + m.pl)))
    };
  return rx ? secMask(rx, out) : out;
}
function inClean(kind, x) {
  if (kind === 'report')
    return {
      id: x.id,
      title: inStr(x.title, 160),
      date: inDate(x.date) ? x.date : '',
      src: inStr(x.src, 160),
      loc: inStr(x.loc, 160),
      body: inStr(x.body, 20000),
      shared: x.shared === true
    };
  const num = v => typeof v === 'number' && Number.isFinite(v);
  if (!num(x.lat) || !num(x.lon) || Math.abs(x.lat) > 1.5708 || !inStr(x.sys, 120) || !inStr(x.pl, 120)) return null;
  const lon = ((((x.lon + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return {
    id: x.id,
    sys: inStr(x.sys, 120),
    pl: inStr(x.pl, 120),
    lat: x.lat,
    lon,
    kind: IN_KINDS.includes(x.kind) ? x.kind : 'base',
    name: inStr(x.name, 80),
    note: inStr(x.note, 2000),
    radius: num(x.radius) ? Math.max(0, Math.min(20000, x.radius)) : 0,
    dd: inDate(x.dd) ? x.dd : '',
    shared: x.shared === true
  };
}
function inAct(DB, me, b) {
  if (me.role !== 'gm') throw inFail(403, 'Only the GM can change intel.');
  const kind = b.kind === 'report' || b.kind === 'marker' ? b.kind : null;
  if (!kind) throw inFail(400, 'Unknown intel item.');
  const list = DB.intel[kind === 'report' ? 'reports' : 'markers'];
  if (b.act === 'save') {
    const x = b.item;
    if (!isObj(x) || typeof x.id !== 'string' || !/^[\w-]{1,40}$/.test(x.id)) throw inFail(400, 'That intel item is not valid.');
    const c = inClean(kind, x);
    if (!c) throw inFail(400, 'A marker needs a place on a planet.');
    const i = list.findIndex(y => y.id === c.id);
    if (i >= 0) list[i] = c;
    else {
      if (list.length >= IN_MAX) throw inFail(409, 'There are too many intel items. Remove some first.');
      list.push(c);
    }
    return;
  }
  if (b.act === 'del') {
    const i = list.findIndex(y => y.id === b.id);
    if (i >= 0) list.splice(i, 1);
    return;
  }
  throw inFail(400, 'Unknown intel action.');
}
// ---------- end of intel ----------
// ---------- secret systems ----------
// Star atlas systems the players must not find yet. The page does not contain them: the GM is sent the lot,
// a player only the ones the GM has revealed (company.atlasShow). Until then a mission set there reaches
// players without its place, and with the name blanked out of its text.
const secShown = DB => {
  const l = DB.state && DB.state.company && DB.state.company.atlasShow;
  return Array.isArray(l) ? l : [];
};
const secHidden = DB => {
  const on = secShown(DB);
  return SECRETS.filter(x => !on.includes(x.s.n));
};
const secView = (DB, me) => {
  const on = secShown(DB);
  return SECRETS.filter(x => me.role === 'gm' || on.includes(x.s.n)).map(x => ({ s: x.s, p: x.p }));
};
function secRx(DB, flags) {
  const n = secHidden(DB)
    .flatMap(x => x.a)
    .sort((a, b) => b.length - a.length)
    .map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[\\s_-]*'));
  return n.length ? new RegExp('(?:' + n.join('|') + ')(?:\\s+[IVX]+\\b)?', flags || 'i') : null;
}
const secHit = (rx, v) => !!rx && rx.test(JSON.stringify(v) || '');
function secMask(rx, v) {
  if (typeof v === 'string') return v.replace(new RegExp(rx.source, 'gi'), '[classified]');
  if (Array.isArray(v)) return v.map(x => secMask(rx, x));
  if (isObj(v)) {
    const o = {};
    Object.keys(v).forEach(k => {
      o[k] = secMask(rx, v[k]);
    });
    return o;
  }
  return v;
}
function secMission(rx, m) {
  if (!secHit(rx, m)) return m;
  const at = typeof m.sys === 'string' && rx.test(m.sys),
    o = secMask(rx, m);
  o.id = m.id;
  if (at) {
    ['sys', 'pl', 'lat', 'lon', 'land', 'pv'].forEach(k => delete o[k]);
    o.location = 'Classified';
  }
  return o;
}
const secField = k => k !== 'id' && k !== 'pic' && !PLAYER_FIELDS.has(k); // pilot fields written by the GM or the tracker
function secState(DB, me) {
  const rx = me.role === 'gm' ? null : secRx(DB);
  if (!rx) return DB.state;
  const st = Object.assign({}, DB.state);
  st.missions = (st.missions || []).map(m => secMission(rx, m));
  if (secHit(rx, st.company)) {
    const c = Object.assign({}, st.company);
    if (Array.isArray(c.poi)) c.poi = c.poi.filter(p => !secHit(rx, p));
    st.company = secMask(rx, c);
  }
  if (secHit(rx, st.kills)) st.kills = secMask(rx, st.kills);
  // Not the fields a player edits themselves: masked text would be saved back over them.
  st.pilots = (st.pilots || []).map(p => {
    const bad = Object.keys(p).filter(k => secField(k) && secHit(rx, p[k]));
    if (!bad.length) return p;
    const o = Object.assign({}, p);
    bad.forEach(k => {
      o[k] = secMask(rx, p[k]);
    });
    return o;
  });
  return st;
}
// Missions that name a hidden system right now. Taken before and after a change, to know when a player's copy must be masked again.
const secIds = DB => {
  const rx = secRx(DB);
  return new Set(rx ? (DB.state.missions || []).filter(m => secHit(rx, m)).map(m => m.id) : []);
};
function secTouch(DB, ops, before) {
  if (ops.some(op => op.t === 'cset' && op.f === 'atlasShow')) return true;
  const rx = secRx(DB);
  if (!rx) return false;
  const now = secIds(DB);
  return ops.some(
    op =>
      (!(op.t === 'pset' && !secField(op.f)) && secHit(rx, op)) ||
      ((op.t === 'mset' || op.t === 'mdel') && (before.has(op.id) || now.has(op.id)))
  );
}
// ---------- end of secret systems ----------
// Puts a loaded or imported campaign into the shape everything else expects, whatever was in the file.
function tidyDB(DB) {
  if (!Number.isFinite(DB.rev)) DB.rev = 0;
  if (!isObj(DB.meta)) DB.meta = {};
  if (!isStr(DB.meta.sector, 20)) DB.meta.sector = String(1 + rnd(36)).padStart(2, '0');
  if (!isStr(DB.meta.file, 20)) DB.meta.file = String(rnd(1000000)).padStart(6, '0');
  if (!isStr(DB.gmPin, 200) || !DB.gmPin) DB.gmPin = String(1000 + rnd(9000));
  if (!isStr(DB.gmToken, 200) || DB.gmToken.length < 16) DB.gmToken = hex(16);
  if (!isObj(DB.players)) DB.players = {};
  Object.keys(DB.players).forEach(k => {
    const p = DB.players[k];
    if (!isObj(p) || !isStr(p.name, 200) || !isStr(p.token, 200) || !p.token) delete DB.players[k];
  });
  if (!isObj(DB.state)) DB.state = {};
  const S = DB.state;
  if (!isObj(S.company)) S.company = {};
  const ids = new Set(),
    once = x => isObj(x) && typeof x.id === 'string' && !!x.id && !ids.has(x.id) && !!ids.add(x.id);
  S.pilots = (Array.isArray(S.pilots) ? S.pilots : []).filter(once);
  ids.clear();
  S.missions = (Array.isArray(S.missions) ? S.missions : []).filter(once);
  const fixed = [repairMissions(S.missions), repairPilots(S.pilots)];
  S.kills = (Array.isArray(S.kills) ? S.kills : []).filter(isObj);
  if (!isObj(DB.gm)) DB.gm = {};
  DB.gm.pilots = cleanGmPilots(DB.gm.pilots) || [];
  DB.chat = (Array.isArray(DB.chat) ? DB.chat : [])
    .filter(
      m => isObj(m) && isStr(m.id, 40) && isStr(m.ch, 80) && isStr(m.name, 200) && isStr(m.text, CHAT_TEXT) && typeof m.t === 'number'
    )
    .slice(-2500);
  DB.pops = (Array.isArray(DB.pops) ? DB.pops : [])
    .filter(
      p =>
        isObj(p) &&
        isStr(p.id, 40) &&
        p.id &&
        isStr(p.text, CHAT_TEXT) &&
        p.text &&
        typeof p.t === 'number' &&
        Array.isArray(p.to) &&
        p.to.every(k => isStr(k, 200))
    )
    .slice(-POP_KEEP);
  DB.pops.forEach(p => {
    if (!isObj(p.seen)) p.seen = {};
  });
  sjNormalize(DB);
  inNormalize(DB);
  return fixed;
}
// ---------- two devices, one record ----------
// Two devices can change the same list or record at the same moment. w: what a change started from (op.w), t: what the table has, m: the change.
// Both changes are kept where they touch different parts. Where they touch the same part, the later one stands. The pages do the same sum.
const CLASH = {},
  canon = v =>
    JSON.stringify(v, (k, x) =>
      isObj(x)
        ? Object.keys(x)
            .sort()
            .reduce((o, q) => ((o[q] = x[q]), o), {})
        : x
    );
function m3(w, t, m, slot) {
  const W = canon(w),
    T = canon(t),
    M = canon(m);
  if (W === T || T === M) return m;
  if (W === M) return t;
  if (Array.isArray(w) && Array.isArray(t) && Array.isArray(m)) {
    const n = w.length;
    if (t.length >= n && m.length >= n) {
      const a = w.map((x, i) => m3(x, t[i], m[i], slot));
      if (a.includes(CLASH)) return CLASH;
      const more = t.slice(n),
        has = new Set(more.map(canon));
      return a.concat(
        more,
        m.slice(n).filter(x => !has.has(canon(x)))
      );
    }
    const a = new Set(w.map(canon)),
      b = new Set(t.map(canon)),
      c = new Set(m.map(canon));
    return t.filter(x => c.has(canon(x)) || !a.has(canon(x))).concat(m.filter(x => !a.has(canon(x)) && !b.has(canon(x))));
  }
  if (isObj(w) && isObj(t) && isObj(m)) {
    const o = {};
    for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) {
      if (k === '__proto__') continue;
      const v = m3(w[k], t[k], m[k], slot);
      if (v === CLASH) return CLASH;
      if (v !== undefined) o[k] = v;
    }
    return o;
  }
  return slot ? m : CLASH;
}
const merge3 = (w, t, m, f) => {
  const v = m3(w, t, m, f === 'injuries');
  return v === CLASH ? m : v;
};
// Settles a change against what is there now. The result goes back into op.v, so everyone is told what was stored.
function settle(op, now, ok) {
  if (!('w' in op)) return;
  if ('v' in op && now !== undefined) {
    const v = merge3(op.w, now, op.v, op.f);
    if (v !== undefined && ok(v)) op.v = v;
  }
  delete op.w;
}
// Which automatic backups to throw away. The newest few are all kept, for a slip that is noticed at once. Before those, the last one of each day
// is kept, so that something lost weeks ago can still be found; a day nobody changed anything on has none and does not count.
const BACKUP_DAYS = 30;
function oldBackups(all, recent) {
  // all: [{ id, day }], the newest first
  const days = new Set();
  return all
    .filter((b, i) => {
      const last = !days.has(b.day) && days.size < BACKUP_DAYS;
      if (last) days.add(b.day);
      return i >= recent && !last;
    })
    .map(b => b.id);
}
const isCampaign = b => isObj(b) && isObj(b.state) && Array.isArray(b.state.pilots);
// What the GM gets to see of a backup: the same as a file from "Archive records", without the codes and seats of the table.
const backupFile = b => ({
  pilots: b.state.pilots,
  kills: b.state.kills || [],
  missions: b.state.missions || [],
  company: b.state.company || {},
  gmPilots: (b.gm && b.gm.pilots) || []
});
// The campaign becomes another one. The codes and seats stay, so nobody has to sign in again, and so do the pop-ups: one that was read long ago
// does not open again. It has to stay the same object, so that a request still arriving works on the new campaign too.
function replaceCampaign(DB, b) {
  const { gmPin, gmToken, players, pops } = DB,
    next = Object.assign({}, b, { gmPin, gmToken, players, pops, rev: (DB.rev || 0) + 1 });
  Object.keys(DB).forEach(k => delete DB[k]);
  Object.assign(DB, next);
  tidyDB(DB);
}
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

// The planets are half of the download and hardly ever change, so a table sends them as a file of their own. Its name changes with what is in it:
// a device keeps the one it has until there are other planets, and an update of the table brings only the rest of the page.
const PLANETS_NAME = /^\/planets-[\w-]+\.js$/;
function fingerprint(s) {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(36) + '-' + (a >>> 0).toString(36);
}
// whole page -> { page, planets, name }. A page without the block (one of your own, or an older one) stays as it is.
function pageParts(whole) {
  const open = '<script type="application/json" id="planet-data">',
    a = whole.indexOf(open),
    z = a < 0 ? -1 : whole.indexOf('</script>', a);
  if (z < 0) return { page: whole, planets: '', name: '' };
  // as text, which the browser takes in much faster than a program; the atlas reads it when it is needed
  const planets =
      "window.PLANETS='" +
      whole
        .slice(a + open.length, z)
        .replace(/[\\']/g, '\\$&')
        .replace(/\r/g, '\\r')
        .replace(/\n/g, '\\n') +
      "';\n",
    name = 'planets-' + fingerprint(planets) + '.js';
  return { page: whole.slice(0, a) + '<script src="' + name + '">' + whole.slice(z), planets, name };
}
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

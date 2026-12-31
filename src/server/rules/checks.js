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

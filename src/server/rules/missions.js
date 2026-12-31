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

fs.mkdirSync(BACKUP_DIR, { recursive: true });

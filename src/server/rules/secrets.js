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

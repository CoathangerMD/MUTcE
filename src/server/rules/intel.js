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

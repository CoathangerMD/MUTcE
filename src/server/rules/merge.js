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

const rng = s => {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const sysBy = n => {
    const s = SYS.find(s => s.n === n) || (SYSA && SYSA[n] && SYS.find(s => s.n === SYSA[n]));
    return s && HID(s) ? undefined : s;
  },
  plOf = n => {
    const P = PL[n] || [];
    return P.some(p => p.yr) ? P.filter(STNON) : P;
  };
/* secret systems */
var SYSA,
  SECRET = [],
  SECK = '',
  CBV = 0;
function SECPL() {
  return typeof TOKEN !== 'undefined' && typeof isPlayer === 'function' && isPlayer();
}
function SECON(n) {
  return !!(S.company && Array.isArray(S.company.atlasShow) && S.company.atlasShow.includes(n));
}
function HID(s) {
  return SECRET.includes(s.n) && SECPL() && !SECON(s.n);
}
function SECG() {
  if (V.sys && V.l !== 'sec' && !sysBy(V.sys)) {
    V.l = 'sec';
    V.sys = V.pl = V.sel = V.mid = null;
  } else if (V.sel && V.l === 'sec' && !sysBy(V.sel)) V.sel = null;
}
function SECUI() {
  const n = V.l === 'sec' ? V.sel : V.sys;
  if (typeof TOKEN === 'undefined' || SECPL() || !SECRET.includes(n)) return '';
  return (
    '<label class="ck bock secck"><input type="checkbox" data-sec="' +
    E(n) +
    '" ' +
    (SECON(n) ? 'checked' : '') +
    '> Players can see ' +
    E(n) +
    (SECON(n) ? '' : ' (hidden: secret or lost in 3050)') +
    '</label>'
  );
}
// The server's list of the systems this seat may see: add the new ones to the chart, take the others off it.
function SECSYNC(L) {
  L = (Array.isArray(L) ? L : []).filter(x => x && x.s && x.s.n && Array.isArray(x.s.o) && Array.isArray(x.p));
  const want = new Set(L.map(x => x.s.n));
  let ch = 0;
  SECRET.slice().forEach(n => {
    if (want.has(n)) return;
    const i = SYS.findIndex(s => s.n === n);
    if (i >= 0) {
      const s = SYS[i];
      SYS.splice(i, 1);
      SYS.forEach((q, j) => {
        q.i = j;
        if (q.nb.includes(s)) q.nb = q.nb.filter(b => b !== s);
      });
    }
    delete PL[n];
    SECRET.splice(SECRET.indexOf(n), 1);
    if (SYSA)
      Object.keys(SYSA).forEach(k => {
        if (SYSA[k] === n) delete SYSA[k];
      });
    ch = 1;
  });
  L.forEach(x => {
    if (SYS.some(s => s.n === x.s.n)) return;
    const s = Object.assign({}, x.s);
    s.sx = s.x - BJ.x;
    s.sy = -(s.y - BJ.y);
    s.d = Math.hypot(s.sx, s.sy);
    s.nb = SYS.filter(q => Math.hypot(q.sx - s.sx, q.sy - s.sy) <= 30);
    s.nb.forEach(q => q.nb.push(s));
    if (!s.nb.length) {
      let b = null,
        d = 1e9;
      SYS.forEach(q => {
        const e = Math.hypot(q.sx - s.sx, q.sy - s.sy);
        if (e < d) {
          d = e;
          b = q;
        }
      });
      s.far = { s: b, d };
    }
    s.i = SYS.length;
    SYS.push(s);
    PL[s.n] = x.p;
    SECRET.push(s.n);
    if (s.was) (SYSA = SYSA || {})[s.was] = s.n;
    ch = 1;
  });
  if (ch) {
    CBV++;
    SECK = '';
    const was = V.l;
    SECG();
    if (S.tab === 'atlas' && ROOT) {
      if (V.l !== was) {
        draw();
        side();
        chrome();
      } else redrawAll();
    }
  }
}
document.addEventListener('change', e => {
  const t = e.target;
  if (!t || !t.matches || !t.matches('#atlas-root [data-sec]') || SECPL()) return;
  const c = typeof co === 'function' ? co() : (S.company = S.company || {}),
    n = t.dataset.sec,
    l = (Array.isArray(c.atlasShow) ? c.atlasShow : []).filter(x => x !== n);
  if (t.checked) l.push(n);
  c.atlasShow = l;
  save();
  side();
});
/* end of secret systems */
const SNM = n => (SYSA && SYSA[n] && !SYS.some(s => s.n === n) ? SYSA[n] : n); // the present name of a system that was renamed

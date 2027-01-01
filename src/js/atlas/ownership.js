/* ===== true owner ===== */
// From early 3050 on (the Clans' first wave, before Wave Two), a world shown as "allegiance unreported" that
// the Clans are next recorded as holding
// is shown as theirs, with a small flag to say the ownership is inferred, not reported.
const TRUEFILL = m => {
    m.clear();
    const w2 = (i => (i >= 0 ? i : PHASES.findIndex(p => /Wave Two/i.test(p.t || ''))))(
        PHASES.findIndex(p => /Early 3050/i.test(p.t || ''))
      ),
      yr = p => {
        const r = /(\d{4})/.exec((PHASES[p] || {}).t || '');
        return r ? +r[1] : 9999;
      };
    if (w2 >= 0)
      SYS.forEach(s => {
        for (let p = w2; p < s.o.length && yr(p) <= 3052; p++) {
          if (s.o[p] !== 'UN') continue;
          let q = p + 1;
          while (q < s.o.length && s.o[q] === 'UN') q++;
          const f = q < s.o.length && yr(q) <= 3052 ? s.o[q] : null;
          if (f && FAC[f] && /^Clan/.test(FAC[f][0])) (m.get(s) || m.set(s, []).get(s))[p] = f;
        }
      });
    return m;
  },
  TRUEINF = TRUEFILL(new Map());
const TRUEO = (s, p) => {
    const a = TRUEINF.get(s);
    return (a && a[p]) || s.o[p];
  },
  INFD = s => {
    const a = TRUEINF.get(s);
    return !!(a && a[V.ph]);
  };
// From the first era the timeline calls the Civil War, Clan space is ordinary space: no invasion border or shading.
let CWAR = PHASES.findIndex(p => /Civil War/i.test(p.t || '')),
  CIVIL = () => CWAR >= 0 && V.ph >= CWAR;
/* ===== end of true owner ===== */
/* ===== silent worlds ===== */
Object.entries({
  OC: ['Oberon Confederation', '#FFE599'],
  GV: ['Greater Valkyrate', '#c27ba0'],
  BK: ['Bandit Kingdoms', '#b08d57'],
  EF: ['Elysian Fields', '#7fb069'],
  BOS: ['Barony of Strang', '#A43695'],
  RW: ['Rim Worlds Republic', '#7a5aa6'],
  SS: ['Sarna Supremacy', '#c08a5a']
}).forEach(([k, v]) => {
  if (!FAC[k]) FAC[k] = v;
});
const SILN = s => !!s.sl && !TLC(own(s)) && !V.v49 && /^Early 3050/.test((PHASES[V.ph] || {}).t || '');
/* ===== end of silent worlds ===== */

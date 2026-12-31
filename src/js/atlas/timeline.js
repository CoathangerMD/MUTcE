/* ===== timeline ===== */
// PHASES holds the maps, s.o who held a system on each of them. The page starts with the 17 maps it always had; here they become 35.
const TLP = /*@data src/data/timeline.json*/,
  TLI = [
    'Late 3049',
    'Early 3050',
    'Mar 3050',
    'Apr 3050',
    'May',
    'Jun',
    'Jul 3050',
    'Aug 3050',
    'Sep 3050',
    'Late 3050',
    'Jan 3051',
    'Nov 3051',
    'Dec 3051',
    'Jan 3052',
    'Mar 3052',
    'May 3052',
    '3052'
  ],
  TL0 = /*@data src/data/early-owners.json*/,
  TLO = /*@data src/data/invasion-owners.json*/,
  TLH = /*@data src/data/invasion-dates.json*/;
const TLU = new Set(),
  TLT = e => (e[0].length === 7 ? e[0] + '-01' : e[0]); // worlds nobody had charted an owner for; the day of an event
const TLC = c => /^Clan |^Several Clans/.test((FAC[c] || [''])[0]);
(() => {
  const nk = { 'May 3050': 'May', 'Jun 3050': 'Jun' },
    old = PHASES.map(p => nk[p.b] || p.b),
    e = TLP.findIndex(p => p.b === TLI[0]),
    was = PHASES[V.ph] && old[V.ph];
  Object.entries({
    CBR: ['Clan Burrock', '#714834'],
    CBS: ['Clan Blood Spirit', '#B05739'],
    CCC: ['Clan Cloud Cobra', '#4D7E77'],
    CCY: ['Clan Coyote', '#ab9b90'],
    CFM: ['Clan Fire Mandrill', '#b29e9b'],
    CIH: ['Clan Ice Hellion', '#A8C1B3'],
    CSA: ['Clan Star Adder', '#989b97'],
    DD: ["Duchy of Don't", '#9a8a6a'],
    FFR: ['Finmark Free Republic', '#5D8593'],
    SL: ['Star League', '#8E926F'],
    SLIE: ['Star League-in-Exile', '#8E926F'],
    TH: ['Terran Hegemony', '#E17F27'],
    C: ['Several Clans', '#5fa8a0']
  }).forEach(([k, v]) => {
    if (!FAC[k]) FAC[k] = v;
  });
  const six = {};
  Object.keys(TL0).forEach(k => {
    const a = k.split(',');
    TL0[k].split('|').forEach(n => (six[n] = a.length === 1 ? Array(6).fill(a[0]) : a));
  });
  // a new month starts from the last map there was; the late 3049 map starts from the early 3050 one
  let last = 0;
  const from = TLP.map(p => {
    const i = old.indexOf(p.b);
    if (i >= 0) last = i;
    return p.b === TLI[0] ? old.indexOf('Early 3050') : i >= 0 ? i : last;
  });
  const set = s => {
    if (!Array.isArray(s.o) || s.o.length !== old.length) return;
    const o = s.o,
      r = TLO[s.n],
      h = TLH[s.n];
    s.o = from.map(i => o[i]);
    (six[s.n] || Array(6).fill(o[0])).forEach((c, i) => (s.o[i] = FAC[c] ? c : 'UN'));
    if (r)
      r.split(',').forEach((c, j) => {
        if (c && FAC[c]) s.o[e + j] = c;
      });
    if (h) {
      s.iv = h;
      if (s.o[e - 1] === 'UN') TLU.add(s.n);
      [e - 1, e, e + 1].forEach(i =>
        h.forEach(v => {
          if (TLT(v) <= TLP[i].x && FAC[v[1]]) s.o[i] = v[1];
        })
      );
    }
    s.lost = null;
  }; // who really held it in 3049 and early 3050

  SYS.forEach(set);
  PHASES.splice(0, PHASES.length, ...TLP);
  TLA = e;
  TLE = e + 1;
  TLZ = e + TLI.length - 1;
  CWAR = PHASES.findIndex(p => /Civil War/i.test(p.t || ''));
  const w = TLP.findIndex(p => p.b === was);
  V.ph = w < 0 ? TLE : w;
  if (typeof TRUEFILL === 'function') {
    TRUEFILL(TRUEINF);
    SYS.forEach(s => {
      if (s.iv) TRUEINF.delete(s);
    });
  }
})(); // no guess where the date is known
// The map for a campaign date. The Clans came to the Periphery in August 3049; earlier dates of that year open the map from before the invasion.
function TLPH(x) {
  const k = x.y * 10000 + x.m * 100 + (x.d || 15);
  let r = 0;
  PHASES.forEach((p, i) => {
    if (p.x0 && k >= +p.x0.replace(/-/g, '')) r = i;
  });
  return r;
}
function TLD(d) {
  const q = d.split('-');
  return (
    (q[2] ? +q[2] + ' ' : '') + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][q[1] - 1] + ' ' + q[0]
  );
}
const TLW = e => e[3] || (FAC[e[1]] || ['?'])[0];
// Only what had happened by the date of the map.
function TLSEEN(s, p) {
  if (!s.iv || p < TLA - 1) return [];
  const x = p > TLZ ? '9999' : PHASES[p].x;
  return s.iv.filter(e => TLT(e) <= x);
}
function TLCARD(s) {
  return TLSEEN(s, V.ph)
    .map((e, i, L) => {
      const c = TLC(e[1]),
        held = !i && (!c || TLU.has(s.n));
      return `<div class="k"><span>${held ? 'Held by' : !c ? 'Retaken by' : e[1] === 'C' && i && TLC(L[i - 1][1]) ? 'Shared by' : 'Taken by'}</span><b>${E(TLW(e))}${held && !e[2] ? ' since ' : ', '}${E(e[2] || TLD(e[0]))}</b></div>`;
    })
    .join('');
}
const TLIN = (s, p) => {
  if (!s.iv || p < TLA || p > TLZ) return [];
  const a = p === TLA ? '3049-07-31' : PHASES[p - 1].x,
    b = PHASES[p].x;
  return s.iv.filter(e => TLT(e) > a && TLT(e) <= b);
};
// the worlds that changed hands in the month on the map
function TLMON() {
  if (V.ph < TLA || V.ph > TLZ) return '';
  const g = {};
  SYS.forEach(s => {
    if (HID(s) || !on2(s)) return;
    TLIN(s, V.ph).forEach(e => {
      (g[TLW(e)] = g[TLW(e)] || []).push(LBN(s.n));
    });
  });
  const k = Object.keys(g).sort((a, b) => g[b].length - g[a].length);
  if (!k.length) return `<div class="ev"><b>${E(PHASES[V.ph].t.toUpperCase())}</b>No world changed hands.</div>`;
  return (
    `<div class="sh">${E(PHASES[V.ph].t.replace(/ ·.*/, ''))}: worlds that changed hands</div>` +
    k.map(f => `<div class="ev"><b>${E(f)} · ${g[f].length}</b>${E(g[f].sort().join(', '))}.</div>`).join('')
  );
}
function on2(s) {
  return !V.rg || !!V.rg[s.rg || 'is'];
} // regions that are switched off do not count
/* ===== end of timeline ===== */

/* Sol: real astronomy */
PL['Sol'] = /*@data src/data/sol-planets.json*/;
PL['Sol'].push({
  n: 'Pluto',
  pos: 9,
  sz: 3.5,
  L: '#b79b86',
  w: 0,
  mo: [],
  ty: 'Dwarf planet (Kuiper belt)',
  g: '0.06',
  at: 'Thin nitrogen, methane and carbon monoxide, unbreathable',
  tp: 'About -230°C',
  cond: 'Nitrogen-ice plains, water-ice mountains and a vast pale heart-shaped basin.',
  hab: 'Hostile.',
  use: 'A sensor post, a buried cache, or a place nobody checks.',
  doc: true,
  au: 39.5,
  map: 1,
  tex: 'Pluto',
  ic: 'Pluto'
});
[
  ['Mercury', 0.39, 5],
  ['Venus', 0.72, 8.5],
  ['Terra', 1, 9],
  ['Mars', 1.52, 6],
  ['Asteroid Belt', 2.8, 0],
  ['Jupiter', 5.2, 32],
  ['Saturn', 9.58, 28],
  ['Uranus', 19.2, 19],
  ['Neptune', 30.1, 18.5],
  ['Pluto', 39.5, 3.5]
].forEach(a => {
  const q = PL['Sol'].find(p => p.n === a[0]);
  q.au = a[1];
  if (a[2]) q.sz = a[2];
  if (SOLW[a[0]]) {
    q.map = 1;
    q.tex = a[0];
  }
});
Object.assign(
  PL['Sol'].find(p => p.n === 'Terra'),
  { map: 1, earth: 1, ic: 'Terra' }
);
const MD = /*@data src/data/sol-moons.json*/;
Object.entries(MD).forEach(([k, d]) => {
  const q = PL['Sol'].find(p => p.n === k);
  if (!q) return;
  const m = d.m,
    a0 = m[0][2] / d.R,
    a1 = m[m.length - 1][2] / d.R,
    fr = m.map(x => (m.length < 2 ? 0 : Math.log(x[2] / d.R / a0) / Math.log(a1 / a0)));
  q.mo = m.map(x => x[0]);
  q.mr = m.map(x => x[1] / d.R);
  q.mf = fr;
  q.mor = fr.map(f => (q.sz || 11) + 9 + f * 26);
  q.mt = d.t;
  if (d.total && d.total > m.length) q.minor = d.total - m.length;
});

SYS.find(s => s.n === 'Sol') &&
  Object.assign(
    SYS.find(s => s.n === 'Sol'),
    { sp: 'G2V', rc: '183 h' }
  );

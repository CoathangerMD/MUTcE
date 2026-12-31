const SEA = '#2a6fb0',
  GRY = '#8f959a';
const U = (n, p) => ({ n, pos: p, u: 1 });
const PL = /*@data src/data/planets-hand-made.json*/;
Object.values(PL).forEach(a =>
  a.forEach(p => {
    p.doc = !p.u;
  })
);
const GEN = /*@data src/data/corridor-planets.json*/,
  GENSTAR = {
    'Goat Path': ['G2V', '183 h'],
    'Hot Springs': ['G6V', '187 h'],
    Malibu: ['F5V', '178 h'],
    'Beta VII': ['B5V', '151 h'],
    'Kookens Pleasure Pit': ['G5V', '186 h'],
    Roadside: ['M1V', '202 h'],
    Butler: ['M1V', '202 h'],
    Pasig: ['G8V', '189 h'],
    'Blue Hole': ['K7V', '198 h'],
    Golandrinas: ['M7V', '208 h'],
    'Black Earth': ['F5V', '172 h'],
    Biegga: ['K3V', '194 h'],
    Derf: ['G2V', '183 h']
  },
  GENPOS = { 'Goat Path': 5, Malibu: 3 };
Object.entries(GEN).forEach(([k, a]) => {
  a.forEach(p => (p.doc = true));
  const e = PL[k] || [];
  e.forEach(p => {
    if (!p.pos && GENPOS[k]) p.pos = GENPOS[k];
  });
  PL[k] = [...e, ...a].sort((x, y) => x.pos - y.pos);
});
Object.entries(GENSTAR).forEach(([n, a]) => {
  const s = SYS.find(q => q.n === n);
  if (s && (!s.sp || s.sp.length < 3 || (a[1].length && ['Pasig', 'Blue Hole', 'Golandrinas', 'Black Earth'].includes(n)))) {
    s.sp = a[0];
    if (!s.rc || ['Pasig', 'Blue Hole', 'Golandrinas', 'Black Earth'].includes(n)) s.rc = a[1];
  }
});

let ROOT = null,
  M = null;
const $ = s => ROOT.querySelector(s),
  E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* k=s: surveyed X:Y fix. k=d: triangulated from jump distances (fit error under 0.1 ly). */
const FAC = /*@data src/data/factions.json*/;
Object.assign(FAC, {
  AuC: ['Aurigan Coalition', '#DB472D'],
  C: ['Clans', '#8E926F'],
  CDP: ['Calderon Protectorate', '#AC7355'],
  CDS: ['Clan Diamond Shark', '#8690A3'],
  CHH: ["Clan Hell's Horses", '#FAA61B'],
  CNC: ['Clan Nova Cat', '#9b8b8a'],
  CSR: ['Clan Snow Raven', '#009690'],
  CSV: ['Clan Steel Viper', '#A3D451'],
  DA: ['Duchy of Andurien', '#617274'],
  DP: ['Disputed', '#a89060'],
  DS: ['Duchy of Small', '#6B8E23'],
  FS: ['Federated Suns', '#FED600'],
  FrR: ['Fronc Reaches', '#7A6D5E'],
  GBD: ['Ghost Bear Dominion', '#BAE6FB'],
  GV: ['Greater Valkyrate', '#c27ba0'],
  LA: ['Lyran Alliance', '#1861A3'],
  LC: ['Lyran Commonwealth', '#1861A3'],
  MV: ["Morgraine's Valkyrate", '#c27ba0'],
  NCR: ['New Colony Region', '#7A6D5E'],
  OC: ['Oberon Confederation', '#FFE599'],
  SH: ['Sirian Holds', '#9a8a6a'],
  SKC: ['Styk Commonality', '#008B8B'],
  SS: ['Sarna Supremacy', '#0B984D'],
  ST: ['Saiph Triumvirate', '#808000'],
  TCC: ['Terracap Confederation', '#E9967A'],
  TFR: ['Tikonov Free Republic', '#02A64F'],
  WB: ['Word of Blake', '#808080']
});
let TLA = -1,
  TLZ = -1,
  TLE = -1;
/*tl*/ const PHASES = [
  { b: '3025', t: '3025 · Third Succession War' },
  { b: '3030', t: '3030 · after the Fourth Succession War' },
  { b: '3040', t: '3040 · Federated Commonwealth' },
  { b: '3049', t: '3049' },
  { b: 'Early 3050', t: 'Early 3050' },
  { b: 'May 3050', t: 'May 3050 · Wave Two' },
  { b: 'Jun 3050', t: 'June 3050 · Wave Three' },
  { b: 'Jan 3051', t: 'January 3051' },
  { b: '3052', t: '3052 · after Tukayyid' },
  { b: '3057', t: '3057 · FedCom Civil War' },
  { b: '3058', t: '3058 · FedCom Civil War' },
  { b: '3059a', t: '3059a · FedCom Civil War' },
  { b: '3059b', t: '3059b · FedCom Civil War' },
  { b: '3059c', t: '3059c · FedCom Civil War' },
  { b: '3059d', t: '3059d · FedCom Civil War' },
  { b: '3063', t: '3063 · FedCom Civil War' },
  { b: '3067', t: '3067 · FedCom Civil War' }
];
const S0 = /*@data src/data/frontier-worlds.json*/;
const SYS = S0.map(a => ({
  n: a[0],
  x: a[1],
  y: a[2],
  k: a[3],
  sp: a[4],
  rc: a[5],
  st: a[6],
  lost: a[7],
  w: a[8],
  ev: a[9],
  bg: a[10],
  det: a[11]
}));
const XS = /*@data src/data/invasion-systems.json*/;
const XSX = /*@data src/data/systems.json*/;
XSX.forEach(a => XS.push([a[0], a[1], a[2], a[3]]));
{
  const known = new Map(SYS.map(s => [s.n, s]));
  XS.forEach(a => {
    let s = known.get(a[0]);
    if (!s) {
      s = { n: a[0], k: 's', sp: '', rc: '', st: '' };
      SYS.push(s);
      known.set(s.n, s);
    }
    s.x = a[1];
    s.y = a[2];
    s.o = a[3];
  });
}
const OW = /*@data src/data/owners.json*/;
const P49 = {
  Alleghe: 'FR',
  Almunge: 'DC',
  Balsta: 'FR',
  Bjarred: 'DC',
  Chateau: 'FC',
  Constance: 'DC',
  Damian: 'FR',
  Holmsbu: 'FR',
  Icar: 'FC',
  Idlewind: 'DC',
  'New Caledonia': 'FR',
  Outpost: 'FR',
  Pinnacle: 'FR',
  Richmond: 'DC',
  Rockland: 'DC',
  Schwartz: 'DC',
  Skallevoll: 'FR',
  'St. John': 'FR',
  Stapelfeld: 'DC',
  Svelvik: 'FR',
  Tarnby: 'DC',
  'The Edge': 'FR',
  Thule: 'FR',
  'Turtle Bay': 'DC',
  Virentofta: 'DC'
};
/*dp-sys*/ const RGN = [
    ['is', 'Inner Sphere', 'Inner Sphere and the Periphery states'],
    ['dp', 'Deep Periphery', 'Deep Periphery'],
    ['hw', 'Homeworlds', 'Clan homeworld cluster']
  ],
  HWR = /*@data src/data/homeworlds-systems.json*/,
  DPS = /*@data src/data/deep-periphery-systems.json*/,
  SMS = /*@data src/data/small-systems.json*/;
FAC.X = FAC.X || ['Apocryphal', '#9a8a6a'];
FAC.DD = FAC.DD || ["Duchy of Don't", '#9a8a6a'];
Object.entries({
  C: ['Several Clans', '#5fa8a0'],
  CBR: ['Clan Burrock', '#714834'],
  CBS: ['Clan Blood Spirit', '#B05739'],
  CCC: ['Clan Cloud Cobra', '#4D7E77'],
  CCY: ['Clan Coyote', '#ab9b90'],
  CFM: ['Clan Fire Mandrill', '#b29e9b'],
  CIH: ['Clan Ice Hellion', '#A8C1B3'],
  CSA: ['Clan Star Adder', '#989b97'],
  SLIE: ['Star League-in-Exile', '#8E926F']
}).forEach(([k, v]) => {
  if (!FAC[k]) FAC[k] = v;
});
[
  [DPS, 'dp'],
  [SMS, 'is'],
  [HWR, 'hw']
].forEach(([L, rg]) =>
  L.forEach(a => {
    SYS.push({ n: a[0], x: a[1], y: a[2], k: 's', sp: '', rc: '', st: '', rg });
    OW[a[0]] = a[3];
  })
);
/*dp-end*/ SYS.forEach(s => {
  const v = OW[s.n] || 'UN',
    a = v.split(',');
  s.o = a.length === 1 ? Array(PHASES.length).fill(a[0]) : a;
});
SYS.forEach(s => {
  s.core = false;
  s.lost = null;
});
Object.assign(
  SYS.find(s => s.n === 'Melville'),
  {
    sp: 'G5V',
    rc: '186 h',
    st: 'None',
    bg: 'Colonised under the Rim Worlds Republic as part of the Apollo Province and still on the Republic’s charts in 2767. Independent by 2786 and listed that way until 2864, it then drops off every chart. ROM carries it as unsurveyed since the Republic’s fall. In 3049 it was the site of Operation Veil Rider, a Lyran anti-piracy operation that failed horribly; only a handful of survivors got out.',
    bgJ: 'Clan Jade Falcon forces now hold the system.'
  }
);
SYS.forEach(s => {
  delete s.w;
  delete s.ev;
  delete s.bg;
  delete s.det;
  delete s.bgJ;
});
/* ===== Erit Cluster ===== */
{
  const e = SYS.find(s => s.n === 'Erit Cluster');
  if (e)
    Object.entries({ Erit: [-141.62, 416.91], Nakfa: [-133.21, 421.44], Sebderat: [-134.88, 412.35] }).forEach(([n, [x, y]]) => {
      if (!SYS.some(s => s.n === n)) SYS.push({ n, x, y, k: 'd', sp: '', rc: '', st: '', o: e.o.slice(), core: false, lost: null });
    });
}
/* ===== end of Erit Cluster ===== */
const OWNF = ['Anywhere', 'Barcelona', 'Bensinger', 'Bone-Norman', 'Here', 'Persistence', 'Steelton', 'Toland', 'Treeline', 'Trell'],
  OWNX = {
    Rubigen: ['FR', 'Early 3050', 'Jan 3051'],
    Perrot: ['FR', 'Early 3050', 'Jan 3051'],
    Asta: ['FC', 'Early 3050', 'Jan 3051'],
    Elissa: ['CW', '3052', '3052'],
    "Star's End": ['CW', '3052', '3067'],
    Brinton: ['UN', 'Early 3050', 'Jan 3051']
  },
  OWI = k => PHASES.findIndex(p => p.b === k),
  OWE = PHASES.findIndex(p => /^Early 3050/.test(p.t || ''));
Object.assign(FAC, {
  IND: ['Independent world', '#C9CDB8'],
  NIA: ['Niops Association', '#CDAD00'],
  FRD: ['Fiefdom of Randis', '#1E90FF'],
  BOS: ['Barony of Strang', '#A43695']
});
if (OWE >= 0)
  SYS.forEach(s => {
    if (!s.o) return;
    if (OWNF.includes(s.n)) s.o[OWE] = 'FC';
    const w = OWNX[s.n];
    if (w && OWI(w[1]) >= 0) for (let i = OWI(w[1]); i <= (OWI(w[2]) < 0 ? s.o.length - 1 : OWI(w[2])); i++) s.o[i] = w[0];
  });
const POSF = /*@data src/data/corrected-positions.json*/;
SYS.forEach(s => {
  const p = POSF[s.n];
  if (p) {
    s.x = p[0];
    s.y = p[1];
  }
});
const BJ = SYS.find(s => s.n === 'Sol') || SYS[0];
SYS.forEach((s, i) => {
  s.i = i;
  s.sx = s.x - BJ.x;
  s.sy = -(s.y - BJ.y);
  s.d = Math.hypot(s.sx, s.sy);
});
{
  const g = new Map(),
    kf = (x, y) => x + ',' + y,
    cl = v => Math.floor(v / 30);
  SYS.forEach(s => {
    const k = kf(cl(s.sx), cl(s.sy));
    (g.get(k) || g.set(k, []).get(k)).push(s);
  });
  SYS.forEach(s => {
    s.nb = [];
    const cx = cl(s.sx),
      cy = cl(s.sy);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        (g.get(kf(cx + dx, cy + dy)) || []).forEach(b => {
          if (b !== s && Math.hypot(s.sx - b.sx, s.sy - b.sy) <= 30) s.nb.push(b);
        });
  });
}
SYS.filter(s => !s.nb.length).forEach(s => {
  let b = null,
    d = 1e9;
  SYS.forEach(q => {
    if (q !== s && ((s.rg || 'is') !== 'is' || (q.rg || 'is') === 'is')) {
      const e = Math.hypot(q.sx - s.sx, q.sy - s.sy);
      if (e < d) {
        d = e;
        b = q;
      }
    }
  });
  s.far = { s: b, d };
});
const ST = { planned: '#8fa59a', active: '#d4a62a', success: '#3ddc84', partial: '#f08a2a', failure: '#e0605a', aborted: '#8fa59a' };

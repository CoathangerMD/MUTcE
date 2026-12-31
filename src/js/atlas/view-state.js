const LM = () => (S.missions || []).filter(m => m && m.sys);
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
// What the atlas shows right now. Everything that draws reads it, everything you tap changes it and calls go() or draw().
const V = {
  hf: null, // the one house or clan to highlight
  l: 'sec', // the level: 'sec' sector chart, 'sys' one system, 'pl' one planet
  sys: null, // the open system, by name
  pl: null, // the open planet or station, by name
  sel: null, // the system picked on the chart
  mid: null, // the mission picked, by id
  add: false, // placing a pin
  spin: !RM,
  rot: 0, // how far the globe has turned
  t: 0, // seconds of animation
  ph: 0, // the era on the map: an index into PHASES
  follow: false, // the era follows the campaign date
  rg: { is: 1, dp: 0, hw: 0 } // regions shown: Inner Sphere, Deep Periphery, Clan homeworlds
};
const PD = t => {
  const m = /(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/.exec(t || '');
  return m ? { y: +m[1], m: +m[2], d: m[3] ? +m[3] : null } : null;
};
const phaseFor = t => {
  const x = PD(t);
  if (!x) return null;
  if (TLA >= 0) return TLPH(x);
  const y = x.y,
    m = x.m;
  if (y < 3030) return 0;
  if (y < 3040) return 1;
  if (y < 3049) return 2;
  if (y === 3049) return 3;
  if (y === 3050) return m < 5 ? 4 : m === 5 ? 5 : 6;
  if (y === 3051) return 7;
  if (y < 3057) return 8;
  if (y === 3057) return 9;
  if (y === 3058) return 10;
  if (y === 3059) return m <= 3 ? 11 : m <= 6 ? 12 : m <= 9 ? 13 : 14;
  if (y < 3063) return 14;
  if (y < 3067) return 15;
  return 16;
};
const latestDate = () => {
  let best = null,
    key = 0;
  (S.missions || []).forEach(m => {
    const x = PD(m.date);
    if (x) {
      const k = x.y * 10000 + x.m * 100 + (x.d || 0);
      if (k > key) {
        key = k;
        best = m.date;
      }
    }
  });
  return best;
};
const campDate = () => CDget() || latestDate();
function applyFollow() {
  if (!V.follow) return;
  const p = phaseFor(campDate());
  if (p != null) V.ph = p;
}
function setPh(n) {
  V.follow = false;
  V.ph = n;
  if (V.l === 'sec') draw();
  else if (V.l === 'sys') {
    M.innerHTML = sysSvg();
    sysTick();
  }
  side();
  chrome();
}
function redrawAll() {
  if (V.l === 'sec') draw();
  else if (V.l === 'sys') {
    M.innerHTML = sysSvg();
    sysTick();
  }
  side();
  chrome();
}
/*dp-on*/ const on = s => V.rg[s.rg || 'is'],
  RGSHOW = s => {
    if (s && !on(s)) {
      V.rg[s.rg || 'is'] = 1;
      Object.assign(vb, fitBox());
      Object.assign(VB0, vb);
      chrome();
    }
  };
/*dp-end*/ function fitBox() {
  let a = 1e9,
    b = -1e9,
    c = 1e9,
    d = -1e9;
  SYS.forEach(s => {
    if (!on(s)) return;
    if (s.sx < a) a = s.sx;
    if (s.sx > b) b = s.sx;
    if (s.sy < c) c = s.sy;
    if (s.sy > d) d = s.sy;
  });
  const w = Math.max((b - a) * 1.12, ((d - c) * 1.12) / 0.75);
  return { x: (a + b) / 2 - w / 2, y: (c + d) / 2 - w * 0.375, w, h: w * 0.75 };
}
const vb = fitBox(),
  VB0 = { ...vb };

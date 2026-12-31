const pick = (r, tb) => {
  let x = r() * tb.reduce((a, b) => a + b[1], 0);
  for (const e of tb) {
    if ((x -= e[1]) < 0) return e[0];
  }
  return tb[0][0];
};
// [name, 0, 0, 0, inhabited, keep what is already written about it]
const XSY = /*@data src/data/invasion-worlds.json*/;
const known = new Map(SYS.map(s => [s.n, s]));
XSX.concat(XSY).forEach(a => {
  const nm = a[0],
    inh = a[4],
    s = known.get(nm);
  if (!s || (a[5] && ((nm !== 'Blackjack' && nm !== 'Melville' && s.sp) || (PL[nm] && PL[nm].length)))) return;
  const r = rng('southgen' + nm),
    w = W[nm] || {};
  let sp = w.sp || (nm === 'Blackjack' ? 'G3V' : nm === 'Melville' ? 'G5V' : null);
  if (!sp) {
    const c = pick(
      r,
      inh
        ? [
            ['F', 12],
            ['G', 34],
            ['K', 26],
            ['M', 28]
          ]
        : [
            ['F', 4],
            ['G', 9],
            ['K', 16],
            ['M', 71]
          ]
    );
    const d = c === 'M' ? Math.floor(r() * 8) : Math.floor(r() * 10);
    sp = c + d + 'V';
  }
  const t = TT(sp[0], +(sp[1] || 5)),
    L = ip(LT, t, 1),
    hz = Math.sqrt(L),
    snow = 2.7 * hz;
  s.sp = sp;
  s.rc = w.rc || Math.round(ip(RT, t)) + ' h';
  s.st = s.st || '';
  const hot = t < 2.6;
  let k = w.k != null ? w.k : 1 + Math.floor(r() * 3);
  let N = w.n || Math.min(8, k + 2 + Math.floor(r() * 4));
  if (hot && !w.n) N = Math.min(N, 5);
  if (w.solo) {
    N = 1;
    k = 0;
  }
  const P = [];
  for (let i = 0; i < N; i++) {
    const a = hz * Math.pow(1.62, i - k) * (0.92 + 0.16 * r()),
      Teq = (278 * Math.pow(L, 0.25)) / Math.sqrt(a),
      pos = i + 1,
      u = r(),
      nmI = (w.names && w.names[i]) || nm + ' ' + RN[pos],
      isH = inh && i === k;
    const dayC = Math.round(Teq * 1.45 - 273),
      nightC = Math.round(Teq * 0.7 - 273);
    let p;
    if (isH) {
      const surf = Math.round((255 * Math.pow(L, 0.25)) / Math.sqrt(a) + 33 - 273),
        M = sp[0] === 'M';
      const B = M
        ? {
            ty: 'Tidally locked eyeball world',
            L: '#7f9a8a',
            tp: 'Fixed day side, fixed night side; habitable twilight ring',
            cond: 'Permanent daylight on one face and permanent night on the other; people live in the narrow twilight band.',
            hab: 'Habitable in the twilight ring only.'
          }
        : surf < 9
          ? {
              ty: 'Cool temperate terrestrial world',
              L: '#6f9a7a',
              tp: surf + '°C cool temperate',
              cond: 'Wide oceans, long coasts and settled river valleys.'
            }
          : surf < 20
            ? {
                ty: 'Temperate terrestrial world',
                L: '#7fb06a',
                tp: surf + '°C temperate',
                cond: 'Wide oceans, long coasts and settled river valleys.'
              }
            : surf < 31
              ? {
                  ty: 'Warm temperate terrestrial world',
                  L: '#8aa04f',
                  tp: surf + '°C warm temperate',
                  cond: 'Varied climate zones from highland forest to dry plateau.'
                }
              : {
                  ty: 'Hot arid terrestrial world',
                  L: '#c99a52',
                  tp: surf + '°C arid',
                  cond: 'Dry basins and long dune belts, with settlement along the river valleys.'
                };
      p = Object.assign(
        {
          n: nmI,
          pos,
          sz: 12,
          w: M ? 30 : Math.round(25 + r() * 50),
          mo: [],
          g: (0.8 + r() * 0.3).toFixed(2),
          at: 'Standard (breathable)',
          li: ['Plants', 'Mammal', 'Bird', 'Reptile'][Math.floor(r() * 4)],
          pp: 'Inhabited; no census on file',
          hab: 'Fully habitable.',
          mark: 'Habitable world'
        },
        B,
        w.h || {}
      );
      if (w.h && w.h.n) p.n = w.h.n;
    } else if (Teq > 1100)
      p = {
        ty: 'Molten lava world',
        sz: 8,
        L: '#b8562c',
        g: (0.4 + r() * 0.2).toFixed(2),
        at: 'Trace metal-vapour exosphere, effectively vacuum',
        tp: 'About ' + dayC + '°C dayside',
        cond: 'Molten surface under a permanent magma glare; no solid crust worth the name.',
        hab: 'None.',
        use: 'A heat-shielded observation post, or nothing at all.'
      };
    else if (Teq > 700 || (Teq > 400 && u >= 0.55))
      p = {
        ty: 'Scorched airless rock',
        sz: 7,
        L: ['#a85a3a', '#b8562c', '#9a4a32'][Math.floor(r() * 3)],
        g: (0.3 + r() * 0.3).toFixed(2),
        at: 'Trace metal-vapour exosphere, effectively vacuum',
        tp: 'About ' + dayC + '°C dayside',
        cond: 'Sun-blasted basalt plains and deep crater floors.',
        hab: 'None.',
        use: 'A heat-shielded observation post, or nothing at all.'
      };
    else if (Teq > 400 || (Teq > 300 && u < 0.4))
      p = {
        ty: 'Greenhouse world',
        sz: 10,
        gas: 1,
        L: '#d8c27a',
        g: (0.8 + r() * 0.4).toFixed(2),
        at: 'Dense carbon dioxide and sulfuric-acid cloud deck, about ' + (25 + Math.floor(r() * 70)) + ' atmospheres at the surface',
        tp: 'About ' + Math.round(Teq * 2.4 - 273) + '°C',
        cond: 'Acid rain that never reaches the ground; crushing pressure.',
        hab: 'Hostile. No landing outside a purpose-built pressure hull.'
      };
    else if (Teq > 230 && (u < 0.55 || Teq > 300))
      p =
        u < 0.3 || Teq > 300
          ? {
              ty: 'Super-Earth',
              sz: 11,
              L: '#b79a6e',
              g: (1.4 + r() * 0.4).toFixed(2),
              at: 'Dense nitrogen and carbon dioxide, unbreathable',
              tp: 'About ' + Math.round(Teq * 1.1 - 273 + 90) + '°C',
              cond: 'Crushing gravity under a thick, hazy sky.',
              hab: 'Hostile; heavy-gravity domes only.',
              use: 'Heavy-gravity ground that most crews avoid.'
            }
          : {
              ty: 'Arid rocky world with a thin atmosphere',
              sz: 9,
              L: ['#c8ac78', '#c9a46a', '#bf9a66'][Math.floor(r() * 3)],
              g: (0.5 + r() * 0.4).toFixed(2),
              at: 'Thin carbon dioxide, unbreathable',
              tp: 'About ' + dayC + '°C by day, ' + nightC + '°C by night',
              cond: 'Dry rift valleys and dune seas under fierce winds.',
              hab: 'Marginal, in sealed habitats only.',
              use: 'Landing-zone cover far from anyone’s sensors.'
            };
    else if (a < snow * 0.9 || Teq > 150)
      p = {
        ty: 'Cold desert world',
        sz: 8,
        L: ['#b08568', '#a9805f', '#9c7a62'][Math.floor(r() * 3)],
        g: (0.4 + r() * 0.3).toFixed(2),
        at: '0.1 atm carbon dioxide, unbreathable',
        tp: 'About -' + (55 + Math.floor(r() * 25)) + '°C average',
        cond: 'Rust-red plains and dry canyons.',
        hab: 'Hostile; domes only.',
        use: 'Old cuts and canyons that make good hides.'
      };
    else if (Teq > 55 && u < 0.5)
      p = {
        ty: 'Banded gas giant',
        sz: 15,
        gas: 1,
        L: ['#d2a56a', '#c99a62'][Math.floor(r() * 2)],
        g: 'About ' + (1.6 + r() * 0.8).toFixed(1) + ' (at the 1-bar level)',
        at: 'Hydrogen and helium',
        tp: 'About -' + Math.round(Math.max(110, Math.min(160, Teq) + 20)) + '°C at the cloud tops',
        cond: 'Strong jet streams and heavy radiation belts.',
        hab: 'None; no solid surface.',
        use: 'Fuel skimming target.'
      };
    else if (Teq > 55 && u < 0.8)
      p = {
        ty: 'Mini-Neptune',
        sz: 11,
        gas: 1,
        L: '#c8b48a',
        g: (1.3 + r() * 0.3).toFixed(2) + ' (at the 1-bar level)',
        at: 'Hydrogen and helium envelope over a rocky core',
        tp: 'About ' + Math.round(Teq - 130) + '°C at the cloud tops',
        cond: 'Deep, featureless haze; no surface.',
        hab: 'None; no solid surface.',
        use: 'Volatile mining by unmanned scoops only.'
      };
    else if (u < 0.5)
      p = {
        ty: 'Tilted ice giant',
        sz: 14,
        gas: 1,
        L: '#4fa3a0',
        g: (1 + r() * 0.3).toFixed(2),
        at: 'Hydrogen, helium and methane',
        tp: 'About -190°C',
        cond: 'Methane storms; extreme axial tilt and strange seasons.',
        hab: 'None. Volatile mining by unmanned scoops only.'
      };
    else
      p = {
        ty: 'Frozen rocky ice world',
        sz: 6,
        L: '#b8c8d8',
        g: (0.2 + r() * 0.2).toFixed(2),
        at: 'Trace nitrogen that partly freezes out in winter',
        tp: 'About -230°C',
        cond: 'Nitrogen and methane frost; cryovolcanic vents.',
        hab: 'Hostile.',
        use: 'A sensor post, a buried cache, or a place nobody checks.'
      };
    if (!isH) Object.assign(p, { n: nmI, pos, w: 0, mo: [] });
    if (w.names && i === 1 && nm === 'Norn')
      Object.assign(p, {
        mark: 'Habitable world',
        pp: 'Inhabited; no census on file',
        hab: 'Fully habitable.',
        w: 40,
        sz: 12,
        ty: 'Temperate terrestrial world',
        L: '#7fb06a',
        at: 'Standard (breathable)',
        tp: '12°C cool temperate',
        cond: 'Wide oceans, long coasts and settled river valleys.',
        cap: 'Regis',
        g: '0.96',
        li: 'Plants'
      });
    p.doc = true;
    P.push(p);
  }
  PL[nm] = P;
});

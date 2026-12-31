/* ===== Sol's worlds =====
   Terra, Luna, Mars and the rest keep their real faces: the layout comes from public NASA/USGS maps and height models (SOLMAP, made by
   tools/sol-maps.js), everything finer is painted the way every other world in the atlas is painted. Small moons nobody has mapped are generated. */
const SOLW = {
  // k: how it is painted, m: has a layout, L: its own colour, cr: small craters, lo: the face shown first in the small pictures, s: size of the small picture
  Mercury: { k: 'crust', m: 1, t: [1.07, 1, 0.92], cr: 300, g: 0.14 },
  Venus: { k: 'veil' },
  Terra: { k: 'terra', m: 1, h: 1, lo: 0.3 },
  Mars: { k: 'mars', m: 1, h: 1, lo: -1.1 },
  Jupiter: { k: 'gas', m: 1, lo: 2.1 },
  Saturn: { k: 'gas', m: 1 },
  Uranus: { k: 'haze' },
  Neptune: { k: 'gas', m: 1, t: [0.8, 0.88, 0.98], lo: 2.6, w: 0.34 },
  Pluto: { k: 'crust', m: 1, t: [1.05, 1, 0.95], cr: 120, g: 0.12, lo: 3.0 },
  Luna: { k: 'crust', m: 1, t: [1.03, 1, 0.96], cr: 300, g: 0.12, s: 224 },
  Io: { k: 'crust', m: 1, cr: 0, g: 0.14, L: '#e0c860' },
  Europa: { k: 'crust', m: 1, cr: 0, g: 0.07, r: 0.5, ln: 1, L: '#dcd3c0' },
  Ganymede: { k: 'crust', m: 1, cr: 120, g: 0.13, L: '#9a9082' },
  Callisto: { k: 'crust', m: 1, cr: 300, g: 0.16, L: '#776d60' },
  Titan: { k: 'titan', m: 1, L: '#dba654' },
  Enceladus: { k: 'crust', m: 1, cr: 40, g: 0.05, r: 0.7, L: '#eef3f5' },
  Charon: { k: 'crust', m: 1, cr: 160, g: 0.12, L: '#a9a29b', s: 320 },
  // no complete map of these: painted from what the probes saw. b: big craters [latitude, longitude, radius, depth]
  // sh: too small to be round. The half-axes across and at the pole, measured against the long one, and how rough the outline is
  Phobos: {
    L: '#7f7368',
    cr: 260,
    b: [
      [0.02, -0.86, 0.42, 1.25],
      [0.6, 2.5, 0.34, 0.9],
      [-0.7, 1.1, 0.3, 0.9]
    ],
    gr: 1,
    sh: [0.873, 0.707, 0.115],
    lo: -0.55
  },
  Deimos: {
    L: '#94897c',
    cr: 60,
    g: 0.18,
    b: [
      [-1.2, 0.5, 0.75, 0.95],
      [0.35, -1.5, 0.34, 0.6]
    ],
    sh: [0.733, 0.636, 0.1],
    lo: 0.9
  },
  Amalthea: {
    L: '#9a5236',
    cr: 200,
    b: [
      [0.9, 0.8, 0.5, 1],
      [-0.5, -1.4, 0.35, 1]
    ],
    sh: [0.584, 0.512, 0.1],
    lo: 0.8
  },
  Himalia: { L: '#77716a', sh: [0.72, 0.7, 0.08], lo: 0.7 },
  Metis: { L: '#8a5442', sh: [0.667, 0.567, 0.09], lo: 0.8 },
  Adrastea: { L: '#8a5442', sh: [0.8, 0.7, 0.1], lo: 0.7 },
  Thebe: { L: '#8f5b45', b: [[0, 2.6, 0.5, 1]], sh: [0.845, 0.724, 0.08], lo: 2.2 },
  Mimas: { L: '#b9b6b0', cr: 760, b: [[-0.02, -1.95, 0.34, 1.3]] },
  Tethys: { L: '#d6d4ce', cr: 620, b: [[0.57, -2.25, 0.4, 0.8]], ch: 0.8 },
  Dione: { L: '#c9c6c0', cr: 460, wi: 1 },
  Rhea: { L: '#c6c2bb', cr: 760, wi: 0.45 },
  Iapetus: { L: '#dcd7cc', cr: 620, two: 1 },
  Hyperion: { L: '#a88c70', cr: 900, g: 0.5, b: [[0.1, 0.6, 0.62, 0.8]], sh: [0.74, 0.57, 0.13], lo: 0.9 },
  Phoebe: {
    L: '#5a5550',
    cr: 620,
    b: [
      [0.3, 0.4, 0.5, 1],
      [-0.5, 2.4, 0.4, 0.8]
    ],
    sh: [1, 0.936, 0.06]
  },
  Janus: { L: '#bab7b1', cr: 320, sh: [0.912, 0.745, 0.07], lo: 0.6 },
  Epimetheus: { L: '#b7b4ae', cr: 300, b: [[-1.1, 0.4, 0.5, 0.8]], sh: [0.877, 0.815, 0.09], lo: 0.6 },
  Prometheus: { L: '#bbb8b2', cr: 120, sh: [0.588, 0.441, 0.06], lo: 0.9 },
  Pandora: { L: '#bbb8b2', cr: 160, sh: [0.788, 0.615, 0.07], lo: 0.8 },
  Miranda: {
    L: '#aeaca8',
    cr: 420,
    co: [
      [-0.42, 1.25, 0.5],
      [-0.42, -1.9, 0.5],
      [-1.15, -0.6, 0.34]
    ]
  },
  Ariel: { L: '#b9b6b1', cr: 380, ch: 1 },
  Umbriel: { L: '#67635f', cr: 620, br: [[-0.14, -1.5, 0.12]] },
  Titania: { L: '#a69e98', cr: 460, ch: 0.7 },
  Oberon: {
    L: '#928a85',
    cr: 620,
    dk: [
      [-0.8, 0.8, 0.1],
      [-0.3, 0.4, 0.07]
    ]
  },
  Puck: { L: '#77726d', cr: 260 },
  Triton: { L: '#d9cbc0', cr: 14, cap: 1, g: 0.2 },
  Proteus: { L: '#686360', cr: 340, b: [[-0.3, 0.6, 0.5, 1]], sh: [0.945, 0.918, 0.05] },
  Nereid: { L: '#908d88', sh: [0.94, 0.9, 0.05] },
  Larissa: { L: '#6e6a65', sh: [0.944, 0.778, 0.07], lo: 0.6 },
  Galatea: { L: '#6e6a65', sh: [0.902, 0.706, 0.07], lo: 0.6 },
  Despina: { L: '#6e6a65', sh: [0.822, 0.711, 0.08], lo: 0.7 },
  Styx: { L: '#c4c2bd', sh: [0.56, 0.5, 0.08], lo: 0.9 },
  Nix: { L: '#cfcdc9', b: [[0.3, 0.5, 0.3, 0.7]], sh: [0.667, 0.625, 0.07], lo: 0.8 },
  Kerberos: {
    L: '#c4c2bd',
    b: [
      [0.1, 1.45, 0.7, 1.2],
      [-0.1, -1.75, 0.7, 1.2]
    ],
    sh: [0.6, 0.52, 0.06],
    lo: 0.9
  },
  Hydra: { L: '#cccac6', sh: [0.709, 0.607, 0.09], lo: 0.8 }
};
// Called by PSURF for a world that has its own painter; same noise, same light, same size as everywhere else.
function* SOLPAINT(P, key, W, H, out, G, X) {
  const { noise, hsh, hx, mx, c01, sm, FW } = X,
    R = SOLW[P.tex] || {},
    K = R.k || 'moon',
    seed = hsh('Sol/' + P.tex),
    N = noise(seed),
    N2 = noise(seed ^ 0x9e3779b9),
    N3 = noise(seed ^ 0x51ed270b);
  let rs = seed || 1;
  const rnd = () => {
    rs ^= rs << 13;
    rs ^= rs >>> 17;
    rs ^= rs << 5;
    return (rs >>> 0) / 4294967296;
  };
  const n = W * H,
    px = new Uint8ClampedArray(n * 4),
    sl = new Float32Array(H),
    cl = new Float32Array(H),
    co = new Float32Array(W),
    so = new Float32Array(W),
    T2 = Math.PI * 2,
    step = Math.max(1, Math.round((8 * W) / FW)),
    big = W / FW;
  for (let j = 0; j < H; j++) {
    const a = (0.5 - (j + 0.5) / H) * Math.PI;
    sl[j] = Math.sin(a);
    cl[j] = Math.cos(a);
  }
  for (let i = 0; i < W; i++) {
    const a = ((i + 0.5) / W - 0.5) * T2;
    co[i] = Math.cos(a);
    so[i] = Math.sin(a);
  }
  // the layout, smoothly between its points; u and v run from 0 to 1
  const M = G && G.c,
    Z = G && G.h,
    q = [0, 0, 0],
    at = (u, v) => {
      const w = M.w,
        h = M.h,
        d = M.d;
      let x = (u - Math.floor(u)) * w - 0.5,
        y = v * h - 0.5;
      if (x < 0) x += w;
      y = y < 0 ? 0 : y > h - 1 ? h - 1 : y;
      const a = x | 0,
        b = y | 0,
        f = x - a,
        g = y - b,
        c = a + 1 === w ? 0 : a + 1,
        e = b + 1 < h ? b + 1 : b,
        p = (b * w + a) * 4,
        r = (b * w + c) * 4,
        s = (e * w + a) * 4,
        t = (e * w + c) * 4,
        A = (1 - f) * (1 - g),
        B = f * (1 - g),
        C = (1 - f) * g,
        D = f * g;
      q[0] = d[p] * A + d[r] * B + d[s] * C + d[t] * D;
      q[1] = d[p + 1] * A + d[r + 1] * B + d[s + 1] * C + d[t + 1] * D;
      q[2] = d[p + 2] * A + d[r + 2] * B + d[s + 2] * C + d[t + 2] * D;
      return q;
    },
    hat = (u, v) => {
      const w = Z.w,
        h = Z.h,
        d = Z.z;
      let x = (u - Math.floor(u)) * w - 0.5,
        y = v * h - 0.5;
      if (x < 0) x += w;
      y = y < 0 ? 0 : y > h - 1 ? h - 1 : y;
      const a = x | 0,
        b = y | 0,
        f = x - a,
        g = y - b,
        c = a + 1 === w ? 0 : a + 1,
        e = b + 1 < h ? b + 1 : b;
      return (d[b * w + a] * (1 - f) + d[b * w + c] * f) * (1 - g) + (d[e * w + a] * (1 - f) + d[e * w + c] * f) * g;
    };
  const hg = new Float32Array(n),
    solid = K !== 'gas' && K !== 'haze' && K !== 'veil' && K !== 'titan',
    TC = [215, 223, 226];
  let sea = -1e9,
    lo = 1e9,
    hi = -1e9;
  // 1. height: measured where there is a height map, with ridges and hollows too fine for it added on top
  if (solid) {
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const x = cl[j] * co[i],
          y = cl[j] * so[i],
          z = sl[j];
        let h;
        // the noise is turned against the map's axes, so its grid never shows
        const X_ = 0.36 * x + 0.48 * y - 0.8 * z,
          Y_ = 0.6 * y - 0.8 * x,
          Z_ = 0.48 * x + 0.64 * y + 0.6 * z;
        if (Z) {
          h = hat((i + 0.5) / W, (j + 0.5) / H);
          if (K === 'terra') {
            const a = sm(0.2, 0.6, h);
            h +=
              (N2.rdg(X_ * 10, Y_ * 10, Z_ * 10, 4) - 0.42) * (0.012 + 0.1 * a) +
              (N.fbm(X_ * 30, Y_ * 30, Z_ * 30, 2) - 0.5) * (0.012 + 0.02 * a);
          } else h += (N2.rdg(X_ * 8, Y_ * 8, Z_ * 8, 4) - 0.42) * 0.016 + (N.fbm(X_ * 30, Y_ * 30, Z_ * 30, 2) - 0.5) * 0.007;
        } else if (M)
          h =
            (N.fbm(X_ * 16, Y_ * 16, Z_ * 16, 4) - 0.5) * 0.05 * (R.r == null ? 1 : R.r) +
            (N2.rdg(X_ * 26, Y_ * 26, Z_ * 26, 2) - 0.4) * 0.012 * (R.r == null ? 1 : R.r);
        else h = (N.fbm(X_ * 2.6, Y_ * 2.6, Z_ * 2.6, 5) - 0.5) * 0.5 + (N2.rdg(X_ * 4, Y_ * 4, Z_ * 4, 3) - 0.4) * 0.12;
        if (R.ch) h -= R.ch * 0.075 * sm(0.86, 0.97, N3.rdg(X_ * 1.7 + 3, Y_ * 1.7, Z_ * 1.7, 2)); // long canyons
        if (R.gr) h -= 0.035 * sm(0.72, 1, Math.abs(Math.sin((x * 0.5 + y * 0.2 + z * 0.84) * 17 + N3.fbm(x * 3, y * 3, z * 3, 2) * 1.5))); // grooves
        if (R.co)
          for (const b of R.co) {
            const t =
              Math.acos(Math.max(-1, Math.min(1, Math.sin(b[0]) * z + Math.cos(b[0]) * (x * Math.cos(b[1]) + y * Math.sin(b[1]))))) / b[2] +
              (N3.fbm(x * 4, y * 4, z * 4, 2) - 0.5) * 0.25;
            if (t < 1)
              h =
                h * 0.6 +
                (0.018 + 0.02 * N2.vn(x * 5, y * 5, z * 5)) * Math.sin(t * 31 + N.fbm(x * 7, y * 7, z * 7, 2) * 3) * sm(1, 0.86, t) -
                0.05 * sm(0.84, 0.93, t) * sm(1, 0.96, t);
          } // ringed ovals
        hg[j * W + i] = h;
      }
      if (j % step === step - 1) yield;
    }
    const pw = W / T2,
      L = (R.b || []).map(b => [b[0], b[1], b[2], b[3] * 0.3]),
      nc = Math.round((R.cr == null ? 300 : R.cr) * (big >= 1 ? 1 : 0.4));
    for (let c = 0; c < nc; c++) {
      const r = 0.006 + (M ? 0.03 : 0.13) * Math.pow(rnd(), M ? 3 : 5);
      L.push([Math.asin(rnd() * 2 - 1), (rnd() - 0.5) * T2, r, Math.min(0.13, r * 1.7) * (0.7 + rnd() * 0.6) * (M ? 0.3 : 1)]);
    }
    let k = 0;
    for (const [la, ln, r, dp] of L) {
      const s0 = Math.sin(la),
        c0 = Math.cos(la),
        ext = r * 1.6,
        j0 = Math.max(0, Math.floor((0.5 - (la + ext) / Math.PI) * H)),
        j1 = Math.min(H - 1, Math.ceil((0.5 - (la - ext) / Math.PI) * H)),
        cm = Math.cos(Math.min(1.45, Math.abs(la) + ext)),
        span = Math.min(W / 2, Math.ceil((ext / cm) * pw) + 1),
        ic = Math.floor((ln / T2 + 0.5) * W),
        cs = Math.cos(ln),
        sn = Math.sin(ln);
      for (let j = j0; j <= j1; j++)
        for (let di = -span; di <= span; di++) {
          const i = (((ic + di) % W) + W) % W,
            t = Math.acos(Math.max(-1, Math.min(1, s0 * sl[j] + c0 * cl[j] * (co[i] * cs + so[i] * sn)))) / r;
          if (t < 1.6)
            hg[j * W + i] +=
              t < 1
                ? -dp * (1 - t * t) + dp * 0.3 * t * t * t * t + (r > 0.25 && t < 0.16 ? dp * 0.5 * (1 - t / 0.16) : 0)
                : dp * 0.3 * Math.exp(-(((t - 1) / 0.22) ** 2));
        }
      if (++k % 30 === 0) yield;
    }
    // sea level: Terra's is on the map, Mars gets as much water as its card says
    const sa = [];
    for (let j = 0; j < H; j += 2)
      for (let i = 0; i < W; i += 3) {
        const h = hg[j * W + i];
        sa.push([h, cl[j]]);
        if (h < lo) lo = h;
        if (h > hi) hi = h;
      }
    if (K === 'terra') sea = 0;
    else if (K === 'mars' && +P.w > 0) {
      sa.sort((a, b) => a[0] - b[0]);
      const tot = sa.reduce((s, a) => s + a[1], 0) * c01(+P.w / 100);
      let acc = 0;
      for (const a of sa) {
        acc += a[1];
        if (acc >= tot) {
          sea = a[0];
          break;
        }
      }
    }
    yield;
  }
  const S = 38 * big * (K === 'mars' ? 2.1 : K === 'terra' ? 1 : 0.9),
    deep = Math.max(1e-6, sea - lo),
    land = Math.max(1e-6, hi - Math.max(lo, sea)),
    LC = hx(R.L || P.L),
    C = { snow: hx('#eef2f4'), ice: hx('#dde8ee'), shal: hx('#2b6f99'), deepS: hx('#0c2a55'), cloud: hx('#f3f6f7'), beach: hx('#c9b78a') };
  // 2. colour
  for (let j = 0; j < H; j++) {
    const la = Math.asin(sl[j]),
      al = Math.abs(la),
      v = (j + 0.5) / H;
    for (let i = 0; i < W; i++) {
      const k = j * W + i,
        u = (i + 0.5) / W,
        x = cl[j] * co[i],
        y = cl[j] * so[i],
        z = sl[j];
      let c,
        lit = solid,
        f;
      switch (K) {
        case 'terra':
        case 'mars': {
          const h = hg[k];
          if (h < sea) {
            const d = (sea - h) / deep;
            c = mx(C.shal, C.deepS, sm(0, K === 'mars' ? 0.5 : 0.42, d));
            f = al / 1.5708 + (N3.fbm(x * 3, y * 3, z * 3, 3) - 0.5) * 0.16;
            c = mx(c, C.ice, sm(K === 'mars' ? 0.8 : 0.86, K === 'mars' ? 0.86 : 0.92, f) * 0.95);
            lit = false;
          } else {
            const e = (h - sea) / land;
            at(u, v);
            f = 1 + (N3.fbm(x * 11, y * 11, z * 11, 4) - 0.5) * 0.5;
            c = [q[0] * f, q[1] * f, q[2] * f];
            if (K === 'mars') {
              const m = N3.fbm(x * 4, y * 4, z * 4, 3);
              c = mx(c, [96, 108, 62], sm(0.16, 0.02, e) * sm(1.0, 0.75, al) * sm(0.38, 0.56, m) * 0.62);
              c = mx(c, C.snow, sm(1.33, 1.42, al + (m - 0.5) * 0.22));
            } else if (e < 0.012) c = mx(C.beach, c, 0.35 + (0.65 * e) / 0.012);
          }
          break;
        }
        case 'crust': {
          at(u, v);
          f = 1 + (N3.fbm(x * 17, y * 17, z * 17, 4) - 0.5) * 2 * R.g;
          c = [q[0] * f, q[1] * f, q[2] * f];
          if (R.ln) {
            const a = N2.rdg(x * 2.3 + z, y * 2.3, z * 2.9, 2),
              b = N3.rdg(x * 3.4 - y, y * 3.1 + z, z * 3.4 + 4, 2),
              r = Math.max(a, b);
            if (r > 0.94) c = mx(c, [138, 96, 72], sm(0.94, 0.985, r) * 0.42);
          }
          break;
        }
        case 'gas': {
          const a = N.fbm(x * 5, y * 5, z * 22, 3) - 0.5,
            b = N2.fbm(x * 9, y * 9, z * 34, 3) - 0.5;
          at(u + a * 0.012 + b * 0.004, v + b * 0.0045 * cl[j]);
          f = 1 + (N3.fbm(x * 5 + a * 2, y * 5, z * 64, 4) - 0.5) * (P.tex === 'Jupiter' ? 0.32 : 0.16) + b * 0.1;
          c = [q[0] * f, q[1] * f, q[2] * f];
          if (R.w) c = mx(c, [236, 242, 250], sm(0.64, 0.8, N2.fbm(x * 3.2 + a, y * 3.2, z * 40 + a * 3, 4)) * sm(1.15, 0.8, al) * R.w);
          break;
        }
        case 'veil': {
          const s = 1.35 * Math.pow(al, 1.25) + (N2.fbm(x * 1.6, y * 1.6, z * 1.6, 3) - 0.5) * 1.1,
            a = co[i] * Math.cos(s) - so[i] * Math.sin(s),
            b = so[i] * Math.cos(s) + co[i] * Math.sin(s),
            w = N.fbm(cl[j] * a * 1.5 + 7, cl[j] * b * 1.5, z * 5.5, 5),
            d = N3.fbm(cl[j] * a * 5, cl[j] * b * 5, z * 17, 4);
          c = mx(mx(LC, [112, 78, 38], 0.42), mx(LC, [255, 250, 232], 0.62), c01((w - 0.5) * 2.5 + 0.5));
          c = mx(c, mx(LC, [255, 248, 226], 0.5), c01((d - 0.5) * 2.6) * 0.5);
          c = mx(c, mx(LC, [120, 84, 44], 0.35), c01((0.5 - d) * 2.4) * 0.35);
          c = mx(c, [250, 240, 214], sm(1.0, 1.4, al) * 0.45);
          break;
        }
        case 'haze': {
          const b = N2.fbm(x * 2, y * 2, z * 16, 3) - 0.5,
            d = N3.fbm(x * 7, y * 7, z * 40, 3);
          c = mx([139, 205, 214], [196, 236, 238], c01(0.5 + 0.32 * Math.sin(la * 7 + b * 1.4) + b * 0.5));
          c = mx(c, [226, 247, 246], sm(-0.55, -1.2, la) * 0.7 + sm(0.9, 1.4, la) * 0.25);
          c = mx(c, [238, 250, 250], sm(0.71, 0.84, d) * sm(0.1, 0.4, la) * sm(1.1, 0.8, al) * 0.5);
          break;
        }
        case 'titan': {
          at(u, v);
          const g = (q[0] - 128) / 255,
            w = N.fbm(x * 2, y * 2, z * 7, 4) - 0.5;
          c = mx([214, 150, 58], [232, 184, 96], c01(0.5 + w * 1.6 + la * 0.12));
          c = mx(c, g > 0 ? [244, 208, 136] : [128, 78, 26], Math.abs(g) * 0.5);
          c = mx(c, [120, 104, 110], sm(1.05, 1.45, la) * 0.4);
          break;
        }
        default: {
          const e = (hg[k] - lo) / Math.max(1e-6, hi - lo),
            m = N3.fbm(x * 3, y * 3, z * 3, 4);
          let b = LC;
          if (R.two) {
            const d = cl[j] * (co[i] * 0 - so[i]) + (m - 0.5) * 0.7 - al * 0.35;
            b = mx(LC, [58, 48, 41], sm(0.0, 0.28, d));
          } // Iapetus: one half dark as coal
          if (R.cap) {
            b = mx(mx(LC, [176, 186, 170], 0.35), mx(LC, [250, 232, 226], 0.6), sm(0.05, -0.25, la + (m - 0.5) * 0.6));
            const s = N2.fbm(x * 9 + y * 4, y * 9, z * 14, 3);
            if (la < -0.3) b = mx(b, [92, 80, 76], sm(0.62, 0.74, s) * 0.6);
          } // Triton: a bright southern cap with dark streaks
          c = mx(mx(b, [0, 0, 0], 0.4), mx(b, [255, 255, 255], 0.12), sm(0.2, 0.75, e));
          f = 1 + (N3.fbm(x * 15, y * 15, z * 15, 4) - 0.5) * 2 * (R.g || 0.26);
          c = [c[0] * f, c[1] * f, c[2] * f];
          if (R.wi) {
            const r = N2.rdg(x * 3, y * 3 + 2, z * 3, 4);
            c = mx(c, [250, 250, 248], sm(0.72, 0.86, r) * sm(-0.2, 0.7, y) * 0.6 * R.wi);
          }
          if (R.br)
            for (const b of R.br) {
              const t = Math.acos(Math.min(1, Math.sin(b[0]) * z + Math.cos(b[0]) * (x * Math.cos(b[1]) + y * Math.sin(b[1])))) / b[2];
              c = mx(c, [236, 234, 230], Math.exp(-(((t - 0.8) / 0.3) ** 2)) * 0.8);
            }
          if (R.dk)
            for (const b of R.dk) {
              const t = Math.acos(Math.min(1, Math.sin(b[0]) * z + Math.cos(b[0]) * (x * Math.cos(b[1]) + y * Math.sin(b[1])))) / b[2];
              if (t < 1.2) c = mx(c, [52, 42, 38], sm(1.2, 0.6, t) * 0.7);
            }
        }
      }
      if (R.t) c = [c[0] * R.t[0], c[1] * R.t[1], c[2] * R.t[2]];
      if (lit) {
        const h = hg[k],
          gx = hg[j * W + ((i + 1) % W)] - hg[j * W + ((i - 1 + W) % W)],
          gy = (j > 0 ? hg[k - W] : h) - (j < H - 1 ? hg[k + W] : h),
          s = Math.max(0.5, Math.min(1.42, 1 + (gy * 0.8 - gx * 0.6) * S));
        c = [c[0] * s, c[1] * s, c[2] * s];
      }
      if (K === 'terra' || K === 'mars') {
        const w = N3.fbm(x * 1.5 + 5, y * 1.5, z * 1.5, 2) - 0.5,
          cv = N2.fbm(x * 2.6 + w * 2.2, y * 2.6 - w * 1.6, z * 5.2 + w, 5);
        c = mx(c, C.cloud, c01((cv - (K === 'mars' ? 0.6 : 0.545)) * 3.4) * (K === 'mars' ? 0.5 : 0.72));
      }
      const t = k * 4;
      px[t] = c[0];
      px[t + 1] = c[1];
      px[t + 2] = c[2];
      px[t + 3] = 255;
    }
    if (j % step === step - 1) yield;
  }
  out.w = W;
  out.h = H;
  out.d = px;
  out.kind = 'sol';
}
// The layouts are small pictures in the page. Each is unpacked when its world is first looked at, and only the last few are kept.
// SOLLAY(name): what the painter needs; null while it is being unpacked; undefined if this device cannot read the picture (then the world is painted like any other of its type).
const SOLG = {};
function SOLLAY(n) {
  const R = SOLW[n];
  if (!R) return undefined;
  let g = SOLG[n];
  if (!g) {
    const old = Object.keys(SOLG).filter(k => !SOLG[k].wait);
    while (old.length > 3) delete SOLG[old.shift()];
    g = SOLG[n] = { wait: 0, bad: 0, G: { paint: SOLPAINT } };
    const load = (k, f) => {
      g.wait++;
      const im = new Image();
      im.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = im.width;
          c.height = im.height;
          const x = c.getContext('2d', { willReadFrequently: true });
          x.drawImage(im, 0, 0);
          f(x.getImageData(0, 0, im.width, im.height));
        } catch (e) {
          g.bad = 1;
        }
        g.wait--;
      };
      im.onerror = () => {
        g.bad = 1;
        g.wait--;
      };
      im.src = 'data:image/webp;base64,' + SOLMAP[k];
    };
    if (R.m)
      load(n, d => {
        g.G.c = { w: d.width, h: d.height, d: d.data };
      });
    if (R.h)
      load(n + '_h', d => {
        const w = d.width,
          h = d.height,
          z = new Float32Array(w * h),
          t = new Float32Array(w * h);
        for (let i = 0; i < z.length; i++) z[i] = n === 'Terra' ? (d.data[i * 4] - 128) / 127 : Math.pow(d.data[i * 4] / 255, 1 / 0.55);
        for (let k = n === 'Mars' ? 3 : 1; k; k--) {
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++)
              t[y * w + x] = (z[y * w + (x ? x - 1 : w - 1)] + 2 * z[y * w + x] + z[y * w + (x + 1 < w ? x + 1 : 0)]) / 4;
          for (let y = 0; y < h; y++) {
            const a = (y ? y - 1 : 0) * w,
              b = y * w,
              c = (y + 1 < h ? y + 1 : y) * w;
            for (let x = 0; x < w; x++) z[b + x] = (t[a + x] + 2 * t[b + x] + t[c + x]) / 4;
          }
        } // the packing would show in the light
        g.G.h = { w, h, z };
      });
  }
  return g.wait ? null : g.bad ? undefined : g.G;
}
const SOLLO = (s, n) => {
  if (s === 'Sol') return (SOLW[n] && SOLW[n].lo) || 0;
  const q = MFND(s, n);
  return q && q.od ? (q.od === 1 ? 1.25 : 0.7) : 0;
}; // the longitude shown first: Terra's Old World, the Great Red Spot, Pluto's heart, the long side of an asteroid
/* ===== end of Sol's worlds ===== */

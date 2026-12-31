const GL = { ready: false };
function glInit(P) {
  if ((P && P.tex) || GL.img) return;
  const im = (GL.img = new Image());
  im.onload = () => {
    const c = document.createElement('canvas');
    c.width = GL.w = im.width;
    c.height = GL.h = im.height;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0);
    GL.d = x.getImageData(0, 0, GL.w, GL.h).data;
    GL.ready = true;
  };
  im.src = MELMAP;
}
/* ===== PLANET SURFACES =====
   Each world's surface is generated from its system, name and survey data (type, water, temperature, colour).
   The same world comes out the same on every device, with no image files. A small preview appears at once,
   then the full-detail surface is built in short steps so the page never freezes. */
const PSURF = (() => {
  const FW = 1536,
    FH = 768,
    LW = 256,
    LH = 128,
    KEEP = 4;
  const hsh = s => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  function noise(seed) {
    const h3 = (x, y, z) => {
      let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    // Neighbouring points mostly lie in the same cell of the noise, so the corners of the cells used last are kept: painting takes half the time.
    const CELLS = 2048,
      at = new Int32Array(CELLS * 3).fill(0x7fffffff),
      corner = new Float64Array(CELLS * 8);
    const cell = (xi, yi, zi) => {
      const n = (Math.imul(xi, 73856093) ^ Math.imul(yi, 19349663) ^ Math.imul(zi, 83492791)) & (CELLS - 1),
        k = n * 3,
        o = n * 8;
      if (at[k] === xi && at[k + 1] === yi && at[k + 2] === zi) return o;
      at[k] = xi;
      at[k + 1] = yi;
      at[k + 2] = zi;
      for (let i = 0; i < 8; i++) corner[o + i] = h3(xi + (i & 1), yi + ((i >> 1) & 1), zi + (i >> 2));
      return o;
    };
    const vn = (x, y, z) => {
      const xi = Math.floor(x),
        yi = Math.floor(y),
        zi = Math.floor(z),
        o = cell(xi, yi, zi),
        xf = x - xi,
        yf = y - yi,
        zf = z - zi,
        u = xf * xf * (3 - 2 * xf),
        v = yf * yf * (3 - 2 * yf),
        w = zf * zf * (3 - 2 * zf),
        a = corner[o],
        b = corner[o + 1],
        c = corner[o + 2],
        d = corner[o + 3],
        e = corner[o + 4],
        f = corner[o + 5],
        g = corner[o + 6],
        k = corner[o + 7],
        p = a + (b - a) * u,
        q = c + (d - c) * u,
        r = e + (f - e) * u,
        s = g + (k - g) * u,
        t = p + (q - p) * v;
      return t + (r + (s - r) * v - t) * w;
    };
    const fbm = (x, y, z, o) => {
      let s = 0,
        a = 0.5,
        t = 0;
      for (let i = 0; i < o; i++) {
        s += a * vn(x, y, z);
        t += a;
        x = x * 2.03 + 17.1;
        y = y * 2.03 + 3.7;
        z = z * 2.03 + 9.3;
        a *= 0.5;
      }
      return s / t;
    };
    const rdg = (x, y, z, o) => {
      let s = 0,
        a = 0.5,
        t = 0;
      for (let i = 0; i < o; i++) {
        const n = 1 - Math.abs(vn(x, y, z) * 2 - 1);
        s += a * n * n;
        t += a;
        x = x * 2.1 + 5.3;
        y = y * 2.1 + 11.9;
        z = z * 2.1 + 1.7;
        a *= 0.5;
      }
      return s / t;
    };
    return { vn, fbm, rdg };
  }
  const hx = s => {
      s = String(s || '#808080').replace('#', '');
      if (s.length === 3) s = s.replace(/./g, c => c + c);
      const n = parseInt(s, 16) || 0;
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    mx = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    c01 = v => (v < 0 ? 0 : v > 1 ? 1 : v),
    sm = (a, b, v) => {
      const t = c01((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
  // What kind of world this is. The atlas's own world type decides first; the survey notes only fill gaps.
  function kind(P) {
    const ty = String(P.ty || '').toLowerCase(),
      t = [P.ty, P.cond, P.at, P.tp, P.hab].join(' ').toLowerCase(),
      m = /(-?\d+)\s*°\s*c/i.exec(String(P.tp || '').replace(/[−–]/g, '-')),
      T = m ? +m[1] : null,
      at = String(P.at || '').toLowerCase(),
      br = /breathable|standard/.test(at) && !/unbreathable|not breathable/.test(at),
      w = +P.w || 0,
      dense = /dense|thick|crushing|\d{2,} atm/.test(at + ' ' + String(P.cond || '').toLowerCase());
    // by world type
    if (/greenhouse|venus/.test(ty)) return 'cloud';
    if (/ice giant|mini-neptune|neptun|uran/.test(ty)) return 'icegiant';
    if (P.gas || /gas giant|jovian|gas dwarf/.test(ty)) return 'gas';
    if (/molten|lava/.test(ty)) return 'lava';
    if (/eyeball|tidally locked/.test(ty)) return 'eyeball';
    if (/frozen|snowball|ice world|ice dwarf|icy/.test(ty)) return w > 0 ? 'ice' : 'icerock';
    if (/scorched|airless/.test(ty)) return (T != null && T > 150) || /scorch/.test(ty) ? 'hot' : 'rock';
    if (/cold desert|dust|rocky world with a thin/.test(ty)) return 'barren';
    if (/ocean/.test(ty)) return 'ocean';
    if (/jungle|tropical|rainforest|swamp/.test(ty)) return 'jungle';
    if (/arid|desert|savann?ah|dune|scorching/.test(ty)) return br || w > 0 ? 'desert' : 'barren';
    if (/cold terrestrial|tundra|taiga/.test(ty)) return br || w > 0 ? 'cold' : 'barren';
    if (/temperate|terrestrial|forest|garden|mountain/.test(ty) && br) return w >= 72 ? 'ocean' : 'temperate';
    if (/super-earth/.test(ty))
      return dense
        ? 'cloud'
        : br || (w > 8 && !(T != null && T > 150))
          ? w >= 72
            ? 'ocean'
            : 'temperate'
          : T != null && T > 150
            ? 'hot'
            : 'barren';
    if (/captured asteroid|fragment|shattered|misshapen|dark rocky/.test(ty)) return 'rock';
    if (/comet/.test(ty)) return 'icerock';
    if (/asteroid/.test(ty)) return T != null && T < -60 ? 'icerock' : /none|vacuum|trace/.test(at) ? 'rock' : 'barren';
    // no usable world type: read the survey notes
    if (/molten|lava|(^|[^o])volcan/.test(t)) return 'lava';
    if (/scorch|sun-blasted|baked|roasted/.test(t) || (T != null && T > 180)) return 'hot';
    if (
      !br &&
      /greenhouse|toxic|corrosive|caustic|sulph|acid|dense (cloud|atmos)|overcast|smog|crushing/.test(t) &&
      !(w > 8 && /^(thin|low|standard)/.test(at) && /terrestrial/.test(ty))
    )
      return 'cloud';
    if (/ice|frozen|glacia|snowball|cryo/.test(t) || (T != null && T < -60)) return w > 0 || /ocean|sea|shell/.test(t) ? 'ice' : 'icerock';
    if (/ocean|water world|archipelago|island/.test(t) || w >= 72) return 'ocean';
    if (/jungle|tropic|rainforest|swamp|humid|marsh|steam/.test(t)) return 'jungle';
    if (/temperate/.test(t) && br) return 'temperate';
    if (/desert|arid|dune|sand|dry/.test(t)) return br || w > 0 ? 'desert' : 'barren';
    if ((/tundra|cold|cool|subarctic|taiga|frigid/.test(t) && !(T != null && T > 18)) || (T != null && T < 2))
      return br || w > 0 ? 'cold' : 'barren';
    if (br || P.mark || /habitable|garden|forest/.test(t)) return 'temperate';
    if (/airless|vacuum|exosphere|crater|moonlike|bare rock/.test(t)) return 'rock';
    return w > 8 ? 'temperate' : 'barren';
  }
  const SEA = { eyeball: 0.45, temperate: 0.6, ocean: 0.86, jungle: 0.55, cold: 0.5, desert: 0.12, ice: 0.5 };
  const CLOUD = { eyeball: 0.45, temperate: 0.7, ocean: 0.8, jungle: 0.9, cold: 0.65, desert: 0.22 };
  const CRATERS = { rock: 520, hot: 380, barren: 110, icerock: 200 };
  // A drawn map (elevation-tinted: light blue water, green to yellow to brown land) used as the layout of a world.
  // Coastlines and heights come from the map; finer detail is added on top so it stays sharp up close.
  function guide(T) {
    const w = T.w,
      h = T.h,
      d = T.d,
      n = w * h,
      water = new Float32Array(n),
      elev = new Float32Array(n),
      depth = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const r = d[k * 4] / 255,
        g = d[k * 4 + 1] / 255,
        b = d[k * 4 + 2] / 255,
        mx_ = Math.max(r, g, b),
        mn = Math.min(r, g, b),
        c = mx_ - mn;
      let hu = 0;
      if (c > 1e-4) hu = mx_ === r ? ((g - b) / c + 6) % 6 : mx_ === g ? (b - r) / c + 2 : (r - g) / c + 4;
      hu *= 60;
      const wt = hu >= 240 ? 0 : sm(138, 162, hu) * (c > 0.04 ? 1 : 0.5);
      water[k] = wt;
      elev[k] = hu >= 240 ? 1 : c01((112 - hu) / 92) * 0.85 + c01((0.75 - mx_) / 0.4) * 0.15;
      depth[k] = c01((0.97 - mx_) / 0.3);
    }
    // soften the map's compression blocks before the heights are shaded
    const blur = (A, r, p) => {
      const t = new Float32Array(n);
      for (let q = 0; q < p; q++) {
        for (let y = 0; y < h; y++) {
          let s = 0;
          for (let x = -r; x <= r; x++) s += A[y * w + (((x % w) + w) % w)];
          for (let x = 0; x < w; x++) {
            t[y * w + x] = s / (2 * r + 1);
            s += A[y * w + ((x + r + 1) % w)] - A[y * w + ((((x - r) % w) + w) % w)];
          }
        }
        for (let x = 0; x < w; x++)
          for (let y = 0; y < h; y++) {
            let s = 0,
              c = 0;
            for (let k = -r; k <= r; k++) {
              const yy = y + k;
              if (yy >= 0 && yy < h) {
                s += t[yy * w + x];
                c++;
              }
            }
            A[y * w + x] = s / c;
          }
      }
    };
    blur(elev, 3, 2);
    blur(depth, 3, 2);
    blur(water, 1, 1);
    return { w, h, water, elev, depth, src: d };
  }
  function* build(P, key, W, H, out, G) {
    if (G && G.paint) {
      yield* G.paint(P, key, W, H, out, G, { noise, hsh, hx, mx, c01, sm, FW });
      return;
    } // a world with a painter of its own
    const K = G ? 'temperate' : kind(P),
      seed = hsh(key),
      N = noise(seed),
      N2 = noise(seed ^ 0x9e3779b9),
      N3 = noise(seed ^ 0x51ed270b),
      L = hx(P.L);
    let rs = seed || 1;
    const rnd = () => {
      rs ^= rs << 13;
      rs ^= rs >>> 17;
      rs ^= rs << 5;
      return (rs >>> 0) / 4294967296;
    };
    const n = W * H,
      hg = new Float32Array(n),
      px = new Uint8ClampedArray(n * 4),
      sl = new Float32Array(H),
      cl = new Float32Array(H),
      co = new Float32Array(W),
      so = new Float32Array(W);
    for (let j = 0; j < H; j++) {
      const a = (0.5 - (j + 0.5) / H) * Math.PI;
      sl[j] = Math.sin(a);
      cl[j] = Math.cos(a);
    }
    for (let i = 0; i < W; i++) {
      const a = ((i + 0.5) / W - 0.5) * Math.PI * 2;
      co[i] = Math.cos(a);
      so[i] = Math.sin(a);
    }
    const gas = K === 'gas' || K === 'icegiant' || K === 'cloud',
      terr = SEA[K] != null || K === 'barren',
      step = Math.max(1, Math.round((8 * W) / FW));
    const ox = rnd() * 50,
      oy = rnd() * 50,
      oz = rnd() * 50;
    // 1. height
    if (!gas) {
      for (let j = 0; j < H; j++) {
        for (let i = 0; i < W; i++) {
          const x = cl[j] * co[i] + ox,
            y = cl[j] * so[i] + oy,
            z = sl[j] + oz;
          let h;
          if (G) {
            const gu = ((i + 0.5) / W) * G.w - 0.5,
              gv = ((j + 0.5) / H) * G.h - 0.5,
              u0 = Math.floor(gu),
              v0 = Math.max(0, Math.min(G.h - 1, Math.floor(gv))),
              fu = gu - u0,
              fv = Math.max(0, Math.min(1, gv - v0)),
              a = ((u0 % G.w) + G.w) % G.w,
              b = (a + 1) % G.w,
              v1 = Math.min(G.h - 1, v0 + 1),
              bl = A =>
                (A[v0 * G.w + a] * (1 - fu) + A[v0 * G.w + b] * fu) * (1 - fv) + (A[v1 * G.w + a] * (1 - fu) + A[v1 * G.w + b] * fu) * fv,
              wt = bl(G.water) + (N.fbm(x * 9, y * 9, z * 9, 3) - 0.5) * 0.4;
            h =
              wt > 0.5
                ? -0.03 - bl(G.depth) * 0.5 - (wt - 0.5) * 0.1
                : 0.01 + bl(G.elev) * 0.55 + (N2.rdg(x * 7, y * 7, z * 7, 3) - 0.4) * 0.1 + (N.fbm(x * 18, y * 18, z * 18, 2) - 0.5) * 0.05;
          } else if (terr) {
            const w = N.fbm(x * 1.2, y * 1.2, z * 1.2, 2) - 0.5,
              c = N.fbm(x * 1.7 + w * 1.5, y * 1.7 + w * 1.1, z * 1.7 - w * 1.3, 5),
              r = N2.rdg(x * 3.6, y * 3.6, z * 3.6, 4);
            h = c + (r - 0.4) * 0.16 * sm(0.4, 0.6, c);
          } else h = N.fbm(x * 2, y * 2, z * 2, 5) * 0.8 + N2.rdg(x * 3.2, y * 3.2, z * 3.2, 3) * 0.2;
          hg[j * W + i] = h;
        }
        if (j % step === step - 1) yield;
      }
      // craters on airless and thin-atmosphere worlds
      const nc = Math.round((CRATERS[K] || 0) * (W === FW ? 1 : 0.35)),
        pw = W / (Math.PI * 2);
      for (let c = 0; c < nc; c++) {
        const la = Math.asin(rnd() * 2 - 1),
          lo = (rnd() - 0.5) * Math.PI * 2,
          r = 0.008 + 0.16 * Math.pow(rnd(), 5),
          dp = Math.min(0.12, r * 1.6) * (0.7 + rnd() * 0.6),
          s0 = Math.sin(la),
          c0 = Math.cos(la),
          ext = r * 1.6;
        const j0 = Math.max(0, Math.floor((0.5 - (la + ext) / Math.PI) * H)),
          j1 = Math.min(H - 1, Math.ceil((0.5 - (la - ext) / Math.PI) * H)),
          cm = Math.cos(Math.min(1.45, Math.abs(la) + ext)),
          span = Math.min(W / 2, Math.ceil((ext / cm) * pw) + 1),
          ic = Math.floor((lo / (Math.PI * 2) + 0.5) * W);
        for (let j = j0; j <= j1; j++)
          for (let di = -span; di <= span; di++) {
            const i = (((ic + di) % W) + W) % W,
              d = Math.acos(Math.max(-1, Math.min(1, s0 * sl[j] + c0 * cl[j] * (co[i] * Math.cos(lo) + so[i] * Math.sin(lo))))),
              t = d / r;
            if (t < 1.6)
              hg[j * W + i] += t < 1 ? -dp * (1 - t * t) + dp * 0.3 * t * t * t * t : dp * 0.3 * Math.exp(-(((t - 1) / 0.22) ** 2));
          }
        if (c % 40 === 39) yield;
      }
    }
    // 2. sea level and height range, weighted by area
    let sea = -1e9,
      lo = 1e9,
      hi = -1e9;
    if (!gas) {
      const sa = [];
      for (let j = 0; j < H; j += 2)
        for (let i = 0; i < W; i += 3) {
          const h = hg[j * W + i];
          sa.push([h, cl[j]]);
          if (h < lo) lo = h;
          if (h > hi) hi = h;
        }
      const wf = G ? 0 : SEA[K] != null ? c01((P.w != null && P.w !== '' ? +P.w : SEA[K] * 100) / 100) : 0;
      if (wf > 0) {
        sa.sort((a, b) => a[0] - b[0]);
        const tot = sa.reduce((s, a) => s + a[1], 0);
        let acc = 0;
        for (const a of sa) {
          acc += a[1];
          if (acc >= wf * tot) {
            sea = a[0];
            break;
          }
        }
      }
      if (G) sea = 0;
      yield;
    }
    const base = sea > -1e8 ? sea : lo,
      land = Math.max(1e-6, hi - base),
      deep = Math.max(1e-6, sea - lo),
      S = (38 * W) / FW,
      tint = K === 'temperate' || K === 'ocean' || K === 'jungle' ? 0.12 : 0.3;
    const C = {
      snow: hx('#eef2f4'),
      ice: hx('#dde8ee'),
      rock: hx('#776c5f'),
      hi: hx('#9a8f80'),
      beach: hx('#c9b78a'),
      deepS: hx('#0c2a55'),
      shal: hx('#2b6f99'),
      cloud: hx('#f3f6f7'),
      forest: hx('#2e5a2b'),
      grass: hx('#6d8a45'),
      dry: hx('#a8955f'),
      sand: hx('#c8a46a'),
      jung: hx('#1e4e22'),
      tundra: hx('#7b7a62'),
      taiga: hx('#3c5a3f'),
      basalt: hx('#2b2623'),
      lava: hx('#ff6a1a'),
      lavaHot: hx('#ffd35a')
    };
    const Ld = mx(L, [0, 0, 0], 0.45),
      Ll = mx(L, [255, 255, 255], 0.4),
      polar = G
        ? 0.97
        : K === 'eyeball'
          ? 0.62
          : K === 'cold'
            ? 0.68
            : K === 'jungle'
              ? 0.97
              : K === 'desert'
                ? 0.93
                : K === 'barren'
                  ? 0.88
                  : 0.9;
    // storms on gas giants
    const st = [];
    if (gas)
      for (let s = 0, ns = K === 'gas' ? 3 + ((rnd() * 4) | 0) : 1 + ((rnd() * 2) | 0); s < ns; s++)
        st.push({
          la: (rnd() - 0.5) * 1.6,
          lo: (rnd() - 0.5) * 6.28,
          a: 0.05 + rnd() * 0.1,
          b: 0.03 + rnd() * 0.05,
          c: rnd() < 0.5 ? Ld : Ll
        });
    const bands = K === 'gas' ? 8 + rnd() * 7 : K === 'icegiant' ? 4 + rnd() * 3 : 2.5 + rnd() * 2;
    // 3. colour
    for (let j = 0; j < H; j++) {
      const la = Math.asin(sl[j]);
      for (let i = 0; i < W; i++) {
        const k = j * W + i,
          x = cl[j] * co[i] + ox,
          y = cl[j] * so[i] + oy,
          z = sl[j] + oz;
        let c,
          lit = true;
        const lat =
          (K === 'eyeball' ? (Math.acos(Math.max(-1, Math.min(1, cl[j] * co[i]))) / (Math.PI / 2)) * 0.8 : Math.abs(sl[j])) +
          (gas ? 0 : (N3.fbm(x * 2.4 + 9, y * 2.4, z * 2.4, 4) - 0.5) * 0.42);
        if (gas) {
          const tw = N.fbm(x * 1.4, y * 1.4, z * 5, 5) - 0.5,
            v = Math.sin(la * bands + tw * (K === 'cloud' ? 5 : 3.2)),
            f = N2.fbm(x * 3, y * 3, z * 20, 3);
          c = mx(Ld, Ll, c01(0.5 + 0.5 * v));
          c = mx(c, K === 'gas' ? mx(L, [176, 96, 58], 0.35) : Ll, c01((f - 0.5) * 2.4) * 0.45);
          c = mx(c, mx(Ld, [0, 0, 0], 0.2), sm(0.75, 1, lat) * 0.5);
          for (const s of st) {
            const dl = Math.atan2(Math.sin(co[i] === 0 ? 0 : Math.atan2(so[i], co[i]) - s.lo), Math.cos(Math.atan2(so[i], co[i]) - s.lo)),
              e = Math.hypot((la - s.la) / s.b, dl / s.a);
            if (e < 1.4) c = mx(c, e < 1 ? s.c : Ll, e < 1 ? 0.8 * (1 - e * e * 0.4) : (1.4 - e) * 0.8);
          }
          lit = false;
        } else {
          const h = hg[k],
            gx = hg[j * W + ((i + 1) % W)] - hg[j * W + ((i - 1 + W) % W)],
            gy = (j > 0 ? hg[k - W] : h) - (j < H - 1 ? hg[k + W] : h),
            shade = Math.max(0.5, Math.min(1.4, 1 + (gy * 0.8 - gx * 0.6) * S));
          if (h < sea) {
            const d = (sea - h) / deep;
            c = mx(C.shal, C.deepS, sm(0, 0.35, d));
            if (K === 'ice' || (lat > polar + (K === 'cold' ? 0.12 : K === 'eyeball' ? 0 : 0.04) && K !== 'jungle'))
              c = mx(C.ice, hx('#c7d6df'), N.vn(x * 20, y * 20, z * 20) * 0.6);
            else if (K === 'cold' && lat > polar - 0.02) c = mx(c, C.ice, 0.55);
            lit = false;
          } else {
            const e = (h - base) / land,
              m = N3.fbm(x * 2.2, y * 2.2, z * 2.2, 3),
              tt = lat + e * 0.1;
            switch (K) {
              case 'temperate':
              case 'ocean':
              case 'eyeball':
                c = tt > polar ? C.snow : mx(mx(C.dry, C.grass, sm(0.35, 0.5, m)), C.forest, sm(0.5, 0.64, m));
                if (lat < 0.3 && m < 0.42) c = mx(c, C.sand, sm(0.42, 0.3, m));
                if (e < 0.02 && sea > -1e8) c = mx(C.beach, c, e / 0.02);
                c = mx(c, C.rock, sm(0.45, 0.7, e));
                if (e > 0.78 && tt < polar + 0.2) c = mx(c, C.snow, sm(0.78, 0.9, e));
                break;
              case 'jungle':
                c = mx(C.jung, C.forest, sm(0.4, 0.6, m));
                c = mx(c, hx('#3d5a2f'), sm(0.62, 0.75, m) * 0.6);
                if (e < 0.015 && sea > -1e8) c = mx(C.beach, c, e / 0.015);
                c = mx(c, C.rock, sm(0.55, 0.8, e));
                if (tt > polar) c = C.snow;
                break;
              case 'cold':
                c = tt > polar ? C.snow : mx(C.tundra, C.taiga, sm(0.45, 0.6, m));
                c = mx(c, C.rock, sm(0.4, 0.65, e));
                if (e > 0.6) c = mx(c, C.snow, sm(0.6, 0.75, e));
                break;
              case 'desert': {
                const dn = 0.5 + 0.5 * Math.sin(x * 60 + y * 35 + N.vn(x * 8, y * 8, z * 8) * 9);
                c = mx(C.sand, mx(C.sand, [150, 110, 70], 0.35), dn * 0.45);
                c = mx(c, mx(C.dry, L, 0.3), sm(0.25, 0.45, e));
                c = mx(c, hx('#8a6a4a'), sm(0.45, 0.75, e));
                if (e < 0.05 && m > 0.55) c = mx(c, hx('#ddd2b6'), 0.7);
                if (tt > polar + 0.06) c = C.snow;
                break;
              }
              case 'barren':
                c = mx(mx(L, [0, 0, 0], 0.3), mx(L, [255, 235, 215], 0.15), sm(0.15, 0.7, e));
                c = mx(c, hx('#3a302a'), sm(0.55, 0.35, m) * 0.35);
                if (tt > polar + 0.1) c = mx(c, C.snow, 0.85);
                break;
              case 'rock':
              case 'icerock': {
                const b = K === 'rock' ? mx(hx('#8c8680'), L, /^dark/i.test(P.ty) ? 0.9 : 0.35) : mx(hx('#d8d6d0'), L, 0.4);
                c = mx(mx(b, [0, 0, 0], 0.38), b, sm(0.25, 0.65, e));
                if (K === 'icerock') c = mx(c, mx(L, [90, 60, 40], 0.5), sm(0.55, 0.75, m) * 0.6);
                break;
              }
              case 'hot':
                c = mx(mx(hx('#5e4a3c'), L, 0.35), mx(hx('#b08a68'), L, 0.3), sm(0.2, 0.7, e));
                break;
              case 'lava': {
                c = mx(C.basalt, hx('#4a3f38'), sm(0.3, 0.7, e));
                const r = N2.rdg(x * 4.5, y * 4.5, z * 4.5, 3);
                if (r > 0.8) {
                  c = mx(c, mx(C.lava, C.lavaHot, sm(0.9, 0.98, r)), sm(0.8, 0.88, r));
                  lit = false;
                }
                break;
              }
              case 'ice': {
                c = mx(hx('#e8eef2'), hx('#b9cad6'), sm(0.3, 0.8, e));
                const r = N2.rdg(x * 5, y * 5, z * 5, 3);
                if (r > 0.86) c = mx(c, mx(hx('#8a5a44'), L, 0.3), sm(0.86, 0.95, r) * 0.8);
                break;
              }
              default:
                c = mx(Ld, Ll, e);
            }
            c = mx(c, L, tint * 0.5);
          }
          if (lit) {
            c = [c[0] * shade, c[1] * shade, c[2] * shade];
          }
          const ca = G ? 0.4 : CLOUD[K];
          if (ca) {
            const w = N3.fbm(x * 1.5 + 5, y * 1.5, z * 1.5, 2) - 0.5,
              cv = N2.fbm(x * 2.6 + w * 2.2, y * 2.6 - w * 1.6, z * 5.2 + w, 4);
            c = mx(c, C.cloud, c01((cv - 0.54) * 3.2) * ca);
          }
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
    out.kind = K;
  }
  // Finished surfaces kept in memory (a few at a time).
  const cache = new Map();
  let job = null;
  function get(P, key, G) {
    let e = cache.get(key);
    if (e) {
      cache.delete(key);
      cache.set(key, e);
    } else {
      e = { id: key, v: 0 };
      const g = build(P, key, LW, LH, e, G);
      while (!g.next().done);
      cache.set(key, e);
      while (cache.size > KEEP) cache.delete(cache.keys().next().value);
    }
    if (!e.v && (!job || job.key !== key)) {
      const full = {},
        g = build(P, key, FW, FH, full, G);
      job = { key, g };
      const run = () => {
        if (!job || job.key !== key) return;
        if (!RUN) {
          job.go = run; // the map was left; it goes on from here when it is opened again
          return;
        }
        const t0 = performance.now();
        while (performance.now() - t0 < 12) {
          if (job.g.next().done) {
            Object.assign(e, full, { v: 1 });
            job = null;
            if (PSURF.onready) PSURF.onready(key);
            return;
          }
        }
        setTimeout(run, 0);
      };
      setTimeout(run, 0);
    }
    return e;
  }
  function stop() {
    job = null;
  }
  function resume() {
    const go = job && job.go;
    if (!go) return;
    job.go = null;
    setTimeout(go, 0);
  }
  // a surface that is finished or being painted needs its layout no more
  const cur = k => {
    const e = cache.get(k);
    if (!e || (!e.v && !(job && job.key === k))) return null;
    cache.delete(k);
    cache.set(k, e);
    return e;
  };
  return { build, cur, get, stop, resume, kind, guide, noise, hsh, onready: null };
})();

/* Draws the globe sharp at the screen's real resolution, with smooth sampling. */
let GB = null,
  GBK = '',
  GBS = '', // what is drawn, apart from how far it has turned
  GBR = 0, // how far that was
  GBT = 0,
  GBF = 0;
function globeSrc(P) {
  if (P.stn) return null;
  const k = V.sys + '/' + P.n,
    o = PSURF.cur(k);
  if (o) return o;
  const G = SURFG(P);
  if (G === null) return null; // its layout is still being unpacked
  const e = PSURF.get(P, k, G);
  return e && e.d ? e : null;
}
PSURF.onready = key => {
  if (V.l === 'pl' && curP() && V.sys + '/' + curP().n === key) {
    GBK = '';
    drawGlobe();
  }
};
function drawGlobe() {
  const cv = $('#at-gc');
  if (!cv) return;
  const P = curP();
  if (!P) return;
  const bw = cv.clientWidth,
    bh = cv.clientHeight;
  if (!bw || !bh) return;
  const dpr = Math.min(2.5, window.devicePixelRatio || 1),
    W = Math.round(bw * dpr),
    H = Math.round(bh * dpr),
    ctx = cv.getContext('2d');
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
    GBK = '';
  }
  const T = globeSrc(P),
    Z = PZ(),
    sc = W / 800,
    R = 190 * sc * Z,
    cx = 400 * sc,
    cy = ((290 + Z * (290 - PY())) * H) / 600;
  if (!T) {
    if (GBK !== 'none') {
      ctx.clearRect(0, 0, W, H);
      GBK = 'none';
    }
    return;
  }
  {
    const L = LUMP(P, V.sys);
    if (L) {
      LUMPGL(L, T, ctx, W, H, cx, cy, R);
      return;
    }
  }
  const moving = V.spin && !RM,
    D = Math.max(64, Math.min(Math.round(2 * R), moving ? 600 : 1200)),
    still = [T.id, T.v || 0, T.w, D, W + 'x' + H, Z.toFixed(3), PY().toFixed(1)].join('|'),
    key = still + '|' + V.rot.toFixed(4);
  if (key === GBK) return;
  // On a small screen the globe turns by a third of a pixel at a time. That nobody sees, and it empties a phone's battery.
  if (moving && GBK && still === GBS && (Math.abs(V.rot - GBR) * 190 * Z * bw) / 800 < 0.6) return;
  if (moving && GBT > 12 && ++GBF & 1) return;
  GBK = key;
  GBS = still;
  GBR = V.rot;
  const t0 = performance.now(); // slow device: spin at half the frame rate
  if (!GB || GB.D !== D) {
    const c = document.createElement('canvas');
    c.width = c.height = D;
    const x = c.getContext('2d'),
      img = x.createImageData(D, D),
      r = D / 2,
      pos = [],
      lam = [],
      vv = [],
      kk = [];
    for (let j = 0; j < D; j++) {
      const dy = (r - j - 0.5) / r;
      for (let i = 0; i < D; i++) {
        const dx = (i + 0.5 - r) / r,
          r2 = dx * dx + dy * dy;
        if (r2 >= 1) continue;
        const z = Math.sqrt(1 - r2);
        pos.push((j * D + i) * 4);
        lam.push(Math.atan2(dx, z));
        vv.push(0.5 - Math.asin(dy) / Math.PI);
        kk.push(0.6 + 0.4 * z);
      }
    }
    GB = { D, c, x, img, pos: Int32Array.from(pos), lam: Float32Array.from(lam), vv: Float32Array.from(vv), kk: Float32Array.from(kk) };
  }
  const { img, pos, lam, vv, kk } = GB,
    o = img.data,
    d = T.d,
    tw = T.w,
    th = T.h,
    TAU = 6.283185307;
  // Turning only moves every point along its row of the surface. Rows and starting points stay the same, so they are worked out once.
  if (GB.tw !== tw || GB.th !== th) {
    const n = pos.length;
    Object.assign(GB, { tw, th, u0: new Float64Array(n), r0: new Int32Array(n), r1: new Int32Array(n), fv: new Float64Array(n) });
    for (let i = 0; i < n; i++) {
      const v = Math.max(0, Math.min(th - 1, vv[i] * th - 0.5)),
        v0 = v | 0;
      GB.u0[i] = (lam[i] / TAU + 0.5) * tw - 0.5;
      GB.r0[i] = v0 * tw;
      GB.r1[i] = (v0 + 1 < th ? v0 + 1 : v0) * tw;
      GB.fv[i] = v - v0;
    }
  }
  const { u0: from, r0, r1, fv: fvs } = GB,
    turn = (V.rot / TAU) * tw;
  for (let n = 0; n < pos.length; n++) {
    let u = from[n] - turn;
    u -= Math.floor(u / tw) * tw;
    const u0 = u | 0,
      fu = u - u0,
      fv = fvs[n],
      u1 = u0 + 1 === tw ? 0 : u0 + 1,
      a = (r0[n] + u0) * 4,
      b = (r0[n] + u1) * 4,
      c = (r1[n] + u0) * 4,
      e = (r1[n] + u1) * 4,
      w0 = (1 - fu) * (1 - fv),
      w1 = fu * (1 - fv),
      w2 = (1 - fu) * fv,
      w3 = fu * fv,
      k = kk[n],
      t = pos[n];
    o[t] = (d[a] * w0 + d[b] * w1 + d[c] * w2 + d[e] * w3) * k;
    o[t + 1] = (d[a + 1] * w0 + d[b + 1] * w1 + d[c + 1] * w2 + d[e + 1] * w3) * k;
    o[t + 2] = (d[a + 2] * w0 + d[b + 2] * w1 + d[c + 2] * w2 + d[e + 2] * w3) * k;
    o[t + 3] = 255;
  }
  GB.x.putImageData(img, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(GB.c, cx - R, cy - R, 2 * R, 2 * R);
  GBT = GBT * 0.8 + (performance.now() - t0) * 0.2;
}
/* ===== end of planet surfaces ===== */

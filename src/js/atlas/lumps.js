/* ===== lumps =====
   Asteroids and the smallest moons have too little gravity to be round. Sol's have their measured proportions, the others get theirs from
   their name; P.od tells which kind of asteroid a captured moon looks like: 1 long, 2 a chunk with flat sides, 3 round and full of pits. The shape is kept as a table of heights and one of slopes; every point of the picture looks for the ground along its line of sight. */
const LUMPS = new Map();
function LUMP(P, sys) {
  if (!P || P.stn || P.belt) return null;
  const R = P.tex ? SOLW[P.tex] : null,
    ty = String(P.ty || '').toLowerCase();
  if (R ? !R.sh : !(/asteroid|planetoid|fragment|shattered|misshapen/.test(ty) && !/habitable/.test(ty) && !(parseFloat(P.g) > 0.06)))
    return null;
  const key = P.tex ? 'Sol/' + P.tex : sys + '/' + P.n;
  let L = LUMPS.get(key);
  if (L) return L;
  let q = PSURF.hsh('lump ' + key) || 1;
  const rnd = () => {
      q ^= q << 13;
      q ^= q >>> 17;
      q ^= q << 5;
      return (q >>> 0) / 4294967296;
    },
    od = R ? 0 : P.od,
    sh = R
      ? R.sh
      : od === 1
        ? [0.44 + rnd() * 0.16, 0.38 + rnd() * 0.14, 0.1 + rnd() * 0.03]
        : od === 2
          ? [0.72 + rnd() * 0.17, 0.62 + rnd() * 0.18, 0.09 + rnd() * 0.03]
          : od === 3
            ? [0.82 + rnd() * 0.13, 0.7 + rnd() * 0.17, 0.075]
            : [0.62 + rnd() * 0.3, 0.5 + rnd() * 0.3, 0.08 + rnd() * 0.05],
    O = PSURF.noise(q),
    N = 128,
    m = N - 1,
    t = new Float32Array(N * N),
    nx = new Float32Array(N * N),
    ny = new Float32Array(N * N),
    nz = new Float32Array(N * N),
    cr = ((R && R.b) || []).map(b => [b[0], b[1], b[2], b[3] * 0.13]),
    k0 = sh[2] > 0.1 ? 26 : 12;
  for (let i = 0; i < k0; i++) {
    const r = 0.12 + 0.24 * rnd() * rnd();
    cr.push([Math.asin(rnd() * 2 - 1), (rnd() - 0.5) * 6.283, r, r * (sh[2] > 0.1 ? 0.24 : 0.13)]);
  }
  if (od === 2)
    for (let i = 0; i < 6; i++) {
      const r = 0.55 + 0.4 * rnd();
      cr.push([Math.asin(rnd() * 2 - 1), (rnd() - 0.5) * 6.283, r, r * (0.12 + 0.1 * rnd())]);
    }
  if (od === 3)
    for (let i = 0; i < 64; i++) {
      const r = 0.07 + 0.13 * rnd() * rnd();
      cr.push([Math.asin(rnd() * 2 - 1), (rnd() - 0.5) * 6.283, r, r * (0.26 + 0.12 * rnd())]);
    }
  const C = cr.map(c => [
    Math.cos(c[0]) * Math.cos(c[1]),
    Math.cos(c[0]) * Math.sin(c[1]),
    Math.sin(c[0]),
    c[2],
    c[3],
    Math.max(0.05, Math.cos(Math.min(1.52, 1.5 * c[2])))
  ]);
  // direction -> height. x points to longitude 0, y to 90 east, z to the north pole
  const F = (x, y, z) => {
      const f = 1 / Math.sqrt(x * x + (y * y) / (sh[0] * sh[0]) + (z * z) / (sh[1] * sh[1]));
      let h =
        f *
        (1 +
          sh[2] *
            ((O.fbm(x * 1.5 + 3, y * 1.5 + 5, z * 1.5 + 7, 2) - 0.5) * 2.2 + (O.fbm(x * 4 + 1, y * 4 + 2, z * 4 + 9, 3) - 0.5) * 0.9));
      for (const c of C) {
        const d = x * c[0] + y * c[1] + z * c[2];
        if (d < c[5]) continue;
        const a = Math.acos(Math.min(1, d)) / c[3];
        if (a < 1.5) h += f * (a < 1 ? -c[4] * (1 - a * a) + c[4] * 0.22 * a * a * a * a : c[4] * 0.22 * Math.exp(-(((a - 1) / 0.2) ** 2)));
      }
      return h;
    },
    D = (i, j) => {
      let u = (i / m) * 2 - 1,
        v = (j / m) * 2 - 1,
        w = 1 - Math.abs(u) - Math.abs(v);
      if (w < 0) {
        const a = u;
        u = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1);
        v = (1 - Math.abs(a)) * (v >= 0 ? 1 : -1);
      }
      const l = Math.hypot(u, v, w);
      return [u / l, v / l, w / l];
    };
  let top = 0;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const d = D(i, j),
        h = (t[j * N + i] = F(d[0], d[1], d[2]));
      if (h > top) top = h;
    }
  for (let i = 0; i < t.length; i++) t[i] /= top;
  L = { t, nx, ny, nz, N, key, ymax: 0, rm: new Float32Array(128) };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const d = D(i, j),
        k = j * N + i,
        h = t[k],
        e = 0.035,
        a = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      let p = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]],
        l = Math.hypot(p[0], p[1], p[2]);
      p = p.map(x => x / l);
      const o = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]],
        g = w =>
          (LUMPR(L, d[0] + w[0] * e, d[1] + w[1] * e, d[2] + w[2] * e) - LUMPR(L, d[0] - w[0] * e, d[1] - w[1] * e, d[2] - w[2] * e)) /
          (2 * e * h),
        A = g(p),
        B = g(o),
        x = d[0] - p[0] * A - o[0] * B,
        y = d[1] - p[1] * A - o[1] * B,
        z = d[2] - p[2] * A - o[2] * B,
        n = Math.hypot(x, y, z);
      nx[k] = x / n;
      ny[k] = y / n;
      nz[k] = z / n;
      L.ymax = Math.max(L.ymax, Math.abs(h * d[2]));
    }
  // how far it reaches out at each height, whichever way it is turned: nothing has to be looked for beyond that
  {
    const q = new Float32Array(128);
    for (let j = 0; j < N * 3; j++)
      for (let i = 0; i < N * 3; i++) {
        const d = D(i / 3, j / 3),
          h = LUMPR(L, d[0], d[1], d[2]),
          b = Math.max(0, Math.min(127, ((h * d[2] + 1) * 64) | 0));
        q[b] = Math.max(q[b], h * Math.hypot(d[0], d[1]));
      }
    for (let b = 0; b < 128; b++) {
      const a = Math.max(q[b], q[b - 1] || 0, q[b + 1] || 0);
      L.rm[b] = a ? a + 0.012 : 0;
    }
  }
  LUMPS.set(key, L);
  while (LUMPS.size > 40) LUMPS.delete(LUMPS.keys().next().value);
  return L;
}
// the height in a direction (any length)
function LUMPR(L, x, y, z) {
  const s = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z));
  let u = x * s,
    v = y * s;
  if (z < 0) {
    const a = u;
    u = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1);
    v = (1 - Math.abs(a)) * (v >= 0 ? 1 : -1);
  }
  const N = L.N,
    m = N - 1,
    t = L.t,
    a = (u * 0.5 + 0.5) * m,
    b = (v * 0.5 + 0.5) * m,
    i = a >= m ? m - 1 : a | 0,
    j = b >= m ? m - 1 : b | 0,
    f = a - i,
    g = b - j,
    k = j * N + i;
  return (t[k] * (1 - f) + t[k + 1] * f) * (1 - g) + (t[k + N] * (1 - f) + t[k + N + 1] * f) * g;
}
// where the line of sight at X, Y (-1 to 1, Y up) meets the ground when the body is turned by rot: its depth Z, or null. from: start here (a neighbour's depth)
let LUMPD = 0;
function LUMPZ(L, X, Y, cr, sr, from, rm) {
  if (rm === undefined) rm = L.rm[Math.max(0, Math.min(127, ((Y + 1) * 64) | 0))];
  const q = X * X + Y * Y,
    b = rm * rm - X * X;
  LUMPD = 9;
  if (b <= 0) return null;
  let Z = Math.min(from, Math.sqrt(b)),
    o = Z,
    od = 1,
    first = 1;
  for (let n = 0; n < 48; n++) {
    const p = Math.sqrt(q + Z * Z),
      d = p - LUMPR(L, Z * cr + X * sr, X * cr - Z * sr, Y);
    if (d <= 0) {
      if (first && from < 9) return LUMPZ(L, X, Y, cr, sr, 9, rm);
      let a = Z,
        ad = d;
      for (let k = 0; k < 4; k++) {
        const c = a + ((o - a) * -ad) / (od - ad),
          e = Math.sqrt(q + c * c) - LUMPR(L, c * cr + X * sr, X * cr - c * sr, Y);
        if (e <= 0) {
          a = c;
          ad = e;
        } else {
          o = c;
          od = e;
        }
      }
      return a + ((o - a) * -ad) / (od - ad || 1);
    }
    if (d < LUMPD) LUMPD = d;
    first = 0;
    o = Z;
    od = d;
    Z -= Math.max(0.004, d * 0.88);
    if (Z < -0.8) return null;
  }
  return null;
}
// what is under a point of the globe view: latitude, longitude, height. undefined: this world is round
function LUMPHIT(X, Y) {
  const L = LUMP(curP(), V.sys);
  if (!L) return undefined;
  const c = Math.cos(V.rot),
    s = Math.sin(V.rot),
    Z = LUMPZ(L, X, Y, c, s, 9);
  if (Z === null) return null;
  const r = Math.hypot(X, Y, Z);
  return { la: Math.asin(Y / r), lo: Math.atan2(X * c - Z * s, Z * c + X * s), r };
}
const LUMPQ = (la, lo) => {
  const L = LUMP(curP(), V.sys),
    c = Math.cos(la);
  return L ? LUMPR(L, c * Math.cos(lo), c * Math.sin(lo), Math.sin(la)) : 1;
};
// paints a lump into a square of D x D points: T its surface, rot its turn; the light is that of the round worlds. fast: while it moves
function LUMPIMG(L, T, rot, D, o, fast) {
  const h = D / 2,
    cr = Math.cos(rot),
    sr = Math.sin(rot),
    N = L.N,
    m = N - 1,
    d = T.d,
    w = T.w,
    H = T.h,
    NX = L.nx,
    NY = L.ny,
    NZ = L.nz,
    RM = L.rm;
  o.fill(0);
  for (let j = 0; j < D; j++) {
    const Y = (h - j - 0.5) / h,
      rm = RM[Math.min(127, ((Y + 1) * 64) | 0)];
    if (!rm) continue;
    let from = 9;
    const i0 = Math.max(0, Math.floor(h - rm * h) - 1),
      i1 = Math.min(D, Math.ceil(h + rm * h) + 1);
    for (let i = i0; i < i1; i++) {
      const X = (i + 0.5 - h) / h,
        Z = LUMPZ(L, X, Y, cr, sr, from, rm);
      let z = Z,
        al = 1;
      if (Z === null) {
        from = 9;
        al = 1 - LUMPD * h;
        if (!(al > 0)) continue;
        z = 0;
      } else from = fast ? Z + 0.12 : 9;
      const p = 1 / Math.sqrt(X * X + Y * Y + z * z),
        bx = (z * cr + X * sr) * p,
        by = (X * cr - z * sr) * p,
        bz = Y * p,
        s = 1 / ((bx < 0 ? -bx : bx) + (by < 0 ? -by : by) + (bz < 0 ? -bz : bz));
      let u = bx * s,
        v = by * s;
      if (bz < 0) {
        const a = u;
        u = (1 - (v < 0 ? -v : v)) * (u >= 0 ? 1 : -1);
        v = (1 - (a < 0 ? -a : a)) * (v >= 0 ? 1 : -1);
      }
      const a = (u * 0.5 + 0.5) * m,
        b = (v * 0.5 + 0.5) * m,
        ii = a >= m ? m - 1 : a | 0,
        jj = b >= m ? m - 1 : b | 0,
        f = a - ii,
        g = b - jj,
        k = jj * N + ii,
        A = (1 - f) * (1 - g),
        B = f * (1 - g),
        C = (1 - f) * g,
        F = f * g,
        nx = NX[k] * A + NX[k + 1] * B + NX[k + N] * C + NX[k + N + 1] * F,
        ny = NY[k] * A + NY[k + 1] * B + NY[k + N] * C + NY[k + N + 1] * F,
        nz = NZ[k] * A + NZ[k + 1] * B + NZ[k + N] * C + NZ[k + N + 1] * F,
        l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz),
        vx = (ny * cr + nx * sr) * l * 0.5 + 0.15,
        vz = (nx * cr - ny * sr) * l,
        vy = 0.15 - nz * l * 0.5,
        e = (Math.sqrt(vx * vx + vy * vy) / 0.85 - 0.3) / 0.7,
        lit = (vz > 0 ? 0.6 + 0.4 * vz : 0.6) * (1 - 0.78 * (e < 0 ? 0 : e > 1 ? 1 : e)),
        tu = (Math.atan2(by, bx) * 0.15915494 + 1.5) * w,
        tv = (0.5 - Math.asin(bz > 1 ? 1 : bz < -1 ? -1 : bz) * 0.31830989) * H,
        x = (j * D + i) * 4;
      if (fast) {
        const P = ((tv >= H ? H - 1 : tv | 0) * w + ((tu | 0) % w)) * 4;
        o[x] = d[P] * lit;
        o[x + 1] = d[P + 1] * lit;
        o[x + 2] = d[P + 2] * lit;
      } else {
        const s = tu - 0.5,
          t = tv < 0.5 ? 0 : tv > H - 0.51 ? H - 1.01 : tv - 0.5,
          u0 = Math.floor(s),
          v0 = t | 0,
          fu = s - u0,
          fv = t - v0,
          c0 = u0 % w,
          c1 = (u0 + 1) % w,
          P = (v0 * w + c0) * 4,
          Q = (v0 * w + c1) * 4,
          R = P + w * 4,
          S = Q + w * 4,
          q0 = (1 - fu) * (1 - fv) * lit,
          q1 = fu * (1 - fv) * lit,
          q2 = (1 - fu) * fv * lit,
          q3 = fu * fv * lit;
        for (let n = 0; n < 3; n++) o[x + n] = d[P + n] * q0 + d[Q + n] * q1 + d[R + n] * q2 + d[S + n] * q3;
      }
      o[x + 3] = 255 * al;
    }
  }
}
// the globe view of a lump: coarser while it turns or is dragged, sharp as soon as it rests
let LGC = null,
  LGR = '',
  LGT = 0,
  LGMS = 0;
function LUMPGL(L, T, ctx, W, H, cx, cy, R) {
  const now = performance.now(),
    st = V.rot.toFixed(4) + '|' + R.toFixed(1) + '|' + cy.toFixed(1);
  if (st !== LGR) {
    LGR = st;
    LGT = now;
  }
  const rest = now - LGT > 170,
    full = Math.min(900, Math.max(64, Math.round(2 * R))),
    D = rest || LGMS * (full / 400) ** 2 < 9 ? full : Math.min(full, LGMS > 14 ? 230 : LGMS > 7 ? 300 : 400),
    key = 'L|' + T.id + '|' + (T.v || 0) + '|' + st + '|' + D + '|' + W + 'x' + H;
  if (key === GBK) return;
  GBK = key;
  if (!LGC || LGC.D !== D) {
    const c = document.createElement('canvas');
    c.width = c.height = D;
    const x = c.getContext('2d');
    LGC = { D, c, x, img: x.createImageData(D, D) };
  }
  const t0 = performance.now();
  LUMPIMG(L, T, V.rot, D, LGC.img.data, D < full);
  const ms = (performance.now() - t0) * (400 / D) ** 2;
  LGMS = LGMS ? LGMS * 0.7 + ms * 0.3 : ms;
  LGC.x.putImageData(LGC.img, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const C = LUMPCHS(curP(), V.sys),
    Q = C
      ? C.map(c => {
          const a = c.lo + V.rot,
            k = Math.cos(c.la) * c.d;
          return { c, z: k * Math.cos(a), x: cx + R * k * Math.sin(a), y: cy - R * c.d * Math.sin(c.la), r: R * c.s };
        }).sort((a, b) => a.z - b.z)
      : [],
    put = q => {
      const n = D < full ? Math.max(20, Math.round((2 * q.r * D) / full)) : Math.max(40, Math.min(260, Math.round(4 * q.r))),
        k = document.createElement('canvas');
      k.width = k.height = n;
      const x = k.getContext('2d'),
        i = x.createImageData(n, n);
      LUMPIMG(q.c.L, T, V.rot + q.c.t, n, i.data, D < full);
      x.putImageData(i, 0, 0);
      ctx.drawImage(k, q.x - q.r, q.y - q.r, 2 * q.r, 2 * q.r);
    };
  Q.filter(q => q.z < 0).forEach(put);
  ctx.drawImage(LGC.c, cx - R, cy - R, 2 * R, 2 * R);
  Q.filter(q => q.z >= 0).forEach(put);
}
// a shattered moon: its larger pieces keep their places around the main one and turn with it
const LUMPCH = new Map();
function LUMPCHS(P, sys) {
  if (!P || P.ty !== 'Shattered moon') return null;
  let C = LUMPCH.get(P.n);
  if (!C) {
    const r = rng('chunks' + P.n),
      S = [LUMP(P, sys), LUMP({ n: P.n + ' piece', ty: 'shattered', od: 2 }, sys)];
    C = Array.from({ length: 11 }, (_, i) => ({
      L: S[i % 2],
      lo: i * 0.571 + r() * 0.35,
      la: (r() - 0.5) * 0.42,
      d: 1.22 + r() * 0.5,
      s: i % 4 ? 0.07 + r() * 0.05 : 0.15 + r() * 0.07,
      t: r() * 6
    }));
    LUMPCH.set(P.n, C);
  }
  return C;
}
// and the small ones, which circle it: [behind it, in front of it]
const LUMPB = new Map();
function LUMPBITS(P, cx, cy, R) {
  let B = LUMPB.get(P.n);
  if (!B) {
    const r = rng('bits' + P.n);
    B = Array.from({ length: 46 }, () => {
      const n = 7 + ((r() * 4) | 0),
        big = r() < 0.2;
      return {
        a: r() * 6.283,
        v: 0.05 + r() * 0.05,
        d: 1.16 + r() * r() * 0.75,
        h: (r() - 0.5) * 0.13,
        s: big ? 0.035 + r() * 0.04 : 0.008 + r() * 0.02,
        w: (r() - 0.5) * 0.9,
        p: Array.from({ length: n }, (_, i) => {
          const t = (i / n) * 6.283,
            k = 0.62 + r() * 0.42;
          return Math.round(Math.cos(t) * k * 100) / 100 + ' ' + Math.round(Math.sin(t) * k * 72) / 100;
        }).join('L')
      };
    });
    LUMPB.set(P.n, B);
  }
  const O = ['', ''];
  B.forEach(b => {
    const a = b.a + V.t * b.v * 0.35,
      q = Math.sin(a),
      x = cx + R * b.d * Math.cos(a),
      y = cy + R * b.d * (0.2 * q + b.h);
    O[q < 0 ? 0 : 1] +=
      `<path d="M${b.p}Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(((b.a + V.t * b.w) * 57.3) % 360).toFixed(1)}) scale(${(R * b.s).toFixed(2)})" fill="#a59f95"/><path d="M${b.p}Z" transform="translate(${(x + R * b.s * 0.14).toFixed(1)} ${(y + R * b.s * 0.16).toFixed(1)}) rotate(${(((b.a + V.t * b.w) * 57.3) % 360).toFixed(1)}) scale(${(R * b.s * 0.8).toFixed(2)})" fill="#625d56"/>`;
  });
  return O;
}
// the lines of latitude and longitude follow the ground, and only the near side shows
function LUMPGRID() {
  const L = LUMP(curP(), V.sys),
    c = Math.cos(V.rot),
    s = Math.sin(V.rot),
    q = Math.PI / 180;
  let o = '';
  const line = f => {
    let p = '';
    const end = () => {
      if (p.includes(' ')) o += `<polyline points="${p}" fill="none" stroke="#d9fff2" stroke-opacity=".16"/>`;
      p = '';
    };
    for (let i = 0; i <= 36; i++) {
      const [la, lo] = f(i),
        g = proj(la, lo),
        x = (g.x - 400) / PZ() / 190,
        y = (290 - (PY() + (g.y - 290) / PZ())) / 190,
        Z = LUMPZ(L, x, y, c, s, 9),
        r = LUMPQ(la, lo),
        z = r * Math.cos(la) * Math.cos(lo + V.rot);
      if (Z === null ? z > 0.05 : z > Z - 0.06) p += (p ? ' ' : '') + g.x.toFixed(1) + ',' + g.y.toFixed(1);
      else end();
    }
    end();
  };
  for (let lo = 0; lo < 360; lo += 30) line(i => [(i * 5 - 90) * q, lo * q]);
  [-60, -30, 0, 30, 60].forEach(la => line(i => [la * q, i * 10 * q]));
  return o;
}
/* ===== end of lumps ===== */

/* ===== small globes =====
   In the system view, beside its planet and in the sky of a moon, every world is shown as its own surface, painted small.
   One after the other, in short steps; until its turn has come a world is a plain disc. */
const PICS = new Map();
let PICQ = [],
  PICT = 0;
// what the surface of a world is laid out by: a map of Sol's, the drawn map of Melville III, or nothing. null = not ready yet
function SURFG(P) {
  if (P.tex) return SOLLAY(P.tex);
  if (!P.map) return undefined;
  glInit(P);
  if (!GL.ready) return null;
  if (!GL.g || GL.g.src !== GL.d) GL.g = PSURF.guide(GL);
  return GL.g;
}
function PIC(sys, P, r) {
  const S = r > 45 ? 288 : Math.max(48, Math.min(192, Math.round(r * 6))),
    k = sys + '/' + P.n,
    u = PICS.get(k + '|L') || PICS.get(k + (S > 200 ? '|L' : ''));
  if (u) return u;
  const id = k + (S > 200 ? '|L' : '');
  if (!PICQ.some(q => q.id === id)) {
    PICQ.push({ id, sys, P, S });
    if (!PICT) PICT = setTimeout(PICSTEP, 30);
  }
  return '';
}
function PICSTEP() {
  PICT = 0;
  if (!RUN) return; // the map was left; opening it again goes on
  if (V.l !== 'sys' && V.l !== 'pl') PICQ = [];
  else PICQ = PICQ.filter(q => q.sys === V.sys);
  const q = PICQ[0];
  if (!q) return;
  let wait = 0;
  if (!q.g) {
    const G = SURFG(q.P);
    if (G === null) wait = 20;
    else {
      q.o = {};
      const W = q.S > 130 ? 384 : 256;
      q.g = PSURF.build(q.P, q.sys + '/' + q.P.n, W, W / 2, q.o, G);
    }
  }
  if (q.g) {
    const t0 = performance.now();
    let d;
    while (!(d = q.g.next().done) && performance.now() - t0 < 9);
    if (d) {
      PICQ.shift();
      const u = PICBALL(q.S, q.o, SOLLO(q.sys, q.P.n), LUMP(q.P, q.sys));
      PICS.set(q.id, u);
      while (PICS.size > 200) PICS.delete(PICS.keys().next().value);
      if (V.l === 'sys' && M)
        M.querySelectorAll('image[data-pic]').forEach(e => {
          if (e.dataset.pic === q.P.n) e.setAttribute('href', u);
        });
    }
  }
  if (PICQ.length) PICT = setTimeout(PICSTEP, wait);
}
function PICBALL(S, T, lo0, L) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d'),
    im = x.createImageData(S, S),
    o = im.data,
    R = S / 2,
    d = T.d,
    w = T.w,
    h = T.h;
  if (L) {
    LUMPIMG(L, T, -(lo0 || 0.8), S, o);
    x.putImageData(im, 0, 0);
    return c.toDataURL();
  }
  for (let j = 0; j < S; j++) {
    const dy = (R - j - 0.5) / R;
    for (let i = 0; i < S; i++) {
      const dx = (i + 0.5 - R) / R,
        r2 = dx * dx + dy * dy,
        e = (1 - Math.sqrt(r2)) * R + 0.5;
      if (e <= 0) continue;
      const z = Math.sqrt(Math.max(0, 1 - r2)),
        k = (0.56 + 0.44 * z) * (1 - 0.34 * Math.max(0, Math.min(1, (dx - dy) * 0.62))),
        u = ((Math.atan2(dx, z) + lo0) / 6.2831853 + 0.5) * w - 0.5,
        v = Math.max(0, Math.min(h - 1.001, (0.5 - Math.asin(Math.max(-1, Math.min(1, dy))) / Math.PI) * h - 0.5)),
        u0 = Math.floor(u),
        v0 = v | 0,
        fu = u - u0,
        fv = v - v0,
        a = ((u0 % w) + w) % w,
        b = (a + 1) % w,
        p = (v0 * w + a) * 4,
        q = (v0 * w + b) * 4,
        s = p + w * 4,
        t = q + w * 4,
        g = (j * S + i) * 4;
      for (let n = 0; n < 3; n++)
        o[g + n] = ((d[p + n] * (1 - fu) + d[q + n] * fu) * (1 - fv) + (d[s + n] * (1 - fu) + d[t + n] * fu) * fv) * k;
      o[g + 3] = 255 * Math.min(1, e);
    }
  }
  x.putImageData(im, 0, 0);
  return c.toDataURL();
}
const MR = (P, i) => {
  const q = MB(V.sys, P)[i],
    m = q && (P.mo || []).length < 5 && LUMP(q, V.sys) ? 4 : P.mr ? 2.4 : 3;
  if (P.mr && P.mr[i]) return Math.max(m, P.mr[i] * 190);
  const g = q && /^under/i.test(q.g || '') ? 0.003 : parseFloat(q && q.g);
  return g > 0 ? Math.max(m, Math.min(11, 12 * Math.sqrt(g))) : Math.max(m, 5 - i);
}; // elsewhere a moon's size follows its gravity
const MOON = (P, m, i, x, y) => {
  const r = MR(P, i),
    q = MB(V.sys, P)[i],
    u = q ? PIC(V.sys, q, r) : '';
  return u
    ? `<image class="sat" href="${u}" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/>`
    : `<circle class="sat" cx="${x}" cy="${y}" r="${r}"/>`;
};
/* ===== end of small globes ===== */

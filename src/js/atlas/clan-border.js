/* ===== clan border ===== */
//@include src/js/vendor/delaunator.js
// Neighbouring systems come from a triangulation of the whole chart. Where a Clan-held system and an
// Inner Sphere system are neighbours, the border runs along the edge between their cells (the line
// halfway between them), so the pieces join into one continuous frontier.
const CB = (() => {
  let T = null,
    CC = null,
    NB = null,
    IN = null;
  const cache = {},
    MAXD = 60,
    CELL = 22;
  const base = f => {
    if (!f || f === 'AB' || f === 'UN' || f === 'IND' || !FAC[f]) return 0;
    return /^Clan/.test(FAC[f][0]) ? 2 : 1;
  };
  const nx = e => (e % 3 === 2 ? e - 2 : e + 1);
  function build() {
    const p = new Float64Array(SYS.length * 2);
    SYS.forEach((s, i) => {
      p[2 * i] = s.sx;
      p[2 * i + 1] = s.sy;
    });
    T = new Delaunator(p);
    const t = T.triangles,
      h = T.halfedges,
      n = t.length / 3;
    CC = new Float64Array(n * 2);
    for (let i = 0; i < n; i++) {
      const a = SYS[t[3 * i]],
        b = SYS[t[3 * i + 1]],
        c = SYS[t[3 * i + 2]],
        bx = b.sx - a.sx,
        by = b.sy - a.sy,
        cx = c.sx - a.sx,
        cy = c.sy - a.sy,
        d = 2 * (bx * cy - by * cx);
      if (Math.abs(d) < 1e-9) {
        CC[2 * i] = (a.sx + b.sx + c.sx) / 3;
        CC[2 * i + 1] = (a.sy + b.sy + c.sy) / 3;
        continue;
      }
      const b2 = bx * bx + by * by,
        c2 = cx * cx + cy * cy;
      CC[2 * i] = a.sx + (cy * b2 - by * c2) / d;
      CC[2 * i + 1] = a.sy + (bx * c2 - cx * b2) / d;
    }
    NB = SYS.map(() => []);
    IN = new Int32Array(SYS.length).fill(-1);
    for (let e = 0; e < t.length; e++) {
      const a = t[e],
        b = t[nx(e)];
      if (IN[b] === -1 || h[e] === -1) IN[b] = e;
      if (h[e] < e) {
        const A = SYS[a],
          B = SYS[b];
        if (Math.hypot(A.sx - B.sx, A.sy - B.sy) <= MAXD) {
          NB[a].push(b);
          NB[b].push(a);
        }
      }
    }
  }
  // Which side each world is on in an era: 2 Clan space, 1 Inner Sphere, 0 neither. Unclaimed worlds
  // (abandoned or unreported) next to Clan space are absorbed into it; the rest stay outside.
  /* Clan islands */ const ISR = 7,
    ISLES = z => {
      const o = new Set();
      SYS.forEach((s, i) => {
        if (s.n === 'Melville' && z[i] === 2 && !NB[i].some(j => z[j] === 2)) o.add(i);
      });
      return o;
    };
  function zone(ph) {
    const z = new Int8Array(SYS.length);
    SYS.forEach((s, i) => {
      z[i] = base(TRUEO(s, ph));
    });
    const isl = ISLES(z);
    z.isl = isl;
    for (let pass = 0; pass < 2; pass++) {
      const add = [];
      SYS.forEach((s, i) => {
        if (z[i] || base(TRUEO(s, ph))) return;
        const f = TRUEO(s, ph);
        if (f !== 'UN' && f !== 'AB' && f !== 'IND') return;
        let c = 0,
          hs = 0;
        NB[i].forEach(j => {
          if (z[j] === 2 && !isl.has(j)) c++;
          else if (z[j] === 1) hs++;
        });
        if ((c >= 2 && c >= hs) || (c >= 1 && !hs)) add.push(i);
      });
      if (!add.length) break;
      add.forEach(i => (z[i] = 2));
    }
    SYS.forEach((s, i) => {
      if (!z[i] && /^(UN|IND)$/.test(TRUEO(s, ph))) z[i] = 1;
    });
    return z;
  }
  function calc(ph) {
    if (calc.v !== CBV) {
      calc.v = CBV;
      T = null;
      for (const k in cache) delete cache[k];
    }
    if (cache[ph]) return cache[ph];
    if (!T) build();
    const t = T.triangles,
      h = T.halfedges,
      z = zone(ph),
      segs = [],
      cells = [];
    for (let e = 0; e < t.length; e++) {
      const o = h[e];
      if (o < e) continue;
      const ai = t[e],
        bi = t[nx(e)],
        sa = z[ai],
        sb = z[bi];
      if (!sa || !sb || sa === sb) continue;
      if (z.isl.has(ai) || z.isl.has(bi)) continue;
      const A = SYS[ai],
        Bs = SYS[bi],
        d = Math.hypot(Bs.sx - A.sx, Bs.sy - A.sy);
      if (d > MAXD) continue;
      const mx = (A.sx + Bs.sx) / 2,
        my = (A.sy + Bs.sy) / 2,
        L = Math.max(d * 0.9, 8),
        cl = i => {
          let x = CC[2 * i],
            y = CC[2 * i + 1];
          const r = Math.hypot(x - mx, y - my);
          if (r > L) {
            x = mx + ((x - mx) * L) / r;
            y = my + ((y - my) * L) / r;
          }
          return [x, y];
        };
      const P = cl(Math.floor(e / 3)),
        Q = cl(Math.floor(o / 3));
      segs.push([P[0], P[1], Q[0], Q[1], A, Bs]);
    }
    // Clan space filled in: each Clan-side world's cell, capped at CELL light years from the world
    SYS.forEach((s, i) => {
      if (z[i] !== 2) return;
      if (z.isl.has(i)) {
        const pts = [];
        for (let a = 0; a < 24; a++) pts.push(s.sx + ISR * Math.cos((a * Math.PI) / 12), s.sy + ISR * Math.sin((a * Math.PI) / 12));
        cells.push([s, pts]);
        for (let a = 0; a < 24; a++) segs.push([pts[2 * a], pts[2 * a + 1], pts[(2 * a + 2) % 48], pts[(2 * a + 3) % 48], s, s]);
        return;
      }
      if (IN[i] < 0) return;
      const e0 = IN[i];
      const pts = [];
      let e = e0,
        guard = 0;
      do {
        const tri = Math.floor(e / 3);
        let x = CC[2 * tri],
          y = CC[2 * tri + 1];
        const r = Math.hypot(x - s.sx, y - s.sy);
        if (r > CELL) {
          x = s.sx + ((x - s.sx) * CELL) / r;
          y = s.sy + ((y - s.sy) * CELL) / r;
        }
        pts.push(x, y);
        e = h[nx(e)];
      } while (e !== -1 && e !== e0 && ++guard < 64);
      if (e === -1) {
        const r = CELL * 0.7;
        for (let a = 0; a < 8; a++) pts.push(s.sx + r * Math.cos((a * Math.PI) / 4), s.sy + r * Math.sin((a * Math.PI) / 4));
        const c = [];
        for (let a = 0; a < 8; a++) c.push(s.sx + r * Math.cos((a * Math.PI) / 4), s.sy + r * Math.sin((a * Math.PI) / 4));
        pts.length = 0;
        pts.push(...c);
      }
      if (pts.length >= 6) cells.push([s, pts]);
    });
    return (cache[ph] = { segs, cells });
  }
  return (k, vb) => {
    if (CIVIL()) return '';
    const c = calc(V.ph);
    const x0 = vb.x - 30,
      x1 = vb.x + vb.w + 30,
      y0 = vb.y - 30,
      y1 = vb.y + vb.h + 30,
      shown = typeof on === 'function' ? on : null;
    let d = '',
      f = '';
    c.cells.forEach(([s, p]) => {
      if (shown && !shown(s)) return;
      if (s.sx < x0 || s.sx > x1 || s.sy < y0 || s.sy > y1) return;
      f += 'M' + p[0].toFixed(2) + ' ' + p[1].toFixed(2);
      for (let i = 2; i < p.length; i += 2) f += 'L' + p[i].toFixed(2) + ' ' + p[i + 1].toFixed(2);
      f += 'Z';
    });
    c.segs.forEach(q => {
      if (shown && !(shown(q[4]) && shown(q[5]))) return;
      if ((q[0] < x0 && q[2] < x0) || (q[0] > x1 && q[2] > x1) || (q[1] < y0 && q[3] < y0) || (q[1] > y1 && q[3] > y1)) return;
      d += 'M' + q[0].toFixed(2) + ' ' + q[1].toFixed(2) + 'L' + q[2].toFixed(2) + ' ' + q[3].toFixed(2);
    });
    let o = '';
    if (f)
      o +=
        '<g class="clanf" pointer-events="none" opacity=".17"><path d="' +
        f +
        '" fill="#e0303f" stroke="#e0303f" stroke-width="' +
        (0.5 * k).toFixed(3) +
        '" stroke-linejoin="round"/></g>';
    if (d)
      o +=
        '<g class="clanb" pointer-events="none"><path d="' +
        d +
        '" fill="none" stroke="#e0303f" stroke-opacity=".2" stroke-width="' +
        (1.3 * k).toFixed(3) +
        '" stroke-linecap="round"/><path d="' +
        d +
        '" fill="none" stroke="#050505" stroke-opacity=".7" stroke-width="' +
        (0.7 * k).toFixed(3) +
        '" stroke-linecap="round"/><path d="' +
        d +
        '" fill="none" stroke="#ff3347" stroke-width="' +
        (0.32 * k).toFixed(3) +
        '" stroke-linecap="round"/></g>';
    return o;
  };
})();
/* ===== end of clan border ===== */

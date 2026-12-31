/* ===== mission location links ===== */
const LOC = (() => {
  let IX = null,
    MAXN = 1;
  const CACHE = new Map();
  const nm = t =>
    String(t == null ? '' : t)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[’‘\x60]/g, "'")
      .replace(/[^a-z0-9']+/g, ' ')
      .trim();
  const strip = t => String(t || '').replace(/\s*\([^)]*\)\s*$/, '');
  const add = (m, k, v) => {
    if (!k) return;
    MAXN = Math.max(MAXN, k.split(' ').length);
    (m.get(k) || m.set(k, []).get(k)).push(v);
  };
  const build = () => {
    const sy = new Map(),
      pl = new Map(),
      pc = new Map();
    SYS.forEach(s => {
      if (HID(s)) return;
      const f = nm(s.n);
      add(sy, f, { s, full: 1 });
      const b = nm(strip(s.n));
      if (b && b !== f) add(sy, b, { s, full: 0 });
      if (s.lb) {
        const l = nm(strip(s.lb));
        if (l && l !== f && l !== b) add(sy, l, { s, full: 1 });
      }
    });
    Object.keys(PL).forEach(k => {
      if (SNM(k) !== k || !sysBy(k)) return;
      (PL[k] || []).forEach(p => {
        if (!p || p.belt || !p.n) return;
        add(pl, nm(p.n), { sys: k, pl: p.n });
        [p.cap, ...(p.lm || []), ...(p.loc || []).map(x => x && x[0])].forEach(c => {
          if (!c) return;
          const f = nm(c);
          add(pc, f, { sys: k, pl: p.n });
          const b = nm(strip(c));
          if (b && b !== f) add(pc, b, { sys: k, pl: p.n });
        });
      });
    });
    return { sy, pl, pc };
  };
  // Where the campaign is: the middle of the pinned missions, else the middle of the chart.
  const ref = () => {
    let x = 0,
      y = 0,
      n = 0;
    (S.missions || []).forEach(m => {
      const s = m && m.sys && sysBy(m.sys);
      if (s && s.sx != null) {
        x += s.sx;
        y += s.sy;
        n++;
      }
    });
    return n ? { x: x / n, y: y / n } : { x: 0, y: 0 };
  };
  const dist = (s, r) => (s && s.sx != null ? Math.hypot(s.sx - r.x, s.sy - r.y) : 1e9);
  const live = p =>
    p &&
    (p.cap ||
      /habitable/i.test(p.mark || '') ||
      (p.w > 0 && /breathable/i.test(p.at || '') && !/unbreathable|not breathable/i.test(p.at || '')));
  const mainWorld = sys => {
    const a = (PL[sys] || []).filter(live);
    return a.length === 1 ? a[0].n : null;
  };
  const find = text => {
    const t = String(text == null ? '' : text).trim();
    if (!t) return null;
    {
      const k = (SECPL() ? 'p' : 'g') + JSON.stringify((S.company && S.company.atlasShow) || '') + CBV;
      if (k !== SECK) {
        SECK = k;
        IX = null;
        CACHE.clear();
      }
    }
    if (CACHE.has(t)) return CACHE.get(t);
    if (!IX) IX = build();
    const raw = t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[’‘\x60]/g, "'")
        .split(/[^A-Za-z0-9']+/)
        .filter(Boolean),
      low = raw.map(w => w.toLowerCase());
    const hits = { pl: [], sy: [], pc: [] },
      caps = /[A-Z]/.test(t);
    for (let i = 0; i < low.length; i++)
      for (let n = Math.min(MAXN, low.length - i); n >= 1; n--) {
        // A one-word name in lower case only counts in an all-lower-case entry, and only if it is 5 letters or more, so "home" or "dawn" in a sentence is not a world.
        if (n === 1 && /^[a-z]/.test(raw[i]) && (caps || raw[i].length < 5)) continue;
        if (n === 1 && /^(?:[ivx]+|\d+)$/i.test(raw[i])) continue;
        const k = low.slice(i, i + n).join(' ');
        for (const w of ['pl', 'sy', 'pc']) {
          const c = IX[w].get(k);
          if (c) hits[w].push({ i, n, c });
        }
      }
    const r = ref(),
      near = (a, f) => a.slice().sort((x, y) => dist(sysBy(f(x)), r) - dist(sysBy(f(y)), r))[0];
    const named = new Set(hits.sy.flatMap(h => h.c.map(c => c.s.n)));
    let out = null;
    if (hits.pl.length) {
      const h = hits.pl.slice().sort((a, b) => b.n - a.n || a.i - b.i)[0];
      const inSys = h.c.filter(c => named.has(c.sys));
      const c = inSys.length ? inSys[0] : near(h.c, c => c.sys);
      out = { sys: c.sys, pl: c.pl };
    }
    if (!out) {
      const pc = hits.pc.flatMap(h => h.c).filter(c => named.has(c.sys));
      if (pc.length) out = { sys: pc[0].sys, pl: pc[0].pl };
    }
    if (!out && hits.sy.length) {
      const strong = h => h.n > 1 || h.c.some(c => c.full && /\(/.test(c.s.n)) || low[h.i].length >= 6;
      const h = hits.sy.slice().sort((a, b) => strong(b) - strong(a) || b.n - a.n || a.i - b.i)[0];
      const full = h.c.filter(c => c.full),
        c = near(full.length ? full : h.c, c => c.s.n);
      out = { sys: c.s.n, pl: mainWorld(c.s.n) };
    }
    if (!out && hits.pc.length) {
      const h = hits.pc.slice().sort((a, b) => b.n - a.n || a.i - b.i)[0];
      const c = near(h.c, c => c.sys);
      out = { sys: c.sys, pl: c.pl };
    }
    {
      const H = [];
      ['pl', 'sy', 'pc'].forEach(w => hits[w].forEach(h => h.c.forEach(c => H.push([w === 'sy' ? c.s.n : c.sys, h.i, h.n, w]))));
      let b = null;
      new Set(H.filter(h => h[3] !== 'pc').map(h => h[0])).forEach(sys =>
        (PL[sys] || []).forEach(p =>
          MB(sys, p).forEach(q => {
            const k = nm(q.n).split(' '),
              n = k.length;
            for (let i = 0; i + n <= low.length; i++) {
              if (low.slice(i, i + n).join(' ') !== k.join(' ') || (n === 1 && /^[a-z]/.test(raw[i]) && (caps || raw[i].length < 5)))
                continue;
              if (
                H.some(
                  h =>
                    h[0] === sys && h[1] < i + n && i < h[1] + h[2] && h[2] >= n && !(h[3] === 'pc' && h[2] === n && t.includes('› ' + q.n))
                )
              )
                continue;
              const full = H.some(h => h[0] === sys && h[3] === 'pl') ? 1 : 0;
              if (!b || n > b.n || (n === b.n && full > b.full)) b = { n, full, sys, pl: q.n };
            }
          })
        )
      );
      if (b) out = { sys: b.sys, pl: b.pl };
    }
    if (CACHE.size > 300) CACHE.clear();
    CACHE.set(t, out);
    return out;
  };
  return find;
})();
const GOTO = (sys, pl, date, keep) => {
  const q0 = sysBy(sys);
  if (!q0) return;
  sys = q0.n;
  const m = { sys, pl: pl && HASP(sys, pl) ? pl : null, date, lon: SOLLO(sys, pl) };
  if (!keep) V.assign = null;
  RGSHOW(q0);
  {
    const p = phaseFor(m.date);
    if (p != null) {
      V.ph = p;
      V.follow = false;
      V.held = true;
    }
  }
  V.mid = null;
  V.sys = SNM(m.sys);
  V.pl = MPL(m);
  V.sel = V.pl;
  V.l = V.pl ? 'pl' : 'sys';
  if (q0.sx != null && typeof vb !== 'undefined') {
    const w = 60;
    vb.w = w;
    vb.h = w * 0.75;
    vb.x = q0.sx - w / 2;
    vb.y = q0.sy - vb.h / 2;
  }
  V.rot = -(m.lon || 0);
  V.pz = 1;
  S.tab = 'atlas';
  save();
  render();
};
/* ===== end of mission location links ===== */

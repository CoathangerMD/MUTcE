/* ===== planet zoom ===== */
const PZ = () => (V.l === 'pl' && V.pz > 1 ? V.pz : 1),
  PY = () => (PZ() > 1 && Number.isFinite(V.py) ? V.py : 290);
const proj = (la, lo) => {
  if (V.stv && V.l === 'pl') return STNP(la, lo);
  const l = lo + V.rot,
    z = Math.cos(la) * Math.cos(l),
    Z = PZ();
  return {
    z,
    x: 400 + Z * 190 * LUMPQ(la, lo) * Math.cos(la) * Math.sin(l),
    y: 290 + Z * (290 - 190 * LUMPQ(la, lo) * Math.sin(la) - PY())
  };
};
function plZoom(f, sx, sy) {
  const Z0 = PZ(),
    Z = Math.max(1, Math.min(12, Z0 * f));
  if (Math.abs(Z - Z0) < 1e-6) return;
  if (sx == null) {
    sx = 400;
    sy = 290;
  }
  const ux = sx / 1,
    uy = PY() + (sy - 290) / Z0,
    dx = (400 + (ux - 400) / Z0 - 400) / 190,
    dy = (290 - uy) / 190,
    su = V.stv ? STX() + (sx - 400) / Z0 : 0;
  V.pz = Z;
  if (Z <= 1.001) {
    V.pz = 1;
    V.py = 290;
  } else if (V.stv) {
    V.rot = (-Math.max(-340, Math.min(340, su - (sx - 400) / Z)) / 340) * Math.PI;
    V.py = uy - (sy - 290) / Z;
  } else if (dx * dx + dy * dy < 1) {
    const g = LUMPHIT(dx, dy) || { la: Math.asin(dy), r: 1 },
      la = g.la,
      lo = g.lo != null ? g.lo : Math.asin(Math.max(-1, Math.min(1, dx / Math.cos(la)))) - V.rot,
      v = (sx - 400) / (Z * 190 * g.r * Math.cos(la));
    V.py = 290 - 190 * g.r * Math.sin(la) - (sy - 290) / Z;
    if (Math.abs(v) <= 1) V.rot = Math.asin(v) - lo;
  } else V.py = uy - (sy - 290) / Z;
  if (V.pz > 1) V.py = Math.max(100, Math.min(480, V.py));
  if (Z0 > 1 !== V.pz > 1) side();
  else {
    const b = ROOT.querySelector('[data-a="pzr"]');
    if (b) b.textContent = 'Zoom ×' + V.pz.toFixed(1) + ' · Reset';
  }
}
/* ===== end of planet zoom ===== */
const ringArc = f =>
  `<g transform="translate(400 290) rotate(-16)">${[
    [255, 5, 0.28],
    [280, 16, 0.62],
    [308, 11, 0.5],
    [326, 3, 0.35]
  ]
    .map(
      r =>
        `<path d="M ${r[0]} 0 A ${r[0]} ${r[0] * 0.157} 0 0 ${f} -${r[0]} 0" fill="none" stroke="#d8c392" stroke-opacity="${r[2]}" stroke-width="${r[1]}"/>`
    )
    .join('')}</g>`;
function plTick() {
  const P = curP(),
    Z = PZ(),
    R = 190 * Z,
    cx = 400,
    cy = 290 + Z * (290 - PY());
  {
    const cp = M.querySelector('#atcp circle');
    if (cp && !P.stn) {
      cp.setAttribute('cy', cy);
      cp.setAttribute('r', R);
    }
    const st = M.querySelector('#at-stars');
    if (st && !P.stn) st.style.display = Z > 1 ? 'none' : '';
  }
  if (P.stn) STNMV(Z);
  let o = '',
    front = '';
  drawGlobe();
  if (P.hedge) {
    const t = $('#at-hdg');
    if (t) {
      t.textContent = '⛨ HEDGEHOG WORLD · ORBITAL DEFENCE PLATFORMS AND HARDENED GROUND SITES';
      t.style.fill = '#ff9a4a';
    }
  }
  if (P.sat && !P.stn && Z === 1) o += SKYP(P);
  (P.mo || []).forEach((m, i) => {
    const a = (V.t * 0.55) / (1 + i * 0.6) + i * 2.4,
      rr = P.mf ? 1.35 + 0.65 * P.mf[i] : P.mo.length > 1 ? 1.38 + (0.42 * i) / (P.mo.length - 1) : 1.55,
      ox = R * rr,
      oy = R * 0.2 * rr,
      x = cx + ox * Math.cos(a),
      y = cy + oy * Math.sin(a),
      el = `<g data-mn="${E(m)}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${P.mo.length > 7 ? 11 : 19}" fill="transparent"/>${MOON(P, m, i, x, y)}${P.mo.length <= 7 || (P.mr && P.mr[i] > 0.008) ? `<text class="lb" x="${x > 640 ? x - MR(P, i) - 6 : x + MR(P, i) + 6}" y="${y + 4}" font-size="10"${x > 640 ? ' text-anchor="end"' : ''}>${E(m.toUpperCase())}</text>` : ''}</g>`;
    if (Math.sin(a) < 0) o += el;
    else front += el;
  });
  if (P.ty === 'Shattered moon') {
    const b = LUMPBITS(P, cx, cy, R);
    o += b[0];
    front += b[1];
  }
  if (P.minor || P.mn) {
    const r2 = rng('minor' + P.n);
    for (let i = 0; i < Math.min((P.minor || 0) + (P.mn ? P.mn.split('|').length : 0), 70); i++) {
      const a = V.t * (0.06 + r2() * 0.1) * (r2() < 0.5 ? 1 : -1) + r2() * 6.283,
        rr = 1.2 + r2() * 0.8,
        tl = 0.08 + r2() * 0.3,
        x = cx + R * rr * Math.cos(a),
        y = cy + R * rr * tl * Math.sin(a),
        el = `<circle cx="${x}" cy="${y}" r="${0.9 + r2() * 0.9}" fill="#9fb5ad" opacity=".55"/>`;
      if (Math.sin(a) < 0) o += el;
      else front += el;
    }
    o += `<text class="lb" x="${cx}" y="${cy + R * 1.28 + 30}" text-anchor="middle" font-size="9" style="fill:#7d968c">${E(MNT({ ...P, mo: [] })).toUpperCase()}</text>`;
  }
  if (P.hedge) {
    const n = 14,
      ox = R * 1.3,
      oy = R * 0.34;
    for (let i = 0; i < n; i++) {
      const a = V.t * 0.12 + (i * 6.283185) / n,
        x = cx + ox * Math.cos(a),
        y = cy + oy * Math.sin(a),
        big = i % 7 === 0,
        s = big ? 4.5 : 3;
      const el = `<g transform="translate(${x} ${y})"><line x1="0" y1="0" x2="${(cx - x) * 0.07}" y2="${(cy - y) * 0.07}" stroke="#ff9a4a" stroke-width="1.5"/><rect x="${-s}" y="${-s}" width="${2 * s}" height="${2 * s}" fill="${big ? '#ffb36b' : '#ff9a4a'}" stroke="#06120e" ${big ? 'transform="rotate(45)"' : ''}/></g>`;
      if (Math.sin(a) < 0) o += el;
      else front += el;
    }
  }
  if (P.ring && Z === 1) o += ringArc(0);
  if (LUMP(P, V.sys)) o += LUMPGRID();
  else if (!P.stn) {
    o += `<circle cx="${cx}" cy="${cy}" r="${R * 1.16}" fill="url(#atag)"/><g clip-path="url(#atcp)">`;

    for (let lo = 0; lo < 360; lo += 30) {
      let pts = '';
      for (let la = -90; la <= 90; la += 15) {
        const q = proj((la * Math.PI) / 180, (lo * Math.PI) / 180);
        if (q.z > 0) pts += `${q.x.toFixed(1)},${q.y.toFixed(1)} `;
      }
      o += `<polyline points="${pts}" fill="none" stroke="#d9fff2" stroke-opacity=".16"/>`;
    }
    [-60, -30, 0, 30, 60].forEach(la => {
      const t = (la * Math.PI) / 180;
      o += `<line x1="${cx - R * Math.cos(t)}" x2="${cx + R * Math.cos(t)}" y1="${cy - R * Math.sin(t)}" y2="${cy - R * Math.sin(t)}" stroke="#d9fff2" stroke-opacity=".16"/>`;
    });
    o += `</g><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#atsh)"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${P.L}" stroke-opacity=".6"/>`;
  }
  (V.fort || []).forEach(f => {
    const q = proj(f.la, f.lo);
    if (q.z > 0.05) {
      o += `<g transform="translate(${q.x} ${q.y})"><path d="M0 -6 L6 5 L-6 5Z" fill="none" stroke="#ff9a4a" stroke-width="2"/><circle r="1.6" fill="#ff9a4a"/></g>`;
    }
  });
  S.missions
    .filter(m => SNM(m.sys) === V.sys && MPL(m) === V.pl)
    .forEach(m => {
      const q = proj(m.lat, m.lon);
      if (q.z <= 0) return;
      const c = ST[m.status] || '#8fa59a';
      o += `<g transform="translate(${q.x} ${q.y})">${m.id === V.mid ? `<circle r="13" fill="none" stroke="#d9fff2" stroke-dasharray="3 3"/>` : ''}<path d="M0 -8 L6 0 L0 8 L-6 0Z" fill="${c}" stroke="#06120e" stroke-width="1.5"/>${SITELBL(m.title || '', q.x)}</g>`;
    });
  (P.pins || []).forEach(m => {
    const q = proj(m.la, m.lo);
    if (q.z <= 0) return;
    o += `<g transform="translate(${q.x} ${q.y})"><circle r="9" fill="none" stroke="#ff5a66" stroke-width="2"/><path d="M-5 -5L5 5M5 -5L-5 5" stroke="#ff5a66" stroke-width="2"/><text class="lb" x="12" y="4" font-size="11" style="fill:#ffb3b9;paint-order:stroke;stroke:#06120e;stroke-width:3px">${E(m.t.toUpperCase())}</text></g>`;
  });
  if (typeof INTEL_DRAW === 'function') o += INTEL_DRAW({ sys: V.sys, pl: V.pl, proj, P, gone: MKGONE });
  {
    const h = o + front + (P.ring && Z === 1 ? ringArc(1) : '');
    if (!P.stn || h !== V.dh) {
      $('#at-dyn').innerHTML = h;
      V.dh = P.stn ? h : '';
    }
  }
}
function SITELBL(t, x) {
  const w = String(t).trim().split(/\s+/),
    L = [];
  let c = '';
  w.forEach(x => {
    if (c && (c + ' ' + x).length > 22) {
      L.push(c);
      c = x;
    } else c = c ? c + ' ' + x : x;
  });
  if (c) L.push(c);
  const r = x > 560;
  return `<text class="lb" x="${r ? -10 : 10}" y="${4 - (L.length - 1) * 6}" font-size="11" text-anchor="${r ? 'end' : 'start'}" style="fill:#e6f7ef;paint-order:stroke;stroke:#06120e;stroke-width:3px">${L.map((l, i) => `<tspan x="${r ? -10 : 10}" dy="${i ? 12 : 0}">${E(l)}</tspan>`).join('')}</text>`;
}
const proj2 = m => proj(m.lat, m.lon);
function unp(e) {
  const r = M.getBoundingClientRect(),
    x = ((e.clientX - r.left) / r.width) * 800,
    y = ((e.clientY - r.top) / r.height) * 600;
  if (V.stv && V.l === 'pl') {
    const la = (((290 - PY() - (y - 290) / PZ()) / 200) * Math.PI) / 2,
      lo = ((STX() + (x - 400) / PZ()) / 340) * Math.PI;
    return Math.abs(la) > Math.PI / 2 || Math.abs(lo) > Math.PI ? null : { x, y, la, lo };
  }
  const dx = (x - 400) / PZ() / 190,
    dy = (290 - (PY() + (y - 290) / PZ())) / 190;
  if (dx * dx + dy * dy > 1) return null;
  const g = LUMPHIT(dx, dy);
  if (g !== undefined) return g && { x, y, la: g.la, lo: g.lo };
  const la = Math.asin(dy),
    lam = Math.asin(Math.max(-1, Math.min(1, dx / Math.cos(la))));
  return { x, y, la, lo: lam - V.rot };
}
function draw() {
  SECG();
  if (V.l !== 'pl') {
    $('#at-gc').style.display = 'none';
    PSURF.stop();
  }
  if (V.l === 'sec') {
    M.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    M.innerHTML = secSvg();
  } else if (V.l === 'sys') {
    SYVB();
    M.innerHTML = sysSvg();
    sysTick();
  } else {
    plSetup();
    plTick();
  }
  $('#at-hud').textContent = '';
}

function sysSvg() {
  plOf(V.sys).forEach(p => {
    if (p.stn) p.rxs = 0;
  });
  const s = sysBy(V.sys),
    sc = { G: '#ffe9a8', F: '#fff4d8', B: '#bcd4ff', K: '#ffc27a', M: '#ff9a6a' }[(s.sp || '')[0]] || '#cfe9de';
  let o = `<defs><radialGradient id="atsg"><stop offset="0" stop-color="${sc}"/><stop offset=".25" stop-color="${sc}" stop-opacity=".5"/><stop offset="1" stop-color="${sc}" stop-opacity="0"/></radialGradient></defs>`;
  const r = rng('bg' + s.n);
  for (let i = 0; i < 110; i++)
    o += `<circle cx="${r() * 800}" cy="${r() * 600}" r="${0.4 + r() * 0.9}" fill="#6fb8a0" opacity="${0.15 + r() * 0.3}"/>`;
  if (s.kd && !s.sp && !plOf(s.n).length) return CLUSVG(s, o);
  o += s.ms
    ? MSTAR(s)
    : `<circle cx="400" cy="300" r="90" fill="url(#atsg)"/><circle cx="400" cy="300" r="14" fill="${sc}"/><text class="lb" x="400" y="332" text-anchor="middle" font-size="10">${E((s.lb || s.n).toUpperCase())} PRIMARY${s.sp ? ' · ' + s.sp : ''}</text>`;
  if (!s.sp && !plOf(s.n).length)
    return o + `<text class="lb" x="400" y="520" text-anchor="middle" font-size="11">SYSTEM NOT YET SURVEYED IN THIS ATLAS</text>`;
  if (s.kd && !plOf(s.n).length) o += '<text class="lb" x="400" y="520" text-anchor="middle" font-size="11">NO PLANETS CHARTED</text>';
  const OX = s.n === 'Sol' ? null : ORBX(plOf(s.n).filter(p => !p.stn));
  plOf(s.n)
    .filter(p => !p.stn)
    .concat(plOf(s.n).filter(p => p.stn))
    .forEach((p, i) => {
      if (p.stn && !p.rxs) {
        STNPOS(plOf(s.n));
        p.rxs = 1;
      }
      const rx = p.stn
          ? p.rx
          : OX
            ? OX[i]
            : p.au
              ? Math.round(55 + (Math.log(p.au / 0.39) / Math.log(39.5 / 0.39)) * 310)
              : 70 + (pr(p) - 1) * 42,
        ry = rx * 0.55;
      p.rx = rx;
      p.ry = ry;
      i = plOf(s.n).indexOf(p);
      if (p.belt) {
        const r2 = rng('belt');
        o += `<ellipse class="orb" cx="400" cy="300" rx="${rx}" ry="${ry}" stroke-opacity=".35"/>`;
        for (let j = 0; j < 90; j++) {
          const a = r2() * 6.28,
            k2 = 1 + (r2() - 0.5) * 0.07;
          o += `<circle cx="${400 + rx * k2 * Math.cos(a)}" cy="${300 + ry * k2 * Math.sin(a)}" r="${0.8 + r2() * 1.4}" fill="#8f959a" opacity=".7"/>`;
        }
        o += `<text class="lb" x="400" y="${300 + ry + 14}" text-anchor="middle" font-size="10">${E(p.n.toUpperCase())}</text>`;
        return;
      }
      const sz = p.sz || (p.doc ? (p.w === 0 && p.L === GRY ? 9 : 11) : 6);
      p.a = rng(p.n).call() * 6.28;
      const n = mc(s.n, p.n) + MMC(s.n, p);
      o +=
        `${p.sat ? '' : p.fix ? `<line x1="400" y1="${p.fix[1] < 300 ? 272 : 342}" x2="${p.fix[0]}" y2="${p.fix[1] < 300 ? p.fix[1] + 34 : p.fix[1] - 14}" stroke="#5d7a70" stroke-dasharray="2 5" stroke-opacity=".7"/>` : `<ellipse class="orb" cx="400" cy="300" rx="${rx}" ry="${ry}"${p.stn ? ' stroke-dasharray="2 6"' : ''}/>`}<g class="pl" data-i="${i}" data-p="${E(p.n)}" style="cursor:${p.doc ? 'pointer' : 'default'}"><circle r="${sz + 10}" fill="transparent"/>${V.sel === p.n ? `<circle r="${sz + 5}" fill="none" stroke="#d9fff2"/>` : ''}` +
        (p.stn && p.sat
          ? STNSM(p, n)
          : p.stn
            ? STNG(sz, p.L) +
              (n
                ? `<circle cx="${sz + 8}" cy="${-sz - 3}" r="7" fill="#d4a62a"/><text x="${sz + 8}" y="${-sz + 0.5}" font-size="9" text-anchor="middle" fill="#06120e">${n}</text>`
                : '')
            : p.doc
              ? `${p.mof ? `<circle cx="-19" cy="9" r="15" fill="#c9a070" stroke="#06120e" stroke-width="2"/>${/gas giant/.test(p.mof) ? '<path d="M-33 5h28M-34 11h30" stroke="#a87f52" stroke-width="2.5"/>' : ''}` : ''}${p.hedge ? `<circle r="${sz + 5}" fill="none" stroke="#ff9a4a" stroke-width="2" stroke-dasharray="1 3"/>` : ''}${p.ring ? `<ellipse rx="${sz * 1.9}" ry="${sz * 0.5}" fill="none" stroke="${p.L}" stroke-opacity=".6" stroke-width="2" transform="rotate(-16)"/>` : ''}${p.mark ? `<circle r="${sz + 7}" fill="none" stroke="#d4a62a" stroke-width="1.5" stroke-dasharray="3 3"/><text class="lb" y="${-sz - 11}" text-anchor="middle" font-size="9" style="fill:#d4a62a">★ ${E(p.mark.toUpperCase())}</text>` : ''}<circle r="${LUMP(p, s.n) ? sz * 0.5 : sz}" fill="${p.L}" stroke="#06120e" stroke-width="2"/><image data-pic="${E(p.n)}" href="${PIC(s.n, p, sz)}" x="${-sz}" y="${-sz}" width="${2 * sz}" height="${2 * sz}"/>${(p.mo || []).map((_, j) => '<circle class="mn" r="' + (p.mr ? Math.max(1.5, p.mr[j] * sz) : 2.4) + '" fill="#d9fff2"/>').join('')}${n ? `<circle cx="${sz}" cy="${-sz}" r="7" fill="#d4a62a"/><text x="${sz}" y="${-sz + 3.5}" font-size="9" font-weight="700" text-anchor="middle" fill="#06120e">${n}</text>` : ''}`
              : `<circle r="${sz}" fill="none" stroke="#5d7a70" stroke-dasharray="2 2"/>`) +
        `<text class="lb"${p.stn && p.sat ? ' x="19" y="4" font-size="9" opacity=".85"' : ` y="${sz + (p.mof ? 24 : 13)}" text-anchor="middle" font-size="10"`}>${E(MAPN(p))}${p.doc ? '' : ' · no survey'}${p.stn ? (p.fix && !p.sat ? ' · ' + STNW[p.stn].toLowerCase() : '') : p.doc && !p.pos ? ' · orbit not stated' : ''}</text></g>`;
    });
  return o + RCSVG(s);
}
/* ===== system zoom ===== */
const SB = { x: 0, y: 0, w: 800, h: 600, s: null },
  SYZ = () => (V.l === 'sys' ? 800 / SB.w : 1),
  SYK = () => Math.pow(SYZ(), -0.72);
function SYVB() {
  if (SB.s !== V.sys) Object.assign(SB, { x: 0, y: 0, w: 800, h: 600, s: V.sys });
  M.setAttribute('viewBox', SB.x + ' ' + SB.y + ' ' + SB.w + ' ' + SB.h);
  const z = SYZ() > 1;
  M.classList.toggle('syz', z);
  M.style.setProperty('--sk', z ? SYK() : 1);
}
function syHud() {
  $('#at-hud').textContent = SYZ() > 1 ? 'ZOOM ×' + SYZ().toFixed(1) : '';
}
const syClamp = () => {
  SB.x = Math.max(-SB.w * 0.35, Math.min(800 - SB.w * 0.65, SB.x));
  SB.y = Math.max(-SB.h * 0.35, Math.min(600 - SB.h * 0.65, SB.y));
};
function syZoom(f, e) {
  const Z0 = SYZ(),
    Z = Math.max(1, Math.min(16, Z0 * f));
  if (Math.abs(Z - Z0) < 1e-6) return;
  let px = 0.5,
    py = 0.5;
  if (e) {
    const r = M.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width;
    py = (e.clientY - r.top) / r.height;
  }
  const wx = SB.x + px * SB.w,
    wy = SB.y + py * SB.h;
  if (Z <= 1.001) Object.assign(SB, { x: 0, y: 0, w: 800, h: 600 });
  else {
    SB.w = 800 / Z;
    SB.h = 600 / Z;
    SB.x = wx - px * SB.w;
    SB.y = wy - py * SB.h;
    syClamp();
  }
  SYVB();
  sysTick();
  syHud();
}
const syReset = () => {
  Object.assign(SB, { x: 0, y: 0, w: 800, h: 600 });
  SYVB();
  sysTick();
  syHud();
};
/* ===== end of system zoom ===== */
function sysTick() {
  if (V.l !== 'sys') return;
  const P = plOf(V.sys);
  ROOT.querySelectorAll('#at-m .pl').forEach(g => {
    const p = P[+g.dataset.i];
    if (p.stn && p.sat) {
      STNTICK(g, p, P);
      return;
    }
    if (p.fix) {
      g.setAttribute('transform', `translate(${p.fix[0]} ${p.fix[1]}) scale(${SYK()})`);
      return;
    }
    const a = p.a + (V.t * 0.5) / Math.pow(p.rx / 100, 1.5);
    g.setAttribute('transform', `translate(${400 + p.rx * Math.cos(a)} ${300 + p.ry * Math.sin(a)}) scale(${SYK()})`);
    if (p.doc)
      g.querySelectorAll('.mn').forEach((m, j) => {
        const b = V.t * (1.6 - j * 0.5) + j * 2,
          r = p.mor ? p.mor[j] : (p.sz || 11) + 11 + j * 8;
        m.setAttribute('cx', r * Math.cos(b));
        m.setAttribute('cy', r * 0.6 * Math.sin(b));
      });
  });
}

function plSetup() {
  const P = curP();
  V.stv = P.stn ? 1 : 0;
  V.dh = '';
  const q = rng(V.sys + P.n),
    nw = P.gas || P.map || P.stn ? 0 : Math.round((P.w / 100) * 26),
    nl = P.gas || P.map || P.stn ? 0 : Math.max(6, 22 - nw);
  $('#at-gc').style.display = 'block';
  if (P.map) glInit(P);
  V.bd = Array.from({ length: 10 }, () => ({ o: 0.12 + q() * 0.3, d: q() < 0.5 }));
  V.fort = P.hedge ? Array.from({ length: 9 }, () => ({ la: (q() - 0.5) * 2.2, lo: q() * 6.28 })) : [];
  V.pt = [
    ...Array.from({ length: nw }, () => ({ la: (q() - 0.5) * 2.6, lo: q() * 6.28, s: 0.12 + q() * 0.26, w: 1, o: 0.55 + q() * 0.35 })),
    ...Array.from({ length: nl }, () => ({
      la: (q() - 0.5) * 2.6,
      lo: q() * 6.28,
      s: 0.1 + q() * 0.24,
      w: 0,
      d: q() < 0.6,
      o: 0.15 + q() * 0.25
    }))
  ];
  let o = `<defs><radialGradient id="atag"><stop offset=".86" stop-color="${P.L}" stop-opacity="0"/><stop offset=".92" stop-color="${P.L}" stop-opacity="${/^None/.test(P.at || '') && !P.stn ? 0.07 : 0.45}"/><stop offset="1" stop-color="${P.L}" stop-opacity="0"/></radialGradient><radialGradient id="atsh" cx=".35" cy=".35" r=".85"><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".78"/></radialGradient><clipPath id="atcp"><circle cx="400" cy="290" r="190"/></clipPath></defs>`;
  o += '<g id="at-stars">';
  const r = rng('bg' + P.n);
  for (let i = 0; i < 130; i++) {
    const sx = r() * 800,
      sy = r() * 600,
      sr = 0.4 + r() * 0.9,
      so = 0.15 + r() * 0.3;
    if (P.stn || Math.hypot(sx - 400, sy - 290) > 196 || (L => L && Math.abs(sy - 290) > 190 * L.ymax + 5)(LUMP(P, V.sys)))
      o += `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#6fb8a0" opacity="${so}"/>`;
  }
  o += '</g>';
  if (P.stn) o += STNSET(P);
  M.setAttribute('viewBox', '0 0 800 600');
  M.innerHTML =
    o +
    `<g id="at-dyn"></g>${P.hedge ? '<text id="at-hdg" class="lb" x="12" y="22" font-size="11"></text>' : ''}<text class="lb" x="790" y="590" text-anchor="end" font-size="9">${P.earth ? 'TERRA · SURFACE AS CHARTED' : 'ROM ' + (P.stn ? 'STATION' : 'SURFACE') + ' SURVEY'}${P.xt ? ' · TYPE EXTRAPOLATED' : ''}</text>`;
}

/* ===== stations, clusters and moons ===== */
const STNW = {
  zenith: 'Zenith jump point',
  nadir: 'Nadir jump point',
  orbit: 'In orbit around the star',
  belt: 'In the asteroid belt',
  pl: 'In orbit',
  jump: 'At a jump point'
};
const STNG = (z, c) =>
  `<g stroke="#06120e" stroke-width="1"><rect x="${-z * 1.7}" y="${-z * 0.22}" width="${z * 3.4}" height="${z * 0.44}" fill="#7f929c"/><rect x="${-z * 2.1}" y="${-z * 0.7}" width="${z * 0.7}" height="${z * 1.4}" fill="#5f8fb0"/><rect x="${z * 1.4}" y="${-z * 0.7}" width="${z * 0.7}" height="${z * 1.4}" fill="#5f8fb0"/><circle r="${z * 0.72}" fill="${c}"/><circle r="${z * 0.3}" fill="#ffd98a"/></g>`;
// where a station sits in the system view: above or below the star at a jump point, otherwise on an outer ring
function STNPOS(P) {
  P.forEach(p => {
    if (!p.stn) return;
    const same = P.filter(q => q.stn === p.stn),
      dx = (same.indexOf(p) - (same.length - 1) / 2) * 190;
    p.fix = p.stn === 'zenith' ? [400 + dx, 52] : p.stn === 'nadir' ? [400 + dx, 520] : p.stn === 'jump' ? [610, 64] : null;
    if (p.stn === 'belt') {
      const b = P.find(q => q.belt && q.rx);
      if (b) {
        p.rx = b.rx;
        p.ry = b.ry;
        return;
      }
    }
    if (!p.fix) {
      p.rx = Math.min(385, Math.max(150, ...P.filter(q => !q.stn).map(q => q.rx || 0)) + 22);
      p.ry = p.rx * 0.55;
    }
  });
}
// a cluster or nebula has no single star, so the system view shows the whole field
function CLUSVG(s, o) {
  const r = rng('clu' + s.n),
    neb = s.kd === 'Nebula',
    C = ['#cfe0ff', '#e6eeff', '#fff4d8', '#ffe9a8', '#ffc27a', '#ff9a6a'],
    big = /thousand/.test(s.kn || '')
      ? 170
      : /hundred/.test(s.kn || '')
        ? 130
        : /^Seven /.test(s.kn || '')
          ? 7
          : /forty/.test(s.kn || '')
            ? 40
            : 70;
  o +=
    '<defs>' +
    ['#7fb8d8', '#b08ad0', '#d88a8a']
      .map(
        (c, i) =>
          `<radialGradient id="atcl${i}"><stop offset="0" stop-color="${c}" stop-opacity="${neb ? 0.42 : 0.16}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
      )
      .join('') +
    '</defs>';
  for (let i = 0; i < (neb ? 14 : 4); i++) {
    const a = r() * 6.283,
      d = r() * (neb ? 170 : 70);
    o += `<ellipse cx="${400 + d * 1.3 * Math.cos(a)}" cy="${290 + d * Math.sin(a)}" rx="${110 + r() * 110}" ry="${70 + r() * 80}" fill="url(#atcl${i % 3})"/>`;
  }
  if (!neb)
    for (let i = 0; i < big; i++) {
      const a = r() * 6.283,
        d = Math.pow(r(), big < 10 ? 0.5 : 0.8) * 210,
        z = big < 10 ? 6 : 1.2 + Math.pow(r(), 4) * 5,
        c = C[Math.floor(Math.pow(r(), /young|blue/.test(s.kn || '') ? 2.2 : 1) * C.length)],
        x = 400 + d * 1.25 * Math.cos(a),
        y = 290 + d * Math.sin(a);
      o +=
        (z > 3.2 ? `<circle cx="${x}" cy="${y}" r="${z * 3}" fill="${c}" opacity=".14"/>` : '') +
        `<circle cx="${x}" cy="${y}" r="${z}" fill="${c}"/>`;
    }
  return (
    o +
    `<text class="lb" x="400" y="556" text-anchor="middle" font-size="12">${E((s.lb || s.n).toUpperCase())} · ${E(s.kd.toUpperCase())}</text>`
  );
}
// ---- named moons: places of their own, opened from their planet. A moon object looks like a planet's and has sat = its planet's name.
// Sol's moons: [gravity, temperature, type, note, atmosphere]
const SOLM = /*@data src/data/sol-stations.json*/;
function MGEN(sys, p, n) {
  const q = { n, pos: 0, au: null, doc: true, mo: [], w: 0, sz: 7, L: '#a39f98', at: 'None (vacuum)', sat: p.n };
  if (sys === 'Sol') {
    const d = SOLM[n] || [
      'Under 0.01',
      { Jupiter: 'About −160°C', Saturn: 'About −195°C', Uranus: 'About −210°C', Neptune: 'About −222°C', Pluto: 'About −230°C' }[p.n] ||
        'About −60°C',
      p.n === 'Jupiter' ? 'Small rocky moon' : 'Small icy moon'
    ];
    q.g = d[0];
    q.tp = d[1];
    q.ty = d[2];
    if (d[3]) q.note = d[3];
    if (d[4]) q.at = d[4];
    if (SOLW[n]) {
      q.map = 1;
      q.tex = n;
      q.L = SOLW[n].L || '#b9b5ad';
    }
    return q;
  }
  const r = rng('moon|' + sys + '|' + n),
    m = /(-?\d+)\s*°\s*c/i.exec(String(p.tp || '').replace(/[−–]/g, '-')),
    t = Math.round((m ? +m[1] - 38 : -60) + r() * 20 - 10);
  q.g = (0.03 + r() * 0.14).toFixed(2);
  q.tp = 'About ' + String(t).replace('-', '−') + '°C at the equator';
  q.ty = t < -95 ? 'Icy moon' : r() < 0.5 ? 'Cratered moon' : 'Airless rocky moon';
  return q;
}
function MB(sys, p) {
  if (!p || p.belt || p.stn || p.sat || !p.mo || !p.mo.length) return [];
  if (!p.mbd) {
    const h = p.mb || [];
    p.mb = p.mo.map(n => h.find(q => q.n === n) || MGEN(sys, p, n));
    p.mbd = 1;
  }
  return p.mb;
}
function MFND(sys, n) {
  if (!n) return undefined;
  for (const p of PL[sys] || []) {
    const q = MB(sys, p).find(q => q.n === n);
    if (q) return q;
  }
  return undefined;
}
const HASP = (sys, n) => (PL[sys] || []).some(p => p.n === n) || !!MFND(sys, n);
const MMC = (sys, p) => MB(sys, p).reduce((a, q) => a + mc(sys, q.n), 0);
const MARKN = sys => (PL[sys] || []).reduce((a, p) => a + (p.mark ? 1 : 0) + MB(sys, p).filter(q => q.mark).length, 0);
const PLW = () => {
  const p = curP();
  return p && p.sat && !p.lost ? p.sat + ' › ' + p.n : V.pl;
}; // where a new site is: a moon is written after its planet
function MOONLIST(sys, p) {
  const L = MB(sys, p);
  return L.length
    ? `<div class="sh">${L.length > 1 ? 'Moons' : 'Moon'}</div>` +
        L.map(q => {
          const n = mc(sys, q.n);
          return `<div class="prow" data-enterp="${E(q.n)}"><b>${E(q.n)}</b>${q.mark ? `<span class="mst active">★ ${/^Inh/.test(q.mark) ? 'inhabited' : 'habitable'}</span>` : ''}<small>${E([q.ty, q.g + ' g', q.lost ? 'which planet it circles is not stated' : '', n + ' site(s)'].filter(Boolean).join(' · '))}</small></div>`;
        }).join('')
    : '';
}
// from a moon, its planet hangs in the sky and is the way back
function SKYP(P) {
  const p = plOf(V.sys).find(q => q.n === P.sat);
  if (!p || P.lost) return '';
  const x = 704,
    y = 104,
    r = p.gas ? 66 : 50;
  return `<g data-mn="${E(p.n)}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r}" fill="${p.L}"/>${(u => (u ? `<image href="${u}" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/>` : ''))(PIC(V.sys, p, r)) || (p.gas ? [-0.45, -0.1, 0.3].map(k => `<path d="M${x - r * Math.sqrt(1 - k * k)} ${y + r * k}h${2 * r * Math.sqrt(1 - k * k)}" stroke="#000" stroke-opacity=".16" stroke-width="${r * 0.13}"/>`).join('') : '')}${p.ring ? `<ellipse cx="${x}" cy="${y}" rx="${r * 1.45}" ry="${r * 0.26}" fill="none" stroke="${p.L}" stroke-opacity=".7" stroke-width="4" transform="rotate(-16 ${x} ${y})"/>` : ''}<circle cx="${x}" cy="${y}" r="${r}" fill="url(#atsh)"/><text class="lb" x="${x}" y="${y + r + 17}" text-anchor="middle" font-size="10">${E(p.n.toUpperCase())}</text></g>`;
}
function STNHULL(R, cx, cy) {
  let o = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#33424a"/>`;
  const r = rng('hull');
  for (let i = 0; i < 70; i++) {
    const la = (Math.floor(r() * 11) - 5) * 0.24,
      lo = Math.floor(r() * 24) * 0.2618,
      q = proj(la, lo),
      lit = r() < 0.45;
    if (q.z < 0.08) continue;
    o += `<rect x="${q.x - R * 0.028 * q.z}" y="${q.y - R * 0.016}" width="${R * 0.056 * q.z}" height="${R * 0.032}" fill="${lit ? '#ffd98a' : '#5c6d76'}" opacity="${lit ? 0.9 : 0.7}"/>`;
  }
  [-0.36, 0.36].forEach(t => {
    o += `<rect x="${cx - R}" y="${cy - R * t - R * 0.03}" width="${2 * R}" height="${R * 0.06}" fill="#4c5b63" opacity=".8"/>`;
  });
  return o;
}
/* ===== end of stations, clusters and moons ===== */
/* ===== stations by year ===== */
// the year on the map: the first four figures in the name of the date chosen
function ATY() {
  try {
    const p = typeof PHV === 'function' ? PHV() : PHASES[V.ph],
      m = /\d{4}/.exec((p && p.t) || '');
    return m ? +m[0] : 3050;
  } catch (e) {
    return 3050;
  }
}
function STNON(p) {
  if (!p.yr) return true;
  const y = ATY();
  return p.yr.some(r => y >= r[0] && y < r[1]);
}
function ATYR(L) {
  if (!L) return undefined;
  const y = ATY();
  let v;
  L.forEach(r => {
    if (r[0] <= y) v = r[1];
  });
  return v;
}
// what the invasion did to a world stays off its card until the map on show, or an earlier one, has that world in Clan hands
const INVN = {
  Romulus: ['JF', /The Clan invasion left[^]*?as a warning\.\s*/],
  Constance: ['GB', /In April 3050 the defenders[^]*?Clan invaders\.\s*/],
  Idlewind: ['CSJ', /\s*In the Clan invasion, Smoke[^]*?street by street\./]
};
function FELL(n, c) {
  if (typeof V49 === 'function' && V49()) return false;
  const s = sysBy(n);
  if (!s || !s.o) return false;
  for (let i = 0; i <= V.ph; i++) if (TRUEO(s, i) === c) return true;
  return false;
}
/*dp-note*/ let HWP = null;
const HWW = p => {
  if (!HWP) {
    HWP = new Set();
    HWR.forEach(a =>
      (PL[(sysBy(a[0]) || {}).n] || []).forEach(q => {
        HWP.add(q);
        (q.mb || []).forEach(m => HWP.add(m));
      })
    );
  }
  return HWP.has(p);
};
const DPCL = {},
  DPCR = /\bClans?\b/;
DPS.concat(SMS).forEach(a =>
  ((MMPL[a[0]] || {}).p || []).forEach(q =>
    q.forEach(o => {
      if (o && o.n && DPCR.test(o.note || (o.nts ? JSON.stringify(o.nts) : ''))) DPCL[o.n] = a[0];
    })
  )
);
function DPKNOWN(n) {
  const s = sysBy(DPCL[n]);
  if (!s || !s.o) return true;
  for (let i = 0; i <= V.ph; i++) if (/^Clan /.test((FAC[TRUEO(s, i)] || [''])[0])) return true;
  return false;
} // what a far world has to do with the Clans is not known before the invasion
/*dp-end*/ const PNOTE = p => {
  let t = (p.nts ? ATYR(p.nts) : p.note) || '';
  const L = INVN[p.n];
  if (t && L && !FELL(p.n, L[0])) t = t.replace(L[1], '').trim();
  if (DPCR.test(t) && !HWW(p) && (ATY() < 3049 || (DPCL[p.n] && !DPKNOWN(p.n))))
    t = t
      .split(/(?<=[.!?]) /)
      .filter(x => !DPCR.test(x))
      .join(' ');
  return (p.stn && !STNON(p) ? 'Not standing in ' + ATY() + '. ' : '') + t;
};
const STNAT = p =>
  p.sat ? (/^Asteroid s/.test(p.ty) ? 'shares the orbit of ' : 'in orbit of ') + p.sat.replace(/ \(.*/, '') : STNW[p.stn].toLowerCase();
const RCN = { Z: 'Zenith', N: 'Nadir' };
// moons in words, and the short name a planet carries on the system map
const MNT = p => {
  const n = ((p.mo && p.mo.length) || 0) + (p.mn ? p.mn.split('|').length : 0);
  return n
    ? n + (p.minor ? ', plus ' + p.minor + ' minor and irregular moons' : p.mo && p.mo.length ? '' : n > 1 ? ' moons' : ' moon')
    : p.minor
      ? p.minor + ' minor and irregular moons'
      : '';
};
const MAPN = p => (p.cw || !/ \([^)]* [IVX]+\)$/.test(p.n) ? p.n : p.n.replace(/ \(.*/, ''));
// recharge stations: letters by year. Z zenith, N nadir, L a named place, X present but the jump point was not recorded
function RCS(s) {
  if (!s.sh) return s.st || '';
  const c = ATYR(s.sh);
  if (c == null) return '';
  if (!c) return 'None';
  const n = s.sn || {};
  return [...c]
    .map(k => (k === 'L' ? 'At the ' + n.L : k === 'X' ? 'Yes, jump point not recorded' : RCN[k] + (n[k] ? ' (' + n[k] + ')' : '')))
    .join(', ');
}
function RCSVG(s) {
  if (!s.sh || !s.sp) return '';
  const P = plOf(s.n),
    n = s.sn || {};
  return [...(ATYR(s.sh) || '')]
    .map(k => {
      const w = { Z: 'zenith', N: 'nadir' }[k];
      if (!w || P.some(p => p.stn === w && (p.n === n[k] || /recharge/i.test(p.ty)))) return '';
      const x = P.some(p => p.stn === w) ? 606 : 400,
        y = k === 'Z' ? 52 : 520;
      return `<line x1="400" y1="${y < 300 ? 272 : 342}" x2="${x}" y2="${y < 300 ? y + 31 : y - 11}" stroke="#5d7a70" stroke-dasharray="2 5" stroke-opacity=".55"/><g transform="translate(${x} ${y})" class="rcs">${STNG(5, '#8fa8a0')}<text class="lb" y="17" text-anchor="middle" font-size="9" opacity=".85">${E(n[k] ? n[k] + ' · ' : '')}${RCN[k]} recharge station</text></g>`;
    })
    .join('');
}
const STNSM = (p, n) =>
  '<circle r="13" fill="transparent"/>' +
  STNG(4.6, p.L) +
  (n
    ? `<circle cx="0" cy="-12" r="6.5" fill="#d4a62a"/><text x="0" y="-8.8" font-size="8.5" text-anchor="middle" fill="#06120e">${n}</text>`
    : '');
// a station that circles a planet moves with it; one at a moon is drawn beside the moon's planet
function STNTICK(g, p, P) {
  const q = P.find(q => q.n === p.sat) || P.find(q => (q.mo || []).includes(p.sat));
  if (!q) return;
  const a = q.a + (V.t * 0.5) / Math.pow(q.rx / 100, 1.5),
    L = P.filter(o => o.stn && (o.sat === p.sat || (q.mo || []).includes(o.sat) || o.sat === q.n)),
    k = L.indexOf(p),
    x = 400 + q.rx * Math.cos(a),
    y = 300 + q.ry * Math.sin(a),
    d = (q.sz || 11) + (q.mark ? 22 : 17),
    l = x > 600,
    h = -d * 0.35 - (k - (L.length - 1) / 2) * -15 + (L.length > 1 ? 4 : 0);
  g.setAttribute('transform', `translate(${x + (l ? -d : d) * SYK()} ${y + h * SYK()}) scale(${SYK()})`);
  const t = g.querySelector('text.lb');
  if (t && t.getAttribute('text-anchor') !== (l ? 'end' : 'start')) {
    t.setAttribute('text-anchor', l ? 'end' : 'start');
    t.setAttribute('x', l ? -13 : 13);
  }
}
function STNLIST(sys, p) {
  if (p.stn) return '';
  const L = plOf(sys).filter(q => q.stn && q.sat === p.n);
  return L.length
    ? `<div class="sh">In orbit</div>` +
        L.map(
          q =>
            `<div class="prow" data-enterp="${E(q.n)}"><b>${E(q.n)}</b><small>${E([q.ty, mc(sys, q.n) + ' site(s)'].join(' · '))}</small></div>`
        ).join('')
    : '';
}
/* ===== end of stations by year ===== */

/* ===== nebulae ===== */
// [name, N nebula or C dust cloud, region, X, Y, box in light-years, note, outline]. Outlines and facts: Sarna.net (CC BY-NC-SA)
const NEB = /*@data src/data/nebulae.json*/.map(([n, k, rg, x, y, b, t, d]) => ({ n, k, rg, x, y, b, t, d })),
  NEBK = { N: 'Nebula', C: 'Dust cloud' },
  NEBC = { N: '#9a86e0', C: '#a08f6a' };
/*dp-neb*/ {
  const O = [
    'Perseus-Cepherus Cloud Complex',
    'Gum Nebula',
    'Orion Rift',
    'Aquila Rift',
    'Orion A',
    'Eagle Cloud Complex',
    'Vul Rift',
    'Lambda Orionis',
    'Vela Sheet',
    'Orion B',
    'Chameleon Nebula',
    'California Nebula',
    'Lupus Cloud',
    'Aldrin Nebula',
    "Barnard's Loop",
    'Caliban Nebula',
    'Vela Nebula',
    'Cygnus Loop',
    'Coalsack Nebula',
    'Helix Nebula',
    'Armstrong Nebula',
    'Flying Bat Nebula',
    'Orion Nebula',
    'Dark Nebula',
    "Flannagan's Nebulea"
  ];
  /*@data src/data/deep-periphery-nebulae.json*/.forEach(([n, k, rg, x, y, b, t, d]) => NEB.push({ n, k, rg, x, y, b, t, d }));
  NEB.sort((a, b) => O.indexOf(a.n) - O.indexOf(b.n));
}
/*dp-end*/ let NEBO = null;
const NEBOFF = () => NEBO || (NEBO = [SYS[0].sx - SYS[0].x, SYS[0].sy + SYS[0].y]),
  NEBON = b => !V.rg || !!V.rg[b.rg],
  NEBGET = n => NEB.find(b => b.n === n);
function NEBPT(b) {
  if (b.p) return b.p;
  const a = b.d.match(/-?\d+\.?\d*/g).map(Number),
    P = [[a[0], a[1]]];
  for (let i = 2; i + 5 < a.length; i += 6) P.push([a[i + 4], a[i + 5]]);
  return (b.p = P);
}
function NEBIN(b, x, y) {
  if (x < b.b[0] || x > b.b[1] || y < b.b[2] || y > b.b[3]) return false;
  const P = NEBPT(b);
  let r = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, c] = P[i],
      [e, g] = P[j];
    if (c > -y !== g > -y && x < ((e - a) * (-y - c)) / (g - c) + a) r = !r;
  }
  return r;
}
const NEBOF = s => NEB.filter(b => NEBIN(b, s.x, s.y));
function NEBSVG(k) {
  const [ox, oy] = NEBOFF(),
    L = NEB.filter(b => NEBON(b) && b.b[1] + ox > vb.x && b.b[0] + ox < vb.x + vb.w && -b.b[2] + oy > vb.y && -b.b[3] + oy < vb.y + vb.h);
  if (!L.length) return '';
  let o =
      '<defs>' +
      ['N', 'C']
        .map(
          c =>
            `<radialGradient id="atnb${c}"><stop offset="0" stop-color="${NEBC[c]}" stop-opacity=".34"/><stop offset=".6" stop-color="${NEBC[c]}" stop-opacity=".17"/><stop offset="1" stop-color="${NEBC[c]}" stop-opacity=".07"/></radialGradient>`
        )
        .join('') +
      '</defs><g class="nebs" transform="translate(' +
      ox +
      ' ' +
      oy +
      ')">',
    t = '';
  L.forEach(b => {
    const c = NEBC[b.k],
      on = V.neb === b.n && !V.sel,
      w = b.b[1] - b.b[0],
      cx = (b.b[0] + b.b[1]) / 2,
      cy = -(b.b[2] + b.b[3]) / 2;
    o += `<path data-nb="${E(b.n)}" d="${b.d}" fill="url(#atnb${b.k})" stroke="${c}" stroke-opacity="${on ? 0.95 : 0.42}" stroke-width="${(on ? 0.32 : 0.16) * k}" ${b.k === 'C' ? `stroke-dasharray="${1.1 * k} ${0.7 * k}"` : ''}/>`;
    o += `<path d="${b.d}" transform="translate(${cx} ${cy}) scale(.62) translate(${-cx} ${-cy})" fill="${c}" fill-opacity=".07" pointer-events="none"/>`;
    if (!on && (w < vb.w * 0.045 || SYS.some(s => s.n === b.n && (s.lb || s.n) === b.n && vb.w <= 150))) return;
    let x = cx,
      y = w < 130 ? -b.b[2] + 2.3 * k : cy;
    const X0 = vb.x - ox,
      Y0 = vb.y - oy;
    if (w >= 130 && (x < X0 || x > X0 + vb.w || y < Y0 || y > Y0 + vb.h)) {
      x = (Math.max(b.b[0], X0) + Math.min(b.b[1], X0 + vb.w)) / 2;
      y = (Math.max(-b.b[3], Y0) + Math.min(-b.b[2], Y0 + vb.h)) / 2;
      if (!NEBIN(b, x, -y)) return;
    }
    t += `<text class="lb nb" data-nb="${E(b.n)}" x="${x}" y="${y}" font-size="${1.75 * k}" text-anchor="middle" fill="${c}" style="fill:${c};cursor:pointer;pointer-events:auto;paint-order:stroke;stroke:#06120e;stroke-width:${0.5 * k}px;stroke-linejoin:round" letter-spacing="${0.22 * k}">${E(b.n.toUpperCase())}</text>`;
  });
  return o + t + '</g>';
}
function NEBCARD(n) {
  const b = NEBGET(n);
  if (!b) return '';
  const L = SYS.filter(s => (NEBIN(b, s.x, s.y) && s.n !== b.n) || (s.n === b.n && (s.lb || s.n) !== b.n)).filter(
      s => (!V.rg || V.rg[s.rg || 'is']) && !HID(s)
    ),
    r = x => {
      const v = Math.round(x);
      return v >= 100 ? Math.round(v / 10) * 10 : v;
    };
  return (
    `<div class="sh">${NEBK[b.k]}</div><h2>${E(b.n)}</h2><div class="k"><span>Distance to Terra</span><b>${Math.hypot(b.x - 0, b.y - 0).toFixed(1)} ly</b></div><div class="k"><span>Centre X : Y</span><b>${b.x} : ${b.y}</b></div><div class="k"><span>Size</span><b>About ${r(b.b[1] - b.b[0])} by ${r(b.b[3] - b.b[2])} ly</b></div><p class="hint">${E(b.t)}</p>` +
    (L.length
      ? `<div class="sh">Charted inside · ${L.length}</div>` +
        L.sort((p, q) => (p.lb || p.n).localeCompare(q.lb || q.n))
          .slice(0, 40)
          .map(
            s =>
              `<div class="prow" data-nq="${E(s.n)}"><b>${E(s.lb || s.n)}</b><small>${E((FAC[own(s)] || ['Unreported'])[0])}</small></div>`
          )
          .join('') +
        (L.length > 40 ? `<p class="hint">And ${L.length - 40} more.</p>` : '')
      : '<p class="hint">No charted systems inside.</p>')
  );
}
const NEBFIND = q =>
  NEB.filter(b => (NEBON(b) || SYS.some(s => s.rg === b.rg)) && qn(b.n).includes(q))
    .slice(0, 3)
    .map(b => ({ n: '\u200b' + b.n, o: PHASES.map(() => '~' + b.k) }));
['N', 'C'].forEach(k => Object.defineProperty(FAC, '~' + k, { value: [NEBK[k], NEBC[k]], enumerable: false }));
function NEBGO(n) {
  if (!n || n[0] !== '\u200b') return false;
  const b = NEBGET(n.slice(1));
  if (!b) return true;
  const inp = $('#at-q'),
    box = $('#at-qr');
  if (inp) inp.value = '';
  if (box) box.hidden = true;
  V.hf = null;
  if (!NEBON(b)) {
    V.rg[b.rg] = 1;
    Object.assign(vb, fitBox());
    Object.assign(VB0, vb);
    chrome();
  }
  V.sel = null;
  V.neb = b.n;
  const [ox, oy] = NEBOFF(),
    w = Math.max(60, (b.b[1] - b.b[0]) * 1.5, (b.b[3] - b.b[2]) * 2);
  vb.w = w;
  vb.h = w * 0.75;
  vb.x = (b.b[0] + b.b[1]) / 2 + ox - w / 2;
  vb.y = -(b.b[2] + b.b[3]) / 2 + oy - vb.h / 2;
  if (V.l === 'sec') draw();
  else go('sec', true);
  side();
  M.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  return true;
}
// search and system cards know the clouds too
qFind = (f => q => {
  const L = f(q),
    w = qn(q.trim());
  return w
    ? NEBFIND(w)
        .concat(
          L,
          SYS.filter(s => s.cl && w.length > 3 && qn(s.cl).includes(w) && !L.includes(s))
        )
        .slice(0, 8)
    : L;
})(qFind);
qGo = (f => n => {
  if (!NEBGO(n)) f(n);
})(qGo);
sysInfo = (
  f => s =>
    f(s).replace(
      '<div class="k"><span>X : Y</span>',
      m =>
        NEBOF(s)
          .map(b => `<div class="k"><span>Inside</span><b>${E(b.n)}</b></div>`)
          .join('') + m
    )
)(sysInfo);
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#atlas-root [data-nq]');
  if (t) qGo(t.dataset.nq);
});
/* ===== end of nebulae ===== */

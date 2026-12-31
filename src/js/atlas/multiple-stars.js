/* ===== multiple stars ===== */
const MSD = /*@data src/data/multiple-stars.json*/;
SYS.forEach(s => {
  const m = MSD[s.n];
  if (m) s.ms = { k: m[0], s: m[1], note: m[2] };
});
const MSC = c => {
  c = String(c || '');
  if (/white dwarf/.test(c)) return '#eef3ff';
  if (/blue-white/.test(c)) return '#cfe0ff';
  if (/red giant/.test(c)) return '#ff7a4a';
  if (/red/.test(c)) return '#ff8a5a';
  return { O: '#a9c4ff', B: '#bcd4ff', A: '#e6eeff', F: '#fff4d8', G: '#ffe9a8', K: '#ffc27a', M: '#ff9a6a' }[c[0]] || '#cfe9de';
};
const MSR = c => {
  c = String(c || '');
  if (/white dwarf/.test(c)) return 5;
  if (/red giant|III|II$|I[ab]?$/.test(c)) return 17;
  if (/red/.test(c)) return 8;
  return { O: 17, B: 16, A: 15, F: 14, G: 13, K: 11, M: 9 }[c[0]] || 10;
};
function MSTAR(s) {
  const m = s.ms,
    C = m.s.filter(x => !x[2]),
    F = m.s.filter(x => x[2]);
  let o =
    '<defs>' +
    m.s
      .map((x, i) => {
        const c = MSC(x[0]);
        return `<radialGradient id="atms${i}"><stop offset="0" stop-color="${c}"/><stop offset=".25" stop-color="${c}" stop-opacity=".5"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
      })
      .join('') +
    '</defs>';
  const gap = C.length > 1 ? Math.max(...C.map(x => MSR(x[0]))) + 6 : 0;
  C.forEach((x, j) => {
    const i = m.s.indexOf(x),
      cx = 400 + (C.length > 1 ? (j - (C.length - 1) / 2) * gap * 2 : 0),
      r = MSR(x[0]);
    o += `<circle cx="${cx}" cy="300" r="${r * 5.5}" fill="url(#atms${i})"/><circle cx="${cx}" cy="300" r="${r}" fill="${MSC(x[0])}"/>`;
  });
  o += `<text class="lb" x="400" y="${300 + Math.max(...C.map(x => MSR(x[0]))) + 18}" text-anchor="middle" font-size="10">${E((s.lb || s.n).toUpperCase())} ${C.length > 1 ? '· ' + E(m.k.toUpperCase()) : 'PRIMARY'} · ${E(C.map(x => x[0]).join(' + '))}</text>`;
  const fx = [
    [704, 86],
    [704, 166],
    [704, 246],
    [96, 86]
  ];
  F.forEach((x, j) => {
    const i = m.s.indexOf(x),
      [px, py] = fx[j] || [704, 86 + 80 * j],
      r = Math.min(9, MSR(x[0])),
      d = /^\d/.test(x[2]) ? x[2] + ' AU' : x[2] === 'near' ? 'nearby' : 'distant';
    o += `<line x1="400" y1="300" x2="${px}" y2="${py}" stroke="#5d7a70" stroke-dasharray="2 5" stroke-opacity=".6"/><circle cx="${px}" cy="${py}" r="${r * 4}" fill="url(#atms${i})"/><circle cx="${px}" cy="${py}" r="${r}" fill="${MSC(x[0])}"/><text class="lb" x="${px}" y="${py + r + 13}" text-anchor="middle" font-size="10">${E(x[1].toUpperCase())} · ${E(x[0])}</text><text class="lb" x="${px}" y="${py + r + 25}" text-anchor="middle" font-size="9" style="opacity:.75">${E(d)}</text>`;
  });
  return o;
}
const MSINFO = s =>
  `<div class="k"><span>Stars</span><b>${E(s.ms.k)}: ${E(s.ms.s.map(x => x[0] + (x[1] ? ' (' + x[1] + ')' : '')).join(', '))}</b></div><p class="hint">${E(s.ms.note)}</p>`;
/* ===== end of multiple stars ===== */

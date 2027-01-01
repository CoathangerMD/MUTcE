// Explosion markers are a circle, and nothing else unless they are given a name.
// Usage: node apply-blast.js <page.html | intel.js> [--undo]
// The circle grows with the radius typed in. From 26 px on screen up it is the true footprint on the globe; below that
// it is drawn bigger than life (px = 26 * (true/26)^0.25), because 5 km on a world is a fifth of a pixel.
const fs = require('fs'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8');
const P = [];
P.push([`  // ---------- Star Atlas hooks (called from inside the atlas) ----------
  window.INTEL_DRAW = function (a) {`, `  // ---------- Star Atlas hooks (called from inside the atlas) ----------
  /* ===== explosion circles ===== */
  const PLAIN = m => m.kind === 'blast' ? (m.name === KINDS.blast[0] ? '' : m.name || '') : m.name || KINDS[m.kind || 'base'][0]; // what is written beside it
  const BTRUE = 26, BKM = P => 6371 * Math.max(0.2, parseFloat(P && P.g) || 1);
  const BGL = a => { const n = a.proj(Math.PI / 2, 0), s = a.proj(-Math.PI / 2, 0); return { x: n.x, y: (n.y + s.y) / 2, R: Math.abs(s.y - n.y) / 2 }; };
  // the circle's size on screen, and its half-angle on the globe
  function BSIZE(a, m, G) {
    const km = +m.radius || 0, t = G.R * Math.sin(Math.min(Math.PI / 2, km / BKM(a.P)));
    if (!km) return { px: 9, ang: Math.asin(Math.min(1, 9 / G.R)) };
    if (t >= BTRUE) return { px: t, ang: Math.min(Math.PI, km / BKM(a.P)) };
    const px = BTRUE * Math.pow(t / BTRUE, 0.25); return { px, ang: Math.asin(Math.min(1, px / G.R)) };
  }
  function BRING(a, la, lo, ang) { const o = []; for (let i = 0; i <= 120; i++) { const b = i / 120 * 2 * Math.PI, l2 = Math.asin(Math.max(-1, Math.min(1, Math.sin(la) * Math.cos(ang) + Math.cos(la) * Math.sin(ang) * Math.cos(b)))), o2 = lo + Math.atan2(Math.sin(b) * Math.sin(ang) * Math.cos(la), Math.cos(ang) - Math.sin(la) * Math.sin(l2)); o.push(a.proj(l2, o2)); } return o; }
  // [the area, its edge]: what goes behind the globe follows the globe's rim
  function BPATH(a, m, G, z) {
    if (a.P && a.P.stn) { const q = a.proj(m.lat, m.lon), d = \`M\${(q.x - z.px).toFixed(1)} \${q.y.toFixed(1)}a\${z.px} \${z.px} 0 1 0 \${2 * z.px} 0a\${z.px} \${z.px} 0 1 0 \${-2 * z.px} 0Z\`; return [d, d]; }
    const far = z.ang > Math.PI / 2, pts = far ? BRING(a, -m.lat, m.lon + Math.PI, Math.PI - z.ang) : BRING(a, m.lat, m.lon, z.ang);
    const n = q => q.x.toFixed(1) + ' ' + q.y.toFixed(1), N = pts.length - 1, seen = pts.filter(q => q.z > 0).length; let e = '', cap = '';
    if (seen > N) e = cap = 'M' + pts.map(n).join('L') + 'Z';
    else if (seen) { // from the first point in sight to the last, then along the rim on the side the circle is on
      let i = 0; while (!(pts[i % N].z > 0 && pts[(i + N - 1) % N].z <= 0)) i++;
      const run = []; while (pts[i % N].z > 0 && run.length < N) run.push(pts[i++ % N]);
      const c = a.proj(far ? -m.lat : m.lat, m.lon + (far ? Math.PI : 0)), th = q => Math.atan2(q.y - G.y, q.x - G.x), tc = th(c), nd = q => { const d = th(q) - tc; return d - 2 * Math.PI * Math.round(d / 2 / Math.PI); }, a1 = nd(run[run.length - 1]), a0 = nd(run[0]);
      e = 'M' + run.map(n).join('L'); cap = e;
      for (let k = 0; k <= 32; k++) { const t = tc + a1 + (a0 - a1) * k / 32; cap += 'L' + n({ x: G.x + G.R * Math.cos(t), y: G.y + G.R * Math.sin(t) }); }
      cap += 'Z';
    }
    return [far ? \`M\${G.x - G.R} \${G.y}a\${G.R} \${G.R} 0 1 0 \${2 * G.R} 0a\${G.R} \${G.R} 0 1 0 \${-2 * G.R} 0Z\` + cap : cap, e];
  }
  function BDRAW(a, m, G) {
    const z = BSIZE(a, m, G), p = BPATH(a, m, G, z), gone = a.gone(m.dd), q = a.proj(m.lat, m.lon), t = PLAIN(m), c = gone ? '#ff7a1a' : '#ffb27a'; if (!p[0]) return '';
    let o = \`<g class="imk ibl" data-bl="\${esc(m.id)}"><path d="\${p[0]}" fill="#ff7a1a" fill-opacity="\${gone ? 0.3 : 0.1}" fill-rule="evenodd"/>\`;
    if (p[1]) o += (m.id === SELM ? \`<path d="\${p[1]}" fill="none" stroke="#d9fff2" stroke-opacity=".6" stroke-width="5"/>\` : '') + \`<path d="\${p[1]}" fill="none" stroke="#06120e" stroke-opacity=".55" stroke-width="3.4"/><path d="\${p[1]}" fill="none" stroke="\${c}" stroke-width="1.8"\${gone ? '' : ' stroke-dasharray="4 3"'}/>\`;
    if (t && q.z > 0) { const mid = z.px > 60, r = q.x > 560, l = t + (m.radius ? ' \\u00b7 ' + m.radius + ' km' : ''); o += \`<text class="lb" x="\${(mid ? q.x : q.x + (r ? -1 : 1) * (z.px + 5)).toFixed(1)}" y="\${(q.y + 4).toFixed(1)}" font-size="11" text-anchor="\${mid ? 'middle' : r ? 'end' : 'start'}" style="fill:#ffe9d6;paint-order:stroke;stroke:#06120e;stroke-width:3px">\${esc(l)}</text>\`; }
    return o + '</g>';
  }
  /* ===== end of explosion circles ===== */
  window.INTEL_DRAW = function (a) {`]);
P.push([`    const gm = GM(), Rkm = 6371 * Math.max(0.2, parseFloat(a.P && a.P.g) || 1);
    let o = '';
    ms.forEach(m => {
      const k = KINDS[m.kind] || KINDS.base, gone = a.gone(m.dd), blast = m.kind === 'blast';
      if (blast && m.radius > 0) { // the true footprint on the sphere
        const ang = m.radius / Rkm, la = m.lat, lo = m.lon, pts = [];
        for (let i = 0; i <= 72; i++) { const b = i / 72 * 2 * Math.PI, l2 = Math.asin(Math.sin(la) * Math.cos(ang) + Math.cos(la) * Math.sin(ang) * Math.cos(b)), o2 = lo + Math.atan2(Math.sin(b) * Math.sin(ang) * Math.cos(la), Math.cos(ang) - Math.sin(la) * Math.sin(l2)); pts.push(a.proj(l2, o2)); }
        const all = pts.every(q => q.z > 0); let d = '', pen = false;
        pts.forEach(q => { if (q.z > 0) { d += (pen ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1); pen = true; } else pen = false; });
        if (d) o += \`<path d="\${d}\${all ? 'Z' : ''}" fill="\${gone && all ? 'rgba(255,122,26,.28)' : 'none'}" stroke="\${gone ? '#ff7a1a' : '#c9a27a'}" stroke-width="1.6" \${gone ? '' : 'stroke-dasharray="4 3"'}/>\`;
      }
      const q = a.proj(m.lat, m.lon); if (q.z <= 0) return;
      const c = blast ? (gone ? '#ff7a1a' : '#c9a27a') : (gone ? '#6a726f' : k[1]);
`, `    const gm = GM(), G = BGL(a);
    let o = ms.filter(m => m.kind === 'blast').sort((x, y) => (y.radius || 0) - (x.radius || 0)).map(m => BDRAW(a, m, G)).join(''); // the biggest at the back
    ms.forEach(m => {
      if (m.kind === 'blast') return;
      const k = KINDS[m.kind] || KINDS.base, gone = a.gone(m.dd);
      const q = a.proj(m.lat, m.lon); if (q.z <= 0) return;
      const c = gone ? '#6a726f' : k[1];
`]);
P.push([`      else if (m.kind === 'enemy') ic = \`<path d="M0 -8L8 0L0 8L-8 0Z" fill="none" stroke="\${c}" stroke-width="2.2"/><circle r="2.6" fill="\${c}"/>\`;
      else ic = \`<path d="M0 -9L2.4 -3L8.5 -4L4 0.5L8 6L1.5 3.5L0 9.5L-1.5 3.5L-8 6L-4 0.5L-8.5 -4L-2.4 -3Z" fill="\${c}" stroke="#06120e" stroke-width="1"/>\`;
      if (gone && !blast) ic +=`, `      else ic = \`<path d="M0 -8L8 0L0 8L-8 0Z" fill="none" stroke="\${c}" stroke-width="2.2"/><circle r="2.6" fill="\${c}"/>\`;
      if (gone) ic +=`]);
P.push([`(gone && !blast ? ' \\u00b7 DESTROYED' : '') + (blast && m.radius ? ' \\u00b7 ' + m.radius + ' km' : '');`, `(gone ? ' \\u00b7 DESTROYED' : '');`]);
P.push([`style="fill:\${gone && !blast ? '#a8b0ad' : '#ffe9d6'}`, `style="fill:\${gone ? '#a8b0ad' : '#ffe9d6'}`]);
P.push([`kind: PLACE, name: KINDS[PLACE][0], note`, `kind: PLACE, name: PLACE === 'blast' ? '' : KINDS[PLACE][0], note`]);
P.push([`    const hit = L.filter(`, `    const near = L.filter(`]);
P.push([`=== a.pl).find(m => { const q = a.proj(m.lat, m.lon); return q.z > 0 && Math.hypot(q.x - a.u.x, q.y - a.u.y) < 14; });
    if (hit)`, `=== a.pl);
    const hit = near.find(m => { const q = a.proj(m.lat, m.lon); return q.z > 0 && Math.hypot(q.x - a.u.x, q.y - a.u.y) < 14 && m.kind !== 'blast'; }) || (() => { // a circle: its middle or its edge, the smallest first
      const G = BGL(a); return near.filter(m => m.kind === 'blast' && a.proj(m.lat, m.lon).z > 0).map(m => { const q = a.proj(m.lat, m.lon), d = Math.hypot(q.x - a.u.x, q.y - a.u.y), px = BSIZE(a, m, G).px; return { m, px, on: d < Math.max(14, Math.min(px + 5, 40)) || Math.abs(d - px) < 7 }; }).filter(x => x.on).sort((x, y) => x.px - y.px).map(x => x.m)[0];
    })();
    if (hit)`]);
P.push([`<input data-ik="f" data-mf="name" maxlength="80" value="\${esc(m.name)}">`, `<input data-ik="f" data-mf="name" maxlength="80" value="\${esc(blast ? PLAIN(m) : m.name)}"\${blast ? ' placeholder="Leave blank for just the circle"' : ''}>`]);
P.push([`max="20000" step="0.1" value="\${m.radius || 0}"></label>\` : ''}`, `max="20000" step="any" value="\${m.radius || ''}" placeholder="Leave blank for a plain circle"></label><p class="hint">The circle grows with this number. Small blasts are drawn bigger than life so you can see them.</p>\` : ''}`]);
P.push([`if (f === 'radius') { const v = parseFloat(t.value); if`, `if (f === 'radius') { const v = t.value === '' ? 0 : parseFloat(t.value); if`]);
P.push([`{ m.kind = t.value; if (m.kind === 'blast' && !m.radius) m.radius = 5; }`, `{ const plain = !m.name || Object.values(KINDS).some(x => x[0] === m.name); m.kind = t.value; if (plain) m.name = m.kind === 'blast' ? '' : KINDS[m.kind][0]; if (m.kind === 'blast' && !m.radius) m.radius = 5; }`]);
const has = s.includes('/* ===== explosion circles ===== */');
if (UNDO ? !has : has) { console.log(f, 'nothing to do'); process.exit(0); }
for (const [x0, y0] of P) { const [x, y] = UNDO ? [y0, x0] : [x0, y0], n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 90)); s = s.replace(x, () => y); }
fs.writeFileSync(f, s); console.log(f, UNDO ? 'undone' : 'done');

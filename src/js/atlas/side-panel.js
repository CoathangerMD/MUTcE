function mrow(m) {
  return `<div class="mrow ${m.id === V.mid ? 'on' : ''}" data-m="${m.id}"><b>${E(m.title)}</b><span class="mst ${m.status}">${m.status}</span><small>${E(LBN(SNM(m.sys)))} › ${E(MPL(m))}${m.land ? ' · ' + E(m.land) : ''}${m.date ? ' · ' + E(m.date) : ''}</small></div>`;
}
function sysInfo(s) {
  const f = own(s),
    F = FAC[f];
  return `<h2>${E(s.lb || s.n)}</h2>${s.lb && s.n.replace(/ \(.*/, '') !== s.lb ? `<div class="k"><span>Also charted as</span><b>${E(s.n.replace(/ \(.*/, ''))}</b></div>` : ''}<div class="k"><span>${E(PHASES[V.ph].t)}</span><b style="color:${F[1]}">${F[0]}</b></div>${SILN(s) ? '<div class="k"><span>Contact</span><b>Lost since late 3049. Last known owner shown</b></div>' : ''}${INFD(s) ? '<div class="k"><span>Reported as</span><b>Allegiance unreported · true owner flagged</b></div>' : ''}${TLCARD(s)}<div class="k"><span>Distance to Sol</span><b>${s.d.toFixed(1)} ly</b></div>${s.far ? `<div class="k"><span>Nearest charted neighbour</span><b>${E(s.far.s.lb || s.far.s.n)}, ${s.far.d.toFixed(1)} ly (${s.far.d <= 60 ? 'two jumps, via a deep-space stop' : 'at least ' + Math.ceil(s.far.d / 30) + ' jumps, all through uncharted space'})</b></div>` : ''}${s.kd ? `<div class="k"><span>Type</span><b>${E(s.kd)}</b></div><p class="hint">${E(s.kn)}</p>` : ''}<div class="k"><span>X : Y</span><b>${s.x} : ${s.y}</b></div><div class="k"><span>Position fix</span><b>${s.k === 's' ? 'ROM survey fix' : 'Triangulated from jump distances'}</b></div>${s.ms ? MSINFO(s) : ''}${s.sp ? `${s.ms ? '' : `<div class="k"><span>Spectral class</span><b>${s.sp}</b></div>`}<div class="k"><span>Recharge time</span><b>${s.rc}</b></div>${RCS(s) ? `<div class="k"><span>Recharge station</span><b>${E(RCS(s))}</b></div>` : ''}` : ''}<div class="k"><span>Mission sites</span><b>${mc(s.n)}</b></div>`;
}
function log() {
  return TLMON();
}
const bdg = p =>
  p.doc === false || p.uns ? '<span class="mst planned">not surveyed</span>' : '<span class="mst success">confirmed</span>';
const POI_TXT = {};
const poiEdit = () => (typeof ATRO === 'function' ? !ATRO() : true);
const poiRaw = () => {
  const l = POIget();
  return Array.isArray(l) ? l : [];
};
const poiList = () =>
  poiRaw()
    .map(p => p && sysBy(p.s))
    .filter(Boolean);
const isPoi = n => poiRaw().some(p => p && SNM(p.s) === n);
function poiToggle(n, on) {
  if (!poiEdit() || !sysBy(n)) return;
  let l = poiRaw().filter(p => p && SNM(p.s) !== n);
  if (on && l.length < 40) l.push({ s: n });
  POIset(l.map(p => ({ s: p.s })));
  side();
}
function side() {
  SECG();
  let o = SECUI(),
    m = curM();
  if (m && m.sys && !siteOk(m))
    o += `<div class="ev l" style="margin-bottom:8px"><b>Site not on the chart</b> ${E(m.title || 'Untitled')} is pinned to ${E(SNM(m.sys))} › ${E(m.pl || '?')}, which is not in this atlas. ${ATRO() ? '' : '<a href="#" data-a="del">Remove the pin</a>'}</div>`;
  {
    const am = V.assign && S.missions.find(x => x.id === V.assign);
    if (am)
      o += `<div class="ev l" style="margin-bottom:8px"><b>Placing a mission site</b> ${E((am.seq ? 'M-' + String(am.seq).padStart(3, '0') + ' · ' : '') + (am.title || 'Untitled'))}. ${V.l === 'pl' ? 'Click the planet surface to drop the pin.' : 'Open a planet, then click its surface.'} <a href="#" data-a="cancelassign">Cancel</a></div>`;
    else if (V.assign) V.assign = null;
  }
  if (V.l === 'sec') {
    const s = V.sel && sysBy(V.sel);
    if (!s && V.neb) o += NEBCARD(V.neb);
    else if (s) {
      o += `<div class="sh">System</div>` + sysInfo(s);
      if (s.ev)
        o += `<div class="sh">Status</div><div class="ev">${s.lost == null ? E(s.ev) : 'Federated Commonwealth garrison in place.'}</div>`;
      o += `<div class="row"><button class="csbtn" data-enter="${E(s.n)}">Enter system</button>${poiEdit() ? `<button class="csbtn" data-poi="${E(s.n)}">${isPoi(s.n) ? 'Remove point of interest' : 'Mark as point of interest'}</button>` : ''}</div>`;
      const ms = S.missions.filter(x => SNM(x.sys) === s.n);
      if (ms.length) o += `<div class="sh">Mission sites</div>` + MLIST(ms);
    } else
      o +=
        `<div class="sh">ROM situation · ${PHASES[V.ph].t}</div><p class="hint">Real X:Y positions in light years, centred on Sol; lines join worlds within one 30 ly jump. Click a system to see rings of distance around it. Use the date selector above to step from 2750 to 3067. The Deep Periphery and Homeworlds buttons add the far charts.</p>${log()}<div class="sh">Mission log · ${LM().length}</div>` +
        (MLIST(LM()) || '<p class="hint">No sites logged yet. Enter a system, pick a documented world, and mark a site.</p>');
    {
      const CAP = {
          FC: 'Tharkad',
          FCF: 'New Avalon',
          DC: 'Luthien',
          FWL: 'Atreus',
          CC: 'Sian',
          CS: 'Sol',
          FR: 'Rasalhague',
          OA: 'Alpheratz',
          TC: 'Taurus',
          MOC: 'Canopus',
          MH: 'Alphard (MH)',
          CF: 'Circinus',
          LL: 'Lothario',
          IP: 'Illyria',
          HL: 'Bremen',
          SIC: 'St. Ives',
          TD: 'Tortuga Prime',
          NC: 'Castile',
          NDC: 'New Delphi',
          RC: "Gillfillan's Gold",
          UC: 'Granada',
          AP: 'Thala',
          IE: 'Aur'
        },
        NOTE = { CS: 'Terra', CC: 'Sian', IE: 'headquarters', FC: 'Lyran seat', FCF: 'Federated Suns seat' };
      if (V.cp === undefined) V.cp = innerWidth > 860;
      const cr = Object.entries(CAP)
        .map(([k, n]) => [k, sysBy(n)])
        .filter(([k, s]) => s && FAC[k]);
      o += `<div class="sh kt" data-cp="1" style="cursor:pointer">Capitals &amp; points of interest <span style="float:right">${V.cp ? '▾' : '▸'}</span></div>`;
      if (V.cp) {
        const row = (s, lab, sub) => {
          const f = own(s),
            c = FAC[f][1];
          return `<div class="cpr" data-cap="${E(s.n)}"><i style="background:${c}"></i><span><b>${E(lab)}</b>${sub ? ` <em>${E(sub)}</em>` : ''}</span></div>`;
        };
        o += `<div class="hint" style="margin:4px 0">Points of interest</div>`;
        {
          const pl = poiList(),
            ed = poiEdit();
          o += pl.length
            ? pl
                .map(s => {
                  const sub = POI_TXT[s.n]
                    ? POI_TXT[s.n](own(s))
                    : FAC[own(s)][0] + (own(s) === 'AB' || own(s) === 'UN' ? '' : ' · ' + PHASES[V.ph].b);
                  const f = FAC[own(s)][1];
                  return `<div style="display:flex;align-items:flex-start;gap:4px"><div class="cpr" data-cap="${E(s.n)}" style="flex:1"><i style="background:${f}"></i><span><b>${E(s.n)}</b> <em>${E(sub)}</em></span></div>${ed ? `<button type="button" data-poirm="${E(s.n)}" title="Remove this point of interest" aria-label="Remove ${E(s.n)} from points of interest" style="padding:2px 8px;margin-top:2px">✕</button>` : ''}</div>`;
                })
                .join('')
            : `<p class="hint">None marked.</p>`;
          if (ed)
            o += `<p class="hint">${V.sel && sysBy(V.sel) ? 'Selected system: ' + E(V.sel) + '. Use Mark as point of interest above.' : 'Select a system on the chart, then mark it as a point of interest.'}</p>`;
        }
        const MAJ = ['FC', 'FCF', 'DC', 'FWL', 'CC', 'CS'];
        if (!V.ct) V.ct = 'maj';
        o += `<div class="ctab"><span class="${V.ct === 'maj' ? 'on' : ''}" data-ct="maj">Houses &amp; ComStar</span><span class="${V.ct === 'min' ? 'on' : ''}" data-ct="min">Minor &amp; Periphery</span></div>`;
        o += cr
          .filter(([k]) => MAJ.includes(k) === (V.ct === 'maj'))
          .map(([k, s]) => {
            const f = own(s);
            return row(
              s,
              s.n + (NOTE[k] && NOTE[k] !== 'headquarters' && k !== 'CC' ? ' (' + NOTE[k] + ')' : ''),
              FAC[f][0] + (NOTE[k] === 'headquarters' ? ' headquarters' : '')
            );
          })
          .join('');
      }
    }
    {
      const cnt = {};
      SYS.forEach(s => {
        if (HID(s) || !on(s)) return;
        const q = own(s);
        cnt[q] = (cnt[q] || 0) + 1;
      });
      const ks = Object.entries(FAC)
        .filter(([k]) => cnt[k])
        .sort((a, b) => cnt[b[0]] - cnt[a[0]]);
      if (V.ko === undefined) V.ko = innerWidth > 860;
      o += `<div class="sh kt" data-ko="1" style="cursor:pointer">Key · ${ks.length} factions${V.hf ? ' · ' + E(FAC[V.hf][0]) : ''} <span style="float:right">${V.ko ? '▾' : '▸'}</span></div>`;
      if (V.ko)
        o +=
          `<div class="kc">` +
          ks
            .map(
              ([k, h]) =>
                `<span class="kp${V.hf === k ? ' on' : ''}${V.hf && V.hf !== k ? ' off' : ''}" data-hf="${k}" title="${E(h[0])}: ${cnt[k]} systems. Click to isolate on the map"><i style="background:${h[1]}"></i>${E(h[0])}<em>${cnt[k]}</em></span>`
            )
            .join('') +
          `</div>` +
          (V.hf ? `<p class="hint"><a href="#" data-hf="${V.hf}">Clear faction filter</a></p>` : '');
      o += `<p class="hint">Hollow markers: abandoned worlds and worlds with no allegiance report.${SYS.some(SILN) ? ' Faded with a dashed ring and a question mark: contact lost, last known owner shown.' : ''}</p>`;
    }
  } else if (V.l === 'sys') {
    const s = sysBy(V.sys),
      P = plOf(s.n);
    o += `<div class="sh">System</div>` + sysInfo(s);
    if (s.bg) o += `<div class="sh">Background</div><div class="ev">${E(s.bg)}</div>`;
    o +=
      `<div class="sh">${P.length && P.every(p => p.stn) ? 'Stations' : P.some(p => p.stn) ? 'Worlds and stations' : 'Worlds'}</div>` +
      (P.length
        ? P.map(
            p =>
              `<div class="prow ${p.doc && !p.belt ? '' : 'off'} ${V.sel === p.n ? 'on' : ''}" ${p.doc && !p.belt ? `data-pr="${E(p.n)}"` : ''}><b>${E(p.n)}</b>${p.mark ? '<span class="mst active">★ ' + (p.dome ? 'settled' : 'habitable') + '</span>' : ''}${p.hedge ? '<span class="mst failure">⛨ hedgehog</span>' : ''}${bdg(p)}<small>${p.doc ? (p.belt ? E(p.use) : [p.stn ? p.ty : p.mof ? 'moon of the ' + p.mof : p.pos ? 'orbit ' + p.pos : 'orbit not stated', p.stn ? STNAT(p) : '', p.mo && p.mo.length ? 'moons ' + p.mo.join(', ') : '', mc(s.n, p.n) + MMC(s.n, p) + ' site(s)' + (MMC(s.n, p) ? ', ' + MMC(s.n, p) + ' on its moons' : '')].filter(Boolean).join(' · ')) : 'No survey on file'}</small></div>`
          ).join('')
        : s.kd
          ? `<p class="hint">${/cluster|nebula/i.test(s.kd) ? 'This marks a ' + s.kd.toLowerCase() + ', not one system, so there are no worlds to open here.' : 'No planets charted.'}</p>`
          : '<p class="hint">No survey data loaded for this system yet.</p>');
    o += V.sel
      ? `<div class="row"><button class="csbtn" data-enterp="${E(V.sel)}">Orbital view</button></div>`
      : P.some(p => p.doc)
        ? `<p class="hint">Select a documented world to view its orbit.</p>`
        : '';
  } else {
    const p = curP();
    o += `<div class="sh">${p.stn ? 'Station' : p.mof || p.sat ? 'Moon' : 'World'}</div><h2>${E(p.n)}</h2>${p.mark ? `<div class="ev"><b>★ ${E(p.mark.toUpperCase())}</b>${MARKN(V.sys) === 1 ? (p.dome ? 'The only settled world in the system.' : 'The only habitable world in the system.') : p.sat ? (/^Inh/.test(p.mark) ? 'People live on this moon.' : 'A habitable moon.') : p.dome ? 'A settled world.' : 'A habitable world.'}</div>` : ''}${p.hedge ? `<div class="ev l"><b>⛨ HEDGEHOG WORLD</b>Fortified Rim Worlds installation: orbital defence platforms and hardened ground sites are visible from orbit.</div>` : ''}`;
    [
      ['Type', p.ty],
      ['Location', p.stn && !p.sat ? STNW[p.stn] : null],
      ['Orbits', p.mof ? 'The ' + p.mof : p.sat ? (p.lost ? 'Not stated' : p.sat) : null],
      [
        'System position',
        p.stn || p.sat
          ? null
          : p.pos
            ? ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'][p.pos] || p.pos + 'th'
            : 'not stated'
      ],
      ['Moons', p.stn || p.mof || p.sat ? null : MNT(p) || 'none listed'],
      ['Moon names', p.mn && p.mn.split('|').join(', ')],
      ['Known moons', p.mt],
      ['Jump point', p.jp],
      ['Surface gravity', p.g && (/level\)| g /.test(p.g + ' ') ? p.g : p.g + ' g')],
      ['Atmosphere', p.at],
      ['Equatorial temp', p.tp],
      ['Surface water', p.w != null && p.w !== '' && !p.gas ? p.w + '%' : null],
      ['Highest native life', p.li],
      ['Landmasses', p.lm && p.lm.join(', ')],
      ['Conditions', p.cond],
      ['Habitability', p.hab],
      ['Assessment', p.use],
      [p.stn ? 'Crew' : 'Population', p.pp],
      ['Capital', p.cap],
      ['HPG', p.hpg],
      ['Survey status', p.uns ? 'Not surveyed' : p.g ? 'Confirmed' : null]
    ].forEach(r => {
      if (r[1]) o += `<div class="k"><span>${r[0]}</span><b>${E(r[1])}</b></div>`;
    });
    if (PNOTE(p)) o += `<p class="hint">${E(PNOTE(p))}</p>`;
    o += MOONLIST(V.sys, p) + STNLIST(V.sys, p);
    if (p.loc && p.loc.length)
      o +=
        `<div class="sh">Known locations</div>` +
        p.loc.map(l => `<div class="k"><span>${E(l[0])}</span><b>${E(l[1])}</b></div>`).join('') +
        `<p class="hint">No survey fix is on file for these, so they are not pinned.</p>`;
    o += `<div class="row">${ATRO() ? '' : `<button class="csbtn ${V.add ? 'on' : ''}" data-a="add">${V.add ? (p.stn ? 'Click the station…' : 'Click the planet…') : 'Mark mission site'}</button>`}${p.stn ? '' : `<button class="csbtn ${V.spin ? 'on' : ''}" data-a="spin">Spin</button>`}${PZ() > 1 ? `<button class="csbtn on" data-a="pzr" title="Back to the whole view">Zoom ×${PZ().toFixed(1)} · Reset</button>` : ''}</div>${
      ATRO()
        ? ''
        : `<label class="f">Place an existing mission<select data-assign="1"><option value="">Choose a mission…</option>${(S.missions || [])
            .filter(x => !isOp(x))
            .map(
              x =>
                `<option value="${E(x.id)}" ${V.assign === x.id ? 'selected' : ''}>${E((x.seq ? 'M-' + String(x.seq).padStart(3, '0') + ' · ' : '') + (x.title || 'Untitled') + (x.sys ? ' (on ' + SNM(x.sys) + ' › ' + MPL(x) + ')' : ''))}</option>`
            )
            .join('')}</select></label>`
    }<div class="sh">Mission sites</div>`;
    const ms = S.missions.filter(x => SNM(x.sys) === V.sys && MPL(x) === V.pl);
    o += MLIST(ms) || '<p class="hint">No sites yet. Use Mark mission site, then click the surface. Drag the globe to rotate.</p>';
    if (m && SNM(m.sys) === V.sys && MPL(m) === V.pl)
      o += `<div class="sh">Site details</div><label class="f">Title<input data-f="title" value="${E(m.title)}"></label><label class="f">Status<select data-f="status">${Object.keys(
        ST
      )
        .map(k => `<option ${k === m.status ? 'selected' : ''}>${k}</option>`)
        .join(
          ''
        )}</select></label>${p.lm ? `<label class="f">Landmass<select data-f="land"><option value="">—</option>${p.lm.map(k => `<option ${k === m.land ? 'selected' : ''}>${E(k)}</option>`).join('')}</select></label>` : ''}<label class="f">Date<input data-f="date" value="${E(m.date)}"></label><label class="f">Employer<input data-f="employer" value="${E(m.employer)}"></label><label class="f">Threat<input data-f="threat" value="${E(m.threat)}"></label><label class="f">Briefing<textarea data-f="briefing">${E(m.briefing)}</textarea></label><div class="row"><button class="csbtn" data-a="ops">Open in Operations</button>${typeof ATRO !== 'function' || !ATRO() ? `<button class="csbtn${V.assign === m.id ? ' on' : ''}" data-a="move">${V.assign === m.id ? 'Tap the new spot…' : 'Move site'}</button><button class="csbtn" data-a="del">Remove from map</button>` : ''}</div><p class="hint">Lat ${deg(m.lat)}° · Lon ${deg(m.lon)}° (on the schematic globe)</p>`;
  }
  if (V.l === 'pl' && typeof INTEL_SIDE === 'function') o += INTEL_SIDE({ sys: V.sys, pl: V.pl });
  $('#at-sd').innerHTML = o;
  if (!(typeof ATRO !== 'function' || !ATRO()))
    $('#at-sd')
      .querySelectorAll('[data-f]')
      .forEach(x => {
        x.disabled = true;
      });
}

function enter(n) {
  V.sys = n;
  V.sel = null;
  go('sys', true);
}
function enterP(n) {
  V.pl = n;
  V.mid = null;
  V.rot = -SOLLO(V.sys, n);
  V.pz = 1;
  go('pl', true);
}
function zoom(f, e) {
  if (V.l === 'pl') {
    let sx, sy;
    if (e) {
      const r = M.getBoundingClientRect();
      sx = ((e.clientX - r.left) / r.width) * 800;
      sy = ((e.clientY - r.top) / r.height) * 600;
    } else {
      const m = curM(),
        q = m && SNM(m.sys) === V.sys && MPL(m) === V.pl && proj(m.lat, m.lon);
      if (q && q.z > 0 && q.x > 0 && q.x < 800 && q.y > 0 && q.y < 600) {
        sx = q.x;
        sy = q.y;
      }
    }
    plZoom(1 / f, sx, sy);
    return;
  }
  if (V.l === 'sys') {
    syZoom(1 / f, e);
    return;
  }
  if (V.l !== 'sec') return;
  let px = 0.5,
    py = 0.5;
  if (e) {
    const r = M.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width;
    py = (e.clientY - r.top) / r.height;
  }
  const w = Math.min(VB0.w * 1.05, Math.max(20, vb.w * f)),
    wx = vb.x + px * vb.w,
    wy = vb.y + py * vb.h;
  vb.w = w;
  vb.h = w * 0.75;
  vb.x = wx - px * vb.w;
  vb.y = wy - py * vb.h;
  zoomed();
}
// Drawing the whole chart takes longer than one step of a wheel or a pinch. So the picture there is scaled at once, and drawn anew when the
// zoom rests, or now and then during a long one, so that the edges fill in.
let ZT = 0,
  ZDREW = 0;
function zoomed() {
  M.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const anew = () => {
    ZT = 0;
    if (RUN && V.l === 'sec') draw();
    ZDREW = performance.now();
  };
  if (!ZT) ZDREW = performance.now(); // the first step of this zoom
  clearTimeout(ZT);
  if (performance.now() - ZDREW > 400) anew();
  else ZT = setTimeout(anew, 140);
}
const qn = x =>
  String(x)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
let QR = [],
  QI = 0;
function qFind(q) {
  q = qn(q.trim());
  if (!q) return [];
  const a = [],
    b = [];
  SYS.forEach(s => {
    if (HID(s)) return;
    const n = qn(s.n);
    const l = s.lb ? qn(s.lb) : n;
    if (n.startsWith(q) || l.startsWith(q)) a.push(s);
    else if (n.includes(q) || l.includes(q)) b.push(s);
  });
  a.sort((x, y) => x.n.length - y.n.length);
  return a.concat(b).slice(0, 8);
}
function qShow() {
  const inp = $('#at-q'),
    box = $('#at-qr');
  if (!inp || !box) return;
  const q = inp.value.trim();
  QR = qFind(q);
  QI = 0;
  if (!q) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  box.innerHTML = QR.length
    ? QR.map(
        (s, i) =>
          `<button type="button" role="option" class="${i ? '' : 'on'}" data-q="${E(s.n)}">${E(s.lb || s.n)}${s.lb ? ' (' + E(s.n.replace(/ \(.*/, '')) + ')' : ''}<small>${E((FAC[own(s)] || ['Unreported'])[0])}</small></button>`
      ).join('')
    : '<div class="none">No system by that name.</div>';
}
function qGo(n) {
  const s = sysBy(n);
  if (!s) return;
  const inp = $('#at-q'),
    box = $('#at-qr');
  if (inp) inp.value = '';
  if (box) box.hidden = true;
  V.hf = null;
  RGSHOW(s);
  V.sel = s.n;
  const w = 60;
  vb.w = w;
  vb.h = w * 0.75;
  vb.x = s.sx - w / 2;
  vb.y = s.sy - vb.h / 2;
  if (V.l === 'sec') draw();
  else go('sec', true);
  side();
  M.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
let dr = null,
  lt = { n: null, t: 0 },
  BOUND = false,
  RUN = false;
function bindAll() {
  M.addEventListener('pointerdown', e => {
    dr = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y, mv: 0, rot: V.rot, py: PY(), sx: SB.x, sy: SB.y };
    M.setPointerCapture(e.pointerId);
  });
  {
    const PT = new Map();
    let pin = null;
    const two = () => {
      const [a, b] = [...PT.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    M.addEventListener('pointerdown', e => {
      PT.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (PT.size === 2) {
        if (dr) clearTimeout(dr.rt);
        dr = null;
        pin = two();
      }
    });
    M.addEventListener('pointermove', e => {
      if (!PT.has(e.pointerId)) return;
      PT.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pin && PT.size === 2) {
        const t = two();
        zoom(pin.d / t.d, { clientX: t.x, clientY: t.y });
        pin = t;
      }
    });
    const lift = e => {
      PT.delete(e.pointerId);
      if (PT.size < 2) pin = null;
    };
    M.addEventListener('pointerup', lift);
    M.addEventListener('pointercancel', lift);
  }
  M.addEventListener('pointermove', e => {
    if (dr) {
      const dx = e.clientX - dr.x,
        dy = e.clientY - dr.y;
      dr.mv = Math.max(dr.mv, Math.hypot(dx, dy));
      if (dr.mv > 4) {
        if (V.l === 'sec') {
          const k = vb.w / M.clientWidth;
          vb.x = dr.vx - dx * k;
          vb.y = dr.vy - dy * k;
          M.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
          clearTimeout(dr.rt);
          dr.rt = setTimeout(draw, 160);
        } else if (V.l === 'sys') {
          if (SYZ() > 1) {
            const k = SB.w / M.clientWidth;
            SB.x = dr.sx - dx * k;
            SB.y = dr.sy - dy * k;
            syClamp();
            SYVB();
          }
        } else if (V.l === 'pl') {
          V.rot = V.stv
            ? PZ() > 1
              ? Math.max(-Math.PI, Math.min(Math.PI, dr.rot + ((dx * (800 / M.clientWidth)) / PZ() / 340) * Math.PI))
              : dr.rot
            : dr.rot + (dx * 0.008) / PZ();
          if (PZ() > 1) V.py = Math.max(100, Math.min(480, dr.py - (dy * (800 / M.clientWidth)) / PZ()));
        }
      }
    }
    if (V.l === 'pl') {
      const u = unp(e);
      $('#at-hud').textContent =
        (u && !V.stv ? `LAT ${deg(u.la)}°  LON ${deg(u.lo)}°` : '') + (PZ() > 1 ? `  ZOOM ×${PZ().toFixed(1)}` : '');
    }
  });
  M.addEventListener('pointercancel', () => {
    if (dr) {
      clearTimeout(dr.rt);
      dr = null;
      if (V.l === 'sec') draw();
    }
  });
  M.addEventListener('pointerup', e => {
    const tap = dr && dr.mv <= 4,
      mv = dr && !tap;
    if (dr) clearTimeout(dr.rt);
    dr = null;
    if (!tap) {
      if (mv && V.l === 'sec') draw();
      return;
    }
    const el = document.elementFromPoint(e.clientX, e.clientY),
      now = Date.now();
    if (V.l === 'sec') {
      const g = el && el.closest('[data-s]'),
        n = g && g.dataset.s;
      if (n && lt.n === n && now - lt.t < 400) {
        enter(n);
        return;
      }
      lt = { n, t: now };
      V.sel = n || null;
      {
        const nb = !n && el && el.closest('[data-nb]');
        V.neb = nb ? nb.dataset.nb : null;
      }
      draw();
      side();
    } else if (V.l === 'sys') {
      const g = el && el.closest('[data-p]'),
        n = g && g.dataset.p,
        p = plOf(V.sys).find(x => x.n === n);
      if (!p || !p.doc) {
        V.sel = null;
        M.innerHTML = sysSvg();
        sysTick();
        side();
        return;
      }
      V.sel = n;
      enterP(n);
    } else {
      const mg = el && el.closest && el.closest('[data-mn]');
      if (mg && !M.classList.contains('add')) {
        enterP(mg.dataset.mn);
        return;
      }
      const u = unp(e);
      if (!u) return;
      if (typeof INTEL_CLICK === 'function' && INTEL_CLICK({ sys: V.sys, pl: V.pl, u, proj, add: V.add })) return;
      const hit = S.missions.find(
        m => SNM(m.sys) === V.sys && MPL(m) === V.pl && (q => q.z > 0 && Math.hypot(q.x - u.x, q.y - u.y) < 14)(proj(m.lat, m.lon))
      );
      if (hit) {
        V.mid = hit.id;
        V.add = false;
        M.classList.remove('add');
        side();
      } else if (V.add && !ATRO()) {
        let m = V.assign && S.missions.find(x => x.id === V.assign);
        if (m) {
          Object.assign(m, { pv: 2, sys: V.sys, pl: V.pl, land: m.land || '', lat: u.la, lon: u.lo });
          if (!m.location) m.location = LBN(V.sys) + ' › ' + PLW();
          V.assign = null;
        } else {
          m = newMission(null);
          Object.assign(m, {
            pv: 2,
            sys: V.sys,
            pl: V.pl,
            title: 'New mission site',
            land: '',
            lat: u.la,
            lon: u.lo,
            location: LBN(V.sys) + ' › ' + PLW()
          });
          S.missions.push(m);
        }
        V.mid = m.id;
        V.add = false;
        M.classList.remove('add');
        save();
        side();
      }
    }
  });
  M.addEventListener(
    'wheel',
    e => {
      if (V.l === 'sys' && e.deltaY > 0 && SYZ() <= 1) return;
      e.preventDefault();
      zoom(e.deltaY < 0 ? 0.8 : 1.25, e);
    },
    { passive: false }
  );
  ROOT.addEventListener('input', e => {
    if (e.target.id === 'at-q') qShow();
  });
  ROOT.addEventListener('change', e => {
    if (e.target.id === 'at-phs') setPh(+e.target.value);
  });
  ROOT.addEventListener('keydown', e => {
    if (e.target.id !== 'at-q') return;
    e.stopPropagation();
    const box = $('#at-qr');
    if (e.key === 'Enter') {
      e.preventDefault();
      if (QR[QI]) qGo(QR[QI].n);
    } else if (e.key === 'Escape') {
      box.hidden = true;
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!QR.length) return;
      QI = (QI + (e.key === 'ArrowDown' ? 1 : -1) + QR.length) % QR.length;
      [...box.querySelectorAll('button')].forEach((b, i) => b.classList.toggle('on', i === QI));
    }
  });
  ROOT.addEventListener('click', e => {
    const qb = e.target.closest('[data-q]');
    if (qb) {
      qGo(qb.dataset.q);
      return;
    }
    if (!e.target.closest('.at-q')) {
      const bx = $('#at-qr');
      if (bx) bx.hidden = true;
    }
  });
  ROOT.addEventListener('click', e => {
    const t = e.target.closest(
      '[data-go],[data-enter],[data-enterp],[data-pr],[data-m],[data-a],button[data-ph],[data-phstep],[data-rg],[data-hf],[data-ko],[data-cp],[data-cap],[data-poi],[data-poirm],[data-ct],.ev[data-s]'
    );
    if (!t) return;
    const d = t.dataset;
    if (d.go) go(d.go, true);
    else if (d.enter) enter(d.enter);
    else if (d.enterp) enterP(d.enterp);
    else if (d.a === 'follow') {
      V.follow = !V.follow;
      applyFollow();
      redrawAll();
    } /*dp-click*/
    else if (d.rg !== undefined) {
      V.rg[d.rg] = V.rg[d.rg] ? 0 : 1;
      if (!V.rg.is && !V.rg.dp && !V.rg.hw) V.rg[d.rg] = 1;
      Object.assign(vb, fitBox());
      Object.assign(VB0, vb);
      {
        const q = V.sel && sysBy(V.sel);
        if (q && !on(q)) V.sel = null;
      }
      if (V.l === 'sec') draw();
      side();
      chrome();
    } /*dp-end*/
    else if (d.phstep !== undefined) {
      setPh(Math.max(0, Math.min(PHASES.length - 1, V.ph + +d.phstep)));
    } else if (d.ph !== undefined) {
      V.follow = false;
      V.ph = +d.ph;
      if (V.l === 'sec') draw();
      else if (V.l === 'sys') {
        M.innerHTML = sysSvg();
        sysTick();
      }
      side();
      chrome();
    } else if (d.s && t.classList.contains('ev')) {
      V.sel = d.s;
      draw();
      side();
    } else if (d.ct) {
      V.ct = d.ct;
      side();
    } else if (d.cp) {
      V.cp = !V.cp;
      side();
    } else if (d.cap) {
      const s = sysBy(d.cap);
      if (!s) return;
      V.sel = s.n;
      const w = 60;
      vb.w = w;
      vb.h = w * 0.75;
      vb.x = s.sx - w / 2;
      vb.y = s.sy - vb.h / 2;
      if (V.l === 'sec') draw();
      else go('sec', true);
      side();
      M.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (d.ko) {
      V.ko = !V.ko;
      side();
    } else if (d.hf) {
      e.preventDefault();
      V.hf = V.hf === d.hf ? null : d.hf;
      if (V.l === 'sec') draw();
      side();
    } else if (d.pr) {
      V.sel = d.pr;
      M.innerHTML = sysSvg();
      sysTick();
      side();
    } else if (d.m) {
      const m = S.missions.find(x => x.id === d.m);
      if (!m) return;
      V.mid = m.id;
      if (V.l === 'pl' && V.sys === SNM(m.sys) && V.pl === MPL(m)) {
        V.rot = -m.lon;
        V.py = 290 - 190 * Math.sin(m.lat || 0);
      } else {
        V.sys = SNM(m.sys);
        V.pl = MPL(m);
        V.rot = -m.lon;
        V.pz = 1;
        go('pl', true);
      }
      side();
    } else if (d.poi) {
      e.preventDefault();
      poiToggle(d.poi, !isPoi(d.poi));
    } else if (d.poirm) {
      e.preventDefault();
      e.stopPropagation();
      poiToggle(d.poirm, false);
    } else if (d.a === 'fit') {
      Object.assign(vb, fitBox());
      if (V.l === 'sec') draw();
      else go('sec', true);
    } else if (d.a === 'zin') zoom(0.8);
    else if (d.a === 'zout') zoom(1.25);
    else if (d.a === 'reset' && SYZ() > 1) syReset();
    else if (d.a === 'reset') {
      Object.assign(vb, fitBox());
      if (V.l === 'sec') draw();
      else go('sec', true);
    } else if (d.a === 'cancelassign') {
      e.preventDefault();
      V.assign = null;
      V.add = false;
      M.classList.remove('add');
      side();
    } else if (d.a === 'add') {
      if (ATRO()) return;
      if (V.add) V.assign = null;
      V.add = !V.add;
      M.classList.toggle('add', V.add);
      side();
    } else if (d.a === 'spin') {
      V.spin = !V.spin;
      side();
    } else if (d.a === 'pzr') {
      V.pz = 1;
      V.py = 290;
      side();
    } else if (d.a === 'move') {
      if (!(typeof ATRO !== 'function' || !ATRO())) return;
      const m = curM();
      if (!m) return;
      if (V.assign === m.id) {
        V.assign = null;
        V.add = false;
        M.classList.remove('add');
      } else {
        V.assign = m.id;
        V.add = true;
        M.classList.add('add');
      }
      side();
    } else if (d.a === 'del') {
      if (ATRO()) return;
      const m = curM();
      if (m) ['sys', 'pl', 'lat', 'lon', 'land'].forEach(k => delete m[k]);
      V.mid = null;
      save();
      draw();
      side();
    } else if (d.a === 'ops') {
      const m = curM();
      if (m) {
        S.tab = 'missions';
        S.msel = m.id;
        save();
        render();
      }
    }
  });
  ROOT.addEventListener('change', e => {
    if (e.target.dataset.assign && !ATRO()) {
      V.assign = e.target.value || null;
      V.add = !!V.assign;
      M.classList.toggle('add', V.add);
      side();
    }
  });
  ROOT.addEventListener('input', e => {
    if (ATRO()) return;
    if (e.target.id === 'at-date') {
      const dv = e.target.value.trim();
      if (dv !== '' && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(dv)) return;
      CDset(dv);
      if (V.follow) {
        applyFollow();
        redrawAll();
      }
      return;
    }
    const m = curM(),
      f = e.target.dataset.f;
    if (m && f) {
      m[f] = e.target.value;
      save();
      if (f === 'status') side();
    }
  });
}
let last = 0; // Drawing may take half of the time, so taps and scrolling always get through. Full speed while you drag, zoom or scroll.
let LOOPS = 0,
  TOOK = 0,
  DREW = 0,
  HOT = -1e9;
['pointerdown', 'pointermove', 'wheel', 'touchmove'].forEach(x =>
  addEventListener(
    x,
    () => {
      HOT = performance.now();
    },
    { passive: true, capture: true }
  )
);
function loop(ts) {
  if (!RUN) {
    LOOPS = 0;
    return;
  }
  if (DREW) {
    TOOK = TOOK * 0.8 + Math.min(1000, ts - DREW) * 0.2;
    DREW = 0;
  } // how long the last picture kept the browser busy
  if (performance.now() - HOT > 400 && ts - last < Math.max(RM ? 200 : 31, TOOK > 24 ? TOOK * 2 : 0)) {
    requestAnimationFrame(loop);
    return;
  }
  const dt = Math.min(0.4, (ts - last) / 1000 || 0);
  last = ts;
  if (V.l === 'pl' || V.l === 'sys') DREW = ts;
  if (!RM) {
    if (V.l === 'sys') {
      V.t += dt * (SYZ() > 1 ? 0.15 : 1);
      sysTick();
    } else if (V.l === 'pl') {
      V.t += dt;
      if (V.spin && !dr && !V.stv) V.rot += (dt * 0.12) / PZ();
    }
  }
  if (V.l === 'pl') plTick();
  requestAnimationFrame(loop);
}
const FOCUS = id => {
  const m = (S.missions || []).find(x => x.id === id);
  if (!m || !m.sys) return;
  RGSHOW(sysBy(m.sys));
  {
    const p = phaseFor(m.date);
    if (p != null) {
      V.ph = p;
      V.follow = false;
      V.held = true;
    }
  }
  V.mid = id;
  V.sys = SNM(m.sys);
  V.pl = MPL(m);
  V.l = 'pl';
  V.rot = -(m.lon || 0);
  V.pz = 1;
  S.tab = 'atlas';
  save();
  render();
};

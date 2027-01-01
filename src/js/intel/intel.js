/* ===== intel reports and atlas markers ===== */
// Intel tab: GM-written reports, each GM-only or shared with the players. Atlas markers on planets:
// base camp / HQ, supply depot / cache, enemy position / objective and explosion radius, each with a
// date it was destroyed (or, for an explosion, set off). On a table the server keeps intel apart from the
// shared campaign and sends players only what the GM has shared. On the single-user page it lives in S.intel.
(() => {
  const NET = typeof TOKEN !== 'undefined' && typeof api === 'function';
  const GM = () => !(typeof isPlayer === 'function' && isPlayer());
  const KINDS = {
    base: ['Base camp / HQ', '#5fd0b0'],
    depot: ['Supply depot / cache', '#d4a62a'],
    enemy: ['Enemy position / objective', '#e0605a'],
    blast: ['Explosion radius', '#ff7a1a']
  };
  const esc = t =>
    String(t == null ? '' : t)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const wrapLon = l => ((((l + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const okDate = v => v === '' || /^\d{4}(-\d{2}(-\d{2})?)?$/.test(v);
  // A date you are still typing is not a date yet. It is kept here, so that a redraw does not put the last whole one in its place.
  const HALF = new Map();
  const dateText = (x, k) => (HALF.has(x.id) ? HALF.get(x.id) : x[k] || '');
  const dateIn = (t, x) => {
    const v = t.value.replace(/[^0-9-]/g, '');
    if (t.value !== v) t.value = v;
    if (okDate(v)) {
      HALF.delete(x.id);
      return v;
    }
    HALF.set(x.id, v);
    return null;
  };
  const halfLeft = (x, k, find) =>
    setTimeout(() => {
      const b = document.querySelector(find);
      if (b !== document.activeElement && HALF.delete(x.id) && b) b.value = x[k] || '';
    }, 300); // a redraw also ends in a change event, but the cursor comes back
  let NETD = { reports: [], markers: [] },
    SELR = null,
    SELM = null,
    PLACE = null,
    MOVE = null,
    ERR = '';
  const D = () => {
    if (NET) return NETD;
    if (!S.intel || typeof S.intel !== 'object') S.intel = {};
    const I = S.intel;
    if (!Array.isArray(I.reports)) I.reports = [];
    if (!Array.isArray(I.markers)) I.markers = [];
    return I;
  };
  const campDay = () => {
    const c = (S.company && S.company.campDate) || S.campDate || '';
    return okDate(c) ? c : '';
  };
  const typing = () => {
    const a = document.activeElement;
    return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest && a.closest('#app,#at-sd'));
  };
  const atlasSide = () => {
    if (S.tab === 'atlas') ATLAS.intelSide();
  };
  const sideFocus = () => {
    const a = document.activeElement;
    return a && a.closest && a.closest('#at-sd') ? a.dataset.mf || a.dataset.ik : null;
  };
  function take(v) {
    NETD = { reports: Array.isArray(v && v.reports) ? v.reports : [], markers: Array.isArray(v && v.markers) ? v.markers : [] };
    if (typing()) return;
    if (S.tab === 'intel') render();
    else atlasSide();
  }
  // Saving: the single-user page saves at once; a table sends each item, typing batched every half second.
  const timers = {};
  function put(kind, item, now) {
    if (!NET) {
      save();
      return;
    }
    clearTimeout(timers[item.id]);
    timers[item.id] = setTimeout(
      async () => {
        try {
          const r = await api('/api/intel', { json: { act: 'save', kind, item } });
          ERR = '';
          if (r && r.intel) take(r.intel);
        } catch (e) {
          ERR = (e && e.message) || 'Could not save intel.';
          showErr();
        }
      },
      now ? 0 : 500
    );
  }
  async function del(kind, id) {
    const L = D()[kind === 'report' ? 'reports' : 'markers'],
      i = L.findIndex(x => x.id === id);
    if (i >= 0) L.splice(i, 1);
    if (!NET) {
      save();
      return;
    }
    clearTimeout(timers[id]);
    try {
      const r = await api('/api/intel', { json: { act: 'del', kind, id } });
      if (r && r.intel) take(r.intel);
    } catch (e) {
      ERR = (e && e.message) || 'Could not remove that.';
      showErr();
    }
  }
  function showErr() {
    const e = document.querySelector('.intel-err');
    if (e) {
      e.textContent = ERR;
      e.hidden = !ERR;
    }
  }
  const status = m => (m.kind === 'blast' ? (m.dd ? 'Set off ' + m.dd : 'Date not set') : m.dd ? 'Destroyed ' + m.dd : 'Intact');

  // ---------- Intel tab ----------
  function view() {
    const I = D(),
      gm = GM();
    const reps = I.reports
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id).localeCompare(String(a.id)));
    if (SELR && !reps.some(r => r.id === SELR)) SELR = null;
    if (!SELR && reps[0]) SELR = reps[0].id;
    const side = h('aside', { class: 'side' }, h('div', { class: 'rosterhd', textContent: 'INTEL REPORTS' }));
    if (gm)
      side.append(
        h('button', {
          textContent: '+ New report',
          on: {
            click: () => {
              const r = { id: 'r' + nid(), title: 'New report', date: campDay(), src: '', loc: '', body: '', shared: false };
              I.reports.push(r);
              SELR = r.id;
              put('report', r, true);
              render();
              const t = document.querySelector('.intel input[data-k="title"]');
              if (t) {
                t.focus();
                t.select();
              }
            }
          }
        })
      );
    reps.forEach(r =>
      side.append(
        h(
          'button',
          {
            class: 'pl mrow' + (r.id === SELR ? ' on' : ''),
            'data-ir': r.id,
            on: {
              click: () => {
                SELR = r.id;
                render();
              }
            }
          },
          h('b', { textContent: r.title || 'Untitled report' }),
          h('small', { textContent: (r.date || 'No date') + (gm ? (r.shared ? ' \u00b7 shared' : ' \u00b7 GM only') : '') })
        )
      )
    );
    if (!reps.length)
      side.append(h('p', { class: 'hint', textContent: gm ? 'No reports yet.' : 'No intel has been shared with you yet.' }));
    const r = reps.find(x => x.id === SELR);
    const main = h(
      'div',
      { class: 'intel' },
      h('p', { class: 'intel-err danger', hidden: !ERR, textContent: ERR }),
      r ? (gm ? sheet(r) : readOnly(r)) : null,
      markerList(gm)
    );
    return h('div', { class: 'layout' }, side, main);
  }
  function locLink(r) {
    const f = r.loc && typeof ATLAS !== 'undefined' && ATLAS.find ? ATLAS.find(r.loc) : null;
    return f
      ? h('button', {
          type: 'button',
          class: 'csbtn',
          textContent: 'Open ' + (f.pl || f.sys) + ' on the atlas',
          on: { click: () => ATLAS.goto(f.sys, f.pl, r.date) }
        })
      : null;
  }
  function sheet(r) {
    const inp = (k, ph, max, cls) =>
      h('input', {
        type: 'text',
        value: k === 'date' ? dateText(r, k) : r[k] || '',
        placeholder: ph,
        maxLength: max,
        'data-k': k,
        class: cls || '',
        on: {
          change: () => {
            if (k === 'date') halfLeft(r, k, '.intel input[data-k="date"]');
          },
          input: e => {
            let v = e.target.value;
            if (k === 'date') {
              v = dateIn(e.target, r);
              if (v === null) return;
            }
            r[k] = v;
            put('report', r);
            if (k === 'title' || k === 'date') {
              const b = document.querySelector('[data-ir="' + r.id + '"]');
              if (b) {
                b.querySelector('b').textContent = r.title || 'Untitled report';
                b.querySelector('small').textContent = (r.date || 'No date') + (r.shared ? ' \u00b7 shared' : ' \u00b7 GM only');
              }
            }
            if (k === 'loc') {
              const w = document.querySelector('.intel .iloc');
              if (w) {
                w.textContent = '';
                const l = locLink(r);
                if (l) w.append(l);
              }
            }
          }
        }
      });
    const sh = h('input', {
      type: 'checkbox',
      checked: !!r.shared,
      on: {
        change: e => {
          r.shared = e.target.checked;
          put('report', r, true);
          render();
        }
      }
    });
    return h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Intel report' }),
      h(
        'div',
        { class: 'row' },
        field('Title', inp('title', 'What this report is about', 160), 'wide'),
        field('Date (yyyy-mm-dd)', inp('date', 'e.g. 3050-06-14', 10), 'n')
      ),
      h(
        'div',
        { class: 'row' },
        field('Source', inp('src', 'Who or what it came from', 160)),
        field('Location', inp('loc', 'System or planet', 160))
      ),
      h('div', { class: 'row iloc' }, locLink(r)),
      field(
        'Report',
        h('textarea', {
          rows: 12,
          maxLength: 20000,
          value: r.body || '',
          placeholder: 'What was found, how reliable it is, what it means\u2026',
          on: {
            input: e => {
              r.body = e.target.value;
              put('report', r);
            }
          }
        })
      ),
      h(
        'div',
        { class: 'row', style: 'justify-content:space-between;margin-top:10px' },
        h('label', { class: 'ck' }, sh, ' Show to players'),
        h('button', {
          class: 'danger',
          textContent: 'Delete report',
          on: {
            click: () => {
              if (confirm('Delete "' + (r.title || 'this report') + '"? This cannot be undone.')) {
                del('report', r.id);
                SELR = null;
                render();
              }
            }
          }
        })
      ),
      h('p', { class: 'hint', textContent: r.shared ? 'Players can read this report.' : 'Only you can see this report.' })
    );
  }
  function readOnly(r) {
    return h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: r.title || 'Intel report' }),
      h('p', {
        class: 'hint',
        textContent: [r.date, r.src && 'Source: ' + r.src, r.loc && 'Location: ' + r.loc].filter(Boolean).join(' \u00b7 ')
      }),
      h('div', { class: 'row' }, locLink(r)),
      h('div', { class: 'ibody', textContent: r.body || '' })
    );
  }
  function markerList(gm) {
    const ms = D()
      .markers.slice()
      .sort((a, b) => (a.sys + a.pl).localeCompare(b.sys + b.pl) || String(a.name).localeCompare(String(b.name)));
    const box = h('div', { class: 'sec' }, h('h2', { textContent: 'Atlas markers' }));
    if (gm)
      box.append(
        h('p', { class: 'hint', textContent: 'To place a marker, open a planet in the Star Atlas and use Place marker in its side panel.' })
      );
    if (!ms.length) {
      box.append(h('p', { class: 'hint', textContent: gm ? 'No markers yet.' : 'No markers have been shared with you yet.' }));
      return box;
    }
    ms.forEach(m => {
      const k = KINDS[m.kind] || KINDS.base;
      box.append(
        h(
          'div',
          { class: 'imrow' },
          h('span', { class: 'imdot', style: 'background:' + k[1] }),
          h(
            'div',
            { style: 'flex:1;min-width:0' },
            h('b', { textContent: m.name || k[0] }),
            h('small', {
              textContent:
                ' ' +
                k[0] +
                ' \u00b7 ' +
                ATLAS.sn(m.sys) +
                ' \u203a ' +
                m.pl +
                ' \u00b7 ' +
                status(m) +
                (m.kind === 'blast' && m.radius ? ' \u00b7 ' + m.radius + ' km' : '') +
                (gm && !m.shared ? ' \u00b7 GM only' : '')
            }),
            m.note ? h('div', { class: 'hint', textContent: m.note }) : null
          ),
          h('button', {
            class: 'csbtn',
            textContent: 'Show on atlas',
            on: {
              click: () => {
                SELM = m.id;
                if (typeof ATLAS !== 'undefined' && ATLAS.intelGo) ATLAS.intelGo(m);
              }
            }
          })
        )
      );
    });
    return box;
  }

  // ---------- Star Atlas hooks (called from inside the atlas) ----------
  /* ===== explosion circles ===== */
  const PLAIN = m => (m.kind === 'blast' ? (m.name === KINDS.blast[0] ? '' : m.name || '') : m.name || KINDS[m.kind || 'base'][0]); // what is written beside it
  const BTRUE = 36, // from this size on screen an explosion is drawn true to scale
    BMIN = 17, // the smallest one, so that nobody overlooks it
    BKM = P => 6371 * Math.max(0.2, parseFloat(P && P.g) || 1);
  const BGL = a => {
    const n = a.proj(Math.PI / 2, 0),
      s = a.proj(-Math.PI / 2, 0);
    return { x: n.x, y: (n.y + s.y) / 2, R: Math.abs(s.y - n.y) / 2 };
  };
  // the circle's size on screen, and its half-angle on the globe
  function BSIZE(a, m, G) {
    const km = +m.radius || 0,
      t = G.R * Math.sin(Math.min(Math.PI / 2, km / BKM(a.P)));
    if (!km) return { px: BMIN, ang: Math.asin(Math.min(1, BMIN / G.R)) };
    if (t >= BTRUE) return { px: t, ang: Math.min(Math.PI, km / BKM(a.P)) };
    const px = BMIN + (BTRUE - BMIN) * Math.pow(t / BTRUE, 0.25);
    return { px, ang: Math.asin(Math.min(1, px / G.R)) };
  }
  function BRING(a, la, lo, ang) {
    const o = [];
    for (let i = 0; i <= 120; i++) {
      const b = (i / 120) * 2 * Math.PI,
        l2 = Math.asin(Math.max(-1, Math.min(1, Math.sin(la) * Math.cos(ang) + Math.cos(la) * Math.sin(ang) * Math.cos(b)))),
        o2 = lo + Math.atan2(Math.sin(b) * Math.sin(ang) * Math.cos(la), Math.cos(ang) - Math.sin(la) * Math.sin(l2));
      o.push(a.proj(l2, o2));
    }
    return o;
  }
  // [the area, its edge]: what goes behind the globe follows the globe's rim
  function BPATH(a, m, G, z) {
    if (a.P && a.P.stn) {
      const q = a.proj(m.lat, m.lon),
        d = `M${(q.x - z.px).toFixed(1)} ${q.y.toFixed(1)}a${z.px} ${z.px} 0 1 0 ${2 * z.px} 0a${z.px} ${z.px} 0 1 0 ${-2 * z.px} 0Z`;
      return [d, d];
    }
    const far = z.ang > Math.PI / 2,
      pts = far ? BRING(a, -m.lat, m.lon + Math.PI, Math.PI - z.ang) : BRING(a, m.lat, m.lon, z.ang);
    const n = q => q.x.toFixed(1) + ' ' + q.y.toFixed(1),
      N = pts.length - 1,
      seen = pts.filter(q => q.z > 0).length;
    let e = '',
      cap = '';
    if (seen > N) e = cap = 'M' + pts.map(n).join('L') + 'Z';
    else if (seen) {
      // from the first point in sight to the last, then along the rim on the side the circle is on
      let i = 0;
      while (!(pts[i % N].z > 0 && pts[(i + N - 1) % N].z <= 0)) i++;
      const run = [];
      while (pts[i % N].z > 0 && run.length < N) run.push(pts[i++ % N]);
      const c = a.proj(far ? -m.lat : m.lat, m.lon + (far ? Math.PI : 0)),
        th = q => Math.atan2(q.y - G.y, q.x - G.x),
        tc = th(c),
        nd = q => {
          const d = th(q) - tc;
          return d - 2 * Math.PI * Math.round(d / 2 / Math.PI);
        },
        a1 = nd(run[run.length - 1]),
        a0 = nd(run[0]);
      e = 'M' + run.map(n).join('L');
      cap = e;
      for (let k = 0; k <= 32; k++) {
        const t = tc + a1 + ((a0 - a1) * k) / 32;
        cap += 'L' + n({ x: G.x + G.R * Math.cos(t), y: G.y + G.R * Math.sin(t) });
      }
      cap += 'Z';
    }
    return [far ? `M${G.x - G.R} ${G.y}a${G.R} ${G.R} 0 1 0 ${2 * G.R} 0a${G.R} ${G.R} 0 1 0 ${-2 * G.R} 0Z` + cap : cap, e];
  }
  const BSTILL = matchMedia('(prefers-reduced-motion: reduce)'),
    BSTAR = Array.from({ length: 20 }, (_, i) => {
      const r = i % 2 ? 0.45 : i % 4 ? 0.78 : 1,
        b = (i * Math.PI) / 10;
      return (r * Math.sin(b)).toFixed(2) + ' ' + (-r * Math.cos(b)).toFixed(2);
    }).join('L');
  // Set off: scorched ground, hotter towards the middle, a glowing edge and a shock wave running out to it. Not yet: a target.
  function BDRAW(a, m, G) {
    const z = BSIZE(a, m, G),
      part = f => BPATH(a, m, G, { px: z.px * f, ang: z.ang * f }),
      p = part(1),
      gone = a.gone(m.dd),
      q = a.proj(m.lat, m.lon),
      t = PLAIN(m),
      now = BSTILL.matches ? 0 : performance.now() / 1000,
      see = z.px > 90 ? 0.6 : 1, // a big one lets the land show through
      area = (d, c, o) => (d ? `<path d="${d}" fill="${c}" fill-opacity="${(o * see).toFixed(2)}" fill-rule="evenodd"/>` : ''),
      line = (d, c, w, o, more) =>
        d ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}"${more || ''}/>` : '',
      turn = (Math.atan2(q.y - G.y, q.x - G.x) * 180) / Math.PI,
      lean = a.P && a.P.stn ? '' : `rotate(${turn.toFixed(1)})scale(${Math.max(0.15, q.z).toFixed(2)} 1)rotate(${(-turn).toFixed(1)})`, // it lies on the globe
      spot = d => (q.z > 0.05 ? `<g transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})${lean}">${d}</g>` : '');
    if (!p[0]) return '';
    let o = `<g class="imk ibl" data-bl="${esc(m.id)}">`;
    if (gone) {
      o +=
        area(p[0], '#1c0803', 0.5) +
        area(p[0], '#ff4a12', 0.3) +
        area(part(0.68)[0], '#ff7a1a', 0.42) +
        area(part(0.38)[0], '#ffc247', 0.6);
      o += line(p[1], '#ff5a1a', 9, 0.35);
    } else o += area(p[0], '#ff7a1a', 0.16);
    if (m.id === SELM) o += line(p[1], '#d9fff2', 7, 0.75);
    o += line(p[1], '#06120e', 5, 0.65);
    if (gone) {
      o += line(p[1], '#ff9a3c', 2.8, 1);
      if (now) {
        const k = (now / 2.4 + m.lat) % 1,
          f = k < 0 ? k + 1 : k;
        o += line(part(0.12 + 0.88 * f)[1], '#fff0c2', (3.4 - 2 * f).toFixed(1), (0.95 * (1 - f * f)).toFixed(2));
      }
      const r = Math.max(9, Math.min(17, z.px * 0.45)) * (1 + 0.07 * Math.sin(now * 9));
      o += spot(
        `<path d="M${BSTAR}Z" transform="scale(${r.toFixed(2)})" fill="#fff3c4" stroke="#e0390b" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`
      );
    } else {
      o += line(p[1], '#ffc27a', 2.6, 1, ` stroke-dasharray="7 5" stroke-dashoffset="${((-now * 6) % 12).toFixed(1)}"`);
      const c = Math.min(z.px, 26),
        cross = `M${-c} 0H${-c * 0.35}M${c} 0H${c * 0.35}M0 ${-c}V${-c * 0.35}M0 ${c}V${c * 0.35}`;
      o += spot(line(cross, '#06120e', 4.5, 0.65) + line(cross, '#ffc27a', 2.2, 1) + '<circle r="2.6" fill="#ffc27a" stroke="#06120e"/>');
    }
    if (t && q.z > 0) {
      const mid = z.px > 60,
        r = q.x > 560,
        l = t + (m.radius ? ' \u00b7 ' + m.radius + ' km' : '');
      o += `<text class="lb" x="${(mid ? q.x : q.x + (r ? -1 : 1) * (z.px + 5)).toFixed(1)}" y="${(q.y + (mid ? 36 : 4)).toFixed(1)}" font-size="11" text-anchor="${mid ? 'middle' : r ? 'end' : 'start'}" style="fill:#ffe9d6;paint-order:stroke;stroke:#06120e;stroke-width:3px">${esc(l)}</text>`;
    }
    return o + '</g>';
  }
  /* ===== end of explosion circles ===== */
  window.INTEL_DRAW = function (a) {
    const ms = D().markers.filter(m => ATLAS.sn(m.sys) === a.sys && ATLAS.mpl({ ...m, pv: 2 }) === a.pl);
    if (!ms.length) return '';
    const gm = GM(),
      G = BGL(a);
    let o = ms
      .filter(m => m.kind === 'blast')
      .sort((x, y) => (y.radius || 0) - (x.radius || 0))
      .map(m => BDRAW(a, m, G))
      .join(''); // the biggest at the back
    ms.forEach(m => {
      if (m.kind === 'blast') return;
      const k = KINDS[m.kind] || KINDS.base,
        gone = a.gone(m.dd);
      const q = a.proj(m.lat, m.lon);
      if (q.z <= 0) return;
      const c = gone ? '#6a726f' : k[1];
      let ic = '';
      if (m.kind === 'base')
        ic = `<path d="M-2 8V-8" stroke="${c}" stroke-width="2"/><path d="M-2 -8h10l-3 3.5 3 3.5h-10Z" fill="${c}" stroke="#06120e" stroke-width="1"/>`;
      else if (m.kind === 'depot')
        ic = `<rect x="-6" y="-6" width="12" height="12" fill="${c}" stroke="#06120e" stroke-width="1.5"/><path d="M-6 -6L6 6M6 -6L-6 6" stroke="#06120e" stroke-width="1.2"/>`;
      else ic = `<path d="M0 -8L8 0L0 8L-8 0Z" fill="none" stroke="${c}" stroke-width="2.2"/><circle r="2.6" fill="${c}"/>`;
      if (gone) ic += '<path d="M-7 -7L7 7M7 -7L-7 7" stroke="#e0302f" stroke-width="2.2"/>';
      const lbl = (m.name || k[0]) + (gone ? ' \u00b7 DESTROYED' : '');
      const right = q.x > 560;
      o += `<g transform="translate(${q.x} ${q.y})" class="imk">${m.id === SELM ? '<circle r="14" fill="none" stroke="#d9fff2" stroke-dasharray="3 3"/>' : ''}${gm && !m.shared ? '<circle r="11.5" fill="none" stroke="#d9fff2" stroke-opacity=".45" stroke-dasharray="1.5 2.5"/>' : ''}${ic}<text class="lb" x="${right ? -12 : 12}" y="4" font-size="11" text-anchor="${right ? 'end' : 'start'}" style="fill:${gone ? '#a8b0ad' : '#ffe9d6'};paint-order:stroke;stroke:#06120e;stroke-width:3px">${esc(lbl)}</text></g>`;
    });
    return o;
  };
  window.INTEL_CLICK = function (a) {
    if (a.add) return false; // a mission site is being placed
    const L = D().markers;
    if (GM() && (PLACE || MOVE)) {
      let m;
      if (MOVE) {
        m = L.find(x => x.id === MOVE);
        if (m) {
          m.lat = a.u.la;
          m.lon = wrapLon(a.u.lo);
        }
      } else {
        m = {
          id: 'k' + nid(),
          sys: a.sys,
          pl: a.pl,
          lat: a.u.la,
          lon: wrapLon(a.u.lo),
          kind: PLACE,
          name: PLACE === 'blast' ? '' : KINDS[PLACE][0],
          note: '',
          radius: PLACE === 'blast' ? 5 : 0,
          dd: '',
          shared: false
        };
        L.push(m);
      }
      if (m) {
        SELM = m.id;
        put('marker', m, true);
      }
      PLACE = null;
      MOVE = null;
      ATLAS.intelMode(false);
      ATLAS.intelSide();
      return true;
    }
    const near = L.filter(m => ATLAS.sn(m.sys) === a.sys && ATLAS.mpl({ ...m, pv: 2 }) === a.pl);
    const hit =
      near.find(m => {
        const q = a.proj(m.lat, m.lon);
        return q.z > 0 && Math.hypot(q.x - a.u.x, q.y - a.u.y) < 14 && m.kind !== 'blast';
      }) ||
      (() => {
        // a circle: its middle or its edge, the smallest first
        const G = BGL(a);
        return near
          .filter(m => m.kind === 'blast' && a.proj(m.lat, m.lon).z > 0)
          .map(m => {
            const q = a.proj(m.lat, m.lon),
              d = Math.hypot(q.x - a.u.x, q.y - a.u.y),
              px = BSIZE(a, m, G).px;
            return { m, px, on: d < Math.max(14, Math.min(px + 5, 40)) || Math.abs(d - px) < 7 };
          })
          .filter(x => x.on)
          .sort((x, y) => x.px - y.px)
          .map(x => x.m)[0];
      })();
    if (hit) {
      SELM = hit.id;
      ATLAS.intelSide();
      return true;
    }
    return false;
  };
  window.INTEL_SIDE = function (a) {
    const gm = GM(),
      ms = D().markers.filter(m => ATLAS.sn(m.sys) === a.sys && ATLAS.mpl({ ...m, pv: 2 }) === a.pl);
    if (!gm && !ms.length) return '';
    let o = '<div class="sh">Intel markers</div>';
    if (gm)
      o += `<div class="row"><select data-ik="kind" aria-label="Marker type">${Object.keys(KINDS)
        .map(k => `<option value="${k}" ${(PLACE || 'base') === k ? 'selected' : ''}>${KINDS[k][0]}</option>`)
        .join(
          ''
        )}</select><button class="csbtn ${PLACE ? 'on' : ''}" data-ik="place">${PLACE ? 'Tap the planet\u2026' : 'Place marker'}</button></div>`;
    o += ms
      .map(m => {
        const k = KINDS[m.kind] || KINDS.base;
        return `<div class="mrow ${m.id === SELM ? 'on' : ''}" data-ik="sel" data-id="${esc(m.id)}"><b><span class="imdot" style="background:${k[1]}"></span> ${esc(m.name || k[0])}</b><small>${esc(k[0])} \u00b7 ${esc(status(m))}${gm && !m.shared ? ' \u00b7 GM only' : ''}</small></div>`;
      })
      .join('');
    if (gm && !ms.length) o += '<p class="hint">No markers on this world yet.</p>';
    const m = ms.find(x => x.id === SELM);
    if (m) {
      const k = KINDS[m.kind] || KINDS.base,
        blast = m.kind === 'blast';
      if (gm)
        o += `<div class="imed"><label class="f">Name<input data-ik="f" data-mf="name" maxlength="80" value="${esc(blast ? PLAIN(m) : m.name)}"${blast ? ' placeholder="Leave blank for just the circle"' : ''}></label>
<label class="f">Type<select data-ik="f" data-mf="kind">${Object.keys(KINDS)
          .map(x => `<option value="${x}" ${m.kind === x ? 'selected' : ''}>${KINDS[x][0]}</option>`)
          .join('')}</select></label>
${blast ? `<label class="f">Radius (km)<input data-ik="f" data-mf="radius" type="number" min="0" max="20000" step="any" value="${m.radius || ''}" placeholder="Leave blank for a plain circle"></label><p class="hint">The circle grows with this number. Small blasts are drawn bigger than life so you can see them.</p>` : ''}
<label class="f">${blast ? 'Set off on (yyyy-mm-dd)' : 'Destroyed from (yyyy-mm-dd)'}<input data-ik="f" data-mf="dd" inputmode="numeric" maxlength="10" placeholder="Leave blank if ${blast ? 'not set off yet' : 'still intact'}" value="${esc(dateText(m, 'dd'))}"></label>
<label class="f">Notes<textarea data-ik="f" data-mf="note" rows="3" maxlength="2000">${esc(m.note)}</textarea></label>
<label class="ck"><input type="checkbox" data-ik="f" data-mf="shared" ${m.shared ? 'checked' : ''}> Show to players</label>
<div class="row"><button class="csbtn ${MOVE === m.id ? 'on' : ''}" data-ik="move">${MOVE === m.id ? 'Tap the new spot\u2026' : 'Move marker'}</button><button class="csbtn" data-ik="del">Remove marker</button></div></div>`;
      else
        o += `<div class="imed"><b>${esc(m.name || k[0])}</b><div class="hint">${esc(k[0])} \u00b7 ${esc(status(m))}${blast && m.radius ? ' \u00b7 ' + m.radius + ' km' : ''}</div>${m.note ? `<div class="ibody">${esc(m.note)}</div>` : ''}</div>`;
    }
    return o;
  };
  const curMarker = () => D().markers.find(x => x.id === SELM);
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('#at-sd [data-ik]');
    if (!t) return;
    const ik = t.dataset.ik;
    if (ik === 'sel') {
      SELM = t.dataset.id;
      ATLAS.intelSide();
      return;
    }
    if (!GM()) return;
    if (ik === 'place') {
      const k = document.querySelector('#at-sd [data-ik="kind"]');
      PLACE = PLACE ? null : (k && k.value) || 'base';
      MOVE = null;
      ATLAS.intelMode(!!PLACE);
      ATLAS.intelSide();
    } else if (ik === 'move') {
      const m = curMarker();
      if (!m) return;
      MOVE = MOVE === m.id ? null : m.id;
      PLACE = null;
      ATLAS.intelMode(!!MOVE);
      ATLAS.intelSide();
    } else if (ik === 'del') {
      const m = curMarker();
      if (m && confirm('Remove "' + (m.name || 'this marker') + '"?')) {
        del('marker', m.id);
        SELM = null;
        ATLAS.intelSide();
      }
    }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (!t.closest || !t.closest('#at-sd') || t.dataset.ik !== 'f' || !GM()) return;
    const m = curMarker();
    if (!m || t.type === 'checkbox' || t.tagName === 'SELECT') return;
    const f = t.dataset.mf;
    if (f === 'radius') {
      const v = t.value === '' ? 0 : parseFloat(t.value);
      if (!Number.isFinite(v)) return;
      m.radius = Math.max(0, Math.min(20000, v));
    } else if (f === 'dd') {
      const v = dateIn(t, m);
      if (v === null) return;
      m.dd = v;
    } else m[f] = t.value;
    put('marker', m);
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (!t.closest || !t.closest('#at-sd')) return;
    if (t.dataset.ik === 'kind') {
      if (PLACE) PLACE = t.value;
      return;
    }
    if (t.dataset.ik !== 'f' || !GM()) return;
    const m = curMarker();
    if (!m) return;
    if (t.dataset.mf === 'dd') halfLeft(m, 'dd', '#at-sd [data-mf="dd"]');
    if (t.dataset.mf === 'shared') m.shared = t.checked;
    else if (t.dataset.mf === 'kind') {
      const plain = !m.name || Object.values(KINDS).some(x => x[0] === m.name);
      m.kind = t.value;
      if (plain) m.name = m.kind === 'blast' ? '' : KINDS[m.kind][0];
      if (m.kind === 'blast' && !m.radius) m.radius = 5;
    } else return;
    put('marker', m, true);
    ATLAS.intelSide();
  });

  // ---------- the tab ----------
  const render0 = render;
  render = function () {
    const on = S.tab === 'intel';
    if (on) S.tab = 'missions';
    try {
      render0();
    } finally {
      if (on) S.tab = 'intel';
    }
    const tabs = document.querySelector('#tabs');
    if (!tabs) return;
    if (on) tabs.querySelectorAll('.tab.on').forEach(b => b.classList.remove('on'));
    const b = h('button', {
      class: 'tab' + (on ? ' on' : ''),
      textContent: 'Intel',
      on: {
        click: () => {
          S.tab = 'intel';
          save();
          render();
        }
      }
    });
    const after =
      [...tabs.children].find(x => x.textContent.startsWith('Local Postings')) ||
      [...tabs.children].find(x => x.textContent === 'Operations');
    if (after) after.after(b);
    else tabs.append(b);
    if (!on) return;
    const app = document.querySelector('#app');
    app.textContent = '';
    const ss = document.querySelector('#secstrip');
    if (ss) ss.textContent = 'Intel';
    app.append(view());
  };
  if (NET) {
    const adopt0 = adopt;
    adopt = function (d) {
      if (d && d.intel) NETD = { reports: d.intel.reports || [], markers: d.intel.markers || [] };
      adopt0(d);
    };
    const listen = () => {
      if (es)
        es.addEventListener('intel', e => {
          try {
            take(JSON.parse(e.data));
          } catch (x) {}
        });
    };
    const connect0 = connect;
    connect = function () {
      connect0();
      listen();
    };
    if (es) listen();
  }
  try {
    if ((JSON.parse(localStorage.getItem('mercUI') || 'null') || {}).tab === 'intel') {
      S.tab = 'intel';
    }
  } catch (e) {}
  if (document.querySelector('#tabs .tab')) render(); // the page drew itself before this file ran
})();
/* ===== end of intel ===== */

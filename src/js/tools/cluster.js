// ---- Cluster tab (official sizes 2-40, missile or autocannon animation) ----
const CL_OFFICIAL = [2, 3, 4, 5, 6, 7, 9, 10, 12, 15, 20, 30, 40];
const CL_TABLE = {
  2: [1, 1, 1, 1, 2, 2, 3, 3, 4, 5, 6, 10, 12],
  3: [1, 1, 2, 2, 2, 2, 3, 3, 4, 5, 6, 10, 12],
  4: [1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 9, 12, 18],
  5: [1, 2, 2, 3, 3, 4, 5, 6, 8, 9, 12, 18, 24],
  6: [1, 2, 2, 3, 4, 4, 5, 6, 8, 9, 12, 18, 24],
  7: [1, 2, 3, 3, 4, 4, 5, 6, 8, 9, 12, 18, 24],
  8: [2, 2, 3, 3, 4, 4, 5, 6, 8, 9, 12, 18, 24],
  9: [2, 2, 3, 4, 5, 6, 7, 8, 10, 12, 16, 24, 32],
  10: [2, 3, 3, 4, 5, 6, 7, 8, 10, 12, 16, 24, 32],
  11: [2, 3, 4, 5, 6, 7, 9, 10, 12, 15, 20, 30, 40],
  12: [2, 3, 4, 5, 6, 7, 9, 10, 12, 15, 20, 30, 40]
};
const clHits = (size, roll) => CL_TABLE[roll][CL_OFFICIAL.indexOf(size)];
const CL_QUICK = [2, 3, 4, 5, 6, 10, 15, 20, 30, 40];
const CL = { anim: 'missile', size: 10, n: 1, mod: 0, dmg: 1, grp: false, last: null };
const DIEC = '⚀⚁⚂⚃⚄⚅';
function clusterView() {
  let busy = false;
  const A = h('div', { class: 'die' }),
    B = h('div', { class: 'die' });
  const first = CL.last ? CL.last.rolls[0] : null;
  dieFace(A, first ? first.a : 0);
  dieFace(B, first ? first.b : 0);
  const big = h('div', { class: 'dres' }),
    sub = h('div', { class: 'hint' }),
    dmg = h('div', { class: 'dverdict' }),
    rows = h('ul', { class: 'log' });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rain = h('div', { class: 'rain' + (CL.anim === 'ac' ? ' ac' : '') });
  for (let i = 0; i < 12; i++)
    rain.append(
      h('i', {
        class: 'amb',
        style: 'left:' + rnd(2, 98) + '%;animation-delay:-' + rnd(0, 2) + 's;animation-duration:' + rnd(1.4, 2.4) + 's'
      })
    );
  const tpl = document.createElement('template');
  tpl.innerHTML =
    "<svg class='tgt' viewBox='0 0 100 100' aria-hidden='true'><g fill='#1f2e38' stroke='#51707f' stroke-width='1.4' stroke-linejoin='round'><rect x='43' y='2' width='14' height='10' rx='2'/><polygon points='30,14 70,14 74,52 26,52'/><polygon points='18,18 28,16 26,60 16,62'/><polygon points='82,18 72,16 74,60 84,62'/><polygon points='32,54 48,54 46,98 30,98'/><polygon points='52,54 68,54 70,98 54,98'/></g></svg>";
  rain.append(tpl.content.firstElementChild, h('div', { class: 'gun' }), h('div', { class: 'ground' }));
  const clear = () => rain.querySelectorAll('.ms,.bu,.pl,.mz').forEach(x => x.remove());
  const launch = () => {
    clear();
    const L = CL.last;
    if (!L) return;
    const H = 260,
      W = rain.clientWidth || 600;
    // each rack fires at most 24 visible projectiles so big sizes stay readable
    const shown = L.size > 24 ? 24 : L.size;
    if (L.anim === 'ac') {
      const ox = 66,
        oy = H - 112,
        tx = W - 86;
      L.rolls.forEach((r, li) => {
        const t0 = li * 0.6,
          hitShown = Math.round((r.hits / L.size) * shown);
        rain.append(h('i', { class: 'mz', style: 'left:' + ox + 'px;top:' + oy + 'px;animation-delay:' + t0 + 's' }));
        for (let i = 0; i < shown; i++) {
          const hit = i < hitShown;
          let lx,
            ly,
            ground = false;
          if (hit) {
            lx = tx + rnd(-34, 34);
            ly = rnd(H - 122, H - 54);
          } else {
            const k = Math.random();
            if (k < 0.45) {
              lx = rnd(W * 0.4, tx - 62);
              ly = H - 18;
              ground = true;
            } else if (k < 0.8) {
              lx = rnd(tx - 50, W + 20);
              ly = rnd(10, H - 150);
            } else {
              lx = rnd(tx + 44, W + 20);
              ly = rnd(H - 120, H - 30);
            }
          }
          const dx = lx - ox,
            dy = ly - oy,
            a = (Math.atan2(dy, dx) * 180) / Math.PI,
            d = t0 + rnd(0, 0.07),
            dur = rnd(0.2, 0.36);
          rain.append(
            h('i', {
              class: 'pl' + (hit ? ' hit' : ' miss'),
              style:
                'left:' +
                ox +
                'px;top:' +
                oy +
                'px;--dx:' +
                dx +
                'px;--dy:' +
                dy +
                'px;--a:' +
                a +
                'deg;animation-delay:' +
                d +
                's;animation-duration:' +
                dur +
                's'
            })
          );
          if (hit || ground)
            rain.append(
              h('i', {
                class: 'bu sm ' + (hit ? 'hit' : 'miss'),
                style: 'left:' + lx + 'px;top:' + ly + 'px;animation-delay:' + (d + dur * 0.92) + 's'
              })
            );
        }
      });
      return;
    }
    L.rolls.forEach((r, li) => {
      const hitShown = Math.round((r.hits / L.size) * shown);
      for (let i = 0; i < shown; i++) {
        const hit = i < hitShown;
        const landX = hit ? rnd(0.36, 0.64) * W : Math.random() < 0.5 ? rnd(0.03, 0.27) * W : rnd(0.73, 0.97) * W;
        const land = hit ? rnd(H - 132, H - 52) : H - 18;
        const a = rnd(-10, 10),
          dy = land + 34,
          dx = -Math.tan((a * Math.PI) / 180) * dy;
        const d = li * 0.3 + rnd(0, 1),
          dur = rnd(0.55, 0.9);
        rain.append(
          h('i', {
            class: 'ms' + (hit ? ' hit' : ' miss'),
            style:
              'left:' +
              (landX - dx) +
              'px;--dx:' +
              dx +
              'px;--dy:' +
              dy +
              'px;--a:' +
              a +
              'deg;animation-delay:' +
              d +
              's;animation-duration:' +
              dur +
              's'
          })
        );
        rain.append(
          h('i', {
            class: 'bu ' + (hit ? 'hit' : 'miss'),
            style: 'left:' + landX + 'px;top:' + land + 'px;animation-delay:' + (d + dur * 0.93) + 's'
          })
        );
      }
    });
  };
  // full table, official sizes only
  const wrap = h('div', { class: 'tblw' }),
    th = h('tr'),
    tb = h('tbody'),
    cells = [],
    rowEls = [];
  th.append(h('th', { textContent: 'Roll' }));
  CL_OFFICIAL.forEach(s => th.append(h('th', { textContent: String(s), title: 'Select size ' + s, on: { click: () => setSize(s) } })));
  for (let r = 2; r <= 12; r++) {
    const tr = h('tr', {}, h('td', { textContent: String(r) }));
    cells[r] = [];
    CL_OFFICIAL.forEach(s => {
      const td = h('td', {
        textContent: String(clHits(s, r)),
        title: 'Simulate size ' + s + ', result ' + r,
        on: { click: () => simulate(s, r) }
      });
      cells[r].push(td);
      tr.append(td);
    });
    rowEls[r] = tr;
    tb.append(tr);
  }
  const paintTable = scroll => {
    const ci = CL_OFFICIAL.indexOf(CL.size);
    th.querySelectorAll('th').forEach((x, i) => x.classList.toggle('col', i === ci + 1));
    const rs = CL.last && CL.last.size === CL.size ? CL.last.rolls.map(r => r.res) : [];
    for (let r = 2; r <= 12; r++) {
      rowEls[r].classList.toggle('cur', rs.includes(r));
      cells[r].forEach((td, i) => {
        td.classList.toggle('col', i === ci);
        td.classList.toggle('hit', i === ci && rs.includes(r));
      });
    }
    if (scroll) {
      const t = th.children[ci + 1];
      if (t) wrap.scrollLeft = t.offsetLeft - wrap.clientWidth / 2 + t.offsetWidth / 2;
    }
  };
  // Click a table cell: use that size and that roll result, with the settings above
  const simulate = (size, r) => {
    if (busy) return;
    setSize(size);
    const hits = clHits(size, r),
      rolls = [];
    for (let i = 0; i < CL.n; i++) rolls.push({ a: 0, b: 0, nat: r, m: 0, res: r, hits, sim: true });
    CL.last = { anim: CL.anim, size, dmg: CL.dmg, grp: CL.grp, rolls };
    dieFace(A, 0);
    dieFace(B, 0);
    show();
    launch();
  };
  const grp5 = n => {
    const g = [];
    let x = n;
    while (x >= 5) {
      g.push(5);
      x -= 5;
    }
    if (x) g.push(x);
    return g.join(' + ');
  };
  const show = () => {
    const L = CL.last;
    rows.textContent = '';
    if (!L) {
      big.textContent = '—';
      sub.textContent = 'Set a size and press Fire';
      dmg.textContent = '';
      paintTable();
      return;
    }
    const tot = L.rolls.reduce((s, r) => s + r.hits, 0),
      all = L.size * L.rolls.length,
      unit = L.anim === 'ac' ? 'pellets' : 'missiles';
    big.textContent = tot;
    sub.textContent = 'of ' + all + ' ' + unit + ' hit · size ' + L.size + (L.rolls.length > 1 ? ' × ' + L.rolls.length : '');
    L.rolls.forEach((r, i) => {
      const d = r.hits * L.dmg;
      rows.append(
        h('li', {
          textContent:
            (L.rolls.length > 1 ? (L.anim === 'ac' ? 'Gun ' : 'Rack ') + (i + 1) + ':  ' : '') +
            (r.sim
              ? 'Table result ' + r.res + ' (selected)'
              : DIEC[r.a - 1] +
                ' ' +
                DIEC[r.b - 1] +
                '  rolled ' +
                r.nat +
                (r.m ? (r.m > 0 ? ' + ' : ' − ') + Math.abs(r.m) + ' = ' + r.res : '')) +
            '  →  ' +
            r.hits +
            ' hit' +
            (r.hits === 1 ? '' : 's') +
            '  ·  ' +
            d +
            ' damage' +
            (L.grp && d > 0 ? ' in 5-point groups (' + grp5(d) + ')' : '')
        })
      );
    });
    paintTable();
  };
  // controls
  const sizeIn = h('select', { 'aria-label': 'Cluster size', style: 'width:84px;text-align:center' });
  CL_OFFICIAL.forEach(k => sizeIn.append(h('option', { value: String(k), textContent: String(k) })));
  const setSize = v => {
    v = Number(v);
    CL.size = CL_OFFICIAL.includes(v) ? v : 2;
    sizeIn.value = String(CL.size);
    qb.forEach(([k, b]) => {
      b.classList.toggle('on', k === CL.size);
      b.setAttribute('aria-pressed', String(k === CL.size));
    });
    paintTable(true);
  };
  sizeIn.addEventListener('change', () => setSize(sizeIn.value));
  const qb = [],
    quick = h('div', { class: 'seg', role: 'group' });
  CL_QUICK.forEach(k => {
    const b = h('button', { type: 'button', textContent: String(k), on: { click: () => setSize(k) } });
    qb.push([k, b]);
    quick.append(b);
  });
  const nv = h('b', { textContent: String(CL.n), style: 'min-width:28px;text-align:center' });
  const setN = v => {
    CL.n = Math.max(1, Math.min(6, v));
    nv.textContent = String(CL.n);
  };
  const modIn = h('input', {
    type: 'number',
    min: -12,
    max: 12,
    value: CL.mod,
    placeholder: '0',
    'aria-label': 'Cluster roll modifier',
    style: 'width:80px',
    on: {
      input: e => {
        CL.mod = e.target.value;
      }
    }
  });
  const dmgIn = h('input', {
    type: 'number',
    min: 1,
    max: 20,
    value: CL.dmg,
    'aria-label': 'Damage per hit',
    style: 'width:80px',
    on: {
      input: e => {
        CL.dmg = Math.max(1, Math.floor(Number(e.target.value)) || 1);
      }
    }
  });
  const grpCb = h(
    'label',
    { class: 'ck' },
    h('input', {
      type: 'checkbox',
      checked: CL.grp,
      on: {
        change: e => {
          CL.grp = e.target.checked;
        }
      }
    }),
    h('span', { textContent: '5-point groups' })
  );
  const btn = h('button', { class: 'rollbtn', textContent: 'Fire' });
  btn.addEventListener('click', () => {
    if (busy) return;
    busy = true;
    btn.disabled = true;
    A.classList.add('rolling');
    B.classList.add('rolling');
    let n = 0;
    const iv = setInterval(() => {
      dieFace(A, dieRoll());
      dieFace(B, dieRoll());
      if (++n < 10) return;
      clearInterval(iv);
      A.classList.remove('rolling');
      B.classList.remove('rolling');
      const m = Math.trunc(Number(CL.mod)) || 0,
        rolls = [];
      for (let i = 0; i < CL.n; i++) {
        const a = dieRoll(),
          b = dieRoll(),
          nat = a + b,
          res = Math.max(2, Math.min(12, nat + m));
        rolls.push({ a, b, nat, m, res, hits: clHits(CL.size, res) });
      }
      CL.last = { anim: CL.anim, size: CL.size, dmg: CL.dmg, grp: CL.grp, rolls };
      {
        const tot = rolls.reduce((a, r) => a + r.hits, 0);
        announce(
          'CLUSTER',
          'Size ' +
            CL.size +
            '  ·  ' +
            rolls.map(r => r.nat + (r.m ? '→' + r.res : '')).join(', ') +
            ' rolled  ·  ' +
            rolls.map(r => r.hits).join(' + ') +
            ' = ' +
            tot +
            ' hits'
        );
      }
      dieFace(A, rolls[0].a);
      dieFace(B, rolls[0].b);
      busy = false;
      btn.disabled = false;
      show();
      launch();
    }, 70);
  });
  // animation type toggle (look only)
  const animSeg = h('div', { class: 'seg', role: 'group' }),
    abs = [];
  const onAnim = () =>
    abs.forEach(([k, b]) => {
      const a = CL.anim === k;
      b.classList.toggle('on', a);
      b.setAttribute('aria-pressed', String(a));
    });
  [
    ['missile', 'Missiles'],
    ['ac', 'Autocannon']
  ].forEach(([k, l]) => {
    const b = h('button', {
      type: 'button',
      textContent: l,
      on: {
        click: () => {
          if (busy || CL.anim === k) return;
          CL.anim = k;
          rain.classList.toggle('ac', k === 'ac');
          clear();
          onAnim();
        }
      }
    });
    abs.push([k, b]);
    animSeg.append(b);
  });
  onAnim();
  setSize(CL.size);
  show();
  const box = h('div');
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Cluster roll' }),
      h('div', { class: 'dh', textContent: 'Size (2 to 40)' }),
      h('div', { class: 'row', style: 'align-items:center' }, sizeIn, quick),
      h(
        'div',
        { class: 'row', style: 'margin-top:14px;align-items:flex-end' },
        h(
          'div',
          {},
          h('div', { class: 'dh', textContent: 'Rolls (racks or guns)' }),
          h(
            'div',
            { class: 'heatctl' },
            h('button', { type: 'button', textContent: '−', 'aria-label': 'Fewer', on: { click: () => setN(CL.n - 1) } }),
            nv,
            h('button', { type: 'button', textContent: '+', 'aria-label': 'More', on: { click: () => setN(CL.n + 1) } })
          )
        ),
        h('div', {}, h('div', { class: 'dh', textContent: 'Roll modifier' }), modIn),
        h('div', {}, h('div', { class: 'dh', textContent: 'Damage per hit' }), dmgIn),
        grpCb,
        btn
      ),
      h('p', {
        class: 'hint',
        textContent:
          'Each roll is its own 2D6. Modifiers: Artemis IV or Narc +2, AMS −4 (kept between 2 and 12). Damage per hit: SRM 2, LRM 1, LB-X pellets 1. Tick 5-point groups for LRM-style damage.'
      })
    )
  );
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('div', { class: 'dwrap' }, A, B, h('div', {}, big, sub, dmg)),
      rows,
      h('div', { style: 'margin-top:12px' }, rain),
      h('div', { class: 'dh', style: 'margin-top:12px', textContent: 'Animation' }),
      animSeg
    )
  );
  wrap.append(h('table', { class: 'cltbl' }, h('thead', {}, th), tb));
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Cluster hits table' }),
      wrap,
      h('p', {
        class: 'hint',
        textContent:
          'Sizes 2, 3, 4, 5, 6, 7, 9, 10, 12, 15, 20, 30 and 40 are copied from the official Cluster Hits Table. No other sizes are offered. Final results below 2 count as 2 and above 12 count as 12. Your size’s column and the rolled row light up. Click any cell to simulate that size and result using your settings above (type, number of rolls, damage per hit). Click a size at the top to select it.'
      })
    )
  );
  return box;
}

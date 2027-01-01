// ---- Hit location tab ----
const HL_NAMES = {
  HD: 'Head',
  CT: 'Center Torso',
  LT: 'Left Torso',
  RT: 'Right Torso',
  LA: 'Left Arm',
  RA: 'Right Arm',
  LL: 'Left Leg',
  RL: 'Right Leg'
};
const VEH_NAMES = { FR: 'Front', RR: 'Rear', LS: 'Left Side', RS: 'Right Side', TU: 'Turret' };
const HL_STD = {
  front: [null, null, 'CT', 'RA', 'RA', 'RL', 'RT', 'CT', 'LT', 'LL', 'LA', 'LA', 'HD'],
  left: [null, null, 'LT', 'LL', 'LA', 'LA', 'LL', 'LT', 'CT', 'RT', 'RA', 'RL', 'HD'],
  right: [null, null, 'RT', 'RL', 'RA', 'RA', 'RL', 'RT', 'CT', 'LT', 'LA', 'LL', 'HD']
};
const HL_PUNCH = {
  front: [null, 'LA', 'LT', 'CT', 'RT', 'RA', 'HD'],
  left: [null, 'LT', 'LT', 'CT', 'LA', 'LA', 'HD'],
  right: [null, 'RT', 'RT', 'CT', 'RA', 'RA', 'HD']
};
const HL_KICK = {
  front: [null, 'RL', 'RL', 'RL', 'LL', 'LL', 'LL'],
  left: [null, 'LL', 'LL', 'LL', 'LL', 'LL', 'LL'],
  right: [null, 'RL', 'RL', 'RL', 'RL', 'RL', 'RL']
};
const HL_VEH = {
  front: [null, null, 'FR', 'FR', 'FR', 'RS', 'FR', 'FR', 'FR', 'LS', 'TU', 'TU', 'TU'],
  rear: [null, null, 'RR', 'RR', 'RR', 'LS', 'RR', 'RR', 'RR', 'RS', 'TU', 'TU', 'TU'],
  left: [null, null, 'LS', 'LS', 'LS', 'FR', 'LS', 'LS', 'LS', 'RR', 'TU', 'TU', 'TU'],
  right: [null, null, 'RS', 'RS', 'RS', 'FR', 'RS', 'RS', 'RS', 'RR', 'TU', 'TU', 'TU']
};
const VEH_DAG = [3, 4, 5, 9];
const VEH_SIDE = { front: 'FR', rear: 'RR', left: 'LS', right: 'RS' };
const HL_SETS = { std: ['Weapon (2D6)', HL_STD, 2, 12], punch: ['Punch (1D6)', HL_PUNCH, 1, 6], kick: ['Kick (1D6)', HL_KICK, 1, 6] };
const HL_DIRS = [
  ['front', 'Front'],
  ['rear', 'Rear'],
  ['left', 'Left side'],
  ['right', 'Right side']
];
const HL_CTR = {
  HD: [120, 20],
  CT: [120, 90],
  LT: [70, 90],
  RT: [170, 90],
  LA: [28, 120],
  RA: [212, 120],
  LL: [98, 240],
  RL: [142, 240],
  FR: [120, 62],
  RR: [120, 276],
  LS: [51, 170],
  RS: [189, 170],
  TU: [120, 170]
};
const HIT = { target: 'mech', turret: true, type: 'std', dir: 'front', a: null, b: null, sum: null, hist: [] };
const hlCode = (t, type, dir, n, turret) => {
  if (t === 'veh') {
    const c = HL_VEH[dir][n];
    return c === 'TU' && turret === false ? VEH_SIDE[dir] : c;
  }
  const tb = HL_SETS[type][1][dir === 'rear' ? 'front' : dir];
  return tb ? tb[n] : null;
};
const hlIsCrit = (t, type, dir, n) =>
  t === 'veh' ? n === 2 || n === 12 || (n === 8 && (dir === 'left' || dir === 'right')) : type === 'std' && n === 2;
const hlName = (t, type, dir, n, turret) => {
  const c = hlCode(t, type, dir, n, turret);
  if (!c) return '';
  if (t === 'veh') return VEH_NAMES[c] + (VEH_DAG.includes(n) ? ' †' : '');
  return HL_NAMES[c] + (dir === 'rear' && ['CT', 'LT', 'RT'].includes(c) ? ' (rear)' : '');
};
const hlText = (t, type, dir, n, turret) => hlName(t, type, dir, n, turret) + (hlIsCrit(t, type, dir, n) ? ' · possible critical hit' : '');
function crosshair() {
  const t = document.createElement('template');
  t.innerHTML =
    "<svg viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' aria-hidden='true' style='vertical-align:-3px'><circle cx='12' cy='12' r='6.5'/><path d='M12 1v7M12 16v7M1 12h7M16 12h7'/></svg>";
  return t.content.firstElementChild;
}
function dollSvg(kind) {
  const t = document.createElement('template');
  const poly = pts => `<polygon class='p' points='${pts}'/>`;
  const grp = (loc, shape, txt) => `<g data-loc='${loc}'>${shape}${txt}</g>`;
  const lab = (x, y, s, extra) => `<text x='${x}' y='${y}' ${extra || ''}>${s}</text>`;
  const rr = (loc, x, y) => `<text class='rr' data-for='${loc}' x='${x}' y='${y + 13}' style='display:none'>REAR</text>`;
  if (kind === 'veh') {
    t.innerHTML =
      `<svg class='doll' viewBox='0 0 240 340' role='img' aria-label='Vehicle paper doll'>` +
      `<rect class='dec' x='72' y='96' width='96' height='148'/>` +
      grp('FR', poly('82,34 158,34 168,96 72,96'), lab(120, 70, 'FRONT')) +
      grp('RR', poly('72,244 168,244 158,306 82,306'), lab(120, 282, 'REAR')) +
      grp('LS', poly('34,50 68,50 68,290 34,290'), lab(51, 174, 'LEFT', `transform='rotate(-90 51 170)'`)) +
      grp('RS', poly('172,50 206,50 206,290 172,290'), lab(189, 174, 'RIGHT', `transform='rotate(90 189 170)'`)) +
      `<rect class='dec' x='114' y='84' width='12' height='46'/>` +
      grp('TU', `<circle class='p' cx='120' cy='170' r='44'/>`, lab(120, 174, 'TURRET', `style='font-size:10px'`)) +
      `</svg>`;
  } else {
    const part = (loc, pts, x, y, r) => grp(loc, poly(pts), lab(x, y, loc) + (r ? rr(loc, x, y) : ''));
    t.innerHTML =
      `<svg class='doll' viewBox='0 0 240 340' role='img' aria-label='BattleMech paper doll'>` +
      `<polygon class='dec' points='92,134 148,134 146,150 94,150'/>` +
      part('HD', '106,6 134,6 142,34 98,34', 120, 26) +
      part('CT', '96,42 144,42 150,98 142,136 98,136 90,98', 120, 86, 1) +
      part('LT', '56,48 88,44 86,98 94,136 66,130 50,92', 70, 86, 1) +
      part('RT', '184,48 152,44 154,98 146,136 174,130 190,92', 170, 86, 1) +
      part('LA', '14,58 50,52 46,120 42,178 20,184 8,118', 28, 124) +
      part('RA', '226,58 190,52 194,120 198,178 220,184 232,118', 212, 124) +
      part('LL', '82,148 118,148 117,238 114,326 74,326 78,240', 98, 244) +
      part('RL', '158,148 122,148 123,238 126,326 166,326 162,240', 142, 244) +
      `</svg>`;
  }
  return t.content.firstElementChild;
}
function hitView() {
  let rolling = false;
  const A = h('div', { class: 'die' }),
    B = h('div', { class: 'die' });
  let doll = dollSvg(HIT.target);
  const dollBox = h('div', { class: 'dollbox' }, doll);
  const swapDoll = () => {
    doll = dollSvg(HIT.target);
    dollBox.textContent = '';
    dollBox.append(doll);
  };
  const res = h('div', { class: 'dres' }),
    loc = h('div', { class: 'hloc' }),
    note = h('div', { class: 'hint' }),
    tb = h('tbody'),
    hl = h('ul', { class: 'log' }),
    ban = h('div', { class: 'banner' }),
    foot = h('p', { class: 'hint' }),
    hw = h('div', { class: 'hitwrap' }),
    mk = (...k) => {
      hw.append(...k);
      return hw;
    };
  const isV = () => HIT.target === 'veh';
  const cfg = () => (isV() ? HL_SETS.std : HL_SETS[HIT.type]);
  const two = () => cfg()[2] === 2;
  const code = () => (HIT.sum ? hlCode(HIT.target, HIT.type, HIT.dir, HIT.sum, HIT.turret) : null);
  const faces = () => {
    dieFace(A, HIT.a || 0);
    dieFace(B, two() ? HIT.b || 0 : 0);
    B.style.opacity = two() ? 1 : 0.25;
  };
  const paint = () => {
    const c = code();
    doll.querySelectorAll('[data-loc]').forEach(g => g.classList.toggle('hit', g.getAttribute('data-loc') === c));
    const rear = !isV() && HIT.dir === 'rear' && ['CT', 'LT', 'RT'].includes(c);
    doll.querySelectorAll('.rr').forEach(x => {
      x.style.display = rear && x.getAttribute('data-for') === c ? '' : 'none';
    });
    const special = !HIT.sum
      ? ''
      : isV()
        ? HIT.sum === 2
          ? 'crit'
          : HIT.sum === 12
            ? 'head'
            : VEH_DAG.includes(HIT.sum)
              ? 'motive'
              : ''
        : c === 'HD'
          ? 'head'
          : HIT.type === 'std' && HIT.sum === 2
            ? 'crit'
            : '';
    doll.classList.remove('fx-crit', 'fx-head', 'fx-motive');
    doll.querySelectorAll('.fx').forEach(x => x.remove());
    hw.classList.remove('bg-crit', 'bg-head', 'bg-motive');
    ban.textContent =
      special === 'crit'
        ? '✸ CRITICAL HIT ✸'
        : special === 'motive'
          ? '⚠ MOTIVE CHECK ⚠'
          : special === 'head'
            ? isV()
              ? HIT.turret
                ? '✸ TURRET CRITICAL ✸'
                : '✸ CRITICAL HIT ✸'
              : '☠ HEAD SHOT ☠'
            : '';
    ban.className = 'banner' + (special ? ' ' + special : '');
    res.className = 'dres' + (special ? ' ' + special : '');
    if (special) {
      void doll.getBoundingClientRect();
      doll.classList.add('fx-' + special);
      if (special !== 'motive') hw.classList.add('bg-' + special);
      const p = HL_CTR[c],
        cols =
          special === 'motive' ? ['#ffffff'] : special === 'crit' ? ['#ff5a5a', '#ffd34d', '#ffffff'] : ['#ffd34d', '#ffffff', '#ff9a3b'];
      const tp = document.createElement('template');
      tp.innerHTML =
        "<svg xmlns='http://www.w3.org/2000/svg'><g class='fx'>" +
        cols
          .map(
            (col, i) =>
              "<circle cx='" + p[0] + "' cy='" + p[1] + "' r='10' stroke='" + col + "' style='animation-delay:" + i * 0.18 + "s'/>"
          )
          .join('') +
        '</g></svg>';
      doll.append(tp.content.firstElementChild.firstElementChild);
      try {
        navigator.vibrate && navigator.vibrate(40);
      } catch (e) {}
    }
    res.textContent = HIT.sum || '—';
    loc.textContent = HIT.sum ? hlText(HIT.target, HIT.type, HIT.dir, HIT.sum, HIT.turret) : 'Roll to find the hit location';
    const nt = [];
    if (HIT.sum) {
      if (isV()) {
        if (hlIsCrit('veh', HIT.type, HIT.dir, HIT.sum)) nt.push('Possible critical hit.');
        if (VEH_DAG.includes(HIT.sum)) nt.push('† Possible motive system damage.');
        if (HIT.sum >= 10 && !HIT.turret) nt.push('No turret: the attacked side takes the hit.');
      } else {
        if (c === 'HD') nt.push('Head hit: check the pilot for damage.');
        if (HIT.type === 'std' && HIT.sum === 2) nt.push('Natural 2: roll for a possible critical hit.');
      }
    }
    note.textContent = nt.join(' ');
    Array.from(tb.children).forEach(tr => tr.classList.toggle('cur', Number(tr.dataset.n) === HIT.sum));
  };
  const buildTable = () => {
    tb.textContent = '';
    const lo = cfg()[2],
      hi = cfg()[3];
    for (let n = lo; n <= hi; n++) {
      const tr = h(
        'tr',
        {
          title: 'Tap to highlight this result',
          on: {
            click: () => {
              HIT.a = null;
              HIT.b = null;
              HIT.sum = n;
              faces();
              paint();
            }
          }
        },
        h('td', { textContent: String(n) }),
        h('td', {
          textContent: hlName(HIT.target, HIT.type, HIT.dir, n, HIT.turret) + (hlIsCrit(HIT.target, HIT.type, HIT.dir, n) ? ' *' : '')
        }),
        h('td', { class: 'hint', textContent: (lo === 2 ? Math.round((WAYS[n] / 36) * 100) : 17) + '%' })
      );
      tr.dataset.n = n;
      tb.append(tr);
    }
    foot.textContent = isV()
      ? 'Ground combat vehicle table (tracked, wheeled, hover). * Rolls of 2 and 12, and 8 on a side attack, can cause critical hits. † Possible motive system damage. A side attack uses the side being hit. VTOLs, naval and other types use different tables. Tap a row to highlight a result you rolled with physical dice.'
      : 'Standard biped ’Mech tables. * Natural 2 can cause a critical hit. Rear attacks that hit a torso strike its rear armor. Tap a row to highlight a result you rolled with physical dice.';
  };
  const drawHist = () => {
    hl.textContent = '';
    const dl = Object.fromEntries(HL_DIRS);
    HIT.hist.forEach(r =>
      hl.append(
        h('li', {
          textContent:
            (r.t === 'veh' ? 'Vehicle' : '’Mech') +
            '  ·  ' +
            dl[r.dir] +
            '  ·  ' +
            (r.t === 'veh' ? '2D6' : { std: '2D6', punch: 'Punch', kick: 'Kick' }[r.type]) +
            '  ·  ' +
            r.n +
            '  →  ' +
            hlName(r.t, r.type, r.dir, r.n, r.turret)
        })
      )
    );
  };
  const reset = () => {
    HIT.sum = null;
    HIT.a = null;
    HIT.b = null;
    buildTable();
    faces();
    paint();
  };
  const seg = (opts, get, set) => {
    const w = h('div', { class: 'seg', role: 'group' }),
      bs = [];
    const on = () =>
      bs.forEach(([k, b]) => {
        const a = get() === k;
        b.classList.toggle('on', a);
        b.setAttribute('aria-pressed', String(a));
      });
    opts.forEach(([k, l]) => {
      const b = h('button', {
        type: 'button',
        textContent: l,
        on: {
          click: () => {
            set(k);
            on();
            reset();
          }
        }
      });
      bs.push([k, b]);
      w.append(b);
    });
    on();
    return w;
  };
  const btn = h('button', { class: 'rollbtn', textContent: 'Roll hit location' });
  btn.addEventListener('click', () => {
    if (rolling) return;
    rolling = true;
    btn.disabled = true;
    A.classList.add('rolling');
    if (two()) B.classList.add('rolling');
    let n = 0;
    const iv = setInterval(() => {
      dieFace(A, dieRoll());
      if (two()) dieFace(B, dieRoll());
      if (++n < 10) return;
      clearInterval(iv);
      const a = dieRoll(),
        b = two() ? dieRoll() : 0;
      HIT.a = a;
      HIT.b = b;
      HIT.sum = a + b;
      A.classList.remove('rolling');
      B.classList.remove('rolling');
      faces();
      HIT.hist.unshift({ t: HIT.target, type: isV() ? 'std' : HIT.type, dir: HIT.dir, n: HIT.sum, turret: HIT.turret });
      HIT.hist = HIT.hist.slice(0, 8);
      {
        const r = HIT.hist[0];
        announce(
          'DAMAGE',
          (r.t === 'veh' ? 'Vehicle' : '’Mech') +
            '  ·  ' +
            Object.fromEntries(HL_DIRS)[r.dir] +
            '  ·  ' +
            (r.t === 'veh' ? '2D6' : { std: '2D6', punch: 'Punch', kick: 'Kick' }[r.type]) +
            '  ·  ' +
            r.n +
            '  →  ' +
            hlName(r.t, r.type, r.dir, r.n, r.turret)
        );
      }
      rolling = false;
      btn.disabled = false;
      paint();
      drawHist();
    }, 70);
  });
  const ctrl = h('div', { class: 'dgrid' });
  const buildCtrl = () => {
    ctrl.textContent = '';
    const dirSeg = seg(
      HL_DIRS,
      () => HIT.dir,
      v => {
        HIT.dir = v;
      }
    );
    if (isV()) {
      ctrl.append(
        h('div', {}, h('div', { class: 'dh', textContent: 'Attack direction' }), dirSeg, h('div', { style: 'margin-top:12px' }, btn)),
        h(
          'div',
          {},
          h('div', { class: 'dh', textContent: 'Turret' }),
          seg(
            [
              [true, 'Has turret'],
              [false, 'No turret']
            ],
            () => HIT.turret,
            v => {
              HIT.turret = v;
            }
          )
        )
      );
    } else {
      ctrl.append(
        h(
          'div',
          {},
          h('div', { class: 'dh', textContent: 'Attack type' }),
          seg(
            Object.keys(HL_SETS).map(k => [k, HL_SETS[k][0]]),
            () => HIT.type,
            v => {
              HIT.type = v;
            }
          ),
          h('div', { style: 'margin-top:12px' }, btn)
        ),
        h('div', {}, h('div', { class: 'dh', textContent: 'Attack direction' }), dirSeg)
      );
    }
  };
  const targetSeg = seg(
    [
      ['mech', 'BattleMech'],
      ['veh', 'Vehicle']
    ],
    () => HIT.target,
    v => {
      HIT.target = v;
      swapDoll();
      buildCtrl();
    }
  );
  buildCtrl();
  buildTable();
  faces();
  paint();
  drawHist();
  const box = h('div');
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Hit location' }),
      h('div', { class: 'dh', textContent: 'Target' }),
      targetSeg,
      h('div', { style: 'height:14px' }),
      ctrl
    )
  );
  box.append(
    h(
      'div',
      { class: 'sec' },
      mk(
        dollBox,
        h(
          'div',
          { class: 'hcol' },
          h('div', { class: 'dwrap' }, A, B, res),
          ban,
          loc,
          note,
          h(
            'table',
            { class: 'htbl' },
            h(
              'thead',
              {},
              h('tr', {}, h('th', { textContent: 'Roll' }), h('th', { textContent: 'Location' }), h('th', { textContent: 'Chance' }))
            ),
            tb
          ),
          foot
        )
      )
    )
  );
  box.append(h('div', { class: 'sec' }, h('h2', { textContent: 'Recent hits' }), hl));
  return box;
}

/* ===== jump routes ===== */
// The way between two systems and how long it takes, day by day.
// A jump covers 30 light years at most and takes no time. What takes time: the DropShip's burn between a world and the jump point (1 g, turning
// over half way), and charging the drive for the next jump at every stop. The JumpShip is taken to be charged when the trip starts.
// Burn: the time on the world's card; where the card has none, worked out from the star (jump point distances: MekHQ, The MegaMek Team) and the orbit.
// Charge: the star's recharge time with the jump sail. HOUSE RULE for recharge stations: 75% off at a station in Clan hands, 66% off at one the
// Star League built (2571 to 2780), 40% off at an Inner Sphere station, 25% off at a poor one: the best world of the system has tech rating D, F or none.
const RTOFF = { clan: 0.75, relic: 0.66, is: 0.4, poor: 0.25 },
  RTCC = 10; // RTCC: hours to change over to the next JumpShip of a command circuit
const RTJP =
  '347841 282065 229404 187118 153064 125563 103288 85198 70467 58438 48590 40506 33853 28365 23824 20060 16931 14324 12147 10325 8796 7510 6426 5511 4736 4079 3520 3045 2638 2291 1993 1738 1518 1328 1165 1023 900 794 701 620 550 488 434 386.5 344.8 308.2 275.9 247.3 222.1 199.7 179.9 162.3 146.6 132.7 120.2 109.1 99.1 90.2 82.2 75'
    .split(' ')
    .map(Number); // million km, B0 to M9
const RTTECH = /*@data src/data/route-tech.json*/;
const RT = (() => {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem('mutce-route') || '{}') || {};
  } catch (e) {}
  const t = x => (typeof x === 'string' ? x : '');
  return { a: t(d.a), b: t(d.b), pa: t(d.pa), pb: t(d.pb), d: '', cc: !!d.cc, av: d.av !== false, open: !!d.open, key: '', r: null };
})();
const RTSAVE = () => {
  try {
    localStorage.setItem('mutce-route', JSON.stringify({ a: RT.a, b: RT.b, pa: RT.pa, pb: RT.pb, cc: RT.cc, av: RT.av, open: RT.open }));
  } catch (e) {}
};
const RTCLAN = s => /^Clans?\b/.test((FAC[own(s)] || [''])[0]);
const RTHID = s => (typeof HIDG !== 'undefined' && HIDG.includes(s.n)) || SECRET.includes(s.n);
/*dp-rt*/ Object.assign(
  RTTECH,
  {
    Boulsi: 'C',
    Linden: 'D',
    Thazi: 'D',
    Wokha: 'C',
    Attenbrooks: 'A3052',
    Bazaar: 'A3052',
    'Cambridge Perimeter Defense Station': 'A3049',
    Ctesiphon: 'A3049A3063',
    Ghent: 'A3052',
    Harris: 'A3049',
    Kinbrace: 'A3049',
    Ramsey: 'A3049',
    Salonika: 'A3049A3063',
    'Santiago IV': 'A3052',
    'St. Jean': 'C2900D2921F3049',
    'Suda Bay': 'A3049A3063',
    'Transfer Facility 4': 'B2864A3049B3063',
    'Transfer Station J239H2': 'A3052',
    'Transfer Station P3': 'A3049',
    'Transfer Station P9': 'A3052',
    Trelleborg: 'A3049',
    Trinity: 'A3052',
    Wark: 'A3049',
    'Wolf Orbital 82': 'A3049',
    Kapoeta: 'AB2863C3029',
    Kebili: 'BC2846B3045',
    Shahhat: 'C',
    'SLSC M9III.2855 (Rest Stop)': 'CB3025',
    Castile: 'CD2841C3042',
    Córdoba: 'DF2845D3028',
    Granada: 'BC2840D2890C3034B3042',
    León: 'BC2844'
  },
  {
    Ammon: 'D',
    Arundel: 'C',
    Badlands: 'BC2840',
    Baltar: 'DC2760',
    Bamburgh: 'F',
    Barahona: 'F',
    Bougie: 'C',
    Cabanatuan: 'B',
    Cerignola: 'C',
    Coromodir: 'C',
    Culmia: 'C',
    Erdvynn: 'A',
    Feijo: 'D',
    Finmark: 'B',
    Gamlestolen: 'C',
    Guldra: 'AC3026',
    Hakkaido: 'BC2846',
    Hergazil: 'C',
    Hrafn: 'C',
    Isfahan: 'D',
    Itrom: 'CD2845C3026',
    Jeju: 'C',
    Johnson: 'B',
    Joshua: 'DF2842',
    'Ki Zoban': 'BC2897',
    Leh: 'F',
    Mackolla: 'B',
    Mearra: 'CD2909',
    Merlynpede: 'AB2845',
    Miyako: 'C',
    Mokpo: 'BC2851D2892',
    Odawara: 'BC2840D2910',
    Onverwacht: 'C',
    Raetia: 'DF2853',
    Revel: 'BC2850D2910',
    Salvende: 'C',
    Santiago: 'BC2844',
    Serenity: 'C',
    Shira: 'C',
    Simancas: 'DF2841',
    Tanz: 'DF2841',
    Tirabad: 'B',
    Tyrlon: 'C',
    Ugland: 'DF2854',
    Vinstra: 'DF2845',
    Waitur: 'C',
    Ålborg: 'C',
    Hamar: 'BC2842D2893C3043',
    Hofn: 'BC2842D2895C3043'
  },
  {
    'Arcadia (C)': 'C2786B3044',
    'Albion (C)': 'B2786C2880',
    Babylon: 'B2786',
    Circe: 'B2786',
    'Dagda (C)': 'B2786A3049',
    Eden: 'B2786A3049',
    'Radulov (Tanis (2600+), Alexandra, Stacha)': 'BA3045',
    'Atreus (C)': 'B2802',
    Barcella: 'B2802C2859',
    Bearclaw: 'A2802B3041',
    Brim: 'B2802',
    Colleen: 'B3067',
    Delios: 'B2802A3048',
    Foster: 'A2802',
    Gatekeeper: 'B2802A3043',
    'Glory (C)': 'A2802B2860',
    "Grant's Station": 'B2802A3041',
    Hector: 'B2802A3043',
    Hoard: 'B2802C2927D3042',
    Huntress: 'B2802A2973',
    Ironhold: 'B2802',
    Kirin: 'B2802A3045',
    Londerholm: 'C2802B2992A3046',
    Lum: 'C2821B2870A3042',
    Marshall: 'B2821',
    'New Kent': 'B2802A3049',
    'Niles (C)': 'B2802A3046',
    Paxon: 'B2802A3042',
    Priori: 'A2802B2920C3003',
    Roche: 'B2802A3042',
    Shadow: 'B2802A3040',
    'Sheridan (C)': 'B2802',
    'Strana Mechty': 'B2802',
    'Strato Domingo': 'B2802',
    Tamaron: 'A2802',
    Tathis: 'B2802C2934',
    'Tiber (C)': 'B2802C3044',
    Tokasha: 'B2802',
    Tranquil: 'B2802',
    Vinton: 'A2802',
    'York (C)': 'B2802A3049',
    'Zara (Homer (2850+))': 'B2802A3040'
  }
);
/*dp-end*/ const RTON = s => typeof on !== 'function' || !V.rg || on(s),
  RTRG = () => (V.rg ? (V.rg.dp ? 1 : 0) + (V.rg.hw ? 2 : 0) : 0); // the tables have one region only
const RTPH = () => (typeof PHV === 'function' ? PHV() : PHASES[V.ph]) || { b: '', t: '' };
const RTN = s => s.lb || s.n,
  RT1 = x => (Math.round(x * 10) / 10).toFixed(1);
function RTLET(n) {
  let l = '';
  const y = ATY();
  (RTTECH[n] || '').replace(/([A-F])(\d*)/g, (m, c, a) => {
    if (+(a || 0) <= y) l = c;
  });
  return l === 'E' ? 'F' : l;
}
function RTSL(s) {
  if (!s.sh) return false;
  let a = null;
  const y = ATY();
  for (const [b, c] of s.sh) {
    if (b > y) break;
    if (c) {
      if (a == null) a = b;
    } else a = null;
  }
  return a >= 2571 && a <= 2780;
}
// a stop: hours to charge, hours with the sail alone, and what helped
function RTCH(s) {
  const sail = parseInt(s.rc) || 176,
    st = RCS(s),
    has = !!st && st !== 'None';
  let off = 0,
    why = '';
  if (has) {
    const l = RTLET(s.n);
    [off, why] = RTCLAN(s)
      ? [RTOFF.clan, 'Clan station']
      : RTSL(s)
        ? [RTOFF.relic, ATY() < 2781 ? 'Star League station' : 'Star League relic']
        : /[ABC]/.test(l)
          ? [RTOFF.is, 'Inner Sphere station']
          : [RTOFF.poor, 'poor quality station'];
    why += ', ' + Math.round(off * 100) + '% off';
  }
  return { h: Math.round(sail * (1 - off)), sail, off, why };
}
function RTBURN(s, p) {
  if (!p) return 0;
  const m = /^([\d.]+) days?/.exec(p.jp || '');
  if (m) return +m[1];
  const host = p.sat || p.mof ? plOf(s.n).find(q => q.n === (p.sat || p.mof)) : null;
  if (host) return RTBURN(s, host);
  const c = /^([BAFGKM])(\d(?:\.\d)?)?/.exec(s.sp || ''),
    i = c ? 'BAFGKM'.indexOf(c[1]) * 10 + (c[2] ? +c[2] : 5) : 30,
    j = Math.min(58, Math.floor(i)),
    d = RTJP[j] + (RTJP[j + 1] - RTJP[j]) * (i - j);
  const giant = /I/.test((s.sp || '').replace(/IV|VI+/g, '')),
    o = giant ? 0 : (+p.au || 0) * 149.5979; // the published times to a giant's jump point leave the orbit out
  return Math.sqrt((Math.hypot(d, o) * 1e9) / 9.80665) / 43200;
}
// worlds one can leave from or land on: where people live first
function RTPL(s) {
  const P = plOf(s.n).filter(p => !p.belt && !p.stn),
    L = [];
  P.forEach(p => {
    L.push(p);
    (p.mb || []).forEach(m => {
      if (m.mark || m.pp) L.push(Object.assign({}, m, { sat: p.n }));
    });
  });
  const v = p => (p.mark ? 4 : 0) + (p.cap ? 2 : 0) + (p.pp ? 1 : 0);
  return L.map((p, i) => ({ p, i, v: v(p) })).sort((a, b) => b.v - a.v || a.i - b.i);
}
function RTPICK(s, k) {
  const L = RTPL(s);
  if (k === '-') return null;
  const f = L.find(x => x.p.n === k);
  return f ? f.p : L.length && L[0].v ? L[0].p : null;
}
function RTFIND(a, b) {
  const N = SYS.length,
    ix = new Map(SYS.map((s, i) => [s, i])),
    D = new Float64Array(N).fill(Infinity),
    B = new Int32Array(N).fill(-1),
    H = [],
    rg = s => s.rg || 'is',
    ra = rg(a),
    rb = rg(b),
    lone = new Map();
  SYS.forEach(s => {
    if (s.far && s.far.d <= 60)
      [
        [s, s.far.s],
        [s.far.s, s]
      ].forEach(([x, y]) => (lone.get(x) || lone.set(x, []).get(x)).push([y, s.far.d]));
  });
  const put = (d, i) => {
      H.push([d, i]);
      let c = H.length - 1;
      while (c) {
        const p = (c - 1) >> 1;
        if (H[p][0] <= H[c][0]) break;
        [H[p], H[c]] = [H[c], H[p]];
        c = p;
      }
    },
    pop = () => {
      const t = H[0],
        e = H.pop();
      if (H.length) {
        H[0] = e;
        let c = 0;
        for (;;) {
          let l = 2 * c + 1;
          if (l >= H.length) break;
          if (l + 1 < H.length && H[l + 1][0] < H[l][0]) l++;
          if (H[c][0] <= H[l][0]) break;
          [H[l], H[c]] = [H[c], H[l]];
          c = l;
        }
      }
      return t;
    };
  const ok = s => s === b || s === a || (s.rc && (RTON(s) || rg(s) === ra || rg(s) === rb) && !RTHID(s)),
    A = ix.get(a),
    Z = ix.get(b);
  D[A] = 0;
  put(0, A);
  while (H.length) {
    const [d, i] = pop();
    if (d > D[i]) continue;
    if (i === Z) break;
    const u = SYS[i],
      w = i === A ? 0 : RT.cc ? RTCC : RTCH(u).h;
    const go = (v, ly, x) => {
      const j = ix.get(v);
      if (j == null || !ok(v)) return;
      const c = d + w + x + ly * 0.001 + (RT.av && v !== b && RTCLAN(v) ? 1e6 : 0);
      if (c < D[j]) {
        D[j] = c;
        B[j] = i;
        put(c, j);
      }
    };
    u.nb.forEach(v => go(v, Math.hypot(u.sx - v.sx, u.sy - v.sy), 0));
    (lone.get(u) || []).forEach(([v, ly]) => go(v, ly, ly > 30 ? 176 : 0));
  }
  if (D[Z] === Infinity) return null;
  const o = [];
  for (let i = Z; i >= 0; i = B[i]) o.unshift(SYS[i]);
  return o;
}
const RTDAY = () => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(RT.d);
  if (m) return Date.UTC(+m[1], m[2] - 1, +m[3]);
  const x = PD(campDate());
  if (x && (V.v49 || phaseFor(campDate()) === V.ph)) return Date.UTC(x.y, x.m - 1, x.d || 1);
  const b = String(RTPH().b || ''),
    mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].findIndex(m => b.startsWith(m));
  return Date.UTC(ATY(), Math.max(0, mo), 1);
}; // the chart shows another time than the campaign date: leave then
const RTISO = t => new Date(t).toISOString().slice(0, 10),
  RTDT = t => {
    const d = new Date(t);
    return (
      d.getUTCDate() +
      ' ' +
      ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] +
      ' ' +
      d.getUTCFullYear()
    );
  };
// the trip as a list of legs: burn out, one charge per stop, burn in
function RTRIP() {
  const a = RT.a && sysBy(RT.a),
    b = RT.b && sysBy(RT.b);
  if (!a || !b) return null;
  if (a === b) return { err: 'Both ends are the same system. No jump needed.' };
  const pa = RTPICK(a, RT.pa),
    pb = RTPICK(b, RT.pb),
    key = [a.n, b.n, pa && pa.n, pb && pb.n, V.ph, !!V.v49, RT.cc, RT.av, CBV, RTRG()].join('|');
  if (key !== RT.key) {
    RT.key = key;
    const P = RTFIND(a, b);
    if (!P) RT.r = { err: 'No route. No chain of jumps of 30 light years or less reaches ' + RTN(b) + '.' };
    else {
      let t = 0,
        ly = 0,
        jumps = 0,
        burn = 0,
        wait = 0;
      const L = [],
        add = (k, d, o) => {
          L.push(Object.assign({ k, t, d }, o));
          t += d;
        };
      if (pa) {
        const d = RTBURN(a, pa);
        burn += d;
        add('out', d, { s: a, p: pa });
      }
      for (let i = 1; i < P.length; i++) {
        const s = P[i],
          d = Math.hypot(s.sx - P[i - 1].sx, s.sy - P[i - 1].sy);
        ly += d;
        jumps++;
        if (d > 30) {
          jumps++;
          const w = (RT.cc ? RTCC : 176) / 24;
          wait += w;
          add('deep', w, { ly: d / 2, s });
        }
        if (i < P.length - 1) {
          const c = RTCH(s),
            w = (RT.cc ? RTCC : c.h) / 24;
          wait += w;
          add('stop', w, { s, c, ly: d > 30 ? d / 2 : d });
        } else {
          const w = RTBURN(b, pb);
          burn += w;
          add('in', w, { s: b, p: pb, ly: d > 30 ? d / 2 : d });
        }
      }
      RT.r = { P, L, t, ly, jumps, burn, wait, a, b, pa, pb, clan: P.slice(1, -1).filter(RTCLAN).length };
    }
  }
  return RT.r;
}
const RTDN = t => Math.floor(t + 1e-6) + 1,
  RTDY = n => n + ' day' + (n === 1 ? '' : 's');
function RTROWS(r) {
  const t0 = RTDAY(),
    at = t => [RTDN(t), RTDT(t0 + Math.floor(t + 1e-6) * 864e5)],
    R = [];
  r.L.forEach(l => {
    const n = RTN(l.s);
    if (l.k === 'out') R.push([...at(l.t), 'Lift off from ' + l.p.n, `Burn to the jump point, ${RT1(l.d)} days at 1 g`, l.s.n]);
    else if (l.k === 'deep')
      R.push([
        ...at(l.t),
        'Jump to a stop in deep space, ' + RT1(l.ly) + ' ly',
        RT.cc
          ? 'A charged JumpShip is waiting. About 10 hours to change over'
          : 'No star here. The drive charges from the ship\u2019s own engine, 176 hours (' + RT1(l.d) + ' days)',
        ''
      ]);
    else if (l.k === 'stop')
      R.push([
        ...at(l.t),
        `Jump to ${n}, ${RT1(l.ly)} ly`,
        (RT.cc
          ? 'A charged JumpShip is waiting. About 10 hours to change over'
          : l.c.off
            ? `Charge ${l.c.h} hours (${RT1(l.d)} days) instead of ${l.c.sail}: ${l.c.why}`
            : `Charge ${l.c.h} hours (${RT1(l.d)} days) with the jump sail`) + (RTCLAN(l.s) ? '. Held by ' + FAC[own(l.s)][0] : ''),
        l.s.n,
        RTCLAN(l.s)
      ]);
    else
      R.push([
        ...at(l.t),
        `Jump to ${n}, ${RT1(l.ly)} ly`,
        l.p ? `Burn in to ${l.p.n}, ${RT1(l.d)} days at 1 g` : 'Arrive at the jump point',
        l.s.n
      ]);
  });
  if (r.pb) R.push([...at(r.t), 'Land on ' + r.pb.n, 'End of the trip', r.b.n]);
  return R;
}
function RTBAR(r) {
  const T = Math.max(r.t, 0.01),
    step = [1, 2, 5, 7, 14, 28, 56, 112, 364].find(x => T / x <= 8) || 728;
  let o = '<div class="rtbar" aria-hidden="true">';
  r.L.forEach(l => {
    const w = (l.d / T) * 100;
    if (w <= 0) return;
    const b = l.k === 'out' || l.k === 'in';
    o += `<i class="${b ? 'b' : 'c'}" style="width:${w.toFixed(3)}%" title="${E(b ? 'Burn, ' + RT1(l.d) + ' days' : 'Charging at ' + (l.k === 'deep' ? 'a deep-space stop' : RTN(l.s)) + ', ' + RT1(l.d) + ' days')}">${w > 6 ? `<span>${b ? 'Burn' : E(l.k === 'deep' ? 'Deep space' : RTN(l.s))}</span>` : ''}</i>`;
  });
  o += '</div><div class="rttick" aria-hidden="true">';
  for (let d = 0; d < T - step * 0.35; d += step)
    o += `<span style="left:${((d / T) * 100).toFixed(2)}%">${d ? '' : 'Day '}${d + 1}</span>`;
  return o + '</div>';
}
const RTENDS = r => [r.pa ? r.pa.n : RTN(r.a) + ' jump point', r.pb ? r.pb.n : RTN(r.b) + ' jump point'];
function RTOUT() {
  const r = RTRIP();
  if (!r)
    return `<p class="hint">${RT.a || RT.b ? 'Now pick the other end.' : 'Pick where the trip starts and where it ends.'} You can also tap a system on the chart and use Travel from here or Travel to here on its card.</p>`;
  if (r.err) return `<p class="hint">${E(r.err)}</p>`;
  const [x, y] = RTENDS(r),
    n = Math.max(1, Math.ceil(r.t - 1e-6));
  return `<div class="rtsum"><b>${RTDY(n)}</b><span>${E(x)} to ${E(y)}<br>Arrives ${RTDT(RTDAY() + Math.floor(r.t + 1e-6) * 864e5)}</span></div><p class="hint">${r.jumps} jump${r.jumps === 1 ? '' : 's'}, ${RT1(r.ly)} light years. ${RT1(r.burn)} days under thrust, ${RT1(r.wait)} days ${RT.cc ? 'changing ships' : 'charging the drive'}.</p>${r.clan ? `<p class="hint rtw">${RT.av ? 'There is no way around: ' : ''}${r.clan} of the stops ${r.clan === 1 ? 'is' : 'are'} in Clan hands.</p>` : ''}${RTBAR(r)}<ol class="rtl">${RTROWS(
    r
  )
    .map(
      ([d, dt, t, det, sn, w]) =>
        `<li class="${w ? 'w' : ''}"><span class="rtd"><b>Day ${d}</b>${dt}</span><span class="rtx">${sn ? `<button type="button" data-rts="${E(sn)}">${E(t)}</button>` : `<b>${E(t)}</b>`}<small>${E(det)}</small></span></li>`
    )
    .join(
      ''
    )}</ol><div class="row"><button type="button" class="csbtn" data-rt="fit">Show on the chart</button><button type="button" class="csbtn" data-rt="copy">Copy the timeline</button></div><p class="hint" id="rt-msg" role="status">Owners and stations as charted for ${E(RTPH().t)}. The JumpShip starts with a charged drive.</p>`;
}
function RTTEXT(r) {
  const [x, y] = RTENDS(r);
  return (
    `${x} to ${y}: ${RTDY(Math.max(1, Math.ceil(r.t - 1e-6)))}, ${r.jumps} jump${r.jumps === 1 ? '' : 's'}, ${RT1(r.ly)} ly\n` +
    RTROWS(r)
      .map(q => `Day ${q[0]} (${q[1]}): ${q[2]}. ${q[3]}.`)
      .join('\n')
  );
}
// the panel under the chart. The fields stay as they are while somebody types in them; only the result is drawn again
function RTSEL(k) {
  const s = RT[k] && sysBy(RT[k]);
  if (!s) return '';
  const L = RTPL(s),
    c = RTPICK(s, RT['p' + k]);
  if (!L.length) return '';
  const op = x => `<option value="${E(x.p.n)}"${c && c.n === x.p.n ? ' selected' : ''}>${E(x.p.n)}</option>`,
    a = L.filter(x => x.v),
    b = L.filter(x => !x.v);
  return `<select id="rt-p${k}" data-rtp="${k}" aria-label="${k === 'a' ? 'World the trip starts from' : 'World the trip ends on'}">${a.map(op).join('')}<option value="-"${c ? '' : ' selected'}>Jump point only</option>${b.length ? `<optgroup label="Nobody lives here">${b.map(op).join('')}</optgroup>` : ''}</select>`;
}
const RTH = new Set(); // the field somebody is in, until a moment after they leave it. A change at the table takes the page apart for a moment, and what is half typed has to live through that
function RTUI() {
  const el = $('#at-rt');
  if (!el) return;
  el.hidden = V.l !== 'sec';
  if (el.hidden) return;
  if (!el.firstChild) {
    el.innerHTML = `<button type="button" class="rth" data-rt="open"><span>Travel time and jump route</span><i id="rt-hs"></i><em aria-hidden="true"></em></button><div id="rt-b"><div class="rtf"><div class="rtq"><label for="rt-a">From</label><input id="rt-a" data-rtq="a" type="search" placeholder="System or world" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="rt-la"><div class="rtls" id="rt-la" role="listbox" hidden></div><span id="rt-sa"></span></div><button type="button" class="csbtn rtsw" data-rt="swap" title="Swap start and end" aria-label="Swap start and end">\u21c4</button><div class="rtq"><label for="rt-b2">To</label><input id="rt-b2" data-rtq="b" type="search" placeholder="System or world" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="rt-lb"><div class="rtls" id="rt-lb" role="listbox" hidden></div><span id="rt-sb"></span></div><div class="rtq rtdt"><label for="rt-d">Leaving on</label><input id="rt-d" type="date" min="2700-01-01" max="3200-12-31"></div></div><div class="rto"><label><input type="checkbox" id="rt-av"> Stay out of Clan space if there is a way around</label><label><input type="checkbox" id="rt-cc"> Command circuit: a charged JumpShip waits at every stop</label></div><div id="rt-o"></div></div>`;
  }
  const A = document.activeElement,
    put = (id, v) => {
      const x = $(id);
      if (x && x !== A && !RTH.has(x.id) && x.value !== v) x.value = v;
    },
    h = el.querySelector('.rth');
  const nm = n => {
    const s = n && sysBy(n);
    return s ? RTN(s) : '';
  };
  h.setAttribute('aria-expanded', String(RT.open));
  $('#rt-b').hidden = !RT.open;
  h.querySelector('em').textContent = RT.open ? '\u25be' : '\u25b8';
  put('#rt-a', nm(RT.a));
  put('#rt-b2', nm(RT.b));
  put('#rt-d', RTISO(RTDAY()));
  $('#rt-av').checked = RT.av;
  $('#rt-cc').checked = RT.cc;
  ['a', 'b'].forEach(k => {
    const q = $('#rt-s' + k);
    if (!q.contains(A)) {
      const w = RTSEL(k);
      if (q.dataset.h !== w) {
        q.innerHTML = w;
        q.dataset.h = w;
      }
    }
  });
  const r = RTRIP();
  $('#rt-hs').textContent = r && !r.err && !RT.open ? RTDY(Math.max(1, Math.ceil(r.t - 1e-6))) + ', ' + RTENDS(r).join(' to ') : '';
  if (RT.open) {
    const w = RTOUT(),
      o = $('#rt-o');
    if (o.dataset.h !== w) {
      o.innerHTML = w;
      o.dataset.h = w;
    }
  }
}
function RTFINDN(q) {
  const n = qn(q),
    L = qFind(q)
      .filter(s => sysBy(s.n) && s.rc)
      .map(s => ({ s })),
    W = [];
  if (n.length > 1)
    for (const s of SYS) {
      if (!s.rc || !sysBy(s.n) || L.some(x => x.s === s)) continue;
      for (const p of plOf(s.n))
        if ((p.mark || p.cap || p.pp) && !p.stn && qn(p.n).startsWith(n)) {
          W.push({ s, p, x: qn(p.n) === n });
          break;
        }
      if (W.length > 40) break;
    }
  const ex = x => (x.p ? x.x : qn(x.s.n) === n || (x.s.lb && qn(x.s.lb) === n));
  return [...L.filter(ex), ...W.filter(ex), ...L.filter(x => !ex(x)), ...W.filter(x => !ex(x))].slice(0, 8);
}
function RTBOX(k, q) {
  const box = $(k === 'a' ? '#rt-la' : '#rt-lb'),
    inp = $(k === 'a' ? '#rt-a' : '#rt-b2');
  if (!box) return;
  const L = q ? RTFINDN(q) : [];
  box.hidden = !q;
  inp.setAttribute('aria-expanded', String(!!q));
  box.innerHTML = !q
    ? ''
    : L.length
      ? L.map(
          ({ s, p }, i) =>
            `<button type="button" role="option" aria-selected="${!i}" class="${i ? '' : 'on'}" data-rtk="${k}" data-rtn="${E(s.n)}"${p ? ` data-rtw="${E(p.n)}"` : ''}>${p ? E(p.n) + ' in ' + E(RTN(s)) : E(RTN(s)) + (s.lb && s.n.replace(/ \(.*/, '') !== s.lb ? ' (' + E(s.n.replace(/ \(.*/, '')) + ')' : '')}<small>${E((FAC[own(s)] || ['Unreported'])[0])}</small></button>`
        ).join('')
      : '<div class="none">No system or world by that name.</div>';
}
function RTSET(k, n, w) {
  const s = n && sysBy(n);
  RT[k] = s ? s.n : '';
  RT['p' + k] = w || '';
  RT.open = true;
  RTSAVE();
  RTBOX(k, '');
  const i = $(k === 'a' ? '#rt-a' : '#rt-b2');
  if (i) i.value = s ? RTN(s) : '';
  RTUI();
  RTFIT();
}
function RTFIT() {
  const r = RTRIP();
  if (!r || r.err) {
    draw();
    return;
  }
  const X = r.P.map(s => s.sx),
    Y = r.P.map(s => s.sy),
    x = Math.min(...X),
    y = Math.min(...Y),
    w = Math.max(45, (Math.max(...X) - x) * 1.35, ((Math.max(...Y) - y) * 1.4) / 0.75);
  r.P.forEach(s => {
    if (!RTON(s)) V.rg[s.rg || 'is'] = 1;
  });
  vb.w = w;
  vb.h = w * 0.75;
  vb.x = (x + Math.max(...X)) / 2 - w / 2;
  vb.y = (y + Math.max(...Y)) / 2 - vb.h / 2;
  draw();
  chrome();
}
// the route on the chart, with the day the ship is at each stop
function RTSVG() {
  if (!RT.open) return '';
  const r = RTRIP();
  if (!r || r.err) return '';
  const k = vb.w / 100,
    P = r.P,
    day = new Map();
  r.L.forEach(l => {
    if (l.k !== 'deep') day.set(l.s, RTDN(l.t));
  });
  day.set(r.a, 1);
  let o = '<g class="rtg" style="pointer-events:none">';
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1],
      b = P[i],
      far = Math.hypot(a.sx - b.sx, a.sy - b.sy) > 30;
    o += `<line x1="${a.sx}" y1="${a.sy}" x2="${b.sx}" y2="${b.sy}" stroke="#06120e" stroke-width="${1.1 * k}" stroke-linecap="round"/><line x1="${a.sx}" y1="${a.sy}" x2="${b.sx}" y2="${b.sy}" stroke="#ffd24a" stroke-width="${0.5 * k}" stroke-linecap="round"${far ? ` stroke-dasharray="${1.4 * k} ${1.2 * k}"` : ''}/>`;
  }
  P.forEach((s, i) => {
    const e = !i || i === P.length - 1,
      R = (e ? 1.9 : 1.35) * k,
      q = P[Math.max(0, i - 1)],
      n = P[Math.min(P.length - 1, i + 1)],
      up = Math.abs(n.sy - q.sy) > Math.abs(n.sx - q.sx) * 0.8;
    o += `<circle cx="${s.sx}" cy="${s.sy}" r="${R}" fill="none" stroke="#ffd24a" stroke-width="${0.45 * k}"/>`;
    if (e || P.length <= 14 || !(i % 2))
      o += `<text class="lb rtlb" x="${up ? s.sx + R + 0.9 * k : s.sx}" y="${up ? s.sy + 0.6 * k : s.sy - R - 0.9 * k}" font-size="${1.8 * k}" text-anchor="${up ? 'start' : 'middle'}" style="fill:#ffd24a;stroke:#06120e;stroke-width:${0.5 * k};paint-order:stroke">DAY ${day.get(s) || 1}</text>`;
    if (vb.w > 150 && V.sel !== s.n && !mc(s.n) && !(s.core && vb.w <= 420) && (e || P.length <= 9))
      o += `<text class="lb rtlb" x="${s.sx}" y="${s.sy + R + 2 * k}" font-size="${1.6 * k}" text-anchor="middle" style="stroke:#06120e;stroke-width:${0.45 * k};paint-order:stroke">${E(RTN(s))}</text>`;
  });
  return o + '</g>';
}
secSvg = (
  f => () =>
    f() + RTSVG()
)(secSvg);
side = (f => () => {
  f();
  if (V.l === 'sec') {
    const b = $('#at-sd').querySelector('[data-enter]'),
      n = b && b.dataset.enter,
      s = n && sysBy(n);
    if (s && s.rc)
      b.parentNode.insertAdjacentHTML(
        'beforeend',
        `<button type="button" class="csbtn" data-rtgo="a" data-rtn="${E(n)}">Travel from here</button><button type="button" class="csbtn" data-rtgo="b" data-rtn="${E(n)}">Travel to here</button>`
      );
  }
  RTUI();
})(side);
// the card of a system says what its station saves
sysInfo = (f => s => {
  const h = f(s),
    c = s.rc && RTCH(s);
  return c && c.off
    ? h.replace(
        /(<span>Recharge station<\/span><b>[^<]*<\/b><\/div>)/,
        (m, x) => x + `<div class="k"><span>Recharge at the station</span><b>${c.h} h (${E(c.why)})</b></div>`
      )
    : h;
})(sysInfo);
document.addEventListener('click', e => {
  const q =
    e.target.closest && e.target.closest('#atlas-root [data-rt],#atlas-root [data-rtk],#atlas-root [data-rtgo],#atlas-root [data-rts]');
  if (!q) {
    if (ROOT && !(e.target.closest && e.target.closest('.rtq')))
      ROOT.querySelectorAll('.rtls').forEach(x => {
        x.hidden = true;
      });
    return;
  }
  const d = q.dataset;
  if (d.rtk) RTSET(d.rtk, d.rtn, d.rtw);
  else if (d.rtgo) {
    RTSET(d.rtgo, d.rtn);
    side();
    const el = $('#at-rt');
    if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  } else if (d.rts) {
    const s = sysBy(d.rts);
    if (s) {
      V.sel = s.n;
      draw();
      side();
    }
  } else if (d.rt === 'open') {
    RT.open = !RT.open;
    if (RT.open && !RT.a && !RT.b && V.sel) {
      const s = sysBy(V.sel);
      if (s && s.rc) RT.a = s.n;
    }
    RTSAVE();
    RTUI();
    draw();
  } else if (d.rt === 'swap') {
    [RT.a, RT.b, RT.pa, RT.pb] = [RT.b, RT.a, RT.pb, RT.pa];
    RTSAVE();
    RTUI();
    draw();
  } else if (d.rt === 'fit') {
    RTFIT();
    M.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  } else if (d.rt === 'copy') {
    const r = RTRIP(),
      say = t => {
        const m = $('#rt-msg');
        if (m) m.textContent = t;
      };
    if (r && !r.err)
      try {
        navigator.clipboard.writeText(RTTEXT(r)).then(
          () => say('Timeline copied.'),
          () => say('This browser did not allow copying.')
        );
      } catch (x) {
        say('This browser did not allow copying.');
      }
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset && t.dataset.rtq) RTBOX(t.dataset.rtq, t.value.trim());
});
document.addEventListener('change', e => {
  const t = e.target;
  if (!t.closest || !t.closest('#at-rt')) return;
  if (t.id === 'rt-d') {
    const v = /^\d{4}-\d\d-\d\d$/.test(t.value) ? t.value : '';
    if (v && v < '2700') return;
    RT.d = v;
    RTSAVE();
    RTUI();
    draw();
    return;
  } // a year still being typed is no year yet
  else if (t.id === 'rt-av') RT.av = t.checked;
  else if (t.id === 'rt-cc') RT.cc = t.checked;
  else if (t.dataset.rtp) RT['p' + t.dataset.rtp] = t.value;
  else return;
  RTSAVE();
  t.blur();
  RTUI();
  draw();
});
document.addEventListener('keydown', e => {
  const t = e.target,
    k = t.dataset && t.dataset.rtq;
  if (!k) return;
  const box = $(k === 'a' ? '#rt-la' : '#rt-lb'),
    L = [...box.querySelectorAll('[data-rtk]')];
  let i = L.findIndex(x => x.classList.contains('on'));
  if (e.key === 'Enter') {
    e.preventDefault();
    if (!t.value.trim()) {
      if (RT[k]) RTSET(k, '');
    } else if (!box.hidden && L[i]) RTSET(k, L[i].dataset.rtn, L[i].dataset.rtw);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    RTBOX(k, '');
    const s = RT[k] && sysBy(RT[k]);
    t.value = s ? RTN(s) : '';
  } // the browser would empty the field, and that would clear this end of the trip
  else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && L.length) {
    e.preventDefault();
    i = (i + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length;
    L.forEach((x, j) => {
      x.classList.toggle('on', j === i);
      x.setAttribute('aria-selected', String(j === i));
    });
  }
});
document.addEventListener('focusin', e => {
  const t = e.target;
  if (t.closest && t.closest('#at-rt')) RTH.add(t.id);
});
document.addEventListener('focusout', e => {
  const t = e.target,
    k = t.dataset && t.dataset.rtq;
  if (!RTH.has(t.id)) return;
  setTimeout(() => {
    if (document.activeElement === t) return;
    RTH.delete(t.id);
    if (k && !t.value.trim() && RT[k]) RTSET(k, '');
    else RTUI();
  }, 250);
}); // left empty: that end of the trip is off
/* ===== end of jump routes ===== */

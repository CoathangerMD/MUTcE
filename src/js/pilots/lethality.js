// ---- ComStar Lethality Rating ----
let LETH_UPD = null;
const LETH_COL = ['#d4a62a', '#d4a62a', '#e8841a', '#e0501e', '#d22222', '#b3101c'];
// Score = (kills + 2 x missions) x kill-rate factor. The factor runs from 0.7 (no kills per mission)
// up to 1.0 (2.5 or more kills per mission). Score milestones for each level are below.
// Paced for roughly one game a month: a one-year pilot lands around 1.0 to 1.5 (up to 2 with a big kill rate).
const LETH_STEPS = [
  [0, 0],
  [48, 1],
  [130, 2],
  [320, 3],
  [1000, 4],
  [3000, 5]
];
const lethality = p => {
  const K = Math.max(p.career || 0, p.kills || 0),
    M = p.missions || 0;
  const base = K + 2 * M,
    kd = K / Math.max(M, 1),
    f = 0.7 + (0.3 * Math.min(kd, 2.5)) / 2.5,
    eff = base * f;
  let val = 5;
  for (let i = 1; i < LETH_STEPS.length; i++) {
    const [b0, v0] = LETH_STEPS[i - 1],
      [b1, v1] = LETH_STEPS[i];
    if (eff < b1) {
      val = v0 + ((v1 - v0) * (eff - b0)) / (b1 - b0);
      break;
    }
  }
  return { K, M, base, kd, f, eff, val: Math.min(5, Math.round(val * 10) / 10) };
};
const lethTier = v =>
  v < 0.1
    ? 'No assessment'
    : v < 1
      ? 'Minimal threat'
      : v < 2
        ? 'Low threat'
        : v < 3
          ? 'Moderate threat'
          : v < 4
            ? 'High threat'
            : v < 5
              ? 'Severe threat'
              : 'Critical threat';
const compTier = lethTier;
const SEG_MAP = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const SEG_RECT = {
  a: [4, 1, 12, 3.2],
  b: [15.8, 3, 3.2, 12],
  c: [15.8, 17.5, 3.2, 12],
  d: [4, 29.8, 12, 3.2],
  e: [1, 17.5, 3.2, 12],
  f: [1, 3, 3.2, 12],
  g: [4, 15.4, 12, 3.2]
};
function sevenSeg(ch) {
  const t = document.createElement('template');
  if (ch === '.') {
    t.innerHTML = "<svg class='sd dot' viewBox='0 0 6 34' aria-hidden='true'><circle cx='3' cy='31' r='2.4' class='sg on'/></svg>";
    return t.content.firstElementChild;
  }
  const on = SEG_MAP[ch] || '';
  let r = '';
  for (const k in SEG_RECT) {
    const [x, y, w, hh] = SEG_RECT[k];
    r +=
      "<rect x='" + x + "' y='" + y + "' width='" + w + "' height='" + hh + "' rx='1.4' class='sg" + (on.includes(k) ? ' on' : '') + "'/>";
  }
  t.innerHTML = "<svg class='sd' viewBox='0 0 20 34' aria-hidden='true'>" + r + '</svg>';
  return t.content.firstElementChild;
}
function lethPanel(title, compute, tierFn) {
  const cells = h('div', { class: 'lcells' }),
    cs = [];
  for (let i = 0; i < 50; i++) {
    const c = h('i', { class: 'lc', style: '--c:' + LETH_COL[Math.min(4, Math.floor(i / 10)) + 1] });
    cs.push(c);
    cells.append(c);
  }
  const nums = h('div', { class: 'lnums' });
  for (let i = 0; i <= 5; i++) nums.append(h('span', { textContent: String(i), style: 'left:' + i * 20 + '%' }));
  const digits = h('div', { class: 'ldig' }),
    tier = h('div', { class: 'ltier' });
  const panel = h(
    'div',
    { class: 'lpanel', role: 'img' },
    h(
      'div',
      { class: 'lhead' },
      h('div', { class: 'ltitle', textContent: title }),
      h('div', { class: 'lread' }, digits, h('span', { class: 'lof', textContent: '/5' }), tier)
    ),
    cells,
    nums
  );
  const rep = h('div', { class: 'lrep' });
  const el = h('div', { class: 'leth' }, panel, rep);
  const upd = () => {
    const L = compute(),
      v = L.val;
    cs.forEach((c, i) => c.classList.toggle('on', (i + 1) * 0.1 <= v + 1e-9));
    el.style.setProperty('--lc', LETH_COL[Math.min(5, Math.floor(v))]);
    el.classList.toggle('hot', v >= 4);
    digits.textContent = '';
    for (const ch of v.toFixed(1)) digits.append(sevenSeg(ch));
    tier.textContent = tierFn(v).toUpperCase();
    rep.textContent = '';
    rep.append(
      h(
        'div',
        { class: 'lrh' },
        h('div', { textContent: 'ISSUED BY: COMSTAR ASSESSMENT BUREAU' }),
        h('div', { class: 'lrr', textContent: 'FOR USE BY AUTHORIZED COMSTAR PERSONNEL ONLY' })
      )
    );
    L.lines.forEach(([k, t]) =>
      rep.append(h('div', { class: 'lrl' }, h('span', { class: 'k', textContent: k }), h('span', { class: 't', textContent: t })))
    );
    el.title = L.tip;
    panel.setAttribute('aria-label', title + ' ' + v.toFixed(1) + ' out of 5, ' + tierFn(v));
  };
  upd();
  return { el, upd };
}
const lethClass = v =>
  v < 0.1
    ? 'No assessment on file'
    : v < 1
      ? 'Unproven combatant'
      : v < 2
        ? 'Developing combatant'
        : v < 3
          ? 'Competent combatant'
          : v < 4
            ? 'Veteran combatant'
            : v < 5
              ? 'Elite combatant'
              : 'Exceptional combatant';
const lethText = [
  'Insufficient engagement data. No assessment issued.',
  'Limited combat record. Performance is not yet statistically significant.',
  'Developing combat record. Performance is consistent with trained but inexperienced personnel.',
  'Established combat record. Subject is a reliable combatant and a credible threat against comparable opposition.',
  'Extensive record of confirmed kills over sustained operations. Subject is a high-priority tactical concern.',
  'Exceptional record sustained over a long campaign. Subject is assessed among the most dangerous combatants on file.',
  'Record without close precedent. Subject is assessed as a critical threat. Avoidance is recommended.'
];
const lethBand = v => (v < 0.1 ? 0 : v < 1 ? 1 : v < 2 ? 2 : v < 3 ? 3 : v < 4 ? 4 : v < 5 ? 5 : 6);
const lethConf = (m, lo, mid) =>
  (m < lo ? 'Low' : m < mid ? 'Moderate' : 'High') + ' (' + m + ' mission' + (m === 1 ? '' : 's') + ' on file)';
function lethBox(p) {
  return lethPanel(
    'COMSTAR LETHALITY ASSESSMENT',
    () => {
      const L = lethality(p);
      let find = lethText[lethBand(L.val)];
      if (L.val >= 0.1 && L.M >= 5) {
        if (L.kd >= 2.5) find += ' Kill rate is well above average.';
        else if (L.kd >= 1.5) find += ' Kill rate is above average.';
        else if (L.kd < 0.5) find += ' Kill rate is low relative to exposure.';
      }
      return {
        val: L.val,
        tip:
          'Kills ' +
          L.K +
          ' + 2 × missions ' +
          L.M +
          ' = ' +
          L.base +
          ' · ' +
          L.kd.toFixed(1) +
          ' kills per mission (×' +
          L.f.toFixed(2) +
          ') = score ' +
          Math.round(L.eff) +
          ' → ' +
          L.val.toFixed(1),
        lines: [
          ['Subject', (p.name || 'Unnamed') + (p.unit ? ' (' + p.unit + ')' : '')],
          ['Status', p.kia ? 'Deceased (KIA)' : p.mia ? 'Missing in action' : 'Active'],
          ['Basis', 'Kills ' + L.K + ' · Missions ' + L.M + ' · ' + L.kd.toFixed(1) + ' kills per mission'],
          ['Class', lethTier(L.val).toUpperCase() + ' · ' + lethClass(L.val).toUpperCase()],
          ['Confidence', lethConf(L.M, 6, 24)],
          ['Finding', find]
        ]
      };
    },
    lethTier
  );
}
// Company rating: 75% average of living pilots + 25% best pilot. Fallen pilots don't count toward it.
const companyRating = () => {
  const live = S.pilots.filter(x => !x.kia).map(x => ({ n: x.name || 'Unnamed', v: lethality(x).val }));
  const dead = S.pilots.length - live.length;
  const all = S.pilots.map(x => lethality(x)),
    kills = all.reduce((s, x) => s + x.K, 0),
    missions = all.reduce((s, x) => s + x.M, 0);
  if (!live.length) return { val: 0, n: 0, mean: 0, best: 0, bestName: '', live, dead, kills, missions };
  const mean = live.reduce((s, x) => s + x.v, 0) / live.length,
    top = live.reduce((a, b) => (b.v > a.v ? b : a));
  return {
    val: Math.min(5, Math.round((0.75 * mean + 0.25 * top.v) * 10) / 10),
    n: live.length,
    mean,
    best: top.v,
    bestName: top.n,
    live,
    dead,
    kills,
    missions
  };
};
const compClass = v =>
  v < 0.1
    ? 'No assessment on file'
    : v < 1
      ? 'Unproven unit'
      : v < 2
        ? 'Developing unit'
        : v < 3
          ? 'Competent formation'
          : v < 4
            ? 'Veteran formation'
            : v < 5
              ? 'Elite formation'
              : 'Exceptional formation';
const compText = [
  'Insufficient engagement data. No assessment issued.',
  'Unit has seen limited action. Combat effectiveness is unproven.',
  'Unit is operational with a developing record. Effective against lighter opposition.',
  'Unit has an established record and fields capable personnel. Credible against comparable forces.',
  'Unit is a veteran formation with a sustained record of confirmed kills. Considered a serious tactical concern.',
  'Unit is an elite formation. Its record places it among the most dangerous mercenary commands on file.',
  'Record without close precedent. Unit is assessed as a critical threat.'
];
function companyLethBox() {
  return lethPanel(
    'COMSTAR UNIT ASSESSMENT',
    () => {
      const C = companyRating(),
        name = ((S.company && S.company.name) || '').trim() || 'Unnamed company';
      let find = C.n ? compText[lethBand(C.val)] : 'No active personnel on file. No assessment issued.';
      if (C.dead) find += ' Casualties on file: ' + C.dead + '.';
      return {
        val: C.val,
        tip: C.n
          ? 'Average of ' +
            C.n +
            ' living pilot' +
            (C.n > 1 ? 's' : '') +
            ' ' +
            C.mean.toFixed(2) +
            ' × 75% + best pilot ' +
            C.best.toFixed(1) +
            ' × 25% = ' +
            C.val.toFixed(1) +
            '\n' +
            C.live.map(x => x.n + ': ' + x.v.toFixed(1)).join('\n')
          : 'No living pilots on the roster yet.',
        lines: [
          ['Subject', name],
          ['Personnel', C.n + ' active · ' + C.dead + ' deceased'],
          [
            'Basis',
            C.n
              ? 'Mean pilot rating ' +
                C.mean.toFixed(1) +
                ' · Best ' +
                C.best.toFixed(1) +
                ' (' +
                C.bestName +
                ') · ' +
                C.kills +
                ' kills over ' +
                C.missions +
                ' missions'
              : 'No ratings on file'
          ],
          ['Class', compTier(C.val).toUpperCase() + ' · ' + compClass(C.val).toUpperCase()],
          ['Confidence', lethConf(C.missions, 15, 60)],
          ['Finding', find]
        ]
      };
    },
    compTier
  );
}

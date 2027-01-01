const dieRoll = () => {
  const a = new Uint32Array(1);
  do {
    crypto.getRandomValues(a);
  } while (a[0] >= 4294967292);
  return (a[0] % 6) + 1;
};
const DIE_PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const dieFace = (el, n) => {
  el.textContent = '';
  for (let i = 0; i < 9; i++) el.append(h('i', { class: (DIE_PIPS[n] || []).includes(i) ? 'on' : '' }));
};
const DICE = {
  tac12: false,
  heat: 0,
  last: null,
  pilot: null,
  range: 'short',
  mv: null,
  tm: '',
  jj: false,
  woods: null,
  partial: false,
  inter: null,
  hist: [],
  gmod: 0,
  gn: 1,
  multi: null
};
// ---- rules edition: 2026 Core Rulebook or Total Warfare (one setting, kept in the company file; the GM sets it at a table) ----
// Every number below was read from the two rulebooks. Where the books agree nothing is listed here.
const RULES = {
  core: {
    name: '2026 Core Rulebook',
    punch: -1,
    kick: -1,
    punchIgnoresPartial: true,
    chargeIgnoresPartial: true,
    immobileSkill4: true,
    chargeDmg: 'tmm',
    chargeMissStay: true,
    dfaForced: true,
    dfaAtkPsr: 2,
    standMod: -1,
    gyroHit: 2,
    hip: 1,
    foot: 0,
    legGone: 4,
    water: false,
    shutdown: false,
    seatbelt: 'core',
    fall: 'core',
    punchFront: [null, 'RA', 'RT', 'CT', 'LT', 'LA', 'HD']
  },
  tw: {
    name: 'Total Warfare',
    punch: 0,
    kick: -2,
    punchIgnoresPartial: false,
    chargeIgnoresPartial: false,
    immobileSkill4: false,
    chargeDmg: 'hexes',
    chargeMissStay: false,
    dfaForced: false,
    dfaAtkPsr: 4,
    standMod: 0,
    gyroHit: 3,
    hip: 2,
    foot: 1,
    legGone: 5,
    water: true,
    shutdown: true,
    seatbelt: 'tw',
    fall: 'tw',
    punchFront: [null, 'LA', 'LT', 'CT', 'RT', 'RA', 'HD']
  }
};
const edKey = () => (co().rules === 'tw' ? 'tw' : 'core');
const ed = () => RULES[edKey()];
const tmmOf = n => (n >= 25 ? 6 : n >= 18 ? 5 : n >= 10 ? 4 : n >= 7 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0);
function applyRules() {
  HL_PUNCH.front = ed().punchFront;
}
function rulesBar() {
  const k = edKey(),
    wrap = h('div', { class: 'rulesbar', role: 'group', 'aria-label': 'Rules edition' });
  wrap.append(h('span', { class: 'rlab', textContent: 'RULES' }));
  if (!isPlayer()) {
    const sg = h('div', { class: 'seg', role: 'group' });
    [
      ['core', '2026 Core'],
      ['tw', 'Total Warfare']
    ].forEach(([id, l]) =>
      sg.append(
        h('button', {
          type: 'button',
          class: k === id ? 'on' : '',
          'aria-pressed': String(k === id),
          textContent: l,
          on: {
            click: () => {
              if (k === id) return;
              co().rules = id;
              save();
              render();
            }
          }
        })
      )
    );
    wrap.append(sg);
  } else
    wrap.append(
      h('b', { class: 'rbadge', textContent: RULES[k].name }),
      h('span', { class: 'hint', style: 'margin:0', textContent: 'set by the GM' })
    );
  return wrap;
}
const RANGE = { short: ['Short', 0], medium: ['Medium', 2], long: ['Long', 4], extreme: ['Extreme', 6] };
const MV = { stand: ['Stand', 0], walk: ['Walk', 1], run: ['Run', 2], jump: ['Jump', 3] };
const SKILL = { gunnery: 'Gunnery', piloting: 'Piloting', punch: 'Punch', kick: 'Kick' };
const WAYS = [0, 0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
const chanceOf = t => {
  let w = 0;
  for (let s = Math.max(2, t); s <= 12; s++) w += WAYS[s];
  return Math.round((w / 36) * 100);
};
const sgn = v => (v < 0 ? '−' : '+') + Math.abs(v);
const dmods = () => {
  const parts = [],
    add = (l, v) => {
      if (v) parts.push([l, v]);
    };
  if (DICE.range && RANGE[DICE.range]) add(RANGE[DICE.range][0] + ' range', RANGE[DICE.range][1]);
  if (DICE.mv) add(MV[DICE.mv][0], MV[DICE.mv][1]);
  add('Target movement' + (DICE.jj ? ' (incl. JJ)' : ''), (Number(DICE.tm) || 0) + (DICE.jj ? 1 : 0));
  if (DICE.woods) add(DICE.woods === 'light' ? 'Light terrain' : 'Heavy terrain', DICE.woods === 'light' ? 1 : 2);
  if (DICE.partial) add('Partial cover', 1);
  if (DICE.inter) add('Intervening terrain', DICE.inter);
  return { parts, total: parts.reduce((s, x) => s + x[1], 0) };
};
//@if solo
//@include src/js/solo/roll-feed.js
//@end
function fillPilotSel(sel, fmt) {
  sel.textContent = '';
  livePilots().forEach(p => sel.append(h('option', { value: p.id, textContent: fmt(p) })));
  if ((S.gmPilots || []).length) {
    const g = h('optgroup', { label: 'GM pilots (private rolls)' });
    S.gmPilots.forEach(p => g.append(h('option', { value: p.id, textContent: '🔒 ' + fmt(p) })));
    sel.append(g);
  }
  const cp = dicePilot();
  if (cp) sel.value = cp.id;
}
const livePilots = () => S.pilots.filter(p => !p.kia && !p.mia);
//@if solo
function canGm() {
  return false;
} // single-user has no GM seat: no GM pilots or private log here. The table version returns true only for the GM seat.
function isPlayer() {
  return false;
} // single-user has no player seats
//@end
/*CDSHIM*/ const ATRO = () => isPlayer();
const CDget = () => {
  const c = co();
  return c.campDate !== undefined ? c.campDate : S.campDate || '';
};
const POIget = () => co().poi;
const POIset = v => {
  co().poi = v;
  save();
};
const CDset = v => {
  co().campDate = v;
  save();
};
const CDseed = () => {
  const c = co();
  if (c.campDate === undefined) {
    c.campDate = S.campDate && S.campDate !== '3051-01-01' ? S.campDate : '3050-01-01';
    save();
  }
}; /*ENDCDSHIM*/
const rollPilots = () => livePilots().concat(canGm() ? S.gmPilots || [] : []);
const dicePilot = () => {
  const l = rollPilots();
  let p = l.find(x => x.id === DICE.pilot);
  if (!p && l.length) {
    p = l[0];
    DICE.pilot = p.id;
  }
  return p || null;
};
const rollBase = r =>
  r.kind
    ? r.pilot + ' · ' + SKILL[r.kind] + ' ' + r.sv + (r.mods ? (r.mods > 0 ? ' + ' : ' − ') + Math.abs(r.mods) : '') + ' = target ' + r.tn
    : r.d6
      ? 'Plain 1D6'
      : 'Plain 2D6';
const rollVerdict = r => {
  const s = r.a + r.b;
  let v = r.d6 ? '' : s === 2 ? 'Snake eyes' : s === 12 ? 'Boxcars' : '';
  if (r.tn != null) {
    const ok = s >= r.tn;
    v +=
      (v ? ' · ' : '') + (r.kind === 'gunnery' || r.kind === 'punch' || r.kind === 'kick' ? (ok ? 'HIT' : 'MISS') : ok ? 'PASS' : 'FAIL');
  }
  if (r.tac) v += (v ? ' · ' : '') + 'CRITICAL CHECK (12 TAC)';
  return v;
};
const PH = {
  dfa: { open: false, tp: 5, tm: '', tj: false, prone: false, imm: false, other: '', tons: '', last: null },
  charge: {
    open: false,
    tp: 5,
    tm: '',
    tj: false,
    prone: false,
    imm: false,
    other: '',
    tons: '',
    ttons: '',
    hexes: '',
    mv: 'walk',
    woods: null,
    partial: false,
    last: null
  }
};

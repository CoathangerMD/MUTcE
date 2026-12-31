const PH_TITLE = { dfa: 'Death From Above (DFA) attack', charge: 'Charge attack' };
function physPanel(kind, getPilot) {
  const D = PH[kind],
    isD = kind === 'dfa';
  let rolling = false;
  const A = h('div', { class: 'die' }),
    B = h('div', { class: 'die' });
  const L0 = D.last;
  dieFace(A, L0 ? L0.a : 0);
  dieFace(B, L0 ? L0.b : 0);
  const info = h('div', { class: 'hint' }),
    form = h('div', { class: 'hint', style: 'margin-top:4px' });
  const tnEl = h('div', { class: 'dtn' }),
    chEl = h('div', { class: 'hint' }),
    dmg = h('div', { class: 'hint', style: 'white-space:pre-line;margin-top:8px' });
  const res = h('div', { class: 'dres' }),
    sub = h('div', { class: 'hint' }),
    verdict = h('div', { class: 'dverdict' }),
    after = h('div', { class: 'hint', style: 'white-space:pre-line;margin-top:8px;max-width:440px' });
  const btn = h('button', { class: 'rollbtn', textContent: isD ? 'Roll DFA' : 'Roll charge' });
  const num = (key, ph, label, min) => {
    const p = {
      type: 'number',
      value: D[key],
      placeholder: ph,
      'aria-label': label,
      on: {
        input: e => {
          D[key] = e.target.value;
          refresh();
          show();
        }
      }
    };
    if (min != null) p.min = min;
    return h('input', p);
  };
  const cb = (label, key) =>
    h(
      'label',
      { class: 'ck' },
      h('input', {
        type: 'checkbox',
        checked: D[key],
        on: {
          change: e => {
            D[key] = e.target.checked;
            refresh();
            show();
          }
        }
      }),
      h('span', { textContent: label })
    );
  const seg = (opts, key) => {
    const w = h('div', { class: 'seg', role: 'group' }),
      bs = [];
    const on = () =>
      bs.forEach(([k, b]) => {
        const a = (D[key] || null) === k;
        b.classList.toggle('on', a);
        b.setAttribute('aria-pressed', String(a));
      });
    opts.forEach(([k, l]) => {
      const b = h('button', {
        type: 'button',
        textContent: l,
        on: {
          click: () => {
            D[key] = k;
            on();
            refresh();
            show();
          }
        }
      });
      bs.push([k, b]);
      w.append(b);
    });
    on();
    return w;
  };
  const calc = () => {
    const p = getPilot(),
      pv = p ? Number(p.piloting) || 0 : 0,
      tp = ed().immobileSkill4 && D.imm ? 4 : Number(D.tp) || 0;
    const parts = [
      ['Piloting' + (p ? '' : ' (no pilot)'), pv],
      ['Comparative (' + pv + ' − ' + tp + ')', pv - tp]
    ];
    if (isD) parts.push(['Attacker jumped', 3]);
    else parts.push(['Attacker ' + (D.mv === 'run' ? 'ran' : 'walked'), D.mv === 'run' ? 2 : 1]);
    parts.push(
      ['Target movement' + (D.tj ? ' (incl. jump)' : ''), (Number(D.tm) || 0) + (D.tj ? 1 : 0)],
      ['Target prone', D.prone ? -2 : 0],
      ['Target immobile', D.imm ? -4 : 0]
    );
    if (!isD)
      parts.push(
        [D.woods === 'heavy' ? 'Heavy woods' : 'Light woods', D.woods === 'heavy' ? 2 : D.woods === 'light' ? 1 : 0],
        ['Partial cover', D.partial && !ed().chargeIgnoresPartial ? 1 : 0]
      );
    parts.push(['Other', Number(D.other) || 0]);
    return { p, pv, shown: parts.filter((x, i) => i < 3 || x[1] !== 0), T: parts.reduce((s, x) => s + x[1], 0) };
  };
  const n0 = k => Math.floor(Number(D[k])) || 0;
  const grp = d => {
    const n = Math.floor(d / 5),
      r = d % 5;
    return d + ' damage (' + (n ? n + ' × 5' : '') + (n && r ? ' + ' : '') + (r ? r : '') + ')';
  };
  const toTarget = () =>
    isD
      ? Math.floor((n0('tons') * 3 + 9) / 10)
      : ed().chargeDmg === 'tmm'
        ? Math.floor((n0('tons') * (tmmOf(n0('hexes') + 1) + 1) + 4) / 5)
        : Math.floor((n0('tons') * n0('hexes') + 9) / 10);
  const toSelf = () => (isD ? Math.floor((n0('tons') + 4) / 5) : Math.floor((n0('ttons') + 9) / 10));
  const haveT = () => (isD ? n0('tons') > 0 : n0('tons') > 0 && n0('hexes') > 0),
    haveS = () => (isD ? n0('tons') > 0 : n0('ttons') > 0);
  const tLocF = () => (isD ? (D.prone ? 'Hit Location Table, rear column' : 'Punch Location Table') : 'Hit Location Table'),
    sLoc = isD ? 'Kick Location Table, front' : 'Hit Location Table';
  const refresh = () => {
    const c = calc();
    info.textContent = c.p
      ? 'Attacker: ' + (c.p.name || 'Unnamed') + ' · Piloting ' + c.pv + ' (change the pilot in the roller above)'
      : 'No living pilot selected above.';
    form.textContent = c.shown.map(([l, v], i) => (i ? l + ' ' + sgn(v) : l + ' ' + v)).join('  ·  ') + '  =  ' + c.T;
    tnEl.textContent = c.T;
    chEl.textContent =
      c.T <= 2
        ? 'Automatic hit'
        : c.T > 12
          ? isD && ed().dfaForced
            ? 'Automatic miss · a DFA cannot be aborted, so you fall'
            : 'Automatic miss · you may choose not to attack'
          : 'Roll ' + c.T + ' or higher · ' + chanceOf(c.T) + '% chance';
    dmg.textContent =
      haveT() || haveS()
        ? 'If it hits: ' +
          (haveT()
            ? 'target takes ' + grp(toTarget()) + ' (' + tLocF() + ')'
            : 'target damage needs ' + (isD ? 'your tonnage' : 'your tonnage and hexes moved')) +
          '. ' +
          (haveS()
            ? 'You take ' + grp(toSelf()) + ' (' + sLoc + ').'
            : 'Your damage needs ' + (isD ? 'your tonnage' : 'the target’s tonnage') + '.')
        : 'Enter the tonnage' + (isD ? '' : ' and hexes moved') + ' to see the damage.';
    btn.disabled = rolling || !c.p;
  };
  const show = () => {
    const r = D.last;
    if (!r) {
      res.textContent = '—';
      sub.textContent = 'Press ' + btn.textContent;
      verdict.textContent = '';
      after.textContent = '';
      return;
    }
    const s = r.a + r.b,
      ok = r.tn <= 2 ? true : r.tn > 12 ? false : s >= r.tn;
    res.textContent = s;
    sub.textContent = (r.pilot || '') + ' · rolled ' + s + ' vs target ' + r.tn;
    verdict.textContent = (ok ? 'HIT' : 'MISS') + (s === 2 ? ' · Snake eyes' : s === 12 ? ' · Boxcars' : '');
    verdict.style.color = ok ? 'var(--acc)' : 'var(--danger)';
    const tt = haveT()
      ? grp(toTarget())
      : isD
        ? 'tonnage ÷ 10 × 3 damage, rounded up'
        : ed().chargeDmg === 'tmm'
          ? 'tonnage ÷ 5 × (target movement modifier + 1), rounded up'
          : 'tonnage ÷ 10 × hexes moved, rounded up';
    const ss = haveS() ? grp(toSelf()) : isD ? 'tonnage ÷ 5 damage, rounded up' : 'target tonnage ÷ 10 damage, rounded up';
    after.textContent = ok
      ? isD
        ? 'Target takes ' +
          tt +
          ' in 5-point groups on the ' +
          tLocF() +
          '.\nYou take ' +
          ss +
          ' in 5-point groups on the Kick Location Table (front).\n' +
          (ed().dfaAtkPsr === 4
            ? 'Then you make a Piloting Skill Roll at +4. The target rolls at +2 unless being displaced already knocked it down.'
            : 'Then each ’Mech makes a Piloting Skill Roll at +2.')
        : 'Target takes ' +
          tt +
          ' in 5-point groups, each rolled on the Hit Location Table.\nYou take ' +
          ss +
          ' in 5-point groups on the Hit Location Table.\nBoth ’Mechs then make a Piloting Skill Roll at +2 or fall. You advance into the target’s hex and the target is displaced one hex directly away.'
      : isD
        ? 'You automatically fall, taking damage as a 2-level fall (hit location: rear). The target moves to any legal adjacent hex.'
        : ed().chargeMissStay
          ? 'You stay in the hex you charged from. A missed charge displaces nobody.'
          : 'You move into the hex to the right or left of your forward arc (your choice, unless it is prohibited terrain). If neither hex is allowed, you stay where you are.';
  };
  btn.addEventListener('click', () => {
    const c = calc();
    if (rolling || !c.p) return;
    rolling = true;
    btn.disabled = true;
    A.classList.add('rolling');
    B.classList.add('rolling');
    let n = 0;
    const iv = setInterval(() => {
      dieFace(A, dieRoll());
      dieFace(B, dieRoll());
      if (++n < 10) return;
      clearInterval(iv);
      const a = dieRoll(),
        b = dieRoll();
      dieFace(A, a);
      dieFace(B, b);
      A.classList.remove('rolling');
      B.classList.remove('rolling');
      D.last = { a, b, tn: calc().T, pilot: c.p.name || 'Unnamed' };
      announce(
        kind === 'dfa' ? 'DFA' : 'CHARGE',
        D.last.pilot + '  ·  target ' + D.last.tn + '  ·  rolled ' + (a + b) + '  ·  ' + (a + b >= D.last.tn ? 'HIT' : 'MISS')
      );
      rolling = false;
      refresh();
      show();
    }, 70);
  });
  const hex = 'Modifier from hexes moved: 0–2 = 0, 3–4 = +1, 5–6 = +2, 7–9 = +3, 10–17 = +4, 18–24 = +5, 25+ = +6.';
  const col = (title, ...kids) => h('div', {}, h('div', { class: 'dh', textContent: title }), ...kids);
  const cols = [col('Target Piloting skill', num('tp', '5', 'Target piloting skill', 0))];
  if (!isD)
    cols.push(
      col(
        'Attacker movement',
        seg(
          [
            ['walk', 'Walked (+1)'],
            ['run', 'Ran (+2)']
          ],
          'mv'
        )
      )
    );
  cols.push(
    col(
      'Target movement',
      h('div', { class: 'tmrow' }, num('tm', '0', 'Target movement modifier'), cb('Target jumped (+1)', 'tj')),
      h('p', { class: 'hint', textContent: hex })
    ),
    col(
      'Target state',
      isD ? cb('Prone (−2)', 'prone') : h('p', { class: 'hint', textContent: 'A prone ’Mech cannot be charged.' }),
      cb(ed().immobileSkill4 ? 'Immobile (−4, counts as Piloting 4)' : 'Immobile (−4)', 'imm')
    )
  );
  if (!isD)
    cols.push(
      col(
        'Terrain',
        seg(
          [
            [null, 'Clear (+0)'],
            ['light', 'Light woods (+1)'],
            ['heavy', 'Heavy woods (+2)']
          ],
          'woods'
        ),
        ...(ed().chargeIgnoresPartial ? [] : [cb('Partial cover (+1)', 'partial')])
      )
    );
  cols.push(
    col('Other modifier', num('other', '0', 'Other modifier')),
    col('Your tonnage (optional)', num('tons', 'tons', 'Attacker tonnage', 0))
  );
  if (!isD)
    cols.push(
      col('Hexes you moved (optional)', num('hexes', 'hexes', 'Hexes moved', 0)),
      col('Target tonnage (optional)', num('ttons', 'tons', 'Target tonnage', 0))
    );
  const note = isD
    ? 'Terrain modifiers (woods, partial cover) are ignored for a DFA, and heat and sensor modifiers never apply. The +3 for jumping is always added. You cannot make weapon attacks the turn you DFA.'
    : ed().chargeIgnoresPartial
      ? 'Woods apply to a charge but partial cover does not; heat and sensor modifiers never do. You must not have jumped, and you cannot make weapon attacks the turn you charge. Charges are declared in the Movement Phase and resolved in the Physical Attack Phase. Hexes moved is the distance you travelled, not counting the target’s hex; the damage uses your target movement modifier for the move including the target’s hex.'
      : 'Terrain modifiers apply to a charge; heat and sensor modifiers never do. You must not have jumped, and you cannot make weapon attacks the turn you charge. Charges are declared in the Movement Phase and resolved in the Physical Attack Phase. Hexes moved is the distance you travelled, not counting the target’s hex.';
  const body = h(
    'div',
    { class: 'dfabody' },
    info,
    h('div', { class: 'dgrid' }, ...cols),
    h(
      'div',
      { class: 'dcard', style: 'margin:14px 0' },
      h('div', { class: 'dh', textContent: (isD ? 'DFA' : 'Charge') + ' target number' }),
      tnEl,
      chEl,
      form,
      dmg
    ),
    h('div', { class: 'dwrap' }, A, B, h('div', {}, res, sub, verdict, h('div', { style: 'margin-top:10px' }, btn))),
    after,
    h('p', { class: 'hint', textContent: note })
  );
  const tg = h('button', { type: 'button', class: 'dfa-toggle' });
  const paintTg = () => {
    tg.textContent = (D.open ? '▾ ' : '▸ ') + PH_TITLE[kind];
    tg.setAttribute('aria-expanded', String(D.open));
    body.style.display = D.open ? '' : 'none';
  };
  tg.addEventListener('click', () => {
    D.open = !D.open;
    paintTg();
  });
  paintTg();
  refresh();
  show();
  return { el: h('div', {}, tg, body), refresh };
}

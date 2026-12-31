// ================= CAMPAIGN MISSIONS AND OPERATIONS =================
// Logged by the GM, readable by everyone. A mission is its own record, so two people editing different
// missions never overwrite each other. An OPERATION is a campaign arc: a record in the same list with
// kind:'operation', and missions point at it with opId, so arcs sync and save exactly like missions.
// "Credit" adds one to each deployed pilot's mission count (the figure the lethality rating uses); it is
// explicit and reversible so it can never double-count.
const MSTAT = [
  ['planned', 'Planned'],
  ['active', 'In progress'],
  ['success', 'Success'],
  ['partial', 'Partial success'],
  ['failure', 'Failed'],
  ['aborted', 'Aborted']
];
const MTYPES = [
  'Garrison',
  'Raid',
  'Recon',
  'Extraction',
  'Evacuation',
  'Escort',
  'Defense',
  'Assault',
  'Assassination',
  'Objective raid',
  'Other'
];
const MSTAMP = {
  planned: 'PENDING',
  active: 'ENGAGED',
  success: 'OBJECTIVES MET',
  partial: 'PYRRHIC',
  failure: 'COMPROMISED',
  aborted: 'WITHDRAWN'
};
const OSTAMP = {
  planned: 'PLANNING',
  active: 'UNDERWAY',
  success: 'CONCLUDED',
  partial: 'COSTLY',
  failure: 'FAILED',
  aborted: 'SUSPENDED'
};
const MROM = {
  planned: 'ROM ASSESSMENT: Contract not yet executed. Verify salvage and command rights before the lance deploys.',
  active: 'ROM ASSESSMENT: Lance engaged. Maintain comms discipline and log every contact.',
  success: 'ROM ASSESSMENT: Contract fulfilled. Employer relations nominal; the unit’s reputation improves.',
  partial: 'ROM ASSESSMENT: Terms met in part. Expect the employer to renegotiate; count the cost before the next contract.',
  failure: 'ROM ASSESSMENT: Objectives not achieved. Reputation at risk and a formal inquiry may follow.',
  aborted: 'ROM ASSESSMENT: Withdrawal logged. Penalty clauses may apply; the employer will want an explanation.'
};
const OROM = {
  planned: 'ROM ASSESSMENT: Campaign in planning. Commit forces only once the first contract is signed.',
  active: 'ROM ASSESSMENT: Campaign underway. Each mission moves the arc; track losses against the strategic goal.',
  success: 'ROM ASSESSMENT: Campaign concluded in the unit’s favor. Expect new offers from the employer and their rivals.',
  partial: 'ROM ASSESSMENT: Campaign ended short of its goal. The employer is satisfied enough to pay, and no more.',
  failure: 'ROM ASSESSMENT: Campaign failed. The unit’s name will be discussed in less friendly places.',
  aborted: 'ROM ASSESSMENT: Campaign suspended. The contract stands open; the situation will not wait.'
};
const isOp = m => !!m && m.kind === 'operation';
const mlabel = s => (MSTAT.find(x => x[0] === s) || MSTAT[0])[1];
const mnum = m => (isOp(m) ? 'OP-' : 'M-') + String(m.seq || 0).padStart(3, '0');
const stampOf = m => (isOp(m) ? OSTAMP : MSTAMP)[m.status] || '';
const romOf = m => (isOp(m) ? OROM : MROM)[m.status] || '';
const opList = () => (S.missions || []).filter(isOp);
const msOf = id => (S.missions || []).filter(x => !isOp(x) && x.opId === id);
const bySeq = (a, b) => (b.seq || 0) - (a.seq || 0);
const isOpen = x => x.status === 'planned' || x.status === 'active';
const msub = m => {
  if (isOp(m)) {
    const n = msOf(m.id).length;
    return '  ' + n + ' MISSION' + (n === 1 ? '' : 'S') + (m.date ? ' · ' + m.date : '');
  }
  return '  ' + [m.type && m.type.toUpperCase(), m.date].filter(Boolean).join(' · ');
};
const newMission = opId => {
  const m = {
    id: uid(),
    seq: Math.max(0, ...(S.missions || []).filter(x => !isOp(x)).map(x => x.seq || 0)) + 1,
    title: 'New mission',
    employer: '',
    location: '',
    type: 'Raid',
    date: '',
    threat: '',
    status: 'planned',
    briefing: '',
    objectives: [],
    pilots: [],
    payout: '',
    salvage: '',
    destroyed: '',
    losses: '',
    debrief: ''
  };
  if (opId) m.opId = opId;
  return m;
};
const newOperation = () => ({
  id: uid(),
  kind: 'operation',
  seq: Math.max(0, ...opList().map(x => x.seq || 0)) + 1,
  title: 'New operation',
  status: 'planned',
  date: '',
  employer: '',
  location: '',
  threat: '',
  briefing: '',
  objectives: [],
  debrief: ''
});
function stripText() {
  const P = S.pilots || [],
    kia = P.filter(p => p.kia).length,
    mia = P.filter(p => p.mia && !p.kia).length,
    L = S.missions || [],
    no = L.filter(isOp).length,
    nm = L.length - no,
    op = L.filter(x => !isOp(x) && isOpen(x)).length,
    pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  if (S.tab === 'atlas') return 'Stellar Atlas · ' + L.filter(x => x.sys).length + ' mission site(s) on the chart';
  if (S.tab === 'pilots')
    return (
      'ROM Personnel Registry · ' +
      (P.length - kia - mia) +
      ' active MechWarriors · ' +
      (mia ? mia + ' missing in action · ' : '') +
      kia +
      ' killed in action'
    );
  if (S.tab === 'company') return 'Unit Dossier · Treasury ' + fmt(co().wallet) + ' · ' + pl(co().assets.length, 'asset') + ' on register';
  if (S.tab === 'kills') return 'Combat Ledger · ' + pl((S.kills || []).length, 'unassigned kill') + ' awaiting payout';
  if (S.tab === 'missions') return 'Operations Log · ' + pl(no, 'operation') + ' · ' + pl(nm, 'mission') + ' · ' + op + ' open';
  return 'Field Tools · Fire control, damage and cluster resolution';
}
function mstats() {
  const L = (S.missions || []).filter(x => !isOp(x)),
    c = s => L.filter(m => m.status === s).length,
    n = v => Number(v) || 0;
  const r = {
    ops: opList().length,
    total: L.length,
    planned: c('planned'),
    active: c('active'),
    success: c('success'),
    partial: c('partial'),
    failure: c('failure'),
    aborted: c('aborted')
  };
  r.decided = r.success + r.partial + r.failure;
  r.rate = r.decided ? Math.round((100 * r.success) / r.decided) : null;
  r.payout = L.reduce((a, m) => a + n(m.payout), 0);
  r.salvage = L.reduce((a, m) => a + n(m.salvage), 0);
  r.destroyed = L.reduce((a, m) => a + n(m.destroyed), 0);
  return r;
}
function creditMission(m) {
  if (m.creditedTo) return;
  const ids = (m.pilots || []).filter(id => S.pilots.some(p => p.id === id));
  if (!ids.length) return;
  if (m.status === 'planned' || m.status === 'active') {
    if (!confirm('This mission is still marked ' + mlabel(m.status).toLowerCase() + '. Credit it anyway?')) return;
  }
  ids.forEach(id => {
    const p = S.pilots.find(x => x.id === id);
    p.missions = (p.missions || 0) + 1;
  });
  m.creditedTo = ids;
  save();
  render();
  msg('Credited ' + mnum(m) + ' to ' + ids.length + ' pilot' + (ids.length > 1 ? 's' : ''));
}
function uncreditMission(m, quiet) {
  if (!m.creditedTo) return;
  m.creditedTo.forEach(id => {
    const p = S.pilots.find(x => x.id === id);
    if (p) p.missions = Math.max(0, (p.missions || 0) - 1);
  });
  delete m.creditedTo;
  if (!quiet) {
    save();
    render();
    msg('Removed the credit for ' + mnum(m));
  }
}
function statsEl() {
  const st = mstats(),
    cell = (v, l) => h('div', { class: 'mstat' }, h('b', { textContent: String(v) }), h('span', { textContent: l }));
  return h(
    'div',
    { class: 'mstats', id: 'mstats' },
    cell(st.ops, 'Operations'),
    cell(st.total, 'Missions'),
    cell(st.planned + st.active, 'Open'),
    cell(st.success, 'Success'),
    cell(st.partial, 'Partial'),
    cell(st.failure, 'Failed'),
    cell(st.rate == null ? '—' : st.rate + '%', 'Contracts won'),
    cell(st.destroyed, 'Enemy destroyed'),
    cell((st.payout + st.salvage).toLocaleString(), 'C-bills earned')
  );
}
// Update the list row, stats and totals in place. Redrawing the page while someone tabs between fields
// would drop their focus, so edits to a mission never redraw the page.
function refreshMission(m) {
  const row = document.querySelector('.mrow[data-mid="' + m.id + '"]');
  if (row) {
    row.querySelector('b').textContent = mnum(m) + ' · ' + (m.title || 'Untitled');
    const s = row.querySelector('.mst');
    s.className = 'mst ' + m.status;
    s.textContent = mlabel(m.status);
    row.querySelector('.mdate').textContent = msub(m);
  }
  const sp = $('.mstamp');
  if (sp) {
    sp.className = 'mstamp ' + m.status;
    sp.textContent = stampOf(m);
  }
  const rm = $('#mrom');
  if (rm) rm.textContent = romOf(m);
  const sg = $('#mstats');
  if (sg) sg.replaceWith(statsEl());
  const t = $('#mtotal');
  if (t)
    t.textContent =
      'Total earned: ' +
      fmt((Number(m.payout) || 0) + (Number(m.salvage) || 0)) +
      '. Recording a payout here does not change any wallet; pay out through the Combat Ledger.';
}
/* ===== folding operations ===== */
let OPF = null,
  OPSEL;
const opFold = () => {
  if (!OPF) {
    let a = [];
    try {
      a = JSON.parse(localStorage.getItem('mutceOpFold') || '[]');
    } catch (e) {}
    OPF = new Set(Array.isArray(a) ? a : []);
  }
  return OPF;
};
const opKeep = () => {
  try {
    localStorage.setItem('mutceOpFold', JSON.stringify([...opFold()].slice(-300)));
  } catch (e) {}
};
function opBlock(o, head, kids, sel) {
  const box = h('div', { class: 'mkids' }, ...kids),
    arrow = h('button', { type: 'button', class: 'opfold' }),
    row = h('div', { class: 'oph' + (kids.some(k => k.dataset.mid === sel) ? ' in' : '') }, arrow, head);
  const draw = () => {
    const shut = opFold().has(o.id);
    box.hidden = shut;
    row.classList.toggle('shut', shut);
    arrow.textContent = shut ? '\u25b8' : '\u25be';
    arrow.setAttribute('aria-expanded', String(!shut));
    arrow.setAttribute('aria-label', (shut ? 'Show' : 'Hide') + ' the missions of ' + (o.title || 'Untitled'));
    arrow.title = shut ? 'Show its missions' : 'Hide its missions';
  };
  row.foldTo = shut => {
    opFold().delete(o.id);
    if (shut) opFold().add(o.id);
    draw();
  };
  arrow.addEventListener('click', () => {
    row.foldTo(!opFold().has(o.id));
    opKeep();
    const all = document.querySelector('.opall');
    if (all && all.draw) all.draw();
  });
  draw();
  return [row, box];
}
function opAll(side) {
  const rows = [...side.querySelectorAll('.oph')];
  if (rows.length < 2) return;
  const b = h('button', { type: 'button', class: 'opall' }),
    open = () => rows.some(r => !r.classList.contains('shut'));
  b.draw = () => {
    b.textContent = open() ? '\u25be Collapse all operations' : '\u25b8 Expand all operations';
  };
  b.addEventListener('click', () => {
    const shut = open();
    rows.forEach(r => r.foldTo(shut));
    opKeep();
    b.draw();
  });
  b.draw();
  side.querySelector('.mfilter').after(b);
}
/* ===== end of folding operations ===== */
function missionsView() {
  const L = S.missions || [];
  let m = L.find(x => x.id === S.msel) || null;
  if (!m && L.length) {
    m =
      L.slice()
        .sort(bySeq)
        .find(x => !isOp(x)) || L[0];
    S.msel = m.id;
  }
  const fileref = ($('#fileref') || {}).textContent || '',
    st = mstats();
  const top = h(
    'div',
    { class: 'dossier' },
    h('div', { class: 'mh-strip' }),
    h(
      'div',
      { class: 'dbody' },
      h(
        'div',
        {},
        h('div', { class: 'mh-over', textContent: 'COMSTAR · ROM THREAT ASSESSMENT DIVISION' }),
        h('div', { class: 'dtitle', textContent: 'CAMPAIGN OPERATIONS LOG' }),
        h('div', { class: 'dsub', textContent: 'OPERATIONS, MISSIONS, OUTCOMES AND RESULTS  ·  ' + fileref })
      ),
      h('div', { class: 'dstamp', textContent: 'RESTRICTED' })
    ),
    h('div', {
      class: 'dmeta',
      textContent:
        'MODULE: CAMPAIGN LEDGER  ·  ' + st.ops + ' OPERATIONS  ·  ' + st.total + ' MISSIONS ON FILE  ·  DISTRIBUTION: COMSTAR ONLY'
    })
  );
  const side = h('aside', { class: 'side' });
  side.append(h('div', { class: 'rosterhd', textContent: 'OPERATIONS LOG' }));
  const fsel = h('select', { class: 'mfilter', 'aria-label': 'Show missions' });
  [
    ['all', 'All'],
    ['open', 'Open (planned, in progress)'],
    ['done', 'Resolved']
  ].forEach(([v, t]) => fsel.append(h('option', { value: v, textContent: t })));
  fsel.value = S.mfilter || 'all';
  fsel.addEventListener('change', () => {
    S.mfilter = fsel.value;
    render();
  });
  side.append(fsel);
  const pass = x => (S.mfilter === 'open' ? isOpen(x) : S.mfilter === 'done' ? !isOpen(x) : true);
  const rowOf = (x, sub) =>
    h(
      'button',
      {
        type: 'button',
        class: 'pl mrow' + (isOp(x) ? ' op' : '') + (sub ? ' sub' : '') + (x === m ? ' on' : ''),
        'data-mid': x.id,
        on: {
          click: () => {
            S.msel = x.id;
            save();
            render();
          }
        }
      },
      h('b', { textContent: mnum(x) + ' · ' + (x.title || 'Untitled') }),
      h(
        'small',
        {},
        h('span', { class: 'mst ' + x.status, textContent: mlabel(x.status) }),
        h('span', { class: 'mdate', textContent: msub(x) })
      )
    );
  if (OPSEL !== undefined && OPSEL !== S.msel && m && m.opId && opFold().delete(m.opId)) opKeep();
  OPSEL = S.msel; // a mission opened from somewhere else is not left hidden
  let shown = 0;
  opList()
    .sort(bySeq)
    .forEach(o => {
      const kids = msOf(o.id).sort(bySeq).filter(pass);
      if (!(pass(o) || kids.length)) return;
      if (kids.length)
        side.append(
          ...opBlock(
            o,
            rowOf(o, false),
            kids.map(k => rowOf(k, true)),
            m && m.id
          )
        );
      else side.append(rowOf(o, false));
      shown++;
    });
  opAll(side);
  const loose = L.filter(x => !isOp(x) && !opList().some(o => o.id === x.opId))
    .sort(bySeq)
    .filter(pass);
  if (loose.length) {
    if (opList().length) side.append(h('div', { class: 'mgrp', textContent: 'UNASSIGNED MISSIONS' }));
    loose.forEach(x => side.append(rowOf(x, false)));
    shown += loose.length;
  }
  if (!shown && L.length) side.append(h('p', { class: 'hint', textContent: 'Nothing matches this filter.' }));
  const ctx = m ? (isOp(m) ? m.id : m.opId) : null;
  side.append(
    h('button', {
      type: 'button',
      class: 'addm',
      textContent: ctx && opList().some(o => o.id === ctx) ? '+ New mission in this operation' : '+ New mission',
      on: {
        click: () => {
          const x = newMission(ctx && opList().some(o => o.id === ctx) ? ctx : null);
          S.missions.push(x);
          S.msel = x.id;
          S.mfilter = 'all';
          save();
          render();
        }
      }
    })
  );
  side.append(
    h('button', {
      type: 'button',
      class: 'addm',
      textContent: '+ New operation',
      on: {
        click: () => {
          const x = newOperation();
          S.missions.push(x);
          S.msel = x.id;
          S.mfilter = 'all';
          save();
          render();
        }
      }
    })
  );
  return h(
    'div',
    {},
    top,
    statsEl(),
    h(
      'div',
      { class: 'layout' },
      side,
      m
        ? missionSheet(m)
        : h('p', {
            class: 'empty',
            textContent:
              'NO OPERATIONS ON FILE. The log awaits its first contract: add a mission, or open an operation to tie several together.'
          })
    )
  );
}
// ===== mission location links (sheet) =====
function atlasRow(m) {
  const op = isOp(m),
    hasPin = typeof ATLAS.assign === 'function',
    ph = ATLAS.phaseLabel(m.date);
  const link = (text, title, go) => h('button', { type: 'button', class: 'atlink', title, textContent: '⌖ ' + text, on: { click: go } });
  if (m.sys)
    return h(
      'div',
      { class: 'row atrow' },
      h(
        'span',
        { class: 'hint' },
        'Atlas site: ',
        link(
          (ATLAS.sn ? ATLAS.sn(m.sys) : m.sys) + ' › ' + (ATLAS.mpl ? ATLAS.mpl(m) : m.pl) + (m.land ? ' · ' + m.land : ''),
          'Open this site on the star atlas',
          () => ATLAS.focus(m.id)
        ),
        ph ? ' · map phase for this date: ' + ph : ''
      ),
      h('button', { type: 'button', class: 'csbtn atshow', textContent: 'Show on star atlas', on: { click: () => ATLAS.focus(m.id) } }),
      isPlayer() || !hasPin
        ? ''
        : h('button', {
            type: 'button',
            class: 'csbtn',
            textContent: 'Move pin',
            on: {
              click: () => {
                ATLAS.assign(m.id);
                S.tab = 'atlas';
                save();
                render();
              }
            }
          })
    );
  const f = ATLAS.find ? ATLAS.find(m.location) : null;
  if (f)
    return h(
      'div',
      { class: 'row atrow' },
      h(
        'span',
        { class: 'hint' },
        (op ? 'Theatre' : 'Location') + ' on the star atlas: ',
        link(f.sys + (f.pl ? ' › ' + f.pl : ''), 'Open ' + (f.pl || f.sys) + ' on the star atlas', () => ATLAS.goto(f.sys, f.pl, m.date)),
        op || isPlayer() || !hasPin ? '' : ' · no site pin yet'
      ),
      op || isPlayer() || !hasPin
        ? ''
        : h('button', {
            type: 'button',
            class: 'csbtn',
            textContent: f.pl ? 'Pin a site here' : 'Place on star atlas',
            on: {
              click: () => {
                ATLAS.assign(m.id);
                ATLAS.goto(f.sys, f.pl, m.date, true);
              }
            }
          })
    );
  if (!op && !isPlayer() && hasPin)
    return h(
      'div',
      { class: 'row' },
      h('span', { class: 'hint', textContent: 'Not on the star atlas yet.' }),
      h('button', {
        type: 'button',
        class: 'csbtn',
        textContent: 'Place on star atlas',
        on: {
          click: () => {
            ATLAS.assign(m.id);
            S.tab = 'atlas';
            save();
            render();
          }
        }
      })
    );
  return '';
}
// ===== end of mission location links (sheet) =====

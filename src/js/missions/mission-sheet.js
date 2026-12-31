function missionSheet(m) {
  const op = isOp(m);
  if (!Array.isArray(m.objectives)) m.objectives = [];
  if (!Array.isArray(m.pilots)) m.pilots = []; // files from elsewhere may lack these
  const wrap = h('div', { class: 'sheetw' });
  const hd = (n, t) => h('h2', {}, h('span', { class: 'no', textContent: '§' + n }), document.createTextNode(t));
  const pick = (label, opts, key) => {
    const s = h('select', {});
    const list = opts.slice();
    if (m[key] && !list.some(o => o[0] === m[key])) list.push([m[key], m[key]]);
    list.forEach(([v, t]) => s.append(h('option', { value: v, textContent: t })));
    s.value = m[key] || list[0][0];
    s.addEventListener('change', () => {
      m[key] = s.value;
      save();
      refreshMission(m);
    });
    return field(label, s);
  };
  const track = i => {
    i.addEventListener('input', () => refreshMission(m));
    return i;
  };
  const area = (key, ph, rows) =>
    h('textarea', {
      rows: rows || 4,
      value: m[key] || '',
      placeholder: ph,
      on: {
        input: e => {
          m[key] = e.target.value;
          save();
        }
      }
    });
  // 1 briefing
  const opOpts = [['', 'None: stand-alone mission']].concat(
    opList()
      .sort(bySeq)
      .map(o => [o.id, mnum(o) + ' · ' + (o.title || 'Untitled')])
  );
  const opSel = () => {
    const s = h('select', { 'data-k': 'opId' });
    opOpts.forEach(([v, t]) => s.append(h('option', { value: v, textContent: t })));
    s.value = opOpts.some(o => o[0] === m.opId) ? m.opId : '';
    s.addEventListener('change', () => {
      if (s.value) m.opId = s.value;
      else delete m.opId;
      save();
      render();
      const a = $('#app select[data-k="opId"]');
      if (a) a.focus();
    });
    return field('Operation (campaign arc)', s, 'wide');
  };
  wrap.append(
    h(
      'div',
      { class: 'sec cs' },
      hd(1, op ? 'Operation file · ' + mnum(m) : 'Contract briefing · ' + mnum(m)),
      h('div', { class: 'mstamp ' + m.status, textContent: stampOf(m) }),
      h(
        'div',
        { class: 'row' },
        field(op ? 'Operation name' : 'Mission name', track(bind(m, 'title', 'text', op ? 'Operation name' : 'Mission name')), 'wide'),
        pick('Status', MSTAT, 'status'),
        op
          ? ''
          : pick(
              'Type',
              MTYPES.map(t => [t, t]),
              'type'
            )
      ),
      h(
        'div',
        { class: 'row' },
        field(op ? 'Dates (in-universe)' : 'Date (in-universe)', track(bind(m, 'date', 'text', 'e.g. 3052-06-14')), 'wide'),
        field('Employer / contract', bind(m, 'employer', 'text', 'Who hired us'), 'wide'),
        field(op ? 'Theatre / region' : 'World / region', bind(m, 'location', 'text', 'Where'), 'wide')
      ),
      op ? '' : h('div', { class: 'row' }, opSel()),
      atlasRow(m),
      field(
        op ? 'Strategic situation' : 'Opposition / threat assessment',
        bind(m, 'threat', 'text', op ? 'The enemy, the front, the stakes' : 'Expected enemy forces and rating'),
        'wide'
      ),
      field(
        op ? 'Strategic overview' : 'Briefing',
        area(
          'briefing',
          op
            ? 'What this campaign is for, who is involved, how it is expected to unfold…'
            : 'Contract terms, command and salvage rights, transport, intelligence…',
          4
        )
      ),
      audioSlot(m, 'b')
    )
  );
  // 2 objectives
  const done = m.objectives.filter(o => o.done).length,
    prog = h('span', {
      class: 'hint',
      textContent: m.objectives.length ? done + ' of ' + m.objectives.length + ' achieved' : 'None listed'
    });
  const objs = h('div', {});
  m.objectives.forEach((o, i) => {
    const ti = h('input', {
      type: 'text',
      value: o.text || '',
      placeholder: 'Objective',
      on: {
        input: e => {
          o.text = e.target.value;
          save();
        }
      }
    });
    const ck = h('input', {
      type: 'checkbox',
      checked: !!o.done,
      'aria-label': 'Achieved',
      on: {
        change: e => {
          o.done = e.target.checked;
          save();
          row.classList.toggle('done', o.done);
          const d = m.objectives.filter(x => x.done).length;
          prog.textContent = d + ' of ' + m.objectives.length + ' achieved';
        }
      }
    });
    const row = h(
      'div',
      { class: 'obj' + (o.done ? ' done' : '') },
      ck,
      ti,
      h('button', {
        type: 'button',
        textContent: '✕',
        'aria-label': 'Remove objective',
        on: {
          click: () => {
            m.objectives.splice(i, 1);
            save();
            render();
          }
        }
      })
    );
    objs.append(row);
  });
  wrap.append(
    h(
      'div',
      { class: 'sec cs' },
      hd(2, op ? 'Campaign objectives' : 'Mission objectives'),
      prog,
      objs,
      h('button', {
        type: 'button',
        style: 'margin-top:8px',
        textContent: '+ Add objective',
        on: {
          click: () => {
            m.objectives.push({ text: '', done: false });
            save();
            render();
            const a = $('#app').querySelectorAll('.obj input[type=text]');
            if (a.length) a[a.length - 1].focus();
          }
        }
      })
    )
  );
  if (op) {
    // 3 operation record: the missions tied to this arc
    const mem = msOf(m.id).sort((a, b) => (a.seq || 0) - (b.seq || 0)),
      n = v => Number(v) || 0,
      c = s => mem.filter(x => x.status === s).length;
    const earned = mem.reduce((a, x) => a + n(x.payout) + n(x.salvage), 0);
    const list = h('div', { class: 'oprec' });
    mem.forEach(x =>
      list.append(
        h(
          'button',
          {
            type: 'button',
            class: 'pl mrow sub',
            on: {
              click: () => {
                S.msel = x.id;
                save();
                render();
              }
            }
          },
          h('b', { textContent: mnum(x) + ' · ' + (x.title || 'Untitled') }),
          h('small', {}, h('span', { class: 'mst ' + x.status, textContent: mlabel(x.status) }), h('span', { textContent: msub(x) }))
        )
      )
    );
    if (!mem.length)
      list.append(
        h('p', {
          class: 'hint',
          textContent: 'No missions tied to this operation yet. Add one here, or choose this operation in any mission’s briefing.'
        })
      );
    wrap.append(
      h(
        'div',
        { class: 'sec cs' },
        hd(3, 'Operation record'),
        h('p', {
          class: 'hint',
          textContent:
            mem.length +
            ' mission' +
            (mem.length === 1 ? '' : 's') +
            ' · ' +
            c('success') +
            ' success, ' +
            c('partial') +
            ' partial, ' +
            c('failure') +
            ' failed, ' +
            (c('planned') + c('active')) +
            ' open · ' +
            fmt(earned) +
            ' earned'
        }),
        list,
        h('button', {
          type: 'button',
          style: 'margin-top:8px',
          textContent: '+ New mission in this operation',
          on: {
            click: () => {
              const x = newMission(m.id);
              S.missions.push(x);
              S.msel = x.id;
              save();
              render();
            }
          }
        })
      )
    );
    wrap.append(
      h(
        'div',
        { class: 'sec cs' },
        hd(4, 'Operation conclusion'),
        field('Outcome and consequences', area('debrief', 'How the campaign ended, what it changed, what is left unresolved…', 5)),
        audioSlot(m, 'd'),
        h('p', { class: 'mrom', id: 'mrom', textContent: romOf(m) })
      )
    );
  } else {
    // 3 pilots
    const pl = h('div', { class: 'mpils' });
    const order = S.pilots.slice().sort((a, b) => (a.kia ? 2 : a.mia ? 1 : 0) - (b.kia ? 2 : b.mia ? 1 : 0));
    order.forEach(p => {
      const on = m.pilots.includes(p.id);
      const ck = h('input', {
        type: 'checkbox',
        checked: on,
        'data-pid': p.id,
        on: {
          change: e => {
            const s = new Set(m.pilots);
            if (e.target.checked) s.add(p.id);
            else s.delete(p.id);
            m.pilots = [...s];
            save();
            render();
            const again = document.querySelector('.mpils input[data-pid="' + p.id + '"]');
            if (again) again.focus();
          }
        }
      });
      pl.append(
        h(
          'label',
          { class: 'ck' },
          ck,
          h('span', {
            textContent:
              (p.kia ? '☠ ' : p.mia ? '◌ ' : '') +
              (p.name || 'Unnamed') +
              (p.mia && !p.kia ? ' (MIA)' : '') +
              (p.mech && p.mech.name ? ' · ' + p.mech.name : '')
          })
        )
      );
    });
    m.pilots
      .filter(id => !S.pilots.some(p => p.id === id))
      .forEach(id =>
        pl.append(
          h(
            'label',
            { class: 'ck' },
            h('input', {
              type: 'checkbox',
              checked: true,
              on: {
                change: () => {
                  m.pilots = m.pilots.filter(x => x !== id);
                  save();
                  render();
                }
              }
            }),
            h('span', { textContent: 'Removed pilot' })
          )
        )
      );
    if (!S.pilots.length) pl.append(h('p', { class: 'hint', textContent: 'No pilots on file yet.' }));
    const allBtn = h('button', {
      type: 'button',
      textContent: 'All active pilots',
      on: {
        click: () => {
          m.pilots = S.pilots.filter(p => !p.kia && !p.mia).map(p => p.id);
          save();
          render();
        }
      }
    });
    const noneBtn = h('button', {
      type: 'button',
      textContent: 'Clear',
      on: {
        click: () => {
          m.pilots = [];
          save();
          render();
        }
      }
    });
    wrap.append(
      h(
        'div',
        { class: 'sec cs' },
        hd(3, 'Assigned MechWarriors'),
        pl,
        h('div', { class: 'row', style: 'margin-top:8px' }, allBtn, noneBtn)
      )
    );
    // 4 results
    const tot = (Number(m.payout) || 0) + (Number(m.salvage) || 0);
    const credited = m.creditedTo ? m.creditedTo.filter(id => S.pilots.some(p => p.id === id)).length : 0;
    const live = m.pilots.filter(id => S.pilots.some(p => p.id === id)).length;
    wrap.append(
      h(
        'div',
        { class: 'sec cs' },
        hd(4, 'After-action report'),
        h(
          'div',
          { class: 'row' },
          field('Contract payout (C-bills)', track(bind(m, 'payout', 'number', '0')), 'n'),
          field('Salvage value (C-bills)', track(bind(m, 'salvage', 'number', '0')), 'n'),
          field('Enemy units destroyed', track(bind(m, 'destroyed', 'number', '0')), 'n')
        ),
        h('p', {
          class: 'hint',
          id: 'mtotal',
          textContent:
            'Total earned: ' + fmt(tot) + '. Recording a payout here does not change any wallet; pay out through the Combat Ledger.'
        }),
        casLine(m),
        field('Own losses and damage', area('losses', 'Units lost or crippled, pilots hurt or killed, ammunition and repair costs…', 3)),
        field('Debrief', area('debrief', 'After-action report: what happened, how it ended, consequences, loose ends…', 5)),
        audioSlot(m, 'd'),
        h('p', { class: 'mrom', id: 'mrom', textContent: romOf(m) }),
        h(
          'div',
          { class: 'row mcredit' },
          m.creditedTo
            ? [
                h('span', {
                  class: 'hint',
                  textContent:
                    'Credited: each of ' + credited + ' pilot' + (credited === 1 ? '' : 's') + ' has this mission in their mission count.'
                }),
                h('button', { type: 'button', textContent: 'Undo credit', on: { click: () => uncreditMission(m) } })
              ]
            : [
                h('button', {
                  type: 'button',
                  disabled: !live,
                  textContent: 'Credit mission to ' + live + ' deployed pilot' + (live === 1 ? '' : 's'),
                  on: { click: () => creditMission(m) }
                }),
                h('span', {
                  class: 'hint',
                  textContent:
                    'Adds 1 to each deployed pilot’s mission count, which the lethality rating uses. Do this once, when the mission is over.'
                })
              ]
        )
      )
    );
  }
  wrap.append(
    h('button', {
      type: 'button',
      class: 'danger',
      textContent: op ? 'Remove operation' : 'Remove mission',
      on: {
        click: () => {
          const kids = op ? msOf(m.id) : [];
          if (
            !confirm(
              'Remove ' +
                mnum(m) +
                ' ' +
                (m.title || '') +
                ' from the log?' +
                (op && kids.length
                  ? '\nIts ' + kids.length + ' mission' + (kids.length === 1 ? ' is' : 's are') + ' kept and become unassigned.'
                  : '') +
                (m.creditedTo ? '\nIts mission credit will be taken back from the pilots.' : '')
            )
          )
            return;
          if (m.creditedTo) uncreditMission(m, true);
          kids.forEach(k => {
            delete k.opId;
          });
          S.missions = S.missions.filter(x => x !== m);
          S.msel = null;
          save();
          render();
        }
      }
    })
  );
  return wrap;
}
//@if solo
//@include src/js/solo/fix-records.js
//@end

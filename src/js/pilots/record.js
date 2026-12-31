function missionBox(p) {
  const v = h('b', { class: 'mnum', textContent: String(p.missions || 0) });
  const set = n => {
    p.missions = Math.max(0, n);
    save();
    v.textContent = String(p.missions);
    if (LETH_UPD) LETH_UPD();
  };
  return h(
    'div',
    { class: 'f', style: 'flex:0 0 150px;min-width:150px' },
    h('span', { textContent: 'Missions' }),
    h(
      'div',
      { style: 'display:flex;gap:6px;align-items:center' },
      h('button', { textContent: '−', 'aria-label': 'Fewer missions', on: { click: () => set((p.missions || 0) - 1) } }),
      v,
      h('button', { textContent: '+', 'aria-label': 'More missions', on: { click: () => set((p.missions || 0) + 1) } })
    )
  );
}
function pilotRef(p) {
  let pn = 0;
  for (const ch of String(p.id)) pn = (pn * 31 + ch.charCodeAt(0)) % 10000;
  return ((document.getElementById('fileref') || {}).textContent || 'ROM/MUTE') + '/P-' + String(pn).padStart(4, '0');
}
function sheet(p) {
  const wrap = h('div', { class: 'sheetw' });
  // Pilot
  const lethEl = lethBox(p);
  LETH_UPD = lethEl.upd;
  wrap.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Pilot' }),
      h(
        'div',
        { class: 'row' },
        picBox(p),
        field('Name', bind(p, 'name', 'text', 'Callsign or name', lateRender), 'wide'),
        field('Gunnery', bind(p, 'gunnery', 'number'), 'n'),
        field('Piloting', bind(p, 'piloting', 'number'), 'n'),
        field('Unit / faction', bind(p, 'unit', 'text', 'Unit or faction'), 'wide'),
        field('Current deployment', bind(p, 'deployment', 'text', 'Contract, world or front'), 'wide'),
        missionBox(p),
        h('button', {
          class: 'danger',
          textContent: 'Remove pilot',
          on: {
            click: () => {
              if (!confirm('Remove ' + (p.name || 'this pilot') + ' and their sheet?')) return;
              S.pilots = S.pilots.filter(x => x !== p);
              S.sel = null;
              if (S.payee === p.id) S.payee = null;
              save();
              render();
            }
          }
        })
      ),
      lethEl.el
    )
  );
  // BattleMech
  const ln = h('span');
  const setLink = () => {
    ln.textContent = '';
    const u = safeUrl(p.mech.url);
    if (u)
      ln.append(
        h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', textContent: 'Open ' + (p.mech.name || 'mech sheet') + ' ↗' })
      );
  };
  setLink();
  const urlIn = bind(p.mech, 'url', 'text', 'https://…');
  urlIn.addEventListener('input', setLink);
  const mechIn = bind(p.mech, 'name', 'text', 'Model and variant, e.g. Wolverine WVR-6R');
  mechIn.addEventListener('input', setLink);
  wrap.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'BattleMech' }),
      h('div', { class: 'row' }, field('Mech', mechIn), field('Link (sheet or reference)', urlIn)),
      h('p', { class: 'hint' }, ln)
    )
  );
  // Wallet
  const amt = h('input', { type: 'number', min: 0, placeholder: 'Amount' });
  const go = sign => () => {
    const a = Math.abs(+amt.value);
    if (a) pay(p.id, sign * a, sign > 0 ? 'Manual add' : 'Manual spend');
  };
  const log = h('ul', { class: 'log' });
  p.log
    .slice(0, 5)
    .forEach(l =>
      log.append(h('li', { textContent: l.t + '  ·  ' + (l.amt > 0 ? '+' : '') + Number(l.amt).toLocaleString() + '  ·  ' + l.note }))
    );
  wrap.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Wallet' }),
      h(
        'div',
        { class: 'row' },
        h('b', { class: 'bal', textContent: fmt(p.wallet) }),
        h('span', { style: 'flex:1' }),
        amt,
        h('button', { textContent: 'Add', on: { click: go(1) } }),
        h('button', { textContent: 'Subtract', on: { click: go(-1) } }),
        h('button', {
          textContent: 'Undo last',
          title: 'Reverse the most recent entry in this log',
          disabled: !p.log.length,
          on: { click: () => undo(p.id) }
        })
      ),
      log
    )
  );
  // Kill tracker
  const career = Math.max(p.career || 0, p.kills || 0);
  const stat = (l, v) => h('div', { class: 'stat' }, h('b', { textContent: v }), h('span', { textContent: l }));
  const klog = h('ul', { class: 'log' });
  (p.killLog || []).slice(0, 5).forEach(k => klog.append(h('li', { textContent: k.name + '  ·  ' + fmt(k.value) })));
  wrap.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Kill tracker' }),
      h('div', { class: 'row' }, stat('Total kills', String(career)), h('span', { style: 'flex:1' }), h('span')),
      klog.children.length ? klog : h('p', { class: 'hint', textContent: 'No kills paid yet. Pay a kill from the Combat Ledger tab.' })
    )
  );
  // Quirks
  const qs = h('div');
  p.quirks.forEach((q, i) =>
    qs.append(
      h(
        'div',
        { class: 'q' },
        h(
          'div',
          { class: 'top' },
          bind(q, 'name', 'text', 'Quirk name'),
          h('button', {
            class: 'danger',
            textContent: 'Remove',
            on: {
              click: () => {
                p.quirks.splice(i, 1);
                save();
                render();
              }
            }
          })
        ),
        h('textarea', {
          rows: 2,
          value: q.desc || '',
          placeholder: 'What does this quirk do?',
          on: {
            input: e => {
              q.desc = e.target.value;
              save();
            }
          }
        })
      )
    )
  );
  wrap.append(
    h(
      'div',
      { class: 'sec qsec' },
      h('h2', { textContent: 'Pilot quirks' }),
      qs,
      h('button', {
        textContent: '+ Add quirk',
        on: {
          click: () => {
            p.quirks.push({ name: '', desc: '' });
            save();
            render();
          }
        }
      })
    )
  );
  // Injuries
  const cnt = h('span', { class: 'hint' });
  const upd = () => {
    cnt.textContent = p.injuries.filter(j => j.on).length + ' / 5 injuries';
    const col = nameColor(p),
      ni = wrap.querySelector('input[placeholder="Callsign or name"]'),
      sb = document.querySelector('[data-pid="' + p.id + '"]');
    if (ni) ni.style.color = col;
    cnt.style.color = col;
    if (sb) {
      sb.style.color = col;
      const pp = sb.querySelector('.pips');
      if (pp) pp.textContent = pipText(p);
    }
  };
  const inj = h('div', { class: 'ticks' });
  p.injuries.forEach((j, i) => {
    const cb = h('input', {
      type: 'checkbox',
      checked: !!j.on,
      'aria-label': 'Injury ' + (i + 1),
      title: 'Injury ' + (i + 1),
      on: {
        change: e => {
          j.on = e.target.checked;
          save();
          upd();
        }
      }
    });
    inj.append(h('label', { class: 'tk' }, cb, h('span', { textContent: ['+3', '+5', '+7', '+10', '+11'][i] })));
  });
  upd();
  const kcb = h('input', {
    type: 'checkbox',
    checked: !!p.kia,
    'aria-label': 'Killed in action',
    title: 'Killed in action',
    on: {
      change: e => {
        p.kia = e.target.checked;
        if (p.kia) {
          if (p.mia && p.miaNote && !p.kiaNote) p.kiaNote = p.miaNote;
          if (p.kia && p.miaMission && !p.kiaMission) p.kiaMission = p.miaMission;
          delete p.mia;
          delete p.miaDate;
          delete p.miaNote;
          delete p.miaMission;
        }
        save();
        render();
      }
    }
  });
  inj.append(h('label', { class: 'tk kia' }, kcb, h('span', { textContent: 'KIA' })));
  if (!isPlayer())
    inj.append(
      h(
        'label',
        { class: 'tk miat' },
        h('input', {
          type: 'checkbox',
          checked: !!p.mia,
          'aria-label': 'Missing in action',
          title: 'Missing in action (pilot\u2019s player left)',
          on: { change: e => setMia(p, e.target.checked) }
        }),
        h('span', { textContent: 'MIA' })
      )
    );
  let kd = null,
    kn = null,
    md = null,
    mn = null,
    km = null,
    mm = null;
  if (p.mia && !p.kia && !isPlayer()) {
    const di = h('input', {
      type: 'text',
      inputMode: 'numeric',
      maxLength: 12,
      value: p.miaDate || '',
      placeholder: 'e.g. 3052-06-14',
      'aria-label': 'Missing since'
    });
    di.addEventListener('input', () => {
      di.value = di.value.replace(/[^0-9\/.\-]/g, '');
      p.miaDate = di.value;
      save();
    });
    di.addEventListener('change', render);
    md = field('Missing since (numbers only)', di);
    md.style.maxWidth = '260px';
    mm = casPick(p, 'miaMission', 'miaDate', 'Went missing during mission');
    mn = field(
      'Last known location and circumstances',
      h('textarea', {
        rows: 3,
        value: p.miaNote || '',
        placeholder: 'Where they were last seen, who they were with, why the player left\u2026',
        on: {
          input: e => {
            p.miaNote = e.target.value;
            save();
          }
        }
      })
    );
  }
  if (p.kia) {
    const di = h('input', {
      type: 'text',
      inputMode: 'numeric',
      maxLength: 12,
      value: p.kiaDate || '',
      placeholder: 'e.g. 3052-06-14',
      'aria-label': 'Date of death'
    });
    di.addEventListener('input', () => {
      di.value = di.value.replace(/[^0-9\/.\-]/g, '');
      p.kiaDate = di.value;
      save();
    });
    di.addEventListener('change', render);
    kd = field('Date of death (numbers only)', di);
    kd.style.maxWidth = '260px';
    if (!isPlayer()) km = casPick(p, 'kiaMission', 'kiaDate', 'Killed during mission');
    else if (p.kiaMission) {
      km = h('p', { class: 'hint', textContent: 'Killed during ' + casTxt(p.kiaMission, true).slice(9, -1) });
    }
    kn = field(
      'Where and how they died',
      h('textarea', {
        rows: 3,
        value: p.kiaNote || '',
        placeholder: 'Battle, world, circumstances, who was with them…',
        on: {
          input: e => {
            p.kiaNote = e.target.value;
            save();
          }
        }
      })
    );
  }
  wrap.append(
    h(
      'div',
      { class: 'sec injsec' },
      h('h2', { textContent: 'Injuries (modifier per hit)' }),
      kd || kn || md || mn || km || mm
        ? h(
            'div',
            { class: 'row', style: 'align-items:flex-start' },
            h('div', {}, inj, cnt),
            h('div', { style: 'flex:1;min-width:260px;display:flex;flex-direction:column;gap:10px' }, kd, km, kn, md, mm, mn)
          )
        : [inj, cnt]
    )
  );
  wrap.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Biography' }),
      h('textarea', {
        rows: 6,
        value: p.bio || '',
        placeholder: 'Background, personality, history, connections…',
        on: {
          input: e => {
            p.bio = e.target.value;
            save();
          }
        }
      })
    )
  );
  wrap.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Past engagements & awards' }),
      h('textarea', {
        rows: 6,
        value: p.past || '',
        placeholder: 'Previous contracts, battles, commendations, medals…',
        on: {
          input: e => {
            p.past = e.target.value;
            save();
          }
        }
      })
    )
  );
  if (p.kia) {
    wrap.classList.add('dead');
    wrap.append(
      h(
        'div',
        { class: 'kiaov', 'aria-hidden': 'true' },
        h('div', { class: 'kiatape' }, h('span', { textContent: 'DECEASED \u00b7 FILE CLOSED \u00b7 '.repeat(14) })),
        h(
          'div',
          { class: 'kiastamp' },
          h('div', { class: 'ks1', textContent: 'KILLED IN ACTION' }),
          h('div', { class: 'ks2', textContent: 'PERSONNEL FILE CLOSED' }),
          h('div', {
            class: 'ks3',
            textContent:
              pilotRef(p) + ' \u00b7 ' + (p.kiaDate ? '\u2020 ' + p.kiaDate : 'DATE OF DEATH NOT RECORDED') + casTxt(p.kiaMission)
          })
        )
      )
    );
  }
  if (p.mia && !p.kia) {
    wrap.classList.add('missing');
    wrap.append(
      h(
        'div',
        { class: 'kiaov miaov', 'aria-hidden': 'true' },
        h('div', { class: 'kiatape' }, h('span', { textContent: 'MISSING IN ACTION \u00b7 NO CONTACT \u00b7 '.repeat(12) })),
        h(
          'div',
          { class: 'kiastamp' },
          h('div', { class: 'ks1', textContent: 'MISSING IN ACTION' }),
          h('div', { class: 'ks2', textContent: 'NO CONTACT' }),
          h('div', {
            class: 'ks3',
            textContent: pilotRef(p) + ' \u00b7 ' + (p.miaDate ? 'MISSING SINCE ' + p.miaDate : 'DATE NOT RECORDED') + casTxt(p.miaMission)
          })
        )
      )
    );
  }
  wrap.firstChild.after(wrap.querySelector('.injsec'));
  wrap.children[2].after(wrap.querySelector('.qsec'));
  // ComStar personnel file styling
  const psNames = {
    Pilot: 'Personnel identification',
    BattleMech: 'Assigned materiel',
    Wallet: 'Financial standing',
    'Kill tracker': 'Confirmed combat record',
    'Pilot quirks': 'Noted traits',
    'Injuries (modifier per hit)': 'Medical status (modifier per hit)',
    Biography: 'Personal history',
    'Past engagements & awards': 'Service record & commendations'
  };
  let psNo = 0;
  wrap.querySelectorAll(':scope > .sec').forEach(sec => {
    const h2 = sec.querySelector(':scope > h2');
    if (!h2) return;
    const lab = psNames[h2.textContent];
    if (!lab) return;
    psNo++;
    sec.classList.add('cs');
    h2.textContent = '';
    h2.append(h('span', { class: 'no', textContent: '§' + psNo }), document.createTextNode(lab));
  });
  let pn = 0;
  for (const ch of String(p.id)) pn = (pn * 31 + ch.charCodeAt(0)) % 10000;
  const pfile = 'P-' + String(pn).padStart(4, '0');
  const psub = h('div', { class: 'dsub' }),
    setPsub = () => {
      psub.textContent = ((p.name || '').trim() || 'Unnamed pilot') + '  ·  ' + (($('#fileref') || {}).textContent || '') + '/' + pfile;
    };
  setPsub();
  const nmIn = wrap.querySelector('input[placeholder="Callsign or name"]');
  if (nmIn) nmIn.addEventListener('input', setPsub);
  wrap.prepend(
    h(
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
          h('div', { class: 'dtitle', textContent: 'PERSONNEL FILE' }),
          psub
        ),
        h('div', { class: 'dstamp', textContent: p.kia ? 'DECEASED' : p.mia ? 'MISSING' : 'CONFIDENTIAL' })
      ),
      h('div', {
        class: 'dmeta',
        textContent:
          'SUBJECT CLASS: MERCENARY PILOT  ·  UNIT: ' +
          ((p.unit || '').trim() || 'UNAFFILIATED').toUpperCase() +
          '  ·  STATUS: ' +
          (p.kia ? 'KILLED IN ACTION' : p.mia ? 'MISSING IN ACTION' : 'ACTIVE DUTY')
      })
    )
  );
  return wrap;
}

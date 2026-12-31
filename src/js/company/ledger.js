function killsView() {
  if (!S.pilots.find(p => p.id === S.payee)) S.payee = S.pilots[0] ? S.pilots[0].id : null;
  const box = h('div');
  const sel = h('select', {
    'aria-label': 'Pilot to pay',
    on: {
      change: e => {
        S.payee = e.target.value;
        save();
        render();
      }
    }
  });
  S.pilots.forEach(p => sel.append(h('option', { value: p.id, textContent: (p.name || 'Unnamed') + ' — ' + fmt(p.wallet) })));
  if (S.payee) sel.value = S.payee;
  const total = h('b', { class: 'bal' });
  const pp = S.pilots.find(p => p.id === S.payee);
  const undoB = h('button', {
    textContent: 'Undo last payout',
    title: 'Reverse the selected pilot’s most recent wallet entry',
    disabled: !(pp && pp.log.length),
    on: { click: () => undo(S.payee) }
  });
  const payAll = h('button', {
    textContent: 'Pay all checked',
    on: {
      click: () => {
        const ks = S.kills.filter(k => k.done);
        const all = ks.flatMap(k => Array.from({ length: k.qty || 1 }, () => ({ id: k.id, name: k.name, value: +k.value || 0 })));
        const sum = all.reduce((a, k) => a + k.value, 0);
        ks.forEach(k => {
          k.done = false;
          k.qty = 1;
          k.paid = (S.pilots.find(p => p.id === S.payee) || {}).name;
        });
        pay(S.payee, sum, all.length + ' kill' + (all.length > 1 ? 's' : ''), all);
      }
    }
  });
  const upd = () => {
    const sum = S.kills.filter(k => k.done).reduce((a, k) => a + (+k.value || 0) * (k.qty || 1), 0);
    total.textContent = fmt(sum);
    payAll.disabled = !S.payee || !sum;
  };
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Pay to' }),
      S.pilots.length
        ? h(
            'div',
            { class: 'row' },
            sel,
            h('span', { style: 'flex:1' }),
            h('span', { class: 'hint', textContent: 'Checked kills total' }),
            total,
            payAll,
            undoB
          )
        : h('p', { class: 'empty', textContent: 'Add a pilot first on the Pilots tab.' })
    )
  );
  const nm = h('input', { placeholder: 'Kill, e.g. Locust LCT-1V', style: 'flex:2;min-width:160px' });
  const vl = h('input', { type: 'number', min: 0, placeholder: 'Value', style: 'flex:1;min-width:90px' });
  const add = () => {
    if (!nm.value.trim()) return;
    S.kills.push({ id: uid(), name: nm.value.trim(), value: +vl.value || 0, done: false });
    save();
    render();
  };
  const list = h('div');
  S.kills.forEach((k, i) => {
    const r = h(
      'div',
      { class: 'kr' },
      h('input', {
        type: 'checkbox',
        checked: !!k.done,
        title: 'Kill made',
        on: {
          change: e => {
            k.done = e.target.checked;
            save();
            upd();
          }
        }
      }),
      bind(k, 'name', 'text', 'Kill name'),
      (() => {
        const v = bind(k, 'value', 'number', 'Value');
        v.className = 'v';
        v.addEventListener('input', upd);
        return v;
      })(),
      (() => {
        const n = h('b', { textContent: '×' + (k.qty || 1) });
        const set = x => {
          k.qty = Math.max(1, Math.min(100, x));
          save();
          n.textContent = '×' + k.qty;
          upd();
        };
        return h(
          'div',
          { class: 'qt', title: 'How many of this kill to pay' },
          h('button', { textContent: '−', 'aria-label': 'Fewer kills', on: { click: () => set((k.qty || 1) - 1) } }),
          n,
          h('button', { textContent: '+', 'aria-label': 'More kills', on: { click: () => set((k.qty || 1) + 1) } })
        );
      })(),
      h('button', {
        textContent: 'Pay',
        disabled: !S.payee,
        title: 'Add this value to the selected pilot’s wallet',
        on: {
          click: () => {
            k.paid = (S.pilots.find(p => p.id === S.payee) || {}).name;
            const q = k.qty || 1;
            k.qty = 1;
            pay(
              S.payee,
              (+k.value || 0) * q,
              'Kill: ' + k.name + (q > 1 ? ' ×' + q : ''),
              Array.from({ length: q }, () => ({ id: k.id, name: k.name, value: +k.value || 0 }))
            );
          }
        }
      }),
      h('button', {
        class: 'danger',
        textContent: '✕',
        title: 'Delete kill',
        on: {
          click: () => {
            S.kills.splice(i, 1);
            save();
            render();
          }
        }
      }),
      k.paid ? h('small', { textContent: 'Last paid to ' + k.paid }) : null
    );
    list.append(r);
  });
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Kills' }),
      h('div', { class: 'row' }, nm, vl, h('button', { textContent: '+ Add kill', on: { click: add } })),
      S.kills.length
        ? list
        : h('p', { class: 'empty', textContent: 'No kills yet. Add one above, tick it when it happens, then pay it out.' })
    )
  );
  upd();
  const kNames = { 'Pay to': 'Disbursement account', Kills: 'Confirmed kill register' };
  let kNo = 0;
  box.querySelectorAll(':scope > .sec').forEach(sec => {
    const h2 = sec.querySelector(':scope > h2');
    if (!h2) return;
    const lab = kNames[h2.textContent];
    if (!lab) return;
    kNo++;
    sec.classList.add('cs');
    h2.textContent = '';
    h2.append(h('span', { class: 'no', textContent: '§' + kNo }), document.createTextNode(lab));
  });
  box.prepend(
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
          h('div', { class: 'dtitle', textContent: 'COMBAT LEDGER' }),
          h('div', { class: 'dsub', textContent: 'CONFIRMED KILLS & DISBURSEMENTS  ·  ' + (($('#fileref') || {}).textContent || '') })
        ),
        h('div', { class: 'dstamp', textContent: 'CONFIDENTIAL' })
      ),
      h('div', {
        class: 'dmeta',
        textContent: 'SUBJECT CLASS: MERCENARY UNIT  ·  RECORD: KILL BOUNTIES & PILOT PAYMENTS  ·  DISTRIBUTION: COMSTAR ONLY'
      })
    )
  );
  return box;
}

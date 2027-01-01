const ASSET_TYPES = ['Mech', 'Aerospace', 'Vehicle', 'Infantry'];
function co() {
  if (!S.company) S.company = {};
  const c = S.company;
  if (!Array.isArray(c.log)) c.log = [];
  if (!Array.isArray(c.assets)) c.assets = [];
  if (c.wallet == null) c.wallet = 0;
  return c;
}
function companyView() {
  const c = co(),
    box = h('div');
  const nameIn = bind(c, 'name', 'text', 'Company name');
  nameIn.addEventListener('input', () => {
    const b = $('#cotab');
    if (b) b.textContent = (c.name || '').trim() || 'Unit Dossier';
  });
  const mem = field('Members', bind(c, 'members', 'number', '0'), 'n');
  mem.style.cssText = 'flex:0 0 110px;min-width:110px';
  const shim = {
    get pic() {
      return c.emblem || '';
    },
    set pic(v) {
      c.emblem = v;
    },
    name: 'Company'
  };
  const em = picBox(shim, 'emblem');
  em.classList.add('emb');
  const ta = (key, ph, r) =>
    h('textarea', {
      rows: r || 3,
      value: c[key] || '',
      placeholder: ph,
      on: {
        input: e => {
          c[key] = e.target.value;
          save();
        }
      }
    });
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Company bio' }),
      h(
        'div',
        { class: 'row', style: 'align-items:stretch' },
        em,
        h(
          'div',
          { style: 'flex:1;min-width:260px;display:flex;flex-direction:column;gap:10px' },
          h('div', { class: 'row' }, field('Company name (also renames this tab)', nameIn), mem),
          field('Current contract', bind(c, 'contract', 'text', 'Employer, target or front')),
          (() => {
            const fo = field('Founding', ta('founding', 'When, where and how the company was founded…')),
              t = fo.querySelector('textarea');
            t.style.cssText = 'flex:1;min-height:70px';
            return fo;
          })()
        )
      ),
      h('p', { class: 'hint', textContent: 'Pilots on the roster: ' + S.pilots.length }),
      field('Transport assets', ta('transport', 'DropShips, JumpShips and other transport…')),
      field('Company biography', ta('bio', 'History, philosophy, reputation, notable figures…', 6))
    )
  );
  box.append(h('div', { class: 'sec' }, h('h2', { textContent: 'ComStar assessment' }), companyLethBox().el));
  // Historical contracts
  const hist = (c.history = Array.isArray(c.history) ? c.history : []);
  const hb = h('tbody');
  hist.forEach((x, i) =>
    hb.append(
      h(
        'tr',
        {},
        h('td', {}, bind(x, 'name', 'text', 'Contract or deployment')),
        h('td', {}, bind(x, 'employer', 'text', 'Employer')),
        h('td', { class: 'dt' }, bind(x, 'dates', 'text', 'e.g. 3025 to 3027')),
        h('td', {}, bind(x, 'notes', 'text', 'Outcome and notes')),
        h(
          'td',
          { class: 'x' },
          h('button', {
            class: 'danger',
            textContent: '✕',
            title: 'Remove entry',
            'aria-label': 'Remove entry',
            on: {
              click: () => {
                hist.splice(i, 1);
                save();
                render();
              }
            }
          })
        )
      )
    )
  );
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Historical deployments & contracts' }),
      hist.length
        ? h(
            'div',
            { class: 'tblw' },
            h(
              'table',
              { class: 'tbl hist' },
              h(
                'thead',
                {},
                h(
                  'tr',
                  {},
                  h('th', { textContent: 'Contract / deployment' }),
                  h('th', { textContent: 'Employer' }),
                  h('th', { textContent: 'Dates' }),
                  h('th', { textContent: 'Outcome / notes' }),
                  h('th')
                )
              ),
              hb
            )
          )
        : h('p', { class: 'empty', textContent: 'No past contracts recorded yet.' }),
      h('button', {
        textContent: '+ Add past contract',
        on: {
          click: () => {
            hist.push({ name: '', employer: '', dates: '', notes: '' });
            save();
            render();
          }
        }
      })
    )
  );
  // Company wallet
  const amt = h('input', { type: 'number', min: 0, placeholder: 'Amount' });
  const note = h('input', { placeholder: 'Note (optional)', style: 'flex:1;min-width:140px' });
  const move = sign => () => {
    const a = Math.abs(+amt.value);
    if (!a) return;
    c.wallet = (Number(c.wallet) || 0) + sign * a;
    c.log.unshift({ t: new Date().toLocaleString(), amt: sign * a, note: note.value.trim() || (sign > 0 ? 'Added' : 'Spent') });
    c.log = c.log.slice(0, 30);
    save();
    render();
  };
  const undoC = () => {
    if (!c.log.length) return;
    const l = c.log.shift();
    c.wallet = (Number(c.wallet) || 0) - (Number(l.amt) || 0);
    save();
    render();
    msg('Undid: ' + l.note);
  };
  const log = h('ul', { class: 'log' });
  c.log
    .slice(0, 5)
    .forEach(l =>
      log.append(h('li', { textContent: l.t + '  ·  ' + (l.amt > 0 ? '+' : '') + Number(l.amt).toLocaleString() + '  ·  ' + l.note }))
    );
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Company wallet' }),
      h(
        'div',
        { class: 'stat', style: 'margin-bottom:10px' },
        h('span', { textContent: 'Total company value' }),
        h('b', { id: 'coTotal', class: 'bal', textContent: fmt((Number(c.wallet) || 0) + invTotal(c)) })
      ),
      h(
        'div',
        { class: 'row', style: 'margin-bottom:12px;align-items:flex-start' },
        h(
          'div',
          { class: 'stat', style: 'min-width:170px' },
          h('span', { textContent: 'Liquid C-bills' }),
          h('b', { textContent: fmt(c.wallet) })
        ),
        h(
          'div',
          { class: 'stat', style: 'min-width:170px' },
          h('span', { textContent: 'Inventory' }),
          h('b', { id: 'invTot', textContent: fmt(invTotal(c)) })
        )
      ),
      h(
        'div',
        { class: 'row' },
        amt,
        note,
        h('button', { textContent: 'Add', on: { click: move(1) } }),
        h('button', { textContent: 'Subtract', on: { click: move(-1) } }),
        h('button', {
          textContent: 'Undo last',
          title: 'Reverse the most recent entry in this log',
          disabled: !c.log.length,
          on: { click: undoC }
        })
      ),
      log
    )
  );
  // Assets table
  const sum = h('p', { class: 'hint' });
  const upd = () => {
    sum.textContent = ASSET_TYPES.map(
      t => t + ': ' + c.assets.filter(a => (a.type || 'Mech') === t).reduce((s, a) => s + (+a.qty || 0), 0)
    ).join('  ·  ');
    const w = $('#astTot');
    if (w) w.textContent = fmt(assetTotal(c));
  };
  const tb = h('tbody');
  c.assets.forEach((a, i) => {
    const ty = h('select', {
      'aria-label': 'Asset type',
      on: {
        change: e => {
          a.type = e.target.value;
          save();
          upd();
        }
      }
    });
    ASSET_TYPES.forEach(t => ty.append(h('option', { value: t, textContent: t })));
    ty.value = a.type || 'Mech';
    const q = bind(a, 'qty', 'number', 'Qty');
    q.min = 0;
    q.addEventListener('input', upd);
    const cc = bind(a, 'cost', 'number', 'Cost each');
    cc.min = 0;
    cc.addEventListener('input', upd);
    tb.append(
      h(
        'tr',
        {},
        h('td', { class: 'ty' }, ty),
        h('td', {}, bind(a, 'name', 'text', 'Name or designation')),
        h('td', { class: 'qty' }, q),
        h('td', { class: 'cs' }, cc),
        h('td', {}, bind(a, 'notes', 'text', 'Notes')),
        (() => {
          const w = h('div', { class: 'lkw' });
          let ed = false,
            busy = false;
          const done = () => {
            if (busy) return;
            busy = true;
            ed = false;
            draw();
            busy = false;
          };
          const draw = () => {
            w.textContent = '';
            const u = safeUrl(a.url);
            if (u && !ed) {
              w.append(
                h('a', { class: 'lnk', href: u, target: '_blank', rel: 'noopener noreferrer', textContent: 'Open ↗', title: u }),
                h('button', {
                  textContent: '✎',
                  title: 'Edit link',
                  'aria-label': 'Edit link',
                  on: {
                    click: () => {
                      ed = true;
                      draw();
                      const i = w.querySelector('input');
                      if (i) i.focus();
                    }
                  }
                })
              );
            } else {
              const i = bind(a, 'url', 'text', 'https://…');
              i.addEventListener('keydown', e => {
                if (e.key === 'Enter') done();
              });
              i.addEventListener('blur', () => {
                if (safeUrl(a.url)) done();
              });
              w.append(i);
            }
          };
          draw();
          return h('td', { class: 'lk' }, w);
        })(),
        h(
          'td',
          { class: 'x' },
          h('button', {
            class: 'danger',
            textContent: '✕',
            title: 'Remove asset',
            'aria-label': 'Remove asset',
            on: {
              click: () => {
                c.assets.splice(i, 1);
                save();
                render();
              }
            }
          })
        )
      )
    );
  });
  const tbl = h(
    'div',
    { class: 'tblw' },
    h(
      'table',
      { class: 'tbl assets' },
      h(
        'thead',
        {},
        h(
          'tr',
          {},
          h('th', { textContent: 'Type' }),
          h('th', { textContent: 'Name / designation' }),
          h('th', { textContent: 'Qty' }),
          h('th', { textContent: 'Cost each (C-bills)' }),
          h('th', { textContent: 'Notes' }),
          h('th', { textContent: 'Link (sheet or reference)' }),
          h('th')
        )
      ),
      tb
    )
  );
  box.append(
    h(
      'div',
      { class: 'sec' },
      h('h2', { textContent: 'Company assets' }),
      c.assets.length
        ? tbl
        : h('p', { class: 'empty', textContent: 'No assets listed yet. Add a Mech, Aerospace, Vehicle or Infantry unit.' }),
      sum,
      h('button', {
        textContent: '+ Add asset',
        on: {
          click: () => {
            c.assets.push({ type: 'Mech', name: '', qty: 1, notes: '' });
            save();
            render();
          }
        }
      })
    )
  );
  box.append(inventorySection(c));
  upd();
  // ComStar dossier styling
  const csNames = {
    'Company bio': 'Unit identification',
    'ComStar assessment': 'Threat assessment',
    'Historical deployments & contracts': 'Operational history',
    'Company wallet': 'Financial standing',
    'Company assets': 'Materiel on record',
    'Company inventory': 'Logistics & stock'
  };
  let secNo = 0;
  box.querySelectorAll(':scope > .sec').forEach(sec => {
    const h2 = sec.querySelector(':scope > h2');
    if (!h2) return;
    const lab = csNames[h2.textContent];
    if (!lab) return;
    secNo++;
    sec.classList.add('cs');
    h2.textContent = '';
    h2.append(h('span', { class: 'no', textContent: '§' + secNo }), document.createTextNode(lab));
  });
  const dsub = h('div', { class: 'dsub' }),
    setSub = () => {
      dsub.textContent = ((c.name || '').trim() || 'Unnamed company') + '  ·  ' + (($('#fileref') || {}).textContent || '');
    };
  setSub();
  nameIn.addEventListener('input', setSub);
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
          h('div', { class: 'dtitle', textContent: 'UNIT DOSSIER' }),
          dsub
        ),
        h('div', { class: 'dstamp', textContent: 'CONFIDENTIAL' })
      ),
      h('div', { class: 'dmeta', textContent: 'SUBJECT CLASS: MERCENARY UNIT  ·  DISTRIBUTION: COMSTAR ONLY  ·  STATUS: ACTIVE FILE' })
    )
  );
  return box;
}

const assetTotal = c => (c.assets || []).reduce((s, a) => s + (Number(a.qty) || 0) * (Number(a.cost) || 0), 0);
const invTotal = c => (c.inventory || []).reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.cost) || 0), 0);
function inventorySection(c) {
  const items = (c.inventory = Array.isArray(c.inventory) ? c.inventory : []);
  const tot = h('b', { class: 'bal' });
  const upd = () => {
    tot.textContent = fmt(invTotal(c));
    const w = $('#invTot');
    if (w) w.textContent = fmt(invTotal(c));
    const g = $('#coTotal');
    if (g) g.textContent = fmt((Number(c.wallet) || 0) + invTotal(c));
  };
  const tb = h('tbody');
  items.forEach((it, i) => {
    const lv = h('td', { class: 'lv' });
    const setLv = () => {
      lv.textContent = fmt((Number(it.qty) || 0) * (Number(it.cost) || 0));
    };
    const qi = bind(it, 'qty', 'number', '0');
    qi.min = 0;
    qi.addEventListener('input', () => {
      setLv();
      upd();
    });
    const step = d => () => {
      it.qty = Math.max(0, (Number(it.qty) || 0) + d);
      qi.value = it.qty;
      save();
      setLv();
      upd();
    };
    const ci = bind(it, 'cost', 'number', 'Cost each');
    ci.min = 0;
    ci.addEventListener('input', () => {
      setLv();
      upd();
    });
    tb.append(
      h(
        'tr',
        {},
        h('td', {}, bind(it, 'name', 'text', 'Item name')),
        h('td', { class: 'cs' }, ci),
        h(
          'td',
          { class: 'qs' },
          h(
            'div',
            { class: 'lkw' },
            h('button', { textContent: '\u2212', title: 'Subtract one', 'aria-label': 'Subtract one', on: { click: step(-1) } }),
            qi,
            h('button', { textContent: '+', title: 'Add one', 'aria-label': 'Add one', on: { click: step(1) } })
          )
        ),
        lv,
        h(
          'td',
          { class: 'x' },
          h('button', {
            class: 'danger',
            textContent: '\u2715',
            title: 'Remove item',
            'aria-label': 'Remove item',
            on: {
              click: () => {
                items.splice(i, 1);
                save();
                render();
              }
            }
          })
        )
      )
    );
    setLv();
  });
  const sec = h(
    'div',
    { class: 'sec' },
    h('h2', { textContent: 'Company inventory' }),
    h('div', { class: 'row' }, tot, h('span', { class: 'hint', textContent: 'Total inventory value (quantity \u00d7 cost each)' })),
    items.length
      ? h(
          'div',
          { class: 'tblw', style: 'margin-top:10px' },
          h(
            'table',
            { class: 'tbl inv' },
            h(
              'thead',
              {},
              h(
                'tr',
                {},
                h('th', { textContent: 'Item' }),
                h('th', { textContent: 'Cost each (C-bills)' }),
                h('th', { textContent: 'Quantity' }),
                h('th', { textContent: 'Value', style: 'text-align:right' }),
                h('th')
              )
            ),
            tb
          )
        )
      : h('p', { class: 'empty', textContent: 'No items yet. Add one to start counting your stock.' }),
    h(
      'div',
      { style: 'margin-top:10px' },
      h('button', {
        textContent: '+ Add item',
        on: {
          click: () => {
            items.push({ name: '', qty: 1, cost: 0 });
            save();
            render();
          }
        }
      })
    )
  );
  upd();
  return sec;
}

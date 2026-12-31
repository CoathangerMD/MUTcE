// ===== Local Postings, single-user page: acting as GM or as a pilot =====
// This page is a preview of the table, so Local Postings starts switched off. The switch is in the Operations tab.
(() => {
  const ON = 'mutceSoloPostings',
    on = () => lsGet(ON) === '1';
  const GM = { role: 'gm', name: 'GM', pilotId: null };
  const seat = me => {
    ME = me;
    ADOPTED = false;
    adopt({ you: me, sidejobs: SOLO.view(me) });
    ADOPTED = true;
  };
  const css = document.createElement('style');
  css.textContent =
    '#sjas{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}#sjas b{font:700 12px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;color:var(--acc)}#sjas select{min-height:40px;flex:1 1 220px;max-width:360px}';
  document.head.append(css);
  const r1 = render;
  const toggle = () =>
    h(
      'div',
      { class: 'sec cs', id: 'sjtoggle' },
      h('h2', { textContent: 'Local Postings preview' }),
      h('p', {
        class: 'hint',
        style: 'margin:0 0 8px',
        textContent:
          'Side jobs between missions, as the LAN and online tables run them. Here you play every seat yourself: post as GM, then switch to a pilot to file or join jobs.'
      }),
      h(
        'label',
        { class: 'ck' },
        h('input', {
          type: 'checkbox',
          checked: on(),
          on: {
            change: e => {
              lsSet(ON, e.target.checked ? '1' : '0');
              if (!e.target.checked && S.tab === 'sidejobs') S.tab = 'missions';
              render();
            }
          }
        }),
        h('span', { textContent: 'Show the Local Postings tab' })
      )
    );
  render = function () {
    if (!on() && S.tab === 'sidejobs') S.tab = 'missions';
    if (ME.role !== 'gm') {
      const p = S.pilots.find(x => x.id === ME.pilotId);
      if (S.tab !== 'sidejobs' || !p || p.kia) seat(GM);
    } // other tabs always run as the GM
    if (S.tab === 'sidejobs') adopt({ you: ME, sidejobs: SOLO.view(ME) }); // the campaign may have been purged or restored since the last look
    r1();
    if (!on()) [...$('#tabs').children].filter(b => b.textContent.startsWith('Local Postings')).forEach(b => b.remove());
    if (S.tab === 'missions') $('#app').append(toggle());
    if (S.tab !== 'sidejobs') return;
    const app = $('#app'),
      sel = h(
        'select',
        {
          'aria-label': 'Acting as',
          on: {
            change: e => {
              const p = S.pilots.find(x => x.id === e.target.value);
              seat(p ? { role: 'player', name: p.name || 'Unnamed', pilotId: p.id, key: 'id_' + p.id } : GM);
              render();
            }
          }
        },
        h('option', { value: '', textContent: 'GM: post jobs, roll and rule' }),
        ...S.pilots
          .filter(p => !p.kia)
          .map(p => {
            const nm = p.name || 'Unnamed',
              twin = S.pilots.filter(q => !q.kia && (q.name || 'Unnamed').toLowerCase() === nm.toLowerCase()).length > 1,
              mech = p.mech && p.mech.name;
            return h('option', {
              value: p.id,
              textContent: nm + (twin ? ' · ' + (mech || 'no ’Mech') : '') + (p.mia ? ' (MIA)' : '') + ': file or join jobs'
            });
          })
      );
    sel.value = ME.role === 'gm' ? '' : ME.pilotId;
    app.prepend(h('div', { id: 'sjas' }, h('b', { textContent: 'ACTING AS' }), sel));
    app.querySelectorAll('label.ck').forEach(l => {
      if (/Players can see Local Postings/.test(l.textContent)) l.remove();
    });
  };
  seat(GM);
  render();
})();
// ===== end of Local Postings, single-user page =====

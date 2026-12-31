// ---- seats (GM) ----
function seatsModal() {
  const m = $('#seatm'),
    b = $('#seatb');
  m.hidden = false;
  b.textContent = '';
  b.append(
    h('div', { class: 'mh-over', textContent: 'COMSTAR · ROM THREAT ASSESSMENT DIVISION' }),
    h('h2', { id: 'seath', textContent: 'Table seats' }),
    h('p', {
      textContent:
        'Up to 8 players. Each player edits only their own pilot\u2019s identity, materiel, traits, injuries and history. Money, kills and the company file stay with the GM.'
    })
  );
  if (!SEATS.players.length) b.append(h('p', { textContent: 'Nobody has joined yet. Players join from their own device.' }));
  SEATS.players.forEach(pl => {
    const sel = h('select', { 'aria-label': 'Pilot for ' + pl.name });
    sel.append(h('option', { value: '', textContent: '— no pilot —' }));
    S.pilots
      .filter(p => !p.kia)
      .forEach(p => {
        const taken = SEATS.players.some(o => o !== pl && o.pilotId === p.id);
        sel.append(
          h('option', {
            value: p.id,
            textContent: (p.name || 'Unnamed') + (p.mia ? ' (MIA)' : '') + (taken ? ' (taken)' : ''),
            disabled: taken
          })
        );
      });
    sel.value = pl.pilotId || '';
    sel.addEventListener('change', () =>
      api('/api/seat', { json: { name: pl.name, pilotId: sel.value || null } }).catch(e => alert(e.message))
    );
    const pil = S.pilots.find(q => q.id === pl.pilotId);
    const freeSeat = asMia => {
      if (
        !confirm(
          'Remove ' +
            pl.name +
            ' from the table' +
            (asMia && pil ? ' and mark ' + (pil.name || 'their pilot') + ' as missing in action' : '') +
            '?'
        )
      )
        return;
      if (asMia && pil && !pil.kia && !pil.mia) {
        pil.mia = true;
        if (!pil.miaDate) pil.miaDate = worldStamp().slice(0, 10);
        save();
        render();
      }
      api('/api/seat', { json: { name: pl.name, remove: true } }).catch(e => alert(e.message));
    };
    b.append(
      h(
        'div',
        { class: 'seatrow' },
        h('b', { textContent: (pl.online ? '● ' : '○ ') + pl.name }),
        sel,
        h('button', { type: 'button', textContent: 'Free seat', on: { click: () => freeSeat(false) } }),
        pil && !pil.kia && !pil.mia
          ? h('button', {
              type: 'button',
              title: 'Remove the player and mark their pilot missing in action',
              textContent: 'Free seat + MIA',
              on: { click: () => freeSeat(true) }
            })
          : null
      )
    );
  });
  const orphans = S.pilots.filter(p => !p.kia && !SEATS.players.some(o => o.pilotId === p.id));
  if (orphans.length) {
    b.append(
      h('h2', { textContent: 'Pilots without a player', style: 'margin-top:16px;font-size:15px' }),
      h('p', {
        textContent:
          'Mark a pilot missing in action if their player has left the table. They are skipped by the dice roller and the \u201cAll active pilots\u201d button until you mark them recovered.'
      })
    );
    orphans.forEach(p =>
      b.append(
        h(
          'div',
          { class: 'seatrow' },
          h('b', { textContent: (p.mia ? '◌ ' : '') + (p.name || 'Unnamed') }),
          h('span', {
            textContent: p.mia ? 'MIA' + (p.miaDate ? ' · ' + p.miaDate : '') : 'active',
            style: 'flex:2 1 160px;color:' + (p.mia ? 'var(--mia)' : 'var(--dim)')
          }),
          h('button', { type: 'button', textContent: p.mia ? 'Mark recovered' : 'Mark MIA', on: { click: () => setMia(p, !p.mia) } })
        )
      )
    );
  }
  b.append(
    h(
      'div',
      { style: 'margin-top:12px' },
      h('button', {
        type: 'button',
        textContent: 'Close',
        on: {
          click: () => {
            m.hidden = true;
          }
        }
      })
    )
  );
}

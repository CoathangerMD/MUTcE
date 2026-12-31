function pilotsView() {
  const side = h('aside', { class: 'side' });
  side.append(h('div', { class: 'rosterhd', textContent: 'PERSONNEL ROSTER' }));
  const item = p =>
    h(
      'button',
      {
        class: 'pl' + (p === cur() ? ' on' : '') + (p.mia && !p.kia ? ' mia-pl' : ''),
        on: {
          click: () => {
            S.sel = p.id;
            save();
            render();
          }
        }
      },
      h(
        'b',
        {
          textContent: p.kia ? '☠ ' + (p.name || 'Unnamed') : (p.mia ? '◌ ' : '') + (p.name || 'Unnamed'),
          'data-pid': p.id,
          style: nameColor(p) ? 'color:' + nameColor(p) : ''
        },
        h('span', { class: 'pips', textContent: p.kia || p.mia ? '' : pipText(p) })
      ),
      h('small', {
        textContent: p.kia
          ? p.kiaDate
            ? '† ' + p.kiaDate
            : 'Date of death not set'
          : p.mia
            ? p.miaDate
              ? 'MIA · last seen ' + p.miaDate
              : 'MIA · date not set'
            : fmt(p.wallet) + (p.kills ? ' · ' + p.kills + ' kill' + (p.kills > 1 ? 's' : '') : '')
      })
    );
  S.pilots.filter(p => !p.kia && !p.mia).forEach(p => side.append(item(p)));
  side.append(
    h('button', {
      textContent: '+ Add pilot',
      on: {
        click: () => {
          const p = newPilot();
          S.pilots.push(p);
          S.sel = p.id;
          if (!S.payee) S.payee = p.id;
          save();
          render();
        }
      }
    })
  );
  const gone = S.pilots.filter(p => p.mia && !p.kia);
  if (gone.length) {
    side.append(h('h2', { class: 'mia-h', textContent: 'Missing in action' }));
    gone.forEach(p => side.append(item(p)));
  }
  const dead = S.pilots.filter(p => p.kia);
  if (dead.length) {
    side.append(h('h2', { textContent: 'Deceased', style: 'margin:12px 0 0' }));
    dead.forEach(p => side.append(item(p)));
  }
  const p = cur();
  return h('div', { class: 'layout' }, side, p ? sheet(p) : h('p', { class: 'empty', textContent: 'Add a pilot to get started.' }));
}

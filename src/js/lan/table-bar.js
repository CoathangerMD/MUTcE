function tablebar() {
  const b = $('#tablebar');
  if (!b) return;
  b.textContent = '';
  if (!ME) {
    b.hidden = true;
    return;
  }
  b.hidden = false;
  const pn = id => (S.pilots.find(p => p.id === id) || {}).name || '';
  b.append(
    h('span', {
      class: 'lk' + (LINK === 'live' ? '' : ' bad'),
      textContent: LINK === 'live' ? '● TABLE LINK LIVE' : LINK === 'lost' ? '○ LINK LOST, RETRYING' : '○ CONNECTING'
    })
  );
  b.append(
    h('span', {
      class: 'chip' + (SEATS.gmOnline ? ' on' : '') + (ME.role === 'gm' ? ' me' : ''),
      textContent: (SEATS.gmOnline ? '● ' : '○ ') + 'GM'
    })
  );
  SEATS.players.forEach(p =>
    b.append(
      h('span', {
        class: 'chip' + (p.online ? ' on' : '') + (isPlayer() && p.name.toLowerCase() === ME.name.toLowerCase() ? ' me' : ''),
        textContent: (p.online ? '● ' : '○ ') + p.name + (p.pilotId && pn(p.pilotId) ? ' (' + pn(p.pilotId) + ')' : '')
      })
    )
  );
  if (isPlayer() && !ME.pilotId) b.append(h('span', { class: 'lk bad', textContent: 'No pilot assigned yet. Ask the GM.' }));
  b.append(h('span', { class: 'sp' }));
  if (ME.role === 'gm') b.append(h('button', { type: 'button', textContent: 'Seats', on: { click: seatsModal } }));
  if (ME.role === 'gm' && POPS !== null)
    b.append(
      h('button', {
        type: 'button',
        title: 'Open a text window on the players\u2019 screens',
        textContent: 'Pop-up',
        on: { click: popModal }
      })
    );
  if (ME.role === 'gm')
    b.append(
      h('button', {
        type: 'button',
        title: 'Download this campaign as a save file for the single-user MUTcE page',
        textContent: 'Export to single-user',
        on: { click: exportSingle }
      }),
      h('button', {
        type: 'button',
        title: 'Look into the automatic backups, download one or go back to it',
        textContent: 'Backups',
        on: { click: backupsModal }
      })
    );
  b.append(h('button', { type: 'button', textContent: 'Leave table', on: { click: leaveTable } }));
}
let feedOpen = false,
  feedTab = 'pub',
  FEEDPRIV = false,
  CHATDRAFT = '',
  CHATERR = '';

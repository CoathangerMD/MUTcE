/* ===== the GM's window for automatic backups ===== */
const bkupDay = t => new Date(t).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  bkupTime = t => new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
  bkupShut = () => ($('#bkup').hidden = true);
function bkupShow(...parts) {
  const b = $('#bkupb');
  b.textContent = '';
  b.append(
    h('div', { class: 'mh-over', textContent: 'COMSTAR · ROM THREAT ASSESSMENT DIVISION' }),
    h('h2', { id: 'bkuph', textContent: 'Backups' }),
    ...parts
  );
}
const bkupClose = () => h('button', { type: 'button', textContent: 'Close', on: { click: bkupShut } });
async function backupsModal() {
  $('#bkup').hidden = false;
  bkupShow(h('p', { role: 'status', textContent: 'Reading the list…' }));
  let l;
  try {
    l = (await api('/api/admin/backups')).backups;
  } catch (e) {
    bkupShow(h('p', { class: 'err', role: 'alert', textContent: 'The backups could not be read: ' + e.message }), bkupClose());
    return;
  }
  const days = new Map();
  l.forEach(x => days.set(bkupDay(x.t), [...(days.get(bkupDay(x.t)) || []), x]));
  bkupShow(
    h('p', {
      textContent: l.length
        ? 'The table saves a copy of the campaign by itself while you play. Pick one to see what is in it.'
        : 'There is no backup yet. The table makes one by itself while you play.'
    }),
    ...[...days].map(([day, l]) =>
      h(
        'div',
        { class: 'bkup-day' },
        h('h3', { textContent: day }),
        ...l.map(x =>
          h('button', {
            type: 'button',
            textContent: bkupTime(x.t),
            'aria-label': day + ', ' + bkupTime(x.t),
            on: { click: () => bkupOne(x) }
          })
        )
      )
    ),
    bkupClose()
  );
}
async function bkupOne(x) {
  const when = bkupDay(x.t) + ', ' + bkupTime(x.t),
    back = h('button', { type: 'button', textContent: 'Back to the list', on: { click: backupsModal } }),
    fail = e => bkupShow(h('p', { class: 'err', role: 'alert', textContent: e.message }), back);
  bkupShow(h('p', { role: 'status', textContent: 'Opening ' + when + '…' }));
  let c;
  try {
    c = await api('/api/admin/backup?id=' + encodeURIComponent(x.id));
  } catch (e) {
    return fail(e);
  }
  const many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'),
    // usually somebody is looking for something that is gone
    gone = (was, now, name) => {
      const here = new Set(now.map(q => q.id)),
        l = was.filter(q => !here.has(q.id)).map(name);
      return l.slice(0, 8).join(', ') + (l.length > 8 ? ' and ' + (l.length - 8) + ' more' : '');
    },
    pilots = gone(c.pilots, S.pilots, p => p.name || 'Unnamed'),
    missions = gone(c.missions, S.missions, m => m.title || 'Untitled');
  let sure = false;
  const say = h('p', { role: 'status' }),
    go = h('button', {
      type: 'button',
      class: 'bkup-go',
      textContent: 'Restore this backup',
      on: {
        click: async () => {
          if (!sure) {
            sure = true;
            go.textContent = 'Yes, restore it for everyone';
            say.textContent = 'Everything since ' + when + ' is taken back, for the whole table.';
            return;
          }
          go.disabled = true;
          say.textContent = 'Restoring…';
          try {
            await api('/api/admin/restore', { json: { id: x.id } });
            bkupShow(
              h('p', {
                role: 'status',
                textContent: 'The table is back at ' + when + '. What was there before is at the top of the list, in case you want it back.'
              }),
              back,
              bkupClose()
            );
          } catch (e) {
            fail(e);
          }
        }
      }
    });
  bkupShow(
    h('h3', { textContent: when }),
    h('p', {
      textContent:
        many(c.pilots.length, 'pilot') +
        ', ' +
        many(c.missions.length, 'mission') +
        (c.company.campDate ? ', campaign date ' + c.company.campDate : '') +
        '.'
    }),
    pilots ? h('p', { textContent: 'Pilots in it that are no longer at the table: ' + pilots + '.' }) : '',
    missions ? h('p', { textContent: 'Missions in it that are no longer at the table: ' + missions + '.' }) : '',
    h('p', {
      textContent:
        'Restoring takes the whole campaign back to this moment: pilots, missions, money, intel, postings and chat. Players keep their seats. What is there now is saved as a backup first.'
    }),
    say,
    go,
    h('button', {
      type: 'button',
      textContent: 'Download',
      title: 'A file for Restore records, here or in the single-user page',
      on: {
        click: () =>
          saveArchive(c, 'mutce-backup-' + new Date(x.t).toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-') + '.json')
      }
    }),
    back
  );
}
$('#bkup').addEventListener('click', e => {
  if (e.target === $('#bkup')) bkupShut();
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#bkup').hidden) bkupShut();
});

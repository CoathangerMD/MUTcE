// ---- leaving the table: offer to save a copy first ----
// GM: the whole campaign (single-user save format, plus the GM's own GM pilots). Player: their own pilot file in the same format,
// so either can be opened later with Restore records in the single-user page.
function buildSave() {
  const own = isPlayer() ? S.pilots.find(p => p.id === ME.pilotId) : null;
  const day = new Date().toISOString().slice(0, 10);
  const out =
    ME.role === 'gm'
      ? { pilots: S.pilots, kills: S.kills || [], company: S.company || {}, missions: S.missions || [], gmPilots: S.gmPilots || [] }
      : { pilots: own ? [own] : [], kills: [], company: {}, missions: [] };
  const o = JSON.parse(JSON.stringify(out));
  o.sel = o.pilots.length ? o.pilots[0].id : null;
  o.payee = o.sel;
  o.tab = 'pilots';
  const who = ME.role === 'gm' ? 'campaign' : 'pilot-' + ((own && own.name) || 'file').replace(/[^\w-]+/g, '_').slice(0, 24);
  return { data: JSON.stringify(o, null, 1), name: 'mutce-' + who + '-' + day + '.json', count: o.pilots.length };
}
async function finishLeave() {
  // send anything still waiting to go to the server first, so leaving never drops a recent edit
  try {
    if (canGm()) await gmFlush();
    await flush();
  } catch (e) {}
  const m = $('#leavem');
  if (m) m.remove();
  signedOut('You left the table.');
}
function leaveTable() {
  if (!ME || $('#leavem')) return;
  const gm = ME.role === 'gm',
    own = isPlayer() ? S.pilots.find(p => p.id === ME.pilotId) : null;
  if (isPlayer() && !own) {
    finishLeave();
    return;
  } // nothing of theirs to save
  const opener = document.activeElement;
  const m = h('div', { id: 'leavem', class: 'modal' }),
    box = h('div', { class: 'mbox', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'leavh', 'aria-describedby': 'leavd' });
  const body = h('div', { class: 'mbody' }),
    btns = h('div', { class: 'lvbtns' });
  const close = () => {
    document.removeEventListener('keydown', onkey, true);
    m.remove();
    if (opener && opener.focus)
      try {
        opener.focus();
      } catch (e) {}
  };
  const onkey = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
    if (e.key === 'Tab') {
      const f = [...m.querySelectorAll('button,textarea,summary')].filter(x => !x.disabled);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && i === f.length - 1) {
        e.preventDefault();
        f[0].focus();
      }
    }
  };
  document.addEventListener('keydown', onkey, true);
  m.addEventListener('click', e => {
    if (e.target === m) close();
  });
  // terminal-style readout: label ...... value
  const readout = h('div', { class: 'lvread', role: 'group', 'aria-label': 'Session status' });
  const line = (k, v, cls) => {
    const d = h('div', { class: cls || '' }, h('span', { class: 'k', textContent: k }), h('span', { class: 'v', textContent: v }));
    readout.append(d);
    return d;
  };
  line('LINK', 'SECURE · ENCRYPTED');
  line('OPERATOR', (ME.name || '').toUpperCase() + (gm && (ME.name || '').toLowerCase() !== 'gm' ? '  [GM]' : ''));
  if (gm) {
    const n = S.pilots.length,
      g = (S.gmPilots || []).length;
    line('RECORDS HELD', n + ' PILOT' + (n === 1 ? '' : 'S') + (g ? ' · ' + g + ' GM PILOT' + (g === 1 ? '' : 'S') : ''));
  } else line('PILOT FILE', (own.name || 'UNNAMED').toUpperCase());
  const status = line('ARCHIVE', 'NOT YET MADE', 'pend');
  const desc = h('p', {
    id: 'leavd',
    textContent: gm
      ? 'Authorize a records archive before you disconnect? It holds every personnel file, the combat ledger, operations, the unit dossier and your GM pilots. Mission audio is not in it; use Archive records for a file with the recordings.'
      : 'Authorize a records archive of your personnel file before you disconnect?'
  });
  const note = h('p', {
    class: 'mhint',
    textContent: 'Archive format matches the single-user terminal: open it later with Restore records.'
  });
  const leaveBtn = h('button', {
    type: 'button',
    class: 'lvbtn go',
    textContent: 'Disconnect',
    on: {
      click: () => {
        close();
        finishLeave();
      }
    }
  });
  const stayBtn = h('button', { type: 'button', class: 'lvbtn', textContent: 'Remain connected', on: { click: close } });
  const saveBtn = h('button', {
    type: 'button',
    class: 'lvbtn go',
    textContent: 'Archive & disconnect',
    on: {
      click: () => {
        let r;
        try {
          r = buildSave();
          const a = h('a', { href: URL.createObjectURL(new Blob([r.data], { type: 'application/json' })), download: r.name });
          document.body.append(a);
          a.click();
          a.remove();
        } catch (e) {
          r = r || buildSave();
        }
        status.className = 'ok';
        status.lastChild.textContent = 'WRITTEN ✓ ' + r.name;
        desc.textContent =
          'Archive written (' +
          r.count +
          ' personnel file' +
          (r.count === 1 ? '' : 's') +
          '). Check your downloads before you disconnect. If nothing was saved, show the archive text below and copy it into a .json file.';
        note.hidden = true;
        const ta = h('textarea', {
          readOnly: true,
          rows: 5,
          style: 'width:100%;font:11px ui-monospace,Menlo,Consolas,monospace',
          value: r.data,
          'aria-label': 'Archive text'
        });
        body.insertBefore(h('details', {}, h('summary', { textContent: 'Download did not start? Show the archive text' }), ta), btns);
        btns.textContent = '';
        btns.append(stayBtn, saveAgain, leaveBtn);
        leaveBtn.focus();
      }
    }
  });
  const saveAgain = h('button', { type: 'button', class: 'lvbtn', textContent: 'Archive again', on: { click: () => saveBtn.click() } });
  const noSave = h('button', {
    type: 'button',
    class: 'lvbtn warn',
    textContent: 'Disconnect without archive',
    on: {
      click: () => {
        close();
        finishLeave();
      }
    }
  });
  btns.append(stayBtn, noSave, saveBtn);
  body.append(
    h('div', { class: 'mh-over', textContent: 'COMSTAR · ROM THREAT ASSESSMENT DIVISION' }),
    h('h2', { id: 'leavh', textContent: '⚠ Table link termination' }),
    readout,
    desc,
    note,
    btns,
    h('div', { class: 'lvtag', textContent: 'ROM/MUTE · RESTRICTED' })
  );
  box.append(h('div', { class: 'mh-strip' }), body);
  m.append(box);
  document.body.append(m);
  saveBtn.focus();
}

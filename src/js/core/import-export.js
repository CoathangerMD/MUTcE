// Import and export to a file
const msg = t => {
  $('#hm').textContent = t;
  clearTimeout(msg.t);
  msg.t = setTimeout(() => ($('#hm').textContent = ''), 4000);
};
$('#exp').addEventListener('click', async () => {
  const data = await auArchive(S),
    name = 'comstar-unit-archive-' + new Date().toISOString().slice(0, 10) + '.json';
  let dl = null;
  try {
    dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
  } catch (e) {}
  try {
    if (dl) {
      await dl.save({ filename: name, data });
      msg('Archive ready.' + auLeft());
    } else {
      const a = h('a', { href: URL.createObjectURL(new Blob([data], { type: 'application/json' })), download: name });
      document.body.append(a);
      a.click();
      a.remove();
      msg('Records archived.' + auLeft());
    }
  } catch (e) {
    if (!e || e.code !== 'declined') {
      $('#bkd').open = true;
      $('#bk').value = JSON.stringify(S, null, 1);
      msg('File archive unavailable here. Copy the text below' + (auIds(S.missions).length ? ' (without the recordings)' : ''));
    }
  }
});
$('#impb').addEventListener('click', () => $('#imp').click());
// Themed restoration confirmation
const irm = $('#irm');
let pendingImport = null;
const closeIr = () => {
  irm.hidden = true;
  pendingImport = null;
};
const askRestore = (r, src, done) => {
  pendingImport = { r, done };
  $('#ird').textContent =
    'Authorization will overwrite every record currently held at this terminal with the contents of ' +
    src +
    ' (' +
    r.pilots.length +
    ' personnel file' +
    (r.pilots.length === 1 ? '' : 's') +
    '). This action cannot be reversed.';
  irm.hidden = false;
  $('#irx').focus();
};
$('#irx').addEventListener('click', closeIr);
irm.addEventListener('click', e => {
  if (e.target === irm) closeIr();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !irm.hidden) closeIr();
});
$('#ire').addEventListener('click', () => $('#exp').click());
$('#iry').addEventListener('click', () => {
  if (!pendingImport) return;
  const { r, done } = pendingImport,
    AF = r.audioFiles;
  delete r.audioFiles;
  //@if solo
  S = Object.assign({ pilots: [], kills: [], missions: S.missions || [], sel: null, payee: null, tab: 'pilots' }, r); // an older file without missions leaves the mission log alone
  fixMissions();
  fixPilots();
  //@else
  S = Object.assign(
    { pilots: [], kills: [], missions: S.missions || [], gmPilots: S.gmPilots || [], sel: null, payee: null, tab: 'pilots' },
    r
  ); // an older file without missions leaves the mission log alone
  fixShapes(S);
  S.pilots.forEach(p => {
    p.injuries = p.injuries || [];
    while (p.injuries.length < 5) p.injuries.push({ on: false, note: '' });
  });
  //@end
  save();
  render();
  closeIr();
  done(r);
  auRestore(AF, S.missions);
});
$('#imp').addEventListener('change', e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const r = JSON.parse(fr.result);
      if (!r || !Array.isArray(r.pilots)) throw 0;
      askRestore(r, 'the file “' + f.name + '”', r2 =>
        msg('Records restored: ' + r2.pilots.length + ' personnel file' + (r2.pilots.length === 1 ? '' : 's'))
      );
    } catch (x) {
      msg('Restoration failed: not a valid ComStar archive');
    }
  };
  fr.readAsText(f);
});

// Archive text and restoration
$('#bkd').addEventListener('toggle', () => {
  $('#bk').value = JSON.stringify(S);
});
$('#bkc').addEventListener('click', () => {
  const t = $('#bk');
  t.value = JSON.stringify(S);
  t.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (e) {}
  $('#bkm').textContent = ok ? 'Archive text copied' : 'Select the text and copy it manually';
});
$('#bkl').addEventListener('click', () => {
  try {
    const r = JSON.parse($('#bk').value);
    if (!r || !Array.isArray(r.pilots)) throw 0;
    askRestore(r, 'the pasted archive text', () => {
      $('#bkm').textContent = 'Records restored';
    });
  } catch (e) {
    $('#bkm').textContent = 'Restoration failed: not a valid archive';
  }
});
// Reset everything
const rsm = $('#rsm'),
  closeRs = () => {
    rsm.hidden = true;
    $('#rstb').focus();
  };
$('#rstb').addEventListener('click', () => {
  rsm.hidden = false;
  $('#rsx').focus();
});
$('#rsx').addEventListener('click', closeRs);
rsm.addEventListener('click', e => {
  if (e.target === rsm) closeRs();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !rsm.hidden) closeRs();
});
$('#rse').addEventListener('click', () => $('#exp').click());
$('#rsy').addEventListener('click', () => {
  //@if solo
  S = { pilots: [], kills: [], missions: [], sel: null, payee: null, tab: 'pilots' };
  //@else
  S = { pilots: [], kills: [], missions: [], gmPilots: [], sel: null, payee: null, tab: 'pilots' };
  //@end
  try {
    localStorage.removeItem('mercTracker');
  } catch (e) {}
  auWipe();
  save();
  rsm.hidden = true;
  render();
  window.scrollTo(0, 0);
  msg('File purge complete');
});

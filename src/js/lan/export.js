// ---- table bar and roll feed ----
// Download the whole campaign in the single-user MUTcE page's own format. In that page use
// "Restore records" and choose this file. Contains pilots, kills and the company file, as the
// single-user page keeps them. (Its file reference is made by that page, so it is not included.)
async function exportSingle() {
  if (!ME || ME.role !== 'gm') return;
  const out = JSON.parse(
    JSON.stringify({
      pilots: S.pilots,
      kills: S.kills || [],
      company: S.company || {},
      missions: S.missions || [],
      gmPilots: S.gmPilots || []
    })
  );
  await saveArchive(out, 'mutce-single-user-save-' + new Date().toISOString().slice(0, 10) + '.json');
}
async function saveArchive(out, name) {
  out.sel = out.pilots.length ? out.pilots[0].id : null;
  out.payee = out.sel;
  out.tab = 'pilots';
  const data = await auArchive(out);
  try {
    const a = h('a', { href: URL.createObjectURL(new Blob([data], { type: 'application/json' })), download: name });
    document.body.append(a);
    a.click();
    a.remove();
    alert(
      'Saved ' + name + ' (' + out.pilots.length + ' pilots).\n\nIn the single-user MUTcE page, choose Restore records and pick this file.'
    );
  } catch (e) {
    $('#bkd').open = true;
    $('#bk').value = JSON.stringify(out, null, 1);
    alert('The file download did not start. The save text is in the Records archive box; copy it into a .json file.');
  }
}

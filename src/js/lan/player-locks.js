// ---- player view: read-only except the player's own pilot ----
function lockEl(root, keep) {
  root.querySelectorAll('input,textarea,select,button').forEach(el => {
    if (keep && keep(el)) return;
    el.disabled = true;
  });
}
function applyLocks() {
  const app = $('#app');
  if (S.tab === 'company') {
    lockEl(app);
    return;
  }
  if (S.tab === 'missions') {
    lockEl(app, el => el.matches('.opfold,.opall,.mrow,.mfilter,.atlink,.atshow') || !!el.closest('.aud'));
    return;
  } // read-only, but players can still open any mission
  if (S.tab !== 'pilots') return;
  app.querySelectorAll('.side button:not(.pl)').forEach(b => {
    b.disabled = true;
  });
  const sw = app.querySelector('.sheetw');
  if (!sw) return;
  const p = cur();
  if (!p || p.id !== ME.pilotId) {
    lockEl(sw);
    return;
  }
  const OPEN = ['Assigned materiel', 'Noted traits', 'Personal history', 'Service record', 'Medical status'];
  lockEl(sw, el => {
    const sec = el.closest('.sec'),
      h2 = sec && sec.querySelector(':scope > h2'),
      tx = h2 ? h2.textContent : '';
    if (tx.includes('Personnel identification')) return el.matches('input[placeholder="Callsign or name"]') || !!el.closest('.pw');
    if (!OPEN.some(o => tx.includes(o))) return false;
    if (
      tx.includes('Medical') &&
      (el.closest('.kia') || el.matches('[aria-label="Date of death"],textarea[placeholder^="Battle"],.caspick'))
    )
      return false;
    return true;
  });
}

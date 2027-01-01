/* ===== mission groups ===== */
function MLIST(ms) {
  const ops = (S.missions || []).filter(x => x && x.kind === 'operation'),
    by = new Map();
  ms.forEach(m => {
    const k = ops.some(o => o.id === m.opId) ? m.opId : '';
    (by.get(k) || by.set(k, []).get(k)).push(m);
  });
  if (!ops.length || (by.size === 1 && by.has(''))) return ms.map(mrow).join('');
  V.opo = V.opo || {};
  const sel = curM(),
    seq = (x, y) => (x.seq || 0) - (y.seq || 0);
  let o = '';
  if (sel && V.opoMid !== sel.id) {
    V.opoMid = sel.id;
    V.opo[ops.some(op => op.id === sel.opId) ? sel.opId : '-'] = true;
  }
  const grp = (key, title, L) => {
    const open = V.opo[key] != null ? V.opo[key] : !!(sel && L.includes(sel));
    o += `<div class="opg"><button type="button" class="opgh${open ? ' on' : ''}" data-opg="${E(key)}" aria-expanded="${open}"><span class="opgc">${open ? '\u25be' : '\u25b8'}</span> ${E(title)}<span class="opgn">${L.length}</span></button>${open ? L.slice().sort(seq).map(mrow).join('') : ''}</div>`;
  };
  ops
    .slice()
    .sort(seq)
    .forEach(op => {
      const L = by.get(op.id);
      if (L) grp(op.id, (op.seq ? 'OP-' + String(op.seq).padStart(3, '0') + ' \u00b7 ' : '') + (op.title || 'Untitled operation'), L);
    });
  if (by.get('')) grp('-', 'Unassigned missions', by.get(''));
  return o;
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#atlas-root [data-opg]');
  if (!t) return;
  V.opo = V.opo || {};
  const k = t.dataset.opg;
  V.opo[k] = t.getAttribute('aria-expanded') !== 'true';
  side();
});
/* ===== end of mission groups ===== */

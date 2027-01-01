// ---- missing in action (pilots whose player left) ----
// Only the GM sets this (the server keeps it out of the fields players may edit). Marking a pilot recovered
// writes a one-line note into "Past engagements" so the history is not lost.
/* ===== casualties ===== */
const casMs = () =>
  (S.missions || [])
    .filter(m => m && m.kind !== 'operation')
    .slice()
    .sort((a, b) => (b.seq || 0) - (a.seq || 0));
const casRef = m => (m.seq ? 'M-' + String(m.seq).padStart(3, '0') + ' \u00b7 ' : '') + (m.title || 'Untitled');
const casTxt = (id, low) => {
  const m = id && (S.missions || []).find(x => x.id === id);
  return m
    ? low
      ? ' (during ' + casRef(m) + ')'
      : ' \u00b7 DURING ' + (m.seq ? 'M-' + String(m.seq).padStart(3, '0') : String(m.title || 'MISSION').toUpperCase())
    : '';
};
function casPick(p, key, dkey, label) {
  const sel = h('select', { class: 'caspick', 'aria-label': label });
  sel.append(h('option', { value: '', textContent: 'Not linked to a mission' }));
  casMs().forEach(m =>
    sel.append(h('option', { value: m.id, textContent: casRef(m) + (m.date ? ' (' + m.date + ')' : ''), selected: p[key] === m.id }))
  );
  if (p[key] && !casMs().some(m => m.id === p[key]))
    sel.append(h('option', { value: p[key], textContent: '(mission removed)', selected: true }));
  sel.addEventListener('change', () => {
    const v = sel.value;
    if (v) p[key] = v;
    else delete p[key];
    const m = v && S.missions.find(x => x.id === v);
    if (m && !(p[dkey] || '').trim() && /^\d{4}-\d{2}(-\d{2})?$/.test(String(m.date || '').trim())) p[dkey] = String(m.date).trim();
    save();
    render();
  });
  const w = field(label, sel);
  w.style.maxWidth = '420px';
  return w;
}
function casLine(m) {
  const k = (S.pilots || []).filter(p => p.kia && p.kiaMission === m.id),
    x = (S.pilots || []).filter(p => p.mia && !p.kia && p.miaMission === m.id);
  if (!k.length && !x.length) return null;
  const nm = (p, d) => (p.name || 'Unnamed') + (d ? ' (' + d + ')' : '');
  return h(
    'div',
    { class: 'cas' },
    h('b', { textContent: 'Casualties on file' }),
    k.length ? h('div', { class: 'cask', textContent: 'Killed in action: ' + k.map(p => nm(p, p.kiaDate)).join(', ') }) : null,
    x.length
      ? h('div', { class: 'casm', textContent: 'Missing in action: ' + x.map(p => nm(p, p.miaDate && 'since ' + p.miaDate)).join(', ') })
      : null
  );
}
/* ===== end of casualties ===== */
function setMia(p, on) {
  if (on) {
    p.mia = true;
    p.kia = false;
    if (!p.miaDate) p.miaDate = worldStamp().slice(0, 10);
  } else {
    const d = (p.miaDate || '').trim(),
      n = (p.miaNote || '').trim().replace(/[.\s]+$/, '');
    if (d || n) {
      const line =
        'Missing in action' +
        (d ? ' since ' + d : '') +
        casTxt(p.miaMission, true) +
        (n ? ' \u2014 ' + n : '') +
        '. Recovered ' +
        worldStamp().slice(0, 10) +
        '.';
      const old = (p.past || '').replace(/\s+$/, '');
      p.past = old ? old + '\n' + line : line;
    }
    if (p.kia && p.miaMission && !p.kiaMission) p.kiaMission = p.miaMission;
    delete p.mia;
    delete p.miaDate;
    delete p.miaNote;
    delete p.miaMission;
  }
  save();
  render();
  //@if lan
  if (!$('#seatm').hidden) seatsModal();
  //@end
}

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (k === 'on') for (const ev in v) e.addEventListener(ev, v[ev]);
    else if (k === 'class') e.className = v;
    else if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  }
  kids.flat().forEach(c => c != null && e.append(c));
  return e;
}
const newPilot = () => ({
  id: uid(),
  name: 'New pilot',
  gunnery: 4,
  piloting: 5,
  mech: { name: '', url: '' },
  wallet: 0,
  log: [],
  quirks: [],
  injuries: Array.from({ length: 5 }, () => ({ on: false, note: '' }))
});
//@if solo
fixPilots();
//@else
S.pilots.forEach(p => {
  while (p.injuries.length < 5) p.injuries.push({ on: false, note: '' });
});
//@end
const RAMP = ['', 'var(--w1)', 'var(--w2)', 'var(--w3)', 'var(--w4)', 'var(--w5)'];
const woundCount = p => (p.injuries || []).filter(j => j.on).length;
const pipText = p => {
  const n = woundCount(p);
  return n ? '\u25cf'.repeat(n) + '\u25cb'.repeat(5 - n) : '';
};
const nameColor = p => {
  const n = (p.injuries || []).filter(j => j.on).length;
  if (p.kia) return 'var(--wkia)';
  if (p.mia) return 'var(--mia)';
  return RAMP[n] || '';
};
const cur = () => S.pilots.find(p => p.id === S.sel) || S.pilots[0] || null;
function safeUrl(u) {
  u = (u || '').trim();
  if (!u) return null;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try {
    const x = new URL(u);
    return /^https?:$/.test(x.protocol) ? x.href : null;
  } catch (e) {
    return null;
  }
}
function pay(id, amt, note, kills) {
  const p = S.pilots.find(x => x.id === id);
  if (!p) return;
  p.wallet = (Number(p.wallet) || 0) + amt;
  if (kills && kills.length) {
    p.kills = (p.kills || 0) + kills.length;
    p.career = (p.career || 0) + kills.length;
    p.killCash = (p.killCash || 0) + amt;
    p.killLog = p.killLog || [];
    kills.forEach(k =>
      p.killLog.unshift({ name: k.name, value: k.value, mission: p.missions || 0, mname: S.mission || '', op: S.operation || '' })
    );
    p.killLog = p.killLog.slice(0, 100);
  }
  p.log.unshift({ t: new Date().toLocaleString(), amt, note, kills: (kills || []).map(k => ({ id: k.id, name: k.name, value: k.value })) });
  p.log = p.log.slice(0, 30);
  save();
  render();
}
function undo(id) {
  const p = S.pilots.find(x => x.id === id);
  if (!p || !p.log.length) return;
  const l = p.log.shift();
  p.wallet = (Number(p.wallet) || 0) - (Number(l.amt) || 0);
  if (l.kills && l.kills.length) {
    const n = l.kills.length;
    p.kills = Math.max(0, (p.kills || 0) - n);
    p.career = Math.max(0, (p.career || 0) - n);
    p.killCash = Math.max(0, (p.killCash || 0) - (Number(l.amt) || 0));
    p.killLog = (p.killLog || []).slice(n);
    l.kills.forEach(k => {
      const kk = S.kills.find(x => x.id === k.id);
      if (kk) kk.paid = '';
    });
  }
  save();
  render();
  msg('Undid: ' + l.note);
}
function bind(obj, key, type, ph, after) {
  const i = h('input', { type: type || 'text', value: obj[key] == null ? '' : obj[key], placeholder: ph || '' });
  i.addEventListener('input', () => {
    obj[key] = type === 'number' ? (i.value === '' ? '' : +i.value) : i.value;
    save();
  });
  if (after) i.addEventListener('change', after);
  return i;
}
const field = (label, input, cls) => h('label', { class: 'f ' + (cls || '') }, h('span', { textContent: label }), input);

// ComStar styling for the tools

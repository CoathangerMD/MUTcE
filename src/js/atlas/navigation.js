const own = s => TRUEO(s, V.ph);
const mc = (s, p) => S.missions.filter(m => SNM(m.sys) === s && (p == null || MPL(m) === p)).length;
const curM = () => S.missions.find(m => m.id === V.mid),
  curP = () => plOf(V.sys).find(p => p.n === V.pl) || MFND(V.sys, V.pl) || (PL[V.sys] || []).find(p => p.stn && p.n === V.pl),
  siteOk = m => !!(m && m.sys && sysBy(m.sys) && HASP(SNM(m.sys), MPL(m)));
const deg = r => ((((((r * 180) / Math.PI + 180) % 360) + 360) % 360) - 180).toFixed(1);
const phaseLabel = t => {
  const p = phaseFor(t);
  return p == null ? null : PHASES[p].t;
};
const tracked = () => SYS.filter(s => s.o[0] === 'FC'),
  lostN = () => tracked().filter(s => own(s) !== 'FC').length;

function chrome() {
  const di = $('#at-date');
  if (di) {
    if (document.activeElement !== di) di.value = CDget();
    di.disabled = ATRO();
    di.placeholder = latestDate() || '3050-06-14';
  }
  const fb = $('#at-follow');
  if (fb) fb.classList.toggle('on', V.follow);
  $('#at-map').dataset.ph = 0;
  {
    const st = $('#at-stat');
    if (st) st.style.display = 'none';
  }
  /*dp-bar*/ {
    const r = $('#at-rg');
    if (r) {
      const h = RGN.map(
        ([k, l, t]) =>
          `<button data-rg="${k}" class="${V.rg[k] ? 'on' : ''}" aria-pressed="${!!V.rg[k]}" title="${t}: ${SYS.filter(s => (s.rg || 'is') === k).length} systems. Click to show or hide">${l}</button>`
      ).join('');
      if (r.dpH !== h) {
        r.innerHTML = h;
        r.dpH = h;
      }
    }
  }
  /*dp-end*/ {
    const q = $('#at-ph'),
      h = ERABAR(1);
    if (q.phh !== h) {
      q.innerHTML = h;
      q.phh = h;
    }
  }
  {
    const o = $('#at-occ');
    if (o) o.style.display = 'none';
  }
}
function go(l, fx) {
  if (l === 'pl' && !curP()) l = 'sys';
  if (l !== 'sec' && !sysBy(V.sys)) {
    V.sys = null;
    V.pl = null;
    l = 'sec';
  } else if (l === 'pl' && !curP()) {
    V.pl = null;
    l = 'sys';
  }
  V.l = l;
  V.add = !!(V.assign && l === 'pl' && !ATRO());
  if (l === 'sec') {
    V.sys = null;
    V.pl = null;
  }
  if (l === 'sys') {
    V.pl = null;
    V.sel = null;
  }
  M.classList.toggle('add', V.add);
  if (fx) {
    M.classList.remove('fx');
    void M.getBoundingClientRect();
    M.classList.add('fx');
  }
  draw();
  side();
  crumb();
  chrome();
}
const LBN = n => {
  const q = SYS.find(s => s.n === n);
  return (q && q.lb) || n;
};
function crumb() {
  let o = `<button data-go="sec">Sector</button>`;
  if (V.sys) o += ' › ' + (V.l === 'sys' ? `<b>${E(LBN(V.sys))}</b>` : `<button data-go="sys">${E(LBN(V.sys))}</button>`);
  if (V.pl) {
    const p = curP();
    if (p && p.sat && !p.lost) o += ` › <button data-enterp="${E(p.sat)}">${E(p.sat)}</button>`;
    o += ` › <b>${E(V.pl)}</b>`;
  }
  $('#at-cr').innerHTML = o;
}

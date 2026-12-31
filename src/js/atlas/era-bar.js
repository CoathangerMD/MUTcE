/* ===== era bar ===== */
// The bar: an era, its years, and under them the months of the year that is open. Choosing an era or a year with several maps
// only opens a list; the map changes when a date is picked.
function ERABAR(step) {
  const b = (k, on, t, l) => `<button data-ph="${k}" class="${on ? 'on' : ''}" title="${E(t)}" aria-label="${E(t)}">${E(l)}</button>`,
    yr = p => (/\d{4}/.exec(p.g || p.t) || [p.b])[0],
    cap = t => t && t[0].toUpperCase() + t.slice(1),
    mon = p => {
      const [a, z] = p.t.split(' · '),
        w = a.replace(/\d{4}/, '').trim();
      return w.length > 1 ? w : w ? ['Early', 'Spring', 'Summer', 'Late']['abcd'.indexOf(w)] || w : cap(z || p.b);
    },
    era = p => {
      const y = +yr(p);
      return /Civil War/.test(p.t) || y > 3061
        ? 'FedCom Civil War'
        : y > 3048
          ? 'Clan Invasion'
          : y > 2900
            ? 'Late Succession Wars'
            : y > 2780
              ? 'Early Succession Wars'
              : 'Star League';
    },
    G = [];
  PHASES.forEach((p, i) => {
    const e = era(p),
      y = yr(p);
    let g = G.find(x => x.e === e);
    if (!g) G.push((g = { e, y: [] }));
    let a = g.y.find(x => x.y === y);
    if (!a) {
      g.y.push((a = { y, m: [] }));
      if (p.g === '3049') a.m.push([49, !!V.v49, '3049 · before the invasion', 'Before']);
    }
    a.m.push([i, i === V.ph && !V.v49, p.t, p.q || mon(p)]);
  });
  const cur = era(PHASES[V.ph]),
    at = V.er && V.erk === V.ph + '|' + !!V.v49 && G.some(g => g.e === V.er) ? V.er : cur,
    g = G.find(x => x.e === at),
    op = g.y.find(a => a.y === V.yo && a.m.length > 1);
  return (
    `<label class="erl"><span>Era</span>${G.length > 1 ? `<select data-era="1" aria-label="Era">${G.map(x => `<option value="${x.e}"${x.e === at ? ' selected' : ''}>${x.e} · ${x.y[0].y}${x.y.length > 1 ? '–' + x.y[x.y.length - 1].y : ''}</option>`).join('')}</select>` : `<b>${cur}</b>`}</label>${step ? `<span class="stp"><button type="button" data-phstep="-1" title="Earlier" aria-label="Earlier date">◀</button><button type="button" data-phstep="1" title="Later" aria-label="Later date">▶</button></span>` : ''}<span class="yrs" role="group" aria-label="Years">` +
    g.y
      .map(a => {
        const on = a.m.find(m => m[1]);
        if (a.m.length < 2) return b(a.m[0][0], a.m[0][1], a.m[0][2], a.y);
        const o = a === op;
        return `<button data-ey="${a.y}" class="${on ? 'on' : ''}" aria-expanded="${o}" title="${a.y}: ${o ? 'close' : 'show'} the months"${o ? ' aria-controls="at-phm"' : ''}>${a.y}${on ? ' · ' + E(on[3]) : ''} <i aria-hidden="true">${o ? '▴' : '▾'}</i></button>`;
      })
      .join('') +
    '</span>' +
    (op ? `<span class="phg" id="at-phm" role="group" aria-label="Months of ${op.y}">${op.m.map(m => b(...m)).join('')}</span>` : '') +
    (at !== cur ? `<span class="ernow">On the map: ${E((typeof PHV === 'function' ? PHV() : PHASES[V.ph]).t)}</span>` : '')
  );
}
document.addEventListener('click', e => {
  const t = e.target && e.target.closest ? e.target.closest('#at-ph [data-ey]') : null;
  if (!t) return;
  const y = t.dataset.ey;
  V.yo = V.yo === y ? '' : y;
  chrome();
  const q = document.querySelector(`#at-ph [data-ey="${y}"]`);
  if (q) q.focus({ preventScroll: true });
});
document.addEventListener('change', e => {
  const t = e.target;
  if (!t || !t.matches || !t.matches('#at-ph select[data-era]')) return;
  V.er = t.value;
  V.erk = V.ph + '|' + !!V.v49;
  V.yo = '';
  chrome();
  const q = document.querySelector('#at-ph select[data-era]');
  if (q) q.focus({ preventScroll: true });
});
/* ===== end of era bar ===== */

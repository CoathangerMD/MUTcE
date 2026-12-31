let S = { pilots: [], kills: [], missions: [], sel: null, payee: null, tab: 'pilots' };
try {
  const r = JSON.parse(localStorage.getItem('mercTracker') || 'null');
  if (r && Array.isArray(r.pilots)) S = Object.assign(S, r);
} catch (e) {}
fixMissions();
let SAVED = null;
try {
  SAVED = localStorage.getItem('mercTracker');
} catch (e) {}
const save = () => {
  try {
    const t = JSON.stringify(S);
    localStorage.setItem('mercTracker', t);
    SAVED = t;
    saveWarn(false);
  } catch (e) {
    saveWarn(true);
  }
};
// Shown while nothing can be saved. Before this, a full browser storage lost work without a word.
function saveWarn(on) {
  let b = document.getElementById('savebad');
  if (!on) {
    if (b) b.remove();
    return;
  }
  if (b || !document.body) return;
  b = document.createElement('div');
  b.id = 'savebad';
  b.setAttribute('role', 'alert');
  b.textContent =
    'NOT SAVED: this browser has no storage space left, or does not allow this page to save. Use "Archive records" now to keep your work, then remove some pilot pictures.';
  b.style.cssText =
    'position:sticky;top:0;z-index:9998;background:#5a1010;color:#fff;border:1px solid #ff6b6b;border-radius:8px;padding:10px 12px;margin:0 0 10px;font-weight:600';
  document.body.prepend(b);
}
// Another tab of this page has saved: take its records, or the next save here would wipe them out.
function adoptSave() {
  let t = null,
    r = null;
  try {
    t = localStorage.getItem('mercTracker');
    if (t === null || t === SAVED) return;
    r = JSON.parse(t);
  } catch (e) {
    return;
  }
  if (!r || !Array.isArray(r.pilots)) return;
  SAVED = t;
  const own = {};
  ['tab', 'sel', 'msel', 'payee', 'tool', 'mfilter'].forEach(k => {
    if (k in S) own[k] = S[k];
  });
  S = Object.assign({ pilots: [], kills: [], missions: [] }, r, own);
  fixMissions();
  fixPilots();
  if (S.sel && !S.pilots.some(p => p.id === S.sel)) S.sel = S.pilots.length ? S.pilots[0].id : null;
  render();
}
addEventListener('storage', e => {
  if (e.key === 'mercTracker') adoptSave();
});
addEventListener('pageshow', adoptSave);
addEventListener('focus', adoptSave);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) adoptSave();
});

// Records from an older page or a damaged file: every field goes back to the shape the page expects.
function fixShapes(S) {
  const O = v => !!v && typeof v === 'object' && !Array.isArray(v),
    L = v => (Array.isArray(v) ? v : []),
    T = v => (typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : ''),
    N = v => {
      const x = Number(v);
      return isFinite(x) ? x : 0;
    };
  const str = (o, K) =>
      K.forEach(k => {
        if (k in o && typeof o[k] !== 'string') o[k] = T(o[k]);
      }),
    num = (o, K) =>
      K.forEach(k => {
        if (k in o && o[k] !== '' && !(typeof o[k] === 'number' && isFinite(o[k]))) o[k] = N(o[k]);
      }),
    id = o => {
      if (typeof o.id !== 'string' || !o.id) o.id = T(o.id) || 'x' + Math.random().toString(36).slice(2, 9);
      return o;
    };
  S.pilots = L(S.pilots).filter(O).map(id);
  S.pilots.forEach(p => {
    if (typeof p.name !== 'string') p.name = T(p.name);
    str(p, ['unit', 'bio', 'past', 'pic', 'miaNote', 'miaDate', 'miaMission', 'kiaDate', 'kiaNote', 'kiaMission']);
    num(p, ['wallet', 'kills', 'career', 'killCash', 'missions', 'gunnery', 'piloting']);
    if (!O(p.mech)) p.mech = { name: '', url: '' };
    str(p.mech, ['name', 'url']);
    p.quirks = L(p.quirks).filter(O);
    p.quirks.forEach(q => str(q, ['name', 'desc']));
    p.injuries = L(p.injuries).map(i => (O(i) ? i : { on: false, note: '' }));
    p.injuries.forEach(i => str(i, ['note']));
    p.log = L(p.log).filter(O);
    p.log.forEach(l => {
      ['t', 'note'].forEach(k => {
        if (typeof l[k] !== 'string') l[k] = T(l[k]);
      });
      if (!(typeof l.amt === 'number' && isFinite(l.amt))) l.amt = N(l.amt);
      l.kills = L(l.kills).filter(O);
    });
    p.killLog = L(p.killLog).filter(O);
    p.killLog.forEach(k => {
      str(k, ['name', 'mname', 'op']);
      if (!k.name) k.name = 'Unknown';
      num(k, ['value']);
    });
  });
  S.kills = L(S.kills).filter(O).map(id);
  S.kills.forEach(k => {
    str(k, ['name']);
    num(k, ['value']);
  });
  S.missions = L(S.missions).filter(O).map(id);
  S.missions.forEach(m => {
    str(m, [
      'title',
      'employer',
      'location',
      'type',
      'date',
      'threat',
      'briefing',
      'debrief',
      'losses',
      'status',
      'kind',
      'opId',
      'sys',
      'pl',
      'land'
    ]);
    num(m, ['payout', 'salvage', 'destroyed', 'seq']);
    m.objectives = L(m.objectives).filter(O);
    m.objectives.forEach(o => str(o, ['text']));
    m.pilots = L(m.pilots).filter(x => typeof x === 'string');
    m.creditedTo = L(m.creditedTo).filter(x => typeof x === 'string');
    ['lat', 'lon'].forEach(k => {
      if (k in m && !(typeof m[k] === 'number' && Math.abs(m[k]) <= 10)) m[k] = 0;
    });
    if (!m.sys) ['sys', 'pl', 'lat', 'lon'].forEach(k => delete m[k]);
    if ('audio' in m) {
      if (!O(m.audio)) delete m.audio;
      else
        ['b', 'd'].forEach(k => {
          const a = m.audio[k];
          if (k in m.audio && !O(a)) delete m.audio[k];
          else if (a) {
            str(a, ['id', 'n', 't', 'w']);
            num(a, ['d', 's']);
          }
        });
    }
  });
  if ('company' in S && !O(S.company)) S.company = {};
  {
    const c = S.company || {};
    num(c, ['wallet']);
    ['log', 'assets', 'inventory', 'history'].forEach(k => {
      if (!(k in c)) return;
      c[k] = L(c[k]).filter(O);
      c[k].forEach(a => {
        str(a, ['name', 'type', 'notes', 'employer', 'dates']);
        num(a, ['qty', 'cost']);
        if (k === 'log') {
          ['t', 'note'].forEach(q => {
            if (typeof a[q] !== 'string') a[q] = T(a[q]);
          });
          if (!(typeof a.amt === 'number' && isFinite(a.amt))) a.amt = N(a.amt);
        }
      });
    });
  }
  if ('gmPilots' in S) {
    S.gmPilots = L(S.gmPilots).filter(O).map(id);
    S.gmPilots.forEach(p => str(p, ['name']));
  }
  [S, S.company].filter(O).forEach(c => {
    str(c, ['mission', 'operation', 'campDate', 'name']);
    if ('poi' in c) {
      if (Array.isArray(c.poi)) c.poi = c.poi.filter(p => O(p) && typeof p.s === 'string' && p.s);
      else delete c.poi;
    }
  });
  if ('intel' in S) {
    if (!O(S.intel)) S.intel = {};
    const I = S.intel;
    I.reports = L(I.reports).filter(O).map(id);
    I.reports.forEach(r => str(r, ['title', 'date', 'src', 'loc', 'body']));
    I.markers = L(I.markers)
      .filter(m => O(m) && typeof m.sys === 'string' && typeof m.pl === 'string' && Number.isFinite(m.lat) && Number.isFinite(m.lon))
      .map(id);
    I.markers.forEach(m => {
      str(m, ['name', 'note', 'kind', 'dd']);
      num(m, ['radius']);
    });
  }
  if ('sidejobs' in S && !O(S.sidejobs)) delete S.sidejobs;
  ['sel', 'payee', 'msel'].forEach(k => {
    if (k in S && S[k] !== null && typeof S[k] !== 'string') S[k] = null;
  });
  if (typeof S.tab !== 'string') S.tab = 'pilots';
  return S;
}

const BASE_REAL_YEAR = 2026,
  BASE_GAME_YEAR = 3050;
const worldStamp = () => {
  const d = new Date(),
    p = (n, w = 2) => String(n).padStart(w, '0');
  return (
    p(d.getFullYear() + (BASE_GAME_YEAR - BASE_REAL_YEAR), 4) +
    '-' +
    p(d.getMonth() + 1) +
    '-' +
    p(d.getDate()) +
    ' ' +
    p(d.getHours()) +
    ':' +
    p(d.getMinutes())
  );
};

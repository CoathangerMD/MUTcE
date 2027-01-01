// ================= LAN TABLE: shared campaign =================
// The server holds the master copy. Each browser sends only the fields it changed and
// receives everyone else's changes live. Tool settings (dice, cluster, etc.) stay personal.
let ME = null,
  TOKEN = null,
  REV = 0,
  SEATS = { gmOnline: false, players: [] },
  ROLLS = [],
  GMROLLS = [],
  GMLAST = '[]',
  BASE = null,
  LINK = 'connecting',
  ADOPTED = false,
  CHAT = [],
  CHATCH = 'table',
  CHATSEEN = {};
const CID = uid() + uid();
const PFIELDS = ['name', 'bio', 'past', 'pic', 'quirks', 'injuries', 'mech'];
function isPlayer() {
  return !!ME && ME.role === 'player';
}
function canGm() {
  return !!ME && ME.role === 'gm';
} // GM pilots and the private GM log exist only for the GM seat
async function api(p, opt) {
  const o = Object.assign({ headers: {} }, opt || {});
  o.headers = Object.assign({ 'x-token': TOKEN || '' }, o.headers);
  if (o.json !== undefined) {
    o.method = 'POST';
    o.headers['Content-Type'] = 'application/json';
    o.body = JSON.stringify(o.json);
    delete o.json;
  }
  let r,
    d = null;
  {
    const ac = typeof AbortController === 'function' ? new AbortController() : null,
      by = ms => ac && setTimeout(() => ac.abort(), ms);
    let t = by(15000 + (o.body ? o.body.length / 20 : 0));
    if (ac) {
      o.signal = ac.signal;
      REQ.add(ac);
    } // on a dead link a request never ends by itself, and nothing after it would be sent
    try {
      r = await fetch(p, o);
      clearTimeout(t);
      t = by(120000);
      try {
        d = await r.json();
      } catch (e) {
        if (ac && ac.signal.aborted) throw e;
      }
    } catch (e) {
      throw ac && ac.signal.aborted ? new Error('The table did not answer. Check your connection.') : e;
    } finally {
      clearTimeout(t);
      REQ.delete(ac);
    }
  }
  if (!r.ok) {
    const e = new Error((d && d.error) || 'Error ' + r.status);
    e.status = r.status;
    throw e;
  }
  return d;
}
const js = v => (v === undefined ? undefined : JSON.stringify(v));
const pmap = p => {
  const m = {};
  Object.keys(p).forEach(f => {
    if (p[f] !== undefined) m[f] = js(p[f]);
  });
  return m;
};
function snap() {
  const b = { p: {}, m: {}, k: js(S.kills || []), c: {} };
  S.pilots.forEach(p => {
    b.p[p.id] = pmap(p);
  });
  (S.missions || []).forEach(m => {
    b.m[m.id] = pmap(m);
  });
  const c = S.company || {};
  Object.keys(c).forEach(f => {
    if (c[f] !== undefined) b.c[f] = js(c[f]);
  });
  return b;
}
function diff() {
  const ops = [],
    seen = new Set();
  S.pilots.forEach(p => {
    seen.add(p.id);
    const bm = BASE.p[p.id];
    if (!bm) {
      ops.push({ t: 'padd', p: JSON.parse(JSON.stringify(p)) });
      return;
    }
    new Set([...Object.keys(p), ...Object.keys(bm)]).forEach(f => {
      if (f === 'id') return;
      const cur = p[f] === undefined ? undefined : js(p[f]);
      if (cur === bm[f]) return;
      ops.push(cur === undefined ? { t: 'pset', id: p.id, f } : { t: 'pset', id: p.id, f, v: JSON.parse(cur) });
    });
  });
  Object.keys(BASE.p).forEach(id => {
    if (!seen.has(id)) ops.push({ t: 'pdel', id });
  });
  const mseen = new Set();
  (S.missions || []).forEach(m => {
    mseen.add(m.id);
    const bm = BASE.m[m.id];
    if (!bm) {
      ops.push({ t: 'madd', m: JSON.parse(JSON.stringify(m)) });
      return;
    }
    new Set([...Object.keys(m), ...Object.keys(bm)]).forEach(f => {
      if (f === 'id') return;
      const cur = m[f] === undefined ? undefined : js(m[f]);
      if (cur === bm[f]) return;
      ops.push(cur === undefined ? { t: 'mset', id: m.id, f } : { t: 'mset', id: m.id, f, v: JSON.parse(cur) });
    });
  });
  Object.keys(BASE.m).forEach(id => {
    if (!mseen.has(id)) ops.push({ t: 'mdel', id });
  });
  const k = js(S.kills || []);
  if (k !== BASE.k) ops.push({ t: 'kills', v: JSON.parse(k) });
  const c = S.company || {};
  new Set([...Object.keys(c), ...Object.keys(BASE.c)]).forEach(f => {
    const cur = c[f] === undefined ? undefined : js(c[f]);
    if (cur === BASE.c[f]) return;
    ops.push(cur === undefined ? { t: 'cset', f } : { t: 'cset', f, v: JSON.parse(cur) });
  });
  return ops;
}
function baseApply(op) {
  if (op.t === 'pset') {
    const m = BASE.p[op.id];
    if (!m) return;
    if ('v' in op) m[op.f] = js(op.v);
    else delete m[op.f];
  } else if (op.t === 'padd') BASE.p[op.p.id] = pmap(op.p);
  else if (op.t === 'pdel') delete BASE.p[op.id];
  else if (op.t === 'mset') {
    const m = BASE.m[op.id];
    if (!m) return;
    if ('v' in op) m[op.f] = js(op.v);
    else delete m[op.f];
  } else if (op.t === 'madd') BASE.m[op.m.id] = pmap(op.m);
  else if (op.t === 'mdel') delete BASE.m[op.id];
  else if (op.t === 'kills') BASE.k = js(op.v);
  else if (op.t === 'cset') {
    if ('v' in op) BASE.c[op.f] = js(op.v);
    else delete BASE.c[op.f];
  }
}
let flushT = null,
  flushing = false,
  again = false,
  PART = 4e6,
  SENT = new Map(); // SENT: what is on its way to the table, by field
// A table that stops without warning (a power cut, its host moving it) can lose the last moment of what it had already confirmed. The page that
// made those changes still has them, and sends them again. A table that comes back older than that was set back on purpose, and stays as it is.
let BOOT = '';
const KEPT = [],
  REVS = []; // KEPT: changes confirmed in the last seconds. REVS: how far the table was, and when
const sawRev = () => {
  const t = Date.now();
  REVS.push([t, REV]);
  while (REVS.length > 1 && REVS[1][0] < t - 5000) REVS.shift();
};
const keep = (rev, L, was) => {
  const t = Date.now(),
    s = js(L.map((o, i) => (was[i] === undefined || 'w' in o ? o : Object.assign({ b: was[i] }, o))));
  if (s.length < 1e6) KEPT.push({ t, rev, s });
  while (KEPT.length && (KEPT[0].t < t - 5000 || KEPT.length > 60)) KEPT.shift();
};
const lostOps = d => {
  const b = d.boot;
  return b && BOOT && BOOT !== b.id && REVS.length && b.rev >= REVS[0][1]
    ? KEPT.filter(x => x.rev > b.rev).flatMap(x => JSON.parse(x.s))
    : [];
};
const REQ = new Set(),
  isRec = v => !!v && typeof v === 'object' && !Array.isArray(v),
  unjs = v => (v === undefined ? undefined : JSON.parse(v));
// Two devices can change the same list or record at the same moment. w: what a change started from, t: what the table has, m: the change.
// Both changes are kept where they touch different parts. Where they touch the same part, the later one stands. The table does the same sum.
const CLASH = {},
  canon = v =>
    JSON.stringify(v, (k, x) =>
      isRec(x)
        ? Object.keys(x)
            .sort()
            .reduce((o, q) => ((o[q] = x[q]), o), {})
        : x
    );
function m3(w, t, m, slot) {
  const W = canon(w),
    T = canon(t),
    M = canon(m);
  if (W === T || T === M) return m;
  if (W === M) return t;
  if (Array.isArray(w) && Array.isArray(t) && Array.isArray(m)) {
    const n = w.length;
    if (t.length >= n && m.length >= n) {
      const a = w.map((x, i) => m3(x, t[i], m[i], slot));
      if (a.includes(CLASH)) return CLASH;
      const more = t.slice(n),
        has = new Set(more.map(canon));
      return a.concat(
        more,
        m.slice(n).filter(x => !has.has(canon(x)))
      );
    }
    const a = new Set(w.map(canon)),
      b = new Set(t.map(canon)),
      c = new Set(m.map(canon));
    return t.filter(x => c.has(canon(x)) || !a.has(canon(x))).concat(m.filter(x => !a.has(canon(x)) && !b.has(canon(x))));
  }
  if (isRec(w) && isRec(t) && isRec(m)) {
    const o = {};
    for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) {
      if (k === '__proto__') continue;
      const v = m3(w[k], t[k], m[k], slot);
      if (v === CLASH) return CLASH;
      if (v !== undefined) o[k] = v;
    }
    return o;
  }
  return slot ? m : CLASH;
}
const merge3 = (w, t, m, f) => {
  const v = m3(w, t, m, f === 'injuries');
  return v === CLASH ? m : v;
};
// Puts new content into the lists and records that are already there, so a field you are typing in stays connected to them.
function into(l, r) {
  if (js(l) === js(r)) return l;
  if (Array.isArray(l) && Array.isArray(r)) {
    const L = l.map(canon),
      R = r.map(canon),
      used = new Set(),
      free = new Map(),
      out = new Array(r.length),
      open = [];
    R.forEach((x, i) => {
      if (L[i] === x) {
        out[i] = l[i];
        used.add(i);
      } else open.push(i);
    });
    L.forEach((x, i) => {
      if (!used.has(i)) {
        if (free.has(x)) free.get(x).push(i);
        else free.set(x, [i]);
      }
    });
    const left = open.filter(i => {
        const a = free.get(R[i]);
        if (!a || !a.length) return true;
        const k = a.shift();
        out[i] = l[k];
        used.add(k);
        return false;
      }),
      rest = l.map((x, i) => i).filter(i => !used.has(i));
    left.forEach(i => {
      const x = r[i],
        k = isRec(x) ? rest.findIndex(q => isRec(l[q]) && l[q].id === x.id) : -1;
      out[i] = k < 0 ? x : into(l[rest.splice(k, 1)[0]], x);
    });
    l.length = 0;
    out.forEach(x => l.push(x));
    return l;
  }
  if (isRec(l) && isRec(r)) {
    Object.keys(l).forEach(k => {
      if (!(k in r)) delete l[k];
    });
    Object.keys(r).forEach(k => {
      if (k !== '__proto__') l[k] = into(l[k], r[k]);
    });
    return l;
  }
  return r;
}
const oKey = o =>
  o.t === 'pset' || o.t === 'mset' ? o.t + '|' + o.id + '|' + o.f : o.t === 'cset' ? 'cset|' + o.f : o.t === 'kills' ? 'kills' : '';
const recOf = o =>
  o.t === 'pset'
    ? S.pilots.find(x => x.id === o.id)
    : o.t === 'mset'
      ? (S.missions || []).find(x => x.id === o.id)
      : o.t === 'cset'
        ? S.company || (S.company = {})
        : null;
const nowOf = o => {
  if (o.t === 'kills') return S.kills || (S.kills = []);
  const r = recOf(o);
  return r ? r[o.f] : undefined;
};
const putIn = (o, v) => {
  if (o.t === 'kills') {
    S.kills = into(S.kills, Array.isArray(v) ? v : []);
    return;
  }
  const r = recOf(o);
  if (!r) return;
  if (v === undefined) delete r[o.f];
  else r[o.f] = into(r[o.f], v);
};
// One field as the table has just announced it. mine: the table's word on a change this device sent. True when nothing of ours is still waiting.
function takeField(o, mine) {
  const k = oKey(o),
    has = SENT.has(k),
    was = has ? SENT.get(k) : pWas(o),
    cur = js(nowOf(o)),
    v = 'v' in o ? o.v : undefined,
    clean = cur === was;
  if (has && !mine) {
    const n = merge3(unjs(pWas(o)), v, unjs(was), o.f); // ours is on its way and will be laid on top of this one
    putIn(o, clean ? unjs(js(n)) : merge3(unjs(was), n, unjs(cur), o.f));
    SENT.set(k, clean ? js(nowOf(o)) : js(n));
    baseApply(o);
    return false;
  }
  if (has) SENT.delete(k);
  putIn(o, clean ? v : merge3(unjs(was), v, unjs(cur), o.f));
  baseApply(o);
  return clean;
}
// Changes that have not reached the server survive a reload or a closed tab. Each is kept with the value it replaced, and is
// only sent later if that value is still there, so old text never overwrites something newer. Deletions are not kept.
const PENDK = 'mercPending';
let PEND = false;
const pWas = o =>
  o.t === 'pset'
    ? (BASE.p[o.id] || {})[o.f]
    : o.t === 'mset'
      ? (BASE.m[o.id] || {})[o.f]
      : o.t === 'cset'
        ? BASE.c[o.f]
        : o.t === 'kills'
          ? BASE.k
          : undefined;
const pOk = o =>
  o.t === 'pset'
    ? !!BASE.p[o.id]
    : o.t === 'mset'
      ? !!BASE.m[o.id]
      : o.t === 'padd'
        ? !!o.p && !BASE.p[o.p.id]
        : o.t === 'madd'
          ? !!o.m && !BASE.m[o.m.id]
          : o.t === 'cset' || o.t === 'kills';
function stash() {
  try {
    if (!BASE || !TOKEN) return;
    const L = diff().filter(
      o => o.t !== 'pdel' && o.t !== 'mdel' && (!isPlayer() || (o.t === 'pset' && o.id === ME.pilotId && PFIELDS.includes(o.f)))
    );
    if (L.length) {
      localStorage.setItem(PENDK, JSON.stringify({ k: TOKEN.slice(-6), t: Date.now(), l: L.map(o => ({ o, w: pWas(o) })) }));
      PEND = true;
    } else if (PEND) unpend();
  } catch (e) {}
}
function unpend() {
  PEND = false;
  try {
    localStorage.removeItem(PENDK);
  } catch (e) {}
}
function unstash() {
  let d = null;
  try {
    d = JSON.parse(localStorage.getItem(PENDK) || 'null');
  } catch (e) {}
  if (!d) return;
  unpend();
  if (d.k !== TOKEN.slice(-6) || !Array.isArray(d.l) || !(Date.now() - d.t < 6048e5)) return;
  const L = d.l.filter(x => x && x.o && pOk(x.o) && pWas(x.o) === x.w).map(x => x.o);
  if (!L.length) return;
  replay(L);
  normalize();
  sched();
  setTimeout(() => msg('Restored what you typed while the link was down'), 600);
}
addEventListener('pagehide', stash);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stash();
});
function sched() {
  if (!BASE || !TOKEN) return;
  clearTimeout(flushT);
  flushT = setTimeout(flush, 250);
}
async function flush() {
  if (!BASE || !TOKEN) return;
  if (flushing) {
    again = true;
    return;
  }
  const all = diff();
  if (!all.length) {
    if (PEND) unpend();
    return;
  }
  const may = isPlayer() ? all.filter(o => o.t === 'pset' && o.id === ME.pilotId && PFIELDS.includes(o.f)) : all;
  if (may.length < all.length)
    all.forEach(o => {
      if (!may.includes(o)) baseApply(o);
    });
  if (!may.length) return;
  // One request at a time, each small enough for the table. A change to a list or record says what it started from.
  const L = [];
  let n = 0;
  for (const o of may) {
    const w = o.v && typeof o.v === 'object' ? pWas(o) : undefined,
      z = js(o).length + (w ? w.length : 0);
    if (L.length && n + z > PART) break;
    n += z;
    if (w !== undefined) o.w = JSON.parse(w);
    L.push(o);
  }
  const more = L.length < may.length,
    was = L.map(o => (oKey(o) ? pWas(o) : undefined));
  SENT = new Map(L.filter(oKey).map(o => [oKey(o), 'v' in o ? js(o.v) : undefined]));
  flushing = true;
  try {
    const r = await api('/api/patch', { json: { cid: CID, ops: L } }),
      late = r.rev > REV || r.resync;
    keep(r.rev, L, was);
    // This answer and the same news on the live link can come in either order. What the live link has settled is no longer in SENT.
    L.forEach(o => {
      const k = oKey(o);
      if (!k) {
        if (late && (o.t === 'padd' ? !BASE.p[o.p.id] : o.t === 'madd' ? !BASE.m[o.m.id] : true)) baseApply(o);
      } else if (SENT.has(k)) {
        const v = unjs(SENT.get(k)),
          q = { t: o.t, id: o.id, f: o.f };
        if (v !== undefined) q.v = v;
        baseApply(q);
      }
    });
    SENT.clear();
    setLink('live');
    if (more) again = true;
    else {
      PART = 4e6;
      if (PEND) unpend();
    }
    if (r.resync) await fullSync();
  } catch (e) {
    SENT.clear();
    if (e.status === 401) signedOut('You were signed out.');
    else if ((e.status === 400 || e.status === 413) && L.length > 1) {
      PART = PART > 2e5 ? PART / 4 : 0;
      again = true;
    } else if (e.status === 400 || e.status === 413) {
      L.forEach(baseApply);
      msg('The table refused a change: ' + e.message);
      again = true;
    } // it would refuse it for ever, and hold up everything after it
    else {
      setLink('lost');
      stash();
      clearTimeout(flushT);
      flushT = setTimeout(flush, 3000);
    }
  } finally {
    flushing = false;
    if (again) {
      again = false;
      sched();
    }
  }
}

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
function normalize() {
  if (!Array.isArray(S.missions)) S.missions = [];
  S.missions = S.missions.filter(m => m && typeof m === 'object' && typeof m.id === 'string');
  S.missions.forEach(m => {
    if (!Array.isArray(m.objectives)) m.objectives = [];
    m.objectives = m.objectives.filter(o => o && typeof o === 'object');
    if (!Array.isArray(m.pilots)) m.pilots = [];
  });
  S.pilots.forEach(p => {
    // Never trust the shape of shared data: a wrong type here must not stop the page loading.
    if (!Array.isArray(p.injuries)) p.injuries = [];
    p.injuries = p.injuries.map(i => (i && typeof i === 'object' ? i : { on: false, note: '' }));
    while (p.injuries.length < 5) p.injuries.push({ on: false, note: '' });
    if (!Array.isArray(p.quirks)) p.quirks = [];
    p.quirks = p.quirks.filter(q => q && typeof q === 'object');
    if (!p.mech || typeof p.mech !== 'object' || Array.isArray(p.mech)) p.mech = { name: '', url: '' };
    if (!Array.isArray(p.log)) p.log = [];
    if (typeof p.name !== 'string') p.name = '';
    ['bio', 'past'].forEach(f => {
      if (p[f] !== undefined && typeof p[f] !== 'string') p[f] = '';
    });
    if (p.pic !== undefined && typeof p.pic !== 'string') p.pic = '';
  });
}
// Update the existing objects in place so fields still bound to them keep working.
function fill(local, remote) {
  into(local, remote);
}
function reconcile(st) {
  const rp = st.pilots || [],
    old = new Map(S.pilots.map(p => [p.id, p]));
  S.pilots = rp.map(r => {
    const o = old.get(r.id);
    if (!o) return r;
    fill(o, r);
    return o;
  });
  const rm = st.missions || [],
    oldm = new Map((S.missions || []).map(m => [m.id, m]));
  S.missions = rm.map(r => {
    const o = oldm.get(r.id);
    if (!o) return r;
    fill(o, r);
    return o;
  });
  if (!Array.isArray(S.kills)) S.kills = [];
  into(S.kills, st.kills || []);
  if (!S.company || typeof S.company !== 'object') S.company = {};
  fill(S.company, st.company || {});
}
function adopt(d) {
  if (!ME || ME.name !== d.you.name || (d.boot && d.boot.id !== BOOT)) {
    KEPT.length = 0;
    REVS.length = 0;
  }
  if (d.boot) BOOT = d.boot.id;
  ME = d.you;
  REV = d.rev;
  sawRev();
  SENT.clear();
  reconcile(d.state);
  fixShapes(S);
  normalize();
  if (typeof ATLAS !== 'undefined' && ATLAS.secsync) ATLAS.secsync(d.secret);
  BASE = snap();
  SEATS = d.seats || SEATS;
  ROLLS = d.rolls || [];
  CHAT = Array.isArray(d.chat) ? d.chat : [];
  {
    let s = null;
    try {
      s = JSON.parse(lsGet('mercChatSeen_' + (ME.name || '')) || 'null');
    } catch (e) {}
    if (!s) {
      s = {};
      chList().forEach(c => {
        const l = chMsgs(c.id);
        if (l.length) s[c.id] = l[l.length - 1].t;
      });
    }
    CHATSEEN = s;
  }
  if (d.you && d.you.role === 'gm') {
    GMROLLS = d.gmRolls || [];
    if (!gmT) {
      S.gmPilots = Array.isArray(d.gmPilots) ? d.gmPilots : [];
      GMLAST = JSON.stringify(S.gmPilots);
    }
  } else {
    GMROLLS = [];
    S.gmPilots = [];
    GMLAST = '[]';
  }
  if (d.meta) $('#fileref').textContent = 'ROM/MUTE/' + d.meta.sector + '/' + d.meta.file;
  document.body.classList.toggle('player', isPlayer());
  if (!ADOPTED) {
    try {
      const u = JSON.parse(localStorage.getItem('mercUI') || 'null');
      if (u) {
        // same remembered view as the single-user page
        if (u.sel && S.pilots.some(p => p.id === u.sel)) S.sel = u.sel;
        if (u.payee && S.pilots.some(p => p.id === u.payee)) S.payee = u.payee;
        if (['pilots', 'company', 'kills', 'missions', 'tools'].includes(u.tab)) S.tab = u.tab;
        if (u.msel && S.missions.some(m => m.id === u.msel)) S.msel = u.msel;
        if (typeof u.tool === 'string') S.tool = u.tool;
      }
    } catch (e) {}
  }
  if (isPlayer() && ME.pilotId && (!ADOPTED || !S.pilots.some(p => p.id === S.sel))) S.sel = ME.pilotId;
  if (isPlayer() && ME.pilotId && !ADOPTED) DICE.pilot = ME.pilotId; // dice roller starts on your own pilot
  ADOPTED = true;
  remoteRender(true);
  feedRender();
  popIn(d.pops);
}
// Re-load from the server but keep (and resend) any edit that has not been sent yet.
function replay(ops) {
  ops.forEach(op => {
    if (oKey(op)) {
      if (op.t === 'kills' || recOf(op)) putIn(op, 'w' in op ? merge3(op.w, unjs(js(nowOf(op))), op.v, op.f) : op.v);
    } else if (op.t === 'padd') {
      if (!S.pilots.some(x => x.id === op.p.id)) S.pilots.push(op.p);
    } else if (op.t === 'pdel') S.pilots = S.pilots.filter(x => x.id !== op.id);
    else if (op.t === 'madd') {
      if (!S.missions.some(x => x.id === op.m.id)) S.missions.push(op.m);
    } else if (op.t === 'mdel') S.missions = S.missions.filter(x => x.id !== op.id);
  });
}
let syncing = null,
  syncMore = false;
function fullSync() {
  if (syncing) {
    syncMore = true;
    return syncing;
  }
  return (syncing = (async () => {
    try {
      do {
        syncMore = false;
        let d = await api('/api/state');
        if (d.rev < REV) {
          await new Promise(r => setTimeout(r, 300));
          d = await api('/api/state');
        } // older than what the live link has brought since
        const pend = BASE ? diff() : [],
          lost = BASE ? lostOps(d) : [];
        pend.forEach(o => {
          const w = pWas(o);
          if (w !== undefined) o.w = JSON.parse(w);
        });
        adopt(d); // no await between these, so nothing typed in between can be missed
        lost.forEach(o => {
          if (!oKey(o) || 'w' in o || js(nowOf(o)) === o.b) replay([o]);
        });
        if (lost.length || pend.length) {
          replay(pend);
          normalize();
          sched();
          remoteRender(true);
        }
      } while (syncMore);
    } finally {
      syncing = null;
    }
  })());
}
function onPatch(d) {
  if (!BASE || d.rev <= REV) return;
  if (d.rev !== REV + 1) {
    fullSync().catch(() => {});
    return;
  }
  REV = d.rev;
  sawRev();
  const mine = d.by === CID,
    clean = [];
  let moved = !mine,
    mixed = false;
  d.ops.forEach(op => {
    if (oKey(op)) {
      const c = js(nowOf(op));
      if (takeField(op, mine)) clean.push(op);
      else mixed = true;
      if (js(nowOf(op)) !== c) moved = true;
    } else if (mine) {
      if (op.t === 'padd' ? !BASE.p[op.p.id] : op.t === 'madd' ? !BASE.m[op.m.id] : true) baseApply(op);
    } else if (op.t === 'padd') {
      if (!S.pilots.some(x => x.id === op.p.id)) S.pilots.push(op.p);
    } else if (op.t === 'pdel') {
      S.pilots = S.pilots.filter(x => x.id !== op.id);
      if (S.sel === op.id) S.sel = null;
      if (S.payee === op.id) S.payee = null;
    } else if (op.t === 'madd') {
      if (!S.missions.some(x => x.id === op.m.id)) S.missions.push(op.m);
    } else if (op.t === 'mdel') {
      S.missions = S.missions.filter(x => x.id !== op.id);
      if (S.msel === op.id) S.msel = null;
    }
  });
  normalize();
  // Record only what this patch touched, so edits typed locally but not yet sent are not mistaken for saved.
  clean.forEach(op => {
    const v = unjs(js(nowOf(op))),
      q = { t: op.t, id: op.id, f: op.f };
    if (v !== undefined) q.v = v;
    baseApply(q);
  });
  if (!mine)
    d.ops.forEach(op => {
      if (op.t === 'padd') {
        const p = S.pilots.find(x => x.id === op.p.id);
        if (p) BASE.p[p.id] = pmap(p);
      } else if (op.t === 'madd') {
        const m = S.missions.find(x => x.id === op.m.id);
        if (m) BASE.m[m.id] = pmap(m);
      } else if (op.t === 'pdel' || op.t === 'mdel') baseApply(op);
    });
  if (mixed && !flushing) sched();
  if (d.ops.some(op => op.t[0] === 'm' || op.t === 'cset')) ATNEW = true;
  if (moved) remoteRender(d.ops.some(op => op.t === 'cset' && op.f === 'rules'));
} // a rules change redraws the tools too, because their numbers change
// redraw without trampling someone who is typing, and keep the scroll position
let pendingR = false;
let lastKey = -1e9,
  HELD = 0;
['input', 'keydown', 'focusin', 'pointerdown'].forEach(x =>
  document.addEventListener(
    x,
    () => {
      lastKey = performance.now();
    },
    true
  )
);
document.addEventListener(
  'pointerdown',
  () => {
    HELD = performance.now();
  },
  true
);
['pointerup', 'pointercancel'].forEach(x =>
  document.addEventListener(
    x,
    () => {
      setTimeout(() => {
        HELD = 0;
      }, 80);
    },
    true
  )
);
document.addEventListener(
  'change',
  e => {
    if (e.target && e.target.tagName === 'SELECT') lastKey = -1e9;
  },
  true
);
const LINGER = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 60000 : 4000; // a phone closes its keyboard when the field is redrawn, so it waits longer
const typingNow = () => {
  if (HELD && performance.now() - HELD < 8000) return true;
  const a = document.activeElement;
  return (
    !!a &&
    /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) &&
    !/^(checkbox|radio|button|submit|file|range)$/.test(a.type) &&
    $('#app').contains(a) &&
    performance.now() - lastKey < (a.tagName === 'SELECT' ? 30000 : LINGER)
  );
};
// Somebody else's changes are drawn together, not one by one: a slow phone would do nothing else while six people type. The atlas is redrawn
// only for what it shows: missions and what the GM sets for everybody.
let DRAWN = -1e9,
  COST = 0,
  ATNEW = false;
function remoteRender(force) {
  tablebar();
  if (typingNow()) {
    pendingR = force || pendingR === 'all' ? 'all' : true;
    clearTimeout(remoteRender.t);
    remoteRender.t = setTimeout(redrawSoon, 1200);
    return;
  }
  if (!force && (S.tab === 'tools' || (S.tab === 'atlas' && !ATNEW))) return;
  const wait = Math.max(250, COST * 5) - (performance.now() - DRAWN);
  if (wait > 0 && !force) {
    pendingR = pendingR || true;
    clearTimeout(remoteRender.t);
    remoteRender.t = setTimeout(redrawSoon, wait);
    return;
  }
  ATNEW = false;
  pendingR = false;
  const t = performance.now(),
    y = window.scrollY,
    back = uiKeep();
  render();
  back();
  window.scrollTo(0, y);
  DRAWN = performance.now();
  COST = DRAWN - t;
}
function redrawSoon() {
  if (!pendingR) return;
  if (typingNow()) {
    clearTimeout(remoteRender.t);
    remoteRender.t = setTimeout(redrawSoon, 1200);
    return;
  }
  const f = pendingR === 'all';
  pendingR = false;
  remoteRender(f);
}
document.addEventListener('focusout', () => {
  if (pendingR) setTimeout(redrawSoon, 200);
});
// Somebody else's change redraws the page. What you were doing stays: the cursor, a half-filled form, an opened section, how far you had scrolled.
const uiVal = e => (e.tagName === 'DETAILS' ? e.open : e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value);
['focusin', 'pointerdown'].forEach(x =>
  document.addEventListener(
    x,
    e => {
      const t = e.target;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t._v === undefined) t._v = uiVal(t);
    },
    true
  )
);
document.addEventListener(
  'toggle',
  e => {
    const t = e.target;
    if (t && t.tagName === 'DETAILS' && t._v === undefined) t._v = !t.open;
  },
  true
);
function uiList() {
  const c = {},
    m = new Map();
  $('#app')
    .querySelectorAll('input:not([type=file]),textarea,select,details,button')
    .forEach(e => {
      const k = [
        e.tagName,
        e.type || '',
        e.placeholder || '',
        e.getAttribute('aria-label') || '',
        e.dataset.k || '',
        e.tagName === 'BUTTON' ? e.textContent : e.tagName === 'DETAILS' ? (e.querySelector('summary') || e).textContent : ''
      ].join('|');
      c[k] = (c[k] || 0) + 1;
      m.set(k + '#' + c[k], e);
    });
  return m;
}
function uiKeep() {
  const app = $('#app'),
    a = document.activeElement,
    edits = [],
    scroll = [];
  let fk = '',
    sel = null,
    top = 0;
  uiList().forEach((e, k) => {
    if (e === a) {
      fk = k;
      top = a.scrollTop;
      try {
        sel = [a.selectionStart, a.selectionEnd, a.selectionDirection || 'none'];
      } catch (x) {}
    }
    if (e._v !== undefined && uiVal(e) !== e._v) edits.push([k, e._v, uiVal(e), e]);
  });
  [$('#tabs'), ...app.querySelectorAll('div,ul,ol,table,tbody,section,aside,textarea,pre')].forEach(e => {
    if (e && (e.scrollTop || e.scrollLeft)) scroll.push([e, e.scrollTop, e.scrollLeft]);
  });
  return () => {
    const put = text => {
      const now = uiList();
      edits.forEach(([k, v0, v, old]) => {
        const e = now.get(k);
        if (!e || e === old || uiVal(e) !== v0) return; // the page remembers this one itself
        const b = typeof v === 'boolean',
          d = e.tagName === 'DETAILS';
        if ((b || e.tagName === 'SELECT') === text) return;
        e._v = v0;
        if (d) {
          e.open = v;
          return;
        }
        if (b) e.checked = v;
        else e.value = v;
        e.dispatchEvent(new Event(text ? 'input' : 'change', { bubbles: true }));
      });
    };
    if (edits.length) {
      put(false);
      put(true);
    }
    scroll.forEach(([e, t, l]) => {
      if (e.isConnected) {
        e.scrollTop = t;
        e.scrollLeft = l;
      }
    });
    const f = fk && uiList().get(fk);
    if (f && document.activeElement !== f) {
      f.focus({ preventScroll: true });
      if (sel && sel[0] != null)
        try {
          f.setSelectionRange(...sel);
        } catch (x) {}
      f.scrollTop = top;
    }
  };
}
// The table speaks at least every 20 seconds and says how far it is. A phone that slept or changed networks can hold a dead link
// without being told, and something can happen between loading the campaign and opening the link.
let BEAT = 0,
  LOW = 0; // BEAT stays 0 with an older table server, which does not say
function onHb(d) {
  BEAT = Date.now();
  relink.n = 0;
  if (!BASE) return;
  LOW = d.rev < REV ? LOW + 1 : 0;
  if (d.rev > REV || LOW > 1 || (d.chat && !CHAT.some(m => m.id === d.chat)) || (d.roll && !ROLLS.some(r => r.id === d.roll))) {
    LOW = 0;
    fullSync().catch(() => {});
  }
}
function relink() {
  BEAT = Date.now();
  setLink('lost');
  REQ.forEach(a => a.abort());
  // The browser may keep other dead connections to the table for later use. A few small requests use them up, so the next ones are new.
  for (let i = 0; i < 5; i++) {
    const a = new AbortController();
    setTimeout(() => a.abort(), 4000);
    fetch('/api/lobby?' + i, { signal: a.signal, cache: 'no-store' }).catch(() => {});
  }
  connect();
  relink.n = (relink.n || 0) + 1;
  clearTimeout(relink.t);
  relink.t = setTimeout(
    () => {
      if (TOKEN && es && es.readyState !== 1) relink();
    },
    relink.n < 8 ? 8000 : 30000
  );
}
setInterval(() => {
  if (BEAT > Date.now()) BEAT = Date.now();
  if (BEAT && TOKEN && es && Date.now() - BEAT > 50000) relink();
}, 5000);
{
  const wake = () => {
    if (!document.hidden && BEAT && TOKEN && es && Date.now() - BEAT > 25000) relink();
  };
  ['pageshow', 'online', 'focus'].forEach(x => addEventListener(x, wake));
  document.addEventListener('visibilitychange', wake);
}
// A browser allows six connections to one LAN address, and every open tab of the table holds one: with six forgotten tabs nothing works any more.
// So a tab nobody looks at lets go of the live link after a while, and catches up the moment you come back to it.
let NAP = 0,
  SEEN = Date.now(); // NAP 1: resting. 2: the same, at an older table that gives no sign of life
{
  const up = () => {
    SEEN = Date.now();
    const n = NAP;
    if (!n) return;
    NAP = 0;
    if (!TOKEN) return;
    if (REQ.size) {
      BEAT = Date.now();
      connect();
      clearTimeout(relink.t);
      relink.t = setTimeout(() => {
        if (TOKEN && es && es.readyState !== 1) relink();
      }, 4000);
    } else relink(); // something is still on its way (a big archive, say): let it finish
    setLink('connecting');
    if (n === 2) BEAT = 0;
  };
  ['pageshow', 'focus', 'pointerdown', 'keydown'].forEach(x => addEventListener(x, up, true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) SEEN = Date.now();
    else up();
  });
  setInterval(() => {
    if (!document.hidden) up();
    else if (es && TOKEN && BASE && Date.now() - SEEN > (location.protocol === 'http:' ? 45000 : 300000)) {
      NAP = NAP || (BEAT ? 1 : 2);
      BEAT = 0;
      clearTimeout(relink.t);
      es.close();
      es = null;
    }
  }, 5000);
}

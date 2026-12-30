// ===== Local Postings, single-user page =====
// There is no table server here, so the Local Postings rules run in the page, on the campaign saved in this browser.
// The rules between the markers are copied unchanged from the LAN table's server.js.
var ME = { role: 'gm', name: 'GM', pilotId: null }, ADOPTED = false, es = null;
var adopt = function () { ADOPTED = true; }, connect = function () { }, remoteRender = function () { render(); };
if (typeof lsGet === 'undefined') { var lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } }; }
isPlayer = function () { return !!ME && ME.role === 'player'; };
var SOLO = (() => {
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), isStr = (v, max) => typeof v === 'string' && v.length <= max;
  const rnd = n => { const lim = Math.floor(4294967296 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
  const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => x.toString(16).padStart(2, '0')).join('');
  const pkey = name => 'p_' + String(name || '').trim().toLowerCase(), meKey = me => me.key || pkey(me.name);
  const DB = { get sidejobs() { return S.sidejobs; }, set sidejobs(v) { S.sidejobs = v; }, get state() { if (!isObj(S.company)) S.company = {}; return S; } };
  const PREGEN = /*@json lan/pregen-jobs.json*/;

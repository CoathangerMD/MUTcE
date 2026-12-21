// Brings a MUTcE single-user page (index.html) up to the LAN table's features:
// planet surfaces, compact Field Tools, and Local Postings run inside the page.
// Usage: node apply-standalone.js path/to/lan path/to/single-user/index.html   (keeps a backup: index.html.before-update)
// The Local Postings rules are copied from the LAN table's server.js, so both always follow the same rules.
const fs = require('fs'), path = require('path');
const [lanDir, page] = process.argv.slice(2);
if (!lanDir || !page) { console.log('Usage: node apply-standalone.js path/to/lan path/to/index.html'); process.exit(1); }
const rd = f => fs.readFileSync(path.join(lanDir, f), 'utf8');
let s = fs.readFileSync(page, 'utf8');
const orig = s, done = [];
const add = js => { if (/<\/script/i.test(js)) throw new Error('script contains a closing script tag'); const i = s.lastIndexOf('</body>'); s = s.slice(0, i) + '<script>\n' + js + '\n</script>\n' + s.slice(i); };
if (/function isPlayer\(\)\{return !!ME/.test(s) || /let ME\b/.test(s)) { console.log(page + ' is a LAN table page. Use this on the single-user page only.'); process.exit(1); }
// 1. planet surfaces
const planets = path.join(__dirname, 'apply-planets.js');
if (!s.includes('const PSURF=(()=>{')) { s = require(planets).patch(s); done.push('planet surfaces'); }
// 2. compact Field Tools
// (skipped where the page has compact tools built in)
if (!s.includes('Compact Field Tools for the MUTcE') && !/function ftRow\(/.test(s)) { add(rd('compact-tools.js').replace(/server\.js adds this file to\n\/\/ the end of index\.html when it serves the page\./, 'Built into this page.')); done.push('compact Field Tools'); }
// 3. Local Postings (an earlier copy is replaced, so the page always has the current version)
const LP0 = '<script>\n// ===== Local Postings, single-user page =====', LPEND = '// ===== end of Local Postings, single-user page =====';
if (s.includes(LP0)) { const a = s.indexOf(LP0), e = s.includes(LPEND) ? s.indexOf('</script>', s.indexOf(LPEND)) : s.indexOf('</script>', s.indexOf('acting as GM or as a pilot')); s = s.slice(0, a) + s.slice(e + '</script>\n'.length); }
{
  const srv = rd('server.js').split('\n');
  const a = srv.findIndex(l => l.startsWith('// ---------- side jobs ----------')), b = srv.findIndex((l, i) => i > a && l.startsWith('// ---------- auth ----------'));
  if (a < 0 || b < 0) throw new Error('Could not find the Local Postings rules in server.js');
  let rules = srv.slice(a, b).filter(l => !/^const (PAGE_EXTRAS|PREGEN_FILE) =/.test(l)).join('\n');
  const p0 = rules.indexOf('function sjPush() {'), p1 = rules.indexOf('\n}\n', p0) + 3; rules = rules.slice(0, p0) + rules.slice(p1);
  const i0 = rules.indexOf('if (!isObj(DB.sidejobs)) DB.sidejobs = {};'), i1 = rules.indexOf("  if (typeof sj.open !== 'boolean') sj.open = true;\n}\n", i0);
  if (i0 < 0 || i1 < 0) throw new Error('server.js has changed: update apply-standalone.js');
  if ((rules.match(/pkey\(me\.name\)/g) || []).length < 2) throw new Error('server.js has changed: update apply-standalone.js');
  rules = rules.replace(/pkey\(me\.name\)/g, 'meKey(me)'); // here a seat is a pilot, so jobs belong to the pilot, not to a name
  rules = rules.slice(0, i0) + 'function sjInit() {\n' + rules.slice(i0, i1) + "  if (typeof sj.open !== 'boolean') sj.open = true;\n  sj.show = true; // one person runs this page, so the tab is never hidden\n  const idk = x => { if (x && /^p_/.test(x.by) && x.pilotId) x.by = 'id_' + x.pilotId; }; sj.jobs.forEach(j => { idk(j); (j.helpers || []).forEach(idk); }); // jobs saved before pilots were keyed by roster entry\n}\n}\n" + rules.slice(i1 + "  if (typeof sj.open !== 'boolean') sj.open = true;\n}\n".length);
  const pregen = fs.existsSync(path.join(lanDir, 'pregen-jobs.json')) ? JSON.stringify(JSON.parse(rd('pregen-jobs.json'))) : '[]';
  add(`// ===== Local Postings, single-user page =====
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
  const PREGEN = ${pregen};
  // ---- from server.js ----
${rules}
  // ---- end of server.js rules ----
  return {
    view(me) { sjInit(); return sjView(me); },
    act(me, b) { sjInit(); sjAct(me, b); save(); return sjView(me); },
    pregen: () => PREGEN.filter(x => isObj(x) && typeof x.title === 'string')
  };
})();
var api = async function (p, opt) {
  if (p === '/api/pregen') { if (ME.role !== 'gm') throw new Error('Only the GM can do that.'); return { jobs: SOLO.pregen() }; }
  if (p === '/api/sidejobs') return { ok: true, sidejobs: SOLO.act(ME, (opt && opt.json) || {}) };
  throw new Error('Not available on the single-user page.');
};`);
  add(rd('sidejobs.js'));
  add(`// ===== Local Postings, single-user page: acting as GM or as a pilot =====
// This page is a preview of the table, so Local Postings starts switched off. The switch is in the Operations tab.
(() => {
  const ON = 'mutceSoloPostings', on = () => lsGet(ON) === '1';
  const GM = { role: 'gm', name: 'GM', pilotId: null };
  const seat = me => { ME = me; ADOPTED = false; adopt({ you: me, sidejobs: SOLO.view(me) }); ADOPTED = true; };
  const css = document.createElement('style');
  css.textContent = '#sjas{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}#sjas b{font:700 12px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;color:var(--acc)}#sjas select{min-height:40px;flex:1 1 220px;max-width:360px}';
  document.head.append(css);
  const r1 = render;
  const toggle = () => h('div', { class: 'sec cs', id: 'sjtoggle' }, h('h2', { textContent: 'Local Postings preview' }),
    h('p', { class: 'hint', style: 'margin:0 0 8px', textContent: 'Side jobs between missions, as the LAN and online tables run them. Here you play every seat yourself: post as GM, then switch to a pilot to file or join jobs.' }),
    h('label', { class: 'ck' }, h('input', { type: 'checkbox', checked: on(), on: { change: e => { lsSet(ON, e.target.checked ? '1' : '0'); if (!e.target.checked && S.tab === 'sidejobs') S.tab = 'missions'; render(); } } }), h('span', { textContent: 'Show the Local Postings tab' })));
  render = function () {
    if (!on() && S.tab === 'sidejobs') S.tab = 'missions';
    if (ME.role !== 'gm') { const p = S.pilots.find(x => x.id === ME.pilotId); if (S.tab !== 'sidejobs' || !p || p.kia) seat(GM); } // other tabs always run as the GM
    if (S.tab === 'sidejobs') adopt({ you: ME, sidejobs: SOLO.view(ME) }); // the campaign may have been purged or restored since the last look
    r1();
    if (!on()) [...$('#tabs').children].filter(b => b.textContent.startsWith('Local Postings')).forEach(b => b.remove());
    if (S.tab === 'missions') $('#app').append(toggle());
    if (S.tab !== 'sidejobs') return;
    const app = $('#app'), sel = h('select', { 'aria-label': 'Acting as', on: { change: e => { const p = S.pilots.find(x => x.id === e.target.value); seat(p ? { role: 'player', name: p.name || 'Unnamed', pilotId: p.id, key: 'id_' + p.id } : GM); render(); } } },
      h('option', { value: '', textContent: 'GM: post jobs, roll and rule' }), ...S.pilots.filter(p => !p.kia).map(p => { const nm = p.name || 'Unnamed', twin = S.pilots.filter(q => !q.kia && (q.name || 'Unnamed').toLowerCase() === nm.toLowerCase()).length > 1, mech = p.mech && p.mech.name;
        return h('option', { value: p.id, textContent: nm + (twin ? ' \u00b7 ' + (mech || 'no \u2019Mech') : '') + (p.mia ? ' (MIA)' : '') + ': file or join jobs' }); }));
    sel.value = ME.role === 'gm' ? '' : ME.pilotId;
    app.prepend(h('div', { id: 'sjas' }, h('b', { textContent: 'ACTING AS' }), sel));
    app.querySelectorAll('label.ck').forEach(l => { if (/Players can see Local Postings/.test(l.textContent)) l.remove(); });
  };
  seat(GM); render();
})();
// ===== end of Local Postings, single-user page =====`);
  done.push('Local Postings');
}
if (s === orig) { console.log(page + ' already has everything. Nothing was changed.'); process.exit(0); }
fs.writeFileSync(page + '.before-update', orig); fs.writeFileSync(page, s);
console.log('Updated ' + page + ': ' + done.join(', ') + ' (backup: ' + page + '.before-update)');

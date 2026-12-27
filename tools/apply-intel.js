// The Intel tab on the single-user page and the LAN page: the GM's reports, and markers on planets (base camp, depot, enemy position,
// explosion circle). Usage: node apply-intel.js <page.html> [--undo]
// The code is tools/intel.js. On a table the server has always kept intel apart from the shared campaign and sends players only what
// the GM has shared; on the single-user page it is saved with everything else.
// Goes on after apply-deep.js and before apply-log.js.
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const A = '<!-- ===== intel ===== -->\n', B = '<!-- ===== end of intel ===== -->\n';
const HOOK = `/* ===== intel atlas hooks ===== */
// A marker counts as destroyed (or, for an explosion, set off) when the date on show is on or after its date:
// an earlier map than the marker's date shows it intact, a later one shows it destroyed, and on the same
// map the campaign date decides.
const MKK=t=>{const x=PD(t);return x?x.y*10000+x.m*100+(x.d||1):null};
const MKGONE=dd=>{const k=MKK(dd);if(k==null)return false;const c=MKK(campDate()),p=phaseFor(dd);if(p==null)return c!=null&&c>=k;if(p<V.ph)return true;if(p>V.ph)return false;return c!=null&&c>=k};
/* ===== end of intel atlas hooks ===== */
`, CSS = "/*in-css*/#app .ibody,#atlas-root .ibody{white-space:pre-wrap;line-height:1.5;margin-top:8px}.imrow{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.imrow small{color:var(--dim)}.imdot{display:inline-block;width:10px;height:10px;border-radius:50%;flex:none;vertical-align:middle}#atlas-root .imed{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:6px}#atlas-root .imed .f{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--dim)}/*in-end*/";
const L = [
  ['{const h=o+front+(P.ring&&Z===1?ringArc(1):\'\');', "if(typeof INTEL_DRAW==='function')o+=INTEL_DRAW({sys:V.sys,pl:V.pl,proj,P,gone:MKGONE});{const h=o+front+(P.ring&&Z===1?ringArc(1):'');"],
  ['const u=unp(e);if(!u)return;const hit=S.missions.find(', "const u=unp(e);if(!u)return;if(typeof INTEL_CLICK==='function'&&INTEL_CLICK({sys:V.sys,pl:V.pl,u,proj,add:V.add}))return;const hit=S.missions.find("],
  ["\n $('#at-sd').innerHTML=o", "\n if(V.l==='pl'&&typeof INTEL_SIDE==='function')o+=INTEL_SIDE({sys:V.sys,pl:V.pl});\n $('#at-sd').innerHTML=o"],
  ['const own=s=>TRUEO(s,V.ph);', HOOK + 'const own=s=>TRUEO(s,V.ph);'],
  ['focus:FOCUS,phaseLabel', "focus:FOCUS,intelSide(){if(RUN&&document.querySelector('#at-sd'))side()},intelMode(on){if(M)M.classList.toggle('add',!!on||V.add)},intelGo(m){const q=sysBy(m.sys);if(!q)return;m={...m,pv:2};RGSHOW(q);V.assign=null;V.mid=null;V.sys=SNM(m.sys);V.pl=MPL(m);V.l='pl';V.rot=-(m.lon||0);V.pz=1;S.tab='atlas';save();render()},phaseLabel"],
  ['/*er-css*/', CSS + '/*er-css*/'],
];
const END = s.includes('<script>window.__whole=1') ? '<script>window.__whole=1' : '</body>';
const has = s.includes(A);
if (has) { const i = s.indexOf(A), j = s.indexOf(B, i); if (j < 0) throw new Error(f + ': half a block'); s = s.slice(0, i) + s.slice(j + B.length); L.forEach(([x, y]) => { if (s.split(y).length !== 2) throw new Error(f + ': cannot undo ' + y.slice(0, 80)); s = s.replace(y, () => x); }); }
if (/INTEL_DRAW|MKGONE/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
if (!UNDO) {
  L.forEach(([x, y]) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 90)); s = s.replace(x, () => y); });
  let js = fs.readFileSync(path.join(__dirname, 'intel.js'), 'utf8'); if (js.split('m => m.sys === a.sys').length < 2) throw new Error('intel.js has changed');
  js = js.split('m => m.sys === a.sys').join('m => ATLAS.sn(m.sys) === a.sys').replace("' \\u00b7 ' + m.sys + ' \\u203a '", () => "' \\u00b7 ' + ATLAS.sn(m.sys) + ' \\u203a '"); // a marker saved under an old system name still shows
  const k = s.lastIndexOf(END); if (k < 0) throw new Error(f + ': no end'); s = s.slice(0, k) + A + '<script>\n' + js + '</script>\n' + B + s.slice(k);
}
fs.writeFileSync(f, s); console.log(f, 'intel', UNDO ? (has ? 'taken out' : 'was not there') : 'in', s.length - n0);

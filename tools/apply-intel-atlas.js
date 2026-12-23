// Hooks the Star Atlas up to intel.js (intel markers on planets) and puts intel.js into the page.
// Usage: node apply-intel-atlas.js page.html [--inline]   (--inline adds intel.js into the page itself)
// Safe to run more than once.
const fs = require('fs'), path = require('path');
const f = process.argv[2], INLINE = process.argv.includes('--inline'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const one = (x, y) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 70)); s = s.replace(x, () => y); };
if (!s.includes('/* ===== intel atlas hooks ===== */')) {
  one("$('#at-dyn').innerHTML=o+front", "if(typeof INTEL_DRAW==='function')o+=INTEL_DRAW({sys:V.sys,pl:V.pl,proj,P,gone:MKGONE});$('#at-dyn').innerHTML=o+front");
  one("else{const u=unp(e);if(!u)return;", "else{const u=unp(e);if(!u)return;if(typeof INTEL_CLICK==='function'&&INTEL_CLICK({sys:V.sys,pl:V.pl,u,proj,add:V.add}))return;");
  one("\n $('#at-sd').innerHTML=o", "\n if(V.l==='pl'&&typeof INTEL_SIDE==='function')o+=INTEL_SIDE({sys:V.sys,pl:V.pl});\n $('#at-sd').innerHTML=o");
  one("const own=s=>", `/* ===== intel atlas hooks ===== */
// A marker counts as destroyed (or, for an explosion, set off) when the date on show is on or after its date:
// an earlier era than the marker's date shows it intact, a later one shows it destroyed, and in the same
// era the campaign date decides.
const MKK=t=>{const x=PD(t);return x?x.y*10000+x.m*100+(x.d||1):null};
const MKGONE=dd=>{const k=MKK(dd);if(k==null)return false;const c=MKK(campDate()),y=Math.floor(k/10000);
 if(typeof V49==='function'&&V49()){if(y<3049)return true;if(y>3049)return false;return c!=null&&c>=k}
 const p=phaseFor(dd);if(p==null)return c!=null&&c>=k;if(p<V.ph)return true;if(p>V.ph)return false;return c!=null&&c>=k};
/* ===== end of intel atlas hooks ===== */
const own=s=>`);
  one("focus:FOCUS,phaseLabel", "focus:FOCUS,intelSide(){if(RUN&&document.querySelector('#at-sd'))side()},intelMode(on){if(M)M.classList.toggle('add',!!on||V.add)},intelGo(m){if(!sysBy(m.sys))return;V.assign=null;V.mid=null;V.sys=m.sys;V.pl=m.pl;V.l='pl';V.rot=-(m.lon||0);V.pz=1;S.tab='atlas';save();render()},phaseLabel");
  one("</style>\n</head>", "#app .ibody,#atlas-root .ibody{white-space:pre-wrap;line-height:1.5;margin-top:8px}.imrow{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.imrow small{color:var(--dim)}.imdot{display:inline-block;width:10px;height:10px;border-radius:50%;flex:none;vertical-align:middle}#atlas-root .imed{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:6px}#atlas-root .imed .f{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--dim)}\n</style>\n</head>");
}
if (INLINE) {
  const js = fs.readFileSync(path.join(__dirname, 'intel.js'), 'utf8');
  const A = '<!-- ===== intel ===== -->', B = '<!-- ===== end of intel ===== -->';
  const block = A + '\n<script>\n' + js + '</script>\n' + B;
  const i = s.indexOf(A);
  if (i >= 0) s = s.slice(0, i) + block + s.slice(s.indexOf(B, i) + B.length);
  else { const j = s.lastIndexOf('</body>'); if (j < 0) throw new Error('no </body>'); s = s.slice(0, j) + block + '\n' + s.slice(j); }
}
fs.writeFileSync(f, s); console.log(f, s.length - n0);

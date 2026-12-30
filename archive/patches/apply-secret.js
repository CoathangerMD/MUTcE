// Systems nobody outside ComStar should find in 3050, or that are long lost. On a table build they are not in
// the page at all: strip-secret.js takes their data out, and the server (secret-engine.js) sends it to the GM,
// and to players only once the GM reveals a system with the tick box on its card (company.atlasShow).
// Single-user pages have no players, so they keep the data and only get the label helper. Safe to run again.
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const NET = /(?:let|const|var) TOKEN\b|,TOKEN=/.test(s);
const one = (x, y) => { if (s.includes(y)) return; const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 80)); s = s.replace(x, () => y); };
const A = '/* secret systems */', B = '/* end of secret systems */';
const block = `${A}
var SYSA,SECRET=[],SECK='',CBV=0;
function SECPL(){return typeof TOKEN!=='undefined'&&typeof isPlayer==='function'&&isPlayer()}
function SECON(n){return !!(S.company&&Array.isArray(S.company.atlasShow)&&S.company.atlasShow.includes(n))}
function HID(s){return SECRET.includes(s.n)&&SECPL()&&!SECON(s.n)}
function SECG(){if(V.sys&&V.l!=='sec'&&!sysBy(V.sys)){V.l='sec';V.sys=V.pl=V.sel=V.mid=null}else if(V.sel&&V.l==='sec'&&!sysBy(V.sel))V.sel=null}
function SECUI(){const n=V.l==='sec'?V.sel:V.sys;if(typeof TOKEN==='undefined'||SECPL()||!SECRET.includes(n))return'';
 return'<label class="ck bock secck"><input type="checkbox" data-sec="'+E(n)+'" '+(SECON(n)?'checked':'')+'> Players can see '+E(n)+(SECON(n)?'':' (hidden: secret or lost in 3050)')+'</label>'}
// The server's list of the systems this seat may see: add the new ones to the chart, take the others off it.
function SECSYNC(L){L=(Array.isArray(L)?L:[]).filter(x=>x&&x.s&&x.s.n&&Array.isArray(x.s.o)&&Array.isArray(x.p));const want=new Set(L.map(x=>x.s.n));let ch=0;
 SECRET.slice().forEach(n=>{if(want.has(n))return;const i=SYS.findIndex(s=>s.n===n);if(i>=0){const s=SYS[i];SYS.splice(i,1);SYS.forEach((q,j)=>{q.i=j;if(q.nb.includes(s))q.nb=q.nb.filter(b=>b!==s)})}delete PL[n];SECRET.splice(SECRET.indexOf(n),1);ch=1});
 L.forEach(x=>{if(SYS.some(s=>s.n===x.s.n))return;const s=Object.assign({},x.s);s.sx=s.x-BJ.x;s.sy=-(s.y-BJ.y);s.d=Math.hypot(s.sx,s.sy);
  s.nb=SYS.filter(q=>Math.hypot(q.sx-s.sx,q.sy-s.sy)<=30);s.nb.forEach(q=>q.nb.push(s));if(!s.nb.length){let b=null,d=1e9;SYS.forEach(q=>{const e=Math.hypot(q.sx-s.sx,q.sy-s.sy);if(e<d){d=e;b=q}});s.far={s:b,d}}
  s.i=SYS.length;SYS.push(s);PL[s.n]=x.p;SECRET.push(s.n);ch=1});
 if(ch){CBV++;SECK='';const was=V.l;SECG();if(S.tab==='atlas'&&ROOT){if(V.l!==was){draw();side();chrome()}else redrawAll()}}}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.matches||!t.matches('#atlas-root [data-sec]')||SECPL())return;const c=typeof co==='function'?co():(S.company=S.company||{}),n=t.dataset.sec,l=(Array.isArray(c.atlasShow)?c.atlasShow:[]).filter(x=>x!==n);if(t.checked)l.push(n);c.atlasShow=l;save();side()});
${B}`;
if (s.includes(A)) { const i = s.indexOf(A), j = s.indexOf(B); s = s.slice(0, i) + block + s.slice(j + B.length); }
else one("sysBy=n=>SYS.find(s=>s.n===n),plOf=n=>PL[n]||[];", "sysBy=n=>{const s=SYS.find(s=>s.n===n)||(SYSA&&SYSA[n]&&SYS.find(s=>s.n===SYSA[n]));return s&&HID(s)?undefined:s},plOf=n=>PL[n]||[];\n" + block);
if (NET) {
  one("VIS=SYS.filter(inV)", "VIS=SYS.filter(s=>inV(s)&&!HID(s))");
  one("SYS.forEach(s=>{if(s.far&&(inV(s)||inV(s.far.s))){", "SYS.forEach(s=>{if(s.far&&(inV(s)||inV(s.far.s))&&!HID(s)&&!HID(s.far.s)){");
  one("a.nb.forEach(b=>{if(b.i>a.i||!inV(b))", "a.nb.forEach(b=>{if((b.i>a.i||!inV(b))&&!HID(b))");
  one("SYS.forEach(s=>{const n=qn(s.n);", "SYS.forEach(s=>{if(HID(s))return;const n=qn(s.n);");
  one("SYS.forEach(s=>{const q=own(s);cnt[q]", "SYS.forEach(s=>{if(HID(s))return;const q=own(s);cnt[q]");
  one("SYS.forEach(s=>{const f=nm(s.n);add(sy,f,", "SYS.forEach(s=>{if(HID(s))return;const f=nm(s.n);add(sy,f,");
  s = s.replace("JSON.stringify((S.company&&S.company.atlasShow)||'');if(k!==SECK)", "JSON.stringify((S.company&&S.company.atlasShow)||'')+CBV;if(k!==SECK)");
  one("if(!t)return null;if(CACHE.has(t))", "if(!t)return null;{const k=(SECPL()?'p':'g')+JSON.stringify((S.company&&S.company.atlasShow)||'')+CBV;if(k!==SECK){SECK=k;IX=null;CACHE.clear()}}if(CACHE.has(t))");
  if (!s.includes('SECG();')) { const a = s.includes('function draw(){boPin();') ? 'function draw(){boPin();' : 'function draw(){'; one(a, a + 'SECG();');
    const b = s.includes("function side(){boPin();let o=''") ? "function side(){boPin();let o=''" : "function side(){let o=''"; one(b, b.replace("let o=''", "SECG();let o=SECUI()")); }
  one("function calc(ph){if(cache[ph])", "function calc(ph){if(calc.v!==CBV){calc.v=CBV;T=null;for(const k in cache)delete cache[k]}if(cache[ph])");
  one("mpl:MPL,focus:FOCUS,", "secsync:SECSYNC,mpl:MPL,focus:FOCUS,");
  one("function adopt(d){\n  ME=d.you;REV=d.rev;reconcile(d.state);normalize();", "function adopt(d){\n  ME=d.you;REV=d.rev;reconcile(d.state);normalize();if(typeof ATLAS!=='undefined'&&ATLAS.secsync)ATLAS.secsync(d.secret);");
  one("  es.addEventListener('patch',e=>onPatch(JSON.parse(e.data)));", "  es.addEventListener('patch',e=>onPatch(JSON.parse(e.data)));\n  es.addEventListener('secret',e=>{const d=JSON.parse(e.data);if(ATLAS.secsync)ATLAS.secsync(d.systems);if(d.sync)fullSync().catch(()=>{})});");
}
fs.writeFileSync(f, s); console.log(f, 'secret', NET ? 'table' : 'single-user', s.length - n0);

// Mission locations that open the star atlas.
// Adds ATLAS.find(text) and ATLAS.goto(system, planet, date) to the atlas, and makes a mission's
// location clickable: a pinned site opens its pin, and a typed location such as "Goat Path III"
// or "Thorn, Goat Path" opens that system or planet.
// Usage: node tools/apply-atlas-links.js index.html lan/index.html
// Safe to run again: it replaces its own earlier changes.
const fs = require('fs');

const A0 = '/* ===== mission location links ===== */', A1 = '/* ===== end of mission location links ===== */';
const U0 = '// ===== mission location links (sheet) =====', U1 = '// ===== end of mission location links (sheet) =====';

// Inside the atlas: find a place by name, and open the atlas on it.
const ATLAS_CODE = String.raw`
const LOC=(()=>{let IX=null,MAXN=1;const CACHE=new Map();
 const nm=t=>String(t==null?'':t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’‘\x60]/g,"'").replace(/[^a-z0-9']+/g,' ').trim();
 const strip=t=>String(t||'').replace(/\s*\([^)]*\)\s*$/,'');
 const add=(m,k,v)=>{if(!k)return;MAXN=Math.max(MAXN,k.split(' ').length);(m.get(k)||m.set(k,[]).get(k)).push(v)};
 const build=()=>{const sy=new Map(),pl=new Map(),pc=new Map();
  SYS.forEach(s=>{const f=nm(s.n);add(sy,f,{s,full:1});const b=nm(strip(s.n));if(b&&b!==f)add(sy,b,{s,full:0})});
  Object.keys(PL).forEach(k=>{if(!sysBy(k))return;(PL[k]||[]).forEach(p=>{if(!p||p.belt||!p.n)return;add(pl,nm(p.n),{sys:k,pl:p.n});
   [p.cap,...(p.lm||[]),...(p.loc||[]).map(x=>x&&x[0])].forEach(c=>{if(!c)return;const f=nm(c);add(pc,f,{sys:k,pl:p.n});const b=nm(strip(c));if(b&&b!==f)add(pc,b,{sys:k,pl:p.n})})})});
  return{sy,pl,pc}};
 // Where the campaign is: the middle of the pinned missions, else the middle of the chart.
 const ref=()=>{let x=0,y=0,n=0;(S.missions||[]).forEach(m=>{const s=m&&m.sys&&sysBy(m.sys);if(s&&s.sx!=null){x+=s.sx;y+=s.sy;n++}});return n?{x:x/n,y:y/n}:{x:0,y:0}};
 const dist=(s,r)=>s&&s.sx!=null?Math.hypot(s.sx-r.x,s.sy-r.y):1e9;
 const live=p=>p&&(p.cap||/habitable/i.test(p.mark||'')||(p.w>0&&/breathable/i.test(p.at||'')&&!/unbreathable|not breathable/i.test(p.at||'')));
 const mainWorld=sys=>{const a=(PL[sys]||[]).filter(live);return a.length===1?a[0].n:null};
 const find=text=>{const t=String(text==null?'':text).trim();if(!t)return null;if(CACHE.has(t))return CACHE.get(t);
  if(!IX)IX=build();
  const raw=t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘\x60]/g,"'").split(/[^A-Za-z0-9']+/).filter(Boolean),low=raw.map(w=>w.toLowerCase());
  const hits={pl:[],sy:[],pc:[]},caps=/[A-Z]/.test(t);
  for(let i=0;i<low.length;i++)for(let n=Math.min(MAXN,low.length-i);n>=1;n--){
   // A one-word name in lower case only counts in an all-lower-case entry, and only if it is 5 letters or more, so "home" or "dawn" in a sentence is not a world.
   if(n===1&&/^[a-z]/.test(raw[i])&&(caps||raw[i].length<5))continue;
   if(n===1&&/^(?:[ivx]+|\d+)$/i.test(raw[i]))continue;
   const k=low.slice(i,i+n).join(' ');for(const w of ['pl','sy','pc']){const c=IX[w].get(k);if(c)hits[w].push({i,n,c})}}
  const r=ref(),near=(a,f)=>a.slice().sort((x,y)=>dist(sysBy(f(x)),r)-dist(sysBy(f(y)),r))[0];
  const named=new Set(hits.sy.flatMap(h=>h.c.map(c=>c.s.n)));
  let out=null;
  if(hits.pl.length){const h=hits.pl.slice().sort((a,b)=>b.n-a.n||a.i-b.i)[0];const inSys=h.c.filter(c=>named.has(c.sys));const c=inSys.length?inSys[0]:near(h.c,c=>c.sys);out={sys:c.sys,pl:c.pl}}
  if(!out){const pc=hits.pc.flatMap(h=>h.c).filter(c=>named.has(c.sys));if(pc.length)out={sys:pc[0].sys,pl:pc[0].pl}}
  if(!out&&hits.sy.length){
   const strong=h=>h.n>1||h.c.some(c=>c.full&&/\(/.test(c.s.n))||low[h.i].length>=6;
   const h=hits.sy.slice().sort((a,b)=>(strong(b)-strong(a))||b.n-a.n||a.i-b.i)[0];
   const full=h.c.filter(c=>c.full),c=near(full.length?full:h.c,c=>c.s.n);out={sys:c.s.n,pl:mainWorld(c.s.n)}}
  if(!out&&hits.pc.length){const h=hits.pc.slice().sort((a,b)=>b.n-a.n||a.i-b.i)[0];const c=near(h.c,c=>c.sys);out={sys:c.sys,pl:c.pl}}
  if(CACHE.size>300)CACHE.clear();CACHE.set(t,out);return out};
 return find})();
`;

function patch(src) {
  let s = src;
  // 1. Atlas: find and goto
  const ai = s.indexOf(A0);
  if (ai >= 0) { const aj = s.indexOf(A1, ai); if (aj < 0) throw new Error('atlas link block has no end marker'); s = s.slice(0, ai) + s.slice(aj + A1.length).replace(/^\n/, ''); }
  const fi = s.indexOf('const FOCUS=id=>{');
  if (fi < 0) throw new Error('no FOCUS in the atlas');
  const fe = s.indexOf('render()};', fi);
  if (fe < 0) throw new Error('FOCUS end not found');
  const F = s.slice(fi, fe + 'render()};'.length);
  const head = 'const FOCUS=id=>{const m=(S.missions||[]).find(x=>x.id===id);if(!m||!m.sys)return;';
  const mid = "V.mid=id;V.sys=m.sys;V.pl=m.pl;V.l='pl';";
  if (!F.startsWith(head) || !F.includes(mid)) throw new Error('FOCUS is not the expected shape');
  let G = F.replace(head, 'const GOTO=(sys,pl,date,keep)=>{const q0=sysBy(sys);if(!q0)return;const m={sys,pl:(pl&&(PL[sys]||[]).some(p=>p.n===pl))?pl:null,date,lon:0};if(!keep)V.assign=null;')
    .replace(mid, "V.mid=null;V.sys=m.sys;V.pl=m.pl;V.sel=m.pl;V.l=m.pl?'pl':'sys';if(q0.sx!=null&&typeof vb!=='undefined'){const w=60;vb.w=w;vb.h=w*.75;vb.x=q0.sx-w/2;vb.y=q0.sy-vb.h/2}");
  const block = A0 + '\n' + ATLAS_CODE.trim() + '\n' + G + '\n' + A1 + '\n';
  const ri = s.indexOf('return{mount(host){', fi);
  if (ri < 0) throw new Error('no atlas return');
  s = s.slice(0, ri) + block + s.slice(ri);
  if (!s.includes('focus:FOCUS,phaseLabel,find:LOC,goto:GOTO')) {
    if (!s.includes('focus:FOCUS,phaseLabel')) throw new Error('atlas exports not found');
    s = s.replace('focus:FOCUS,phaseLabel', 'focus:FOCUS,phaseLabel,find:LOC,goto:GOTO');
  }

  // Opening the atlas for the first time switched the map back to the campaign date, so a mission
  // opened from Operations showed the wrong era. Keep the mission's date when it was asked for.
  if (!s.includes('V.held')) {
    if (!s.includes('V.follow=true}applyFollow();')) throw new Error('atlas mount not the expected shape');
    s = s.split('if(p!=null){V.ph=p;V.follow=false}').join('if(p!=null){V.ph=p;V.follow=false;V.held=true}');
    s = s.replace('V.follow=true}applyFollow();', 'if(!V.held)V.follow=true}applyFollow();');
  }

  // 2. Mission sheet: the pinned site name is a link, and a typed location that the atlas knows is a link too.
  const ui = s.indexOf(U0);
  if (ui >= 0) { const uj = s.indexOf(U1, ui); if (uj < 0) throw new Error('sheet block has no end marker'); s = s.slice(0, ui) + s.slice(uj + U1.length + 1); }
  const helper = U0 + `
function atlasRow(m){
  const op=isOp(m),hasPin=typeof ATLAS.assign==='function',ph=ATLAS.phaseLabel(m.date);
  const link=(text,title,go)=>h('button',{type:'button',class:'atlink',title,textContent:'⌖ '+text,on:{click:go}});
  if(m.sys)return h('div',{class:'row atrow'},h('span',{class:'hint'},'Atlas site: ',link(m.sys+' › '+m.pl+(m.land?' · '+m.land:''),'Open this site on the star atlas',()=>ATLAS.focus(m.id)),ph?' · map phase for this date: '+ph:''),
    h('button',{type:'button',class:'csbtn atshow',textContent:'Show on star atlas',on:{click:()=>ATLAS.focus(m.id)}}),
    isPlayer()||!hasPin?'':h('button',{type:'button',class:'csbtn',textContent:'Move pin',on:{click:()=>{ATLAS.assign(m.id);S.tab='atlas';save();render()}}}));
  const f=ATLAS.find?ATLAS.find(m.location):null;
  if(f)return h('div',{class:'row atrow'},h('span',{class:'hint'},(op?'Theatre':'Location')+' on the star atlas: ',link(f.sys+(f.pl?' › '+f.pl:''),'Open '+(f.pl||f.sys)+' on the star atlas',()=>ATLAS.goto(f.sys,f.pl,m.date)),op||isPlayer()||!hasPin?'':' · no site pin yet'),
    op||isPlayer()||!hasPin?'':h('button',{type:'button',class:'csbtn',textContent:f.pl?'Pin a site here':'Place on star atlas',on:{click:()=>{ATLAS.assign(m.id);ATLAS.goto(f.sys,f.pl,m.date,true)}}}));
  if(!op&&!isPlayer()&&hasPin)return h('div',{class:'row'},h('span',{class:'hint',textContent:'Not on the star atlas yet.'}),h('button',{type:'button',class:'csbtn',textContent:'Place on star atlas',on:{click:()=>{ATLAS.assign(m.id);S.tab='atlas';save();render()}}}));
  return '';
}
` + U1 + '\n';
  const msi = s.indexOf('function missionSheet');
  if (msi < 0) throw new Error('no missionSheet');
  s = s.slice(0, msi) + helper + s.slice(msi);
  // Replace whatever the sheet had for the atlas row with the helper.
  const r0 = s.indexOf("    m.sys?h('div',{class:'row'},h('span',{class:'hint',textContent:'Atlas site: '");
  const already = s.indexOf('    atlasRow(m),');
  if (r0 >= 0) {
    const r1 = s.indexOf("    field(op?'Strategic situation'", r0);
    if (r1 < 0) throw new Error('end of the atlas row not found');
    s = s.slice(0, r0) + '    atlasRow(m),\n' + s.slice(r1);
  } else if (already < 0) throw new Error('atlas row in the mission sheet not found');

  // On the LAN table a player's Operations sheet is read-only, which also switched off the atlas buttons.
  // Looking at the atlas changes nothing, so keep those working.
  if (s.includes("lockEl(app,el=>el.matches('.mrow,.mfilter'))")) s = s.replace("lockEl(app,el=>el.matches('.mrow,.mfilter'))", "lockEl(app,el=>el.matches('.mrow,.mfilter,.atlink,.atshow'))");

  // 3. Style for the link.
  const css = '.atlink{background:none;border:0;padding:6px 2px;min-height:32px;font:inherit;font-weight:700;color:var(--acc);text-decoration:underline;text-underline-offset:3px;cursor:pointer;text-align:left;overflow-wrap:anywhere}.atlink:hover,.atlink:focus-visible{color:inherit}.atrow .hint{flex:1 1 260px}';
  if (!s.includes('.atlink{')) { const k = s.indexOf('</style>'); s = s.slice(0, k) + css + '\n' + s.slice(k); }
  return s;
}

module.exports = { patch };
if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) { console.log('Usage: node tools/apply-atlas-links.js page.html [more pages]'); process.exit(1); }
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8'), t = patch(s);
    if (t === s) { console.log(f + ' is already up to date.'); continue; }
    fs.writeFileSync(f, t); console.log('Updated ' + f);
  }
}

// Makes a page survive damaged saves, full browser storage, a second open tab, very long words and missions on systems it does not have.
// node tools/apply-tough.js <page.html> [--undo]
// To change a replacement below, first run the unchanged tool with --undo on every page: undo looks for the exact text it put in.
// Run it after apply-oldnames.js, and take it out (--undo) before the other tools, which look for the original text.
const fs = require('fs');
const f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const SOLO = `
// Shown while nothing can be saved. Before this, a full browser storage lost work without a word.
function saveWarn(on){let b=document.getElementById('savebad');if(!on){if(b)b.remove();return}if(b||!document.body)return;
  b=document.createElement('div');b.id='savebad';b.setAttribute('role','alert');b.textContent='NOT SAVED: this browser has no storage space left, or does not allow this page to save. Use "Archive records" now to keep your work, then remove some pilot pictures.';
  b.style.cssText='position:sticky;top:0;z-index:9998;background:#5a1010;color:#fff;border:1px solid #ff6b6b;border-radius:8px;padding:10px 12px;margin:0 0 10px;font-weight:600';document.body.prepend(b)}
// Another tab of this page has saved: take its records, or the next save here would wipe them out.
function adoptSave(){let t=null,r=null;try{t=localStorage.getItem('mercTracker');if(t===null||t===SAVED)return;r=JSON.parse(t)}catch(e){return}
  if(!r||!Array.isArray(r.pilots))return;SAVED=t;const own={};['tab','sel','msel','payee','tool','mfilter'].forEach(k=>{if(k in S)own[k]=S[k]});
  S=Object.assign({pilots:[],kills:[],missions:[]},r,own);fixMissions();fixPilots();if(S.sel&&!S.pilots.some(p=>p.id===S.sel))S.sel=S.pilots.length?S.pilots[0].id:null;render()}
addEventListener('storage',e=>{if(e.key==='mercTracker')adoptSave()});addEventListener('pageshow',adoptSave);addEventListener('focus',adoptSave);document.addEventListener('visibilitychange',()=>{if(!document.hidden)adoptSave()});
`;
const SHAPES = `
// Records from an older page or a damaged file: every field goes back to the shape the page expects.
function fixShapes(S){
  const O=v=>!!v&&typeof v==='object'&&!Array.isArray(v),L=v=>Array.isArray(v)?v:[],T=v=>typeof v==='string'?v:typeof v==='number'||typeof v==='boolean'?String(v):'',N=v=>{const x=Number(v);return isFinite(x)?x:0};
  const str=(o,K)=>K.forEach(k=>{if(k in o&&typeof o[k]!=='string')o[k]=T(o[k])}),num=(o,K)=>K.forEach(k=>{if(k in o&&o[k]!==''&&!(typeof o[k]==='number'&&isFinite(o[k])))o[k]=N(o[k])}),
    id=o=>{if(typeof o.id!=='string'||!o.id)o.id=T(o.id)||'x'+Math.random().toString(36).slice(2,9);return o};
  S.pilots=L(S.pilots).filter(O).map(id);S.pilots.forEach(p=>{
    if(typeof p.name!=='string')p.name=T(p.name);str(p,['unit','bio','past','pic','miaNote','miaDate','miaMission','kiaDate','kiaNote','kiaMission']);num(p,['wallet','kills','career','killCash','missions','gunnery','piloting']);
    if(!O(p.mech))p.mech={name:'',url:''};str(p.mech,['name','url']);
    p.quirks=L(p.quirks).filter(O);p.quirks.forEach(q=>str(q,['name','desc']));
    p.injuries=L(p.injuries).map(i=>O(i)?i:{on:false,note:''});p.injuries.forEach(i=>str(i,['note']));
    p.log=L(p.log).filter(O);p.log.forEach(l=>{['t','note'].forEach(k=>{if(typeof l[k]!=='string')l[k]=T(l[k])});if(!(typeof l.amt==='number'&&isFinite(l.amt)))l.amt=N(l.amt);l.kills=L(l.kills).filter(O)});p.killLog=L(p.killLog).filter(O);p.killLog.forEach(k=>{str(k,['name','mname','op']);if(!k.name)k.name='Unknown';num(k,['value'])})});
  S.kills=L(S.kills).filter(O).map(id);S.kills.forEach(k=>{str(k,['name']);num(k,['value'])});
  S.missions=L(S.missions).filter(O).map(id);S.missions.forEach(m=>{
    str(m,['title','employer','location','type','date','threat','briefing','debrief','losses','status','kind','opId','sys','pl','land']);num(m,['payout','salvage','destroyed','seq']);
    m.objectives=L(m.objectives).filter(O);m.objectives.forEach(o=>str(o,['text']));m.pilots=L(m.pilots).filter(x=>typeof x==='string');m.creditedTo=L(m.creditedTo).filter(x=>typeof x==='string');
    ['lat','lon'].forEach(k=>{if(k in m&&!(typeof m[k]==='number'&&Math.abs(m[k])<=10))m[k]=0});if(!m.sys)['sys','pl','lat','lon'].forEach(k=>delete m[k]);
    if('audio' in m){if(!O(m.audio))delete m.audio;else['b','d'].forEach(k=>{const a=m.audio[k];if(k in m.audio&&!O(a))delete m.audio[k];else if(a){str(a,['id','n','t','w']);num(a,['d','s'])}})}});
  if('company' in S&&!O(S.company))S.company={};{const c=S.company||{};num(c,['wallet']);['log','assets','inventory','history'].forEach(k=>{if(!(k in c))return;c[k]=L(c[k]).filter(O);c[k].forEach(a=>{str(a,['name','type','notes','employer','dates']);num(a,['qty','cost']);if(k==='log'){['t','note'].forEach(q=>{if(typeof a[q]!=='string')a[q]=T(a[q])});if(!(typeof a.amt==='number'&&isFinite(a.amt)))a.amt=N(a.amt)}})})}
  if('gmPilots' in S){S.gmPilots=L(S.gmPilots).filter(O).map(id);S.gmPilots.forEach(p=>str(p,['name']))}
  [S,S.company].filter(O).forEach(c=>{str(c,['mission','operation','campDate','name']);if('poi' in c){if(Array.isArray(c.poi))c.poi=c.poi.filter(p=>O(p)&&typeof p.s==='string'&&p.s);else delete c.poi}});
  if('intel' in S){if(!O(S.intel))S.intel={};const I=S.intel;I.reports=L(I.reports).filter(O).map(id);I.reports.forEach(r=>str(r,['title','date','src','loc','body']));
    I.markers=L(I.markers).filter(m=>O(m)&&typeof m.sys==='string'&&typeof m.pl==='string'&&Number.isFinite(m.lat)&&Number.isFinite(m.lon)).map(id);I.markers.forEach(m=>{str(m,['name','note','kind','dd']);num(m,['radius'])})}
  if('sidejobs' in S&&!O(S.sidejobs))delete S.sidejobs;
  ['sel','payee','msel'].forEach(k=>{if(k in S&&S[k]!==null&&typeof S[k]!=='string')S[k]=null});if(typeof S.tab!=='string')S.tab='pilots';
  return S}
`;
const PEND = `
// Changes that have not reached the server survive a reload or a closed tab. Each is kept with the value it replaced, and is
// only sent later if that value is still there, so old text never overwrites something newer. Deletions are not kept.
const PENDK='mercPending';let PEND=false;
const pWas=o=>o.t==='pset'?(BASE.p[o.id]||{})[o.f]:o.t==='mset'?(BASE.m[o.id]||{})[o.f]:o.t==='cset'?BASE.c[o.f]:o.t==='kills'?BASE.k:undefined;
const pOk=o=>o.t==='pset'?!!BASE.p[o.id]:o.t==='mset'?!!BASE.m[o.id]:o.t==='padd'?!!o.p&&!BASE.p[o.p.id]:o.t==='madd'?!!o.m&&!BASE.m[o.m.id]:o.t==='cset'||o.t==='kills';
function stash(){try{if(!BASE||!TOKEN)return;const L=diff().filter(o=>o.t!=='pdel'&&o.t!=='mdel'&&(!isPlayer()||(o.t==='pset'&&o.id===ME.pilotId&&PFIELDS.includes(o.f))));
  if(L.length){localStorage.setItem(PENDK,JSON.stringify({k:TOKEN.slice(-6),t:Date.now(),l:L.map(o=>({o,w:pWas(o)}))}));PEND=true}else if(PEND)unpend()}catch(e){}}
function unpend(){PEND=false;try{localStorage.removeItem(PENDK)}catch(e){}}
function unstash(){let d=null;try{d=JSON.parse(localStorage.getItem(PENDK)||'null')}catch(e){}if(!d)return;unpend();
  if(d.k!==TOKEN.slice(-6)||!Array.isArray(d.l)||!(Date.now()-d.t<6048e5))return;
  const L=d.l.filter(x=>x&&x.o&&pOk(x.o)&&pWas(x.o)===x.w).map(x=>x.o);if(!L.length)return;replay(L);normalize();sched();setTimeout(()=>msg('Restored what you typed while the link was down'),600)}
addEventListener('pagehide',stash);document.addEventListener('visibilitychange',()=>{if(document.hidden)stash()});`;
const SAVE0 = "const save=()=>{try{localStorage.setItem('mercTracker',JSON.stringify(S))}catch(e){}};";
const LOG0 = '<summary>Version log</summary><dl><dt>2026.12.22</dt>', NEWS = [
  'Empty planets, belts and moons now come from the MegaMek data, and every value in the Star Atlas is checked against Sarna or MegaMek.',
  'Nebulae and dust clouds are drawn on the sector map, and the Erit Cluster is four systems. The system map zooms with the wheel, a pinch or the + and \u2212 buttons.',
  s.includes('let flushT=null') ? 'What you type while the link is down is kept if you reload or close the page, and sent when the link is back. The GM is warned when the table cannot save.'
    : 'A second open tab no longer overwrites your work, and a red bar warns you when the browser cannot save.',
  'Shipyards, drydocks, factories, habitats and other named stations have their own pictures when you open them.',
  'Missions and markers saved under an old system name show up again, and a damaged save no longer stops the page.',
  ...(s.includes('function audioSlot(') ? ['Every mission can hold a recording for its briefing and one for its debrief, with a live scope and a waveform. ' + (s.includes('let flushT=null') ? 'The GM loads the files; players can play them at any time.' : 'Archive records puts them in the archive file.')] : []),
  'Click a system on the sector map and rings of distance appear around it, with the 30 light-year jump marked.',
  ...(s.includes('/* ===== era bar') ? ['The date of the atlas is easier to set: pick an era, then a year, then a month where there are several maps.'] : []),
  ...(s.includes('/* ===== invasion month by month') ? ['The Clan Invasion now has a map for almost every month from late 3049 to 3052: pick the era, the year, then the month. Each world\u2019s card says which Clan took it and when.'] : [])];
const NET = s.includes('let flushT=null'), NEW2 = [
  'The page and the Star Atlas use far less power. The atlas used to get slower the longer it stayed open; it no longer does.',
  'Star Atlas: more than 300 names of small worlds, moons and places put right (endings that had been cut off, words run together).',
  'Star Atlas: the planets and moons of Sol are painted like every other world now, laid out by real maps. Asteroids and tiny moons are lumps instead of balls, and every system shows its worlds as small globes.',
  'Star Atlas: every article and every world description was read next to its card. More than 1,000 worlds have a note on what it is like to be there, about 450 capitals show their continent, hundreds of wrong climates, populations and air readings are put right, and 18 stations are new.',
  'Star Atlas: more than 200 moons of other systems are captured asteroids now, with shapes of their own and hardly any gravity. Around 20 more moons and a dozen planets had the wrong size or temperature.',
  'The names of dead pilots are a lighter red and easier to read.',
  ...(s.includes('function audioSlot(') ? ['A long recording no longer fills up the memory of a phone, and you can pick the debrief while the briefing is still loading.' + (NET ? ' If the link breaks, a recording goes on where it stopped.' : '')] : []),
  ...(NET ? ['Two people can change the same pilot, mission or list at the same moment, and both changes stay.',
    'A change by somebody else no longer throws you out of a text box, empties a half-filled form or closes a menu.',
    'A phone that was asleep or changed networks catches up by itself in a second or two, and half a page fetches itself again.',
    'Chat: the box empties after sending, and no letters go missing while messages come in.',
    'If the table stops without warning, what you wrote last is sent again when it is back.',
    'Many open tabs of the table no longer block each other.',
    'A player who comes back after an hour away gets the sign-in terminal again. Their own name takes them straight back to where they were.',
    'The sign-in terminal hums like an old screen. [S] at its foot switches the sound off on that device.'] : [])];
const LOG = '<summary>Version log</summary><dl><dt>2026.12.25</dt><dd><ul><li>Star atlas: all the world notes were read again next to their sources. Thirteen cards were corrected or reworded.</li></ul></dd><dt>2026.12.24</dt><dd><ul>' + NEW2.map(x => '<li>' + x + '</li>').join('') + '</ul></dd><dt>2026.12.23</dt><dd><ul>' + NEWS.map(x => '<li>' + x + '</li>').join('') + '</ul></dd><dt>2026.12.22</dt>';
// [original, replacement, fewest, most]
const L = [
  [SAVE0, "let SAVED=null;try{SAVED=localStorage.getItem('mercTracker')}catch(e){}\nconst save=()=>{try{const t=JSON.stringify(S);localStorage.setItem('mercTracker',t);SAVED=t;saveWarn(false)}catch(e){saveWarn(true)}};" + SOLO + SHAPES, 0, 1],
  ["let flushT=null,flushing=false,again=false;", "let flushT=null,flushing=false,again=false;" + PEND, 0, 1],
  ["all.forEach(baseApply);setLink('live');if(r.resync)", "all.forEach(baseApply);if(PEND)unpend();setLink('live');if(r.resync)", 0, 1],
  ["else{setLink('lost');clearTimeout(flushT);flushT=setTimeout(flush,3000)}}", "else{setLink('lost');stash();clearTimeout(flushT);flushT=setTimeout(flush,3000)}}", 0, 1],
  ["stopTerm();adopt(await api('/api/state'));", "stopTerm();adopt(await api('/api/state'));unstash();", 0, 1],
  ["es.addEventListener('secret',e=>{const d=JSON.parse(e.data);if(ATLAS.secsync)ATLAS.secsync(d.systems);if(d.sync)fullSync().catch(()=>{})});", "es.addEventListener('secret',e=>{const d=JSON.parse(e.data);if(ATLAS.secsync)ATLAS.secsync(d.systems);if(d.sync)fullSync().catch(()=>{})});\n  es.addEventListener('savebad',e=>{const on=!!JSON.parse(e.data).on;let b=document.getElementById('savebad');if(!on){if(b)b.remove();return}if(b)return;b=document.createElement('div');b.id='savebad';b.setAttribute('role','alert');b.textContent='The table cannot save the campaign right now (its disk or storage may be full). It keeps trying. Archive records now, so nothing is lost if it stops.';b.style.cssText='position:sticky;top:0;z-index:9998;background:#5a1010;color:#fff;border:1px solid #ff6b6b;border-radius:8px;padding:10px 12px;margin:0 0 10px;font-weight:600';document.body.prepend(b)});", 0, 1],
  ["function normalize(){\n  if(!Array.isArray(S.missions))S.missions=[];", SHAPES + "function normalize(){\n  if(!Array.isArray(S.missions))S.missions=[];", 0, 1],
  ["reconcile(d.state);normalize();", "reconcile(d.state);fixShapes(S);normalize();", 0, 1],
  ["// an older file without missions leaves the mission log alone\n  S.pilots.forEach(", "// an older file without missions leaves the mission log alone\n  fixShapes(S);S.pilots.forEach(", 0, 1],
  ["function fixMissions(){\n  if(!Array.isArray(S.missions))S.missions=[];", "function fixMissions(){\n  fixShapes(S);", 0, 1],
  ["function go(l,fx){if(l==='pl'&&!curP())l='sys';V.l=l;", "function go(l,fx){if(l==='pl'&&!curP())l='sys';if(l!=='sec'&&!sysBy(V.sys)){V.sys=null;V.pl=null;l='sec'}V.l=l;", 0, 1],
  ["function side(){boPin();let o='',m=curM();\n if(V.l==='sec')", "function side(){boPin();let o='',m=curM();\n if(m&&m.sys&&!(sysBy(m.sys)&&HASP(SNM(m.sys),MPL(m))))o+=`<div class=\"ev l\" style=\"margin-bottom:8px\"><b>Site not on the chart</b> ${E(m.title||'Untitled')} is pinned to ${E(SNM(m.sys))} › ${E(m.pl||'?')}, which is not in this atlas. <a href=\"#\" data-a=\"del\">Remove the pin</a></div>`;\n if(V.l==='sec')", 0, 1],
  [LOG0, LOG, 1, 1],
  ["\nbody{margin:0;background:var(--bg);color:var(--ink);", "\n@media(max-width:340px){.q .top{flex-wrap:wrap}.psr-legs{grid-template-columns:minmax(0,1fr)}.f,.f.n{min-width:0}.f.n{flex:1 1 60px}main input,main textarea,main select{min-width:0!important;max-width:100%}}\n.dgrid>*{min-width:0}.dgrid input,.dgrid select{min-width:0;max-width:100%}\n#tablebar .chip{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom;box-sizing:border-box}\nbody{overflow-wrap:anywhere;margin:0;background:var(--bg);color:var(--ink);", 1, 1],
];
L.forEach(([x, y]) => { s = s.split(y).join(x); });
if (!UNDO) { L.forEach(([x, y, a, b]) => { const p = s.split(x), n = p.length - 1; if (n < a || n > b) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 80)); s = p.join(y); });
  if (!/fixShapes\(S\);/.test(s) || (/function saveWarn/.test(s) === NET)) throw new Error(f + ': only half applied');
  if ([/function unstash/, /if\(PEND\)unpend\(\);setLink/, /'lost'\);stash\(\)/, /\);unstash\(\);/].some(r => r.test(s) !== /let flushT=null/.test(s))) throw new Error(f + ': offline changes only half applied'); }
fs.writeFileSync(f, s); console.log(f, 'tough', UNDO ? 'taken out' : 'applied', s.length - n0);

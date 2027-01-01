// MIA "missing since" + mission links for MIA and KIA pilots, casualties on the mission sheet, and a version log
// in a closed drop-down at the bottom of the page. Safe to run more than once. Usage: node apply-casualty-log.js page.html [--private]
const fs = require('fs');
const f = process.argv[2], PRIV = process.argv.includes('--private'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const one = (a, b, opt) => { if (s.includes(b) && !opt) return; const n = s.split(a).length - 1; if (!n) { if (opt) return; throw new Error(f + ': not found: ' + a.slice(0, 70)); } s = s.split(a).join(b); };
if (!s.includes('/* ===== casualties ===== */')) {
  one("function setMia(p,on){", `/* ===== casualties ===== */
const casMs=()=>(S.missions||[]).filter(m=>m&&m.kind!=='operation').slice().sort((a,b)=>(b.seq||0)-(a.seq||0));
const casRef=m=>(m.seq?'M-'+String(m.seq).padStart(3,'0')+' \\u00b7 ':'')+(m.title||'Untitled');
const casTxt=(id,low)=>{const m=id&&(S.missions||[]).find(x=>x.id===id);return m?(low?' (during '+casRef(m)+')':' \\u00b7 DURING '+(m.seq?'M-'+String(m.seq).padStart(3,'0'):String(m.title||'MISSION').toUpperCase())):''};
function casPick(p,key,dkey,label){const sel=h('select',{class:'caspick','aria-label':label});sel.append(h('option',{value:'',textContent:'Not linked to a mission'}));
  casMs().forEach(m=>sel.append(h('option',{value:m.id,textContent:casRef(m)+(m.date?' ('+m.date+')':''),selected:p[key]===m.id})));
  if(p[key]&&!casMs().some(m=>m.id===p[key]))sel.append(h('option',{value:p[key],textContent:'(mission removed)',selected:true}));
  sel.addEventListener('change',()=>{const v=sel.value;if(v)p[key]=v;else delete p[key];const m=v&&S.missions.find(x=>x.id===v);
    if(m&&!(p[dkey]||'').trim()&&/^\\d{4}-\\d{2}(-\\d{2})?$/.test(String(m.date||'').trim()))p[dkey]=String(m.date).trim();save();render()});
  const w=field(label,sel);w.style.maxWidth='420px';return w}
function casLine(m){const k=(S.pilots||[]).filter(p=>p.kia&&p.kiaMission===m.id),x=(S.pilots||[]).filter(p=>p.mia&&!p.kia&&p.miaMission===m.id);if(!k.length&&!x.length)return null;
  const nm=(p,d)=>(p.name||'Unnamed')+(d?' ('+d+')':'');
  return h('div',{class:'cas'},h('b',{textContent:'Casualties on file'}),k.length?h('div',{class:'cask',textContent:'Killed in action: '+k.map(p=>nm(p,p.kiaDate)).join(', ')}):null,x.length?h('div',{class:'casm',textContent:'Missing in action: '+x.map(p=>nm(p,p.miaDate&&'since '+p.miaDate)).join(', ')}):null)}
/* ===== end of casualties ===== */
function setMia(p,on){`);
  one("let kd=null,kn=null,md=null,mn=null;", "let kd=null,kn=null,md=null,mn=null,km=null,mm=null;");
  one("md=field('Last seen (numbers only)',di);md.style.maxWidth='260px';", "md=field('Missing since (numbers only)',di);md.style.maxWidth='260px';mm=casPick(p,'miaMission','miaDate','Went missing during mission');");
  one("'aria-label':'Date last seen'", "'aria-label':'Missing since'");
  one("kd=field('Date of death (numbers only)',di);kd.style.maxWidth='260px';", "kd=field('Date of death (numbers only)',di);kd.style.maxWidth='260px';if(!isPlayer())km=casPick(p,'kiaMission','kiaDate','Killed during mission');else if(p.kiaMission){km=h('p',{class:'hint',textContent:'Killed during '+casTxt(p.kiaMission,true).slice(9,-1)})}");
  one("(kd||kn||md||mn)?", "(kd||kn||md||mn||km||mm)?");
  one("kd,kn,md,mn))", "kd,km,kn,md,mm,mn))");
  one("'LAST SEEN '+p.miaDate:'DATE NOT RECORDED')", "'MISSING SINCE '+p.miaDate:'DATE NOT RECORDED')+casTxt(p.miaMission)");
  one("(p.kiaDate?'\\u2020 '+p.kiaDate:'DATE OF DEATH NOT RECORDED')", "(p.kiaDate?'\\u2020 '+p.kiaDate:'DATE OF DEATH NOT RECORDED')+casTxt(p.kiaMission)");
  one("delete p.mia;delete p.miaDate;delete p.miaNote}", "if(p.kia&&p.miaMission&&!p.kiaMission)p.kiaMission=p.miaMission;delete p.mia;delete p.miaDate;delete p.miaNote;delete p.miaMission}");
  one("const line='Missing in action'+(d?' '+d:'')", "const line='Missing in action'+(d?' since '+d:'')+casTxt(p.miaMission,true)");
  one("field('Own losses and damage',area('losses',", "casLine(m),field('Own losses and damage',area('losses',");
  one("el.matches('[aria-label=\"Date of death\"],textarea[placeholder^=\"Battle\"]')", "el.matches('[aria-label=\"Date of death\"],textarea[placeholder^=\"Battle\"],.caspick')", true);
  one("</style>\n</head>", ".cas{border:1px solid var(--line);border-left:3px solid #c81e2d;border-radius:6px;padding:8px 10px;margin:10px 0;font-size:13px}.cas b{display:block;font:700 11px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);margin-bottom:3px}.cask{color:#e0605a}.casm{color:#5fd0b0}\n#vlog{margin:18px 0 8px;color:var(--dim);font-size:13px}#vlog summary{cursor:pointer;font:700 11px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase}#vlog dl{margin:8px 0 0}#vlog dt{font:700 12px ui-monospace,Menlo,Consolas,monospace;color:var(--ink);margin-top:8px}#vlog dd{margin:2px 0 0 14px}#vlog ul{margin:2px 0;padding-left:18px}\n</style>\n</head>");
}
// version log: rebuilt every run so new entries can be added here
const LOG = [
  ['2026.12.22', [
    'Star Atlas checked against the text of every article: climates, continents, rings and recharge stations corrected, and the ten Lyran border worlds the Falcons hit first are shown as Federated Commonwealth in early 3050.',
    'Moons are places now: open any named moon from its planet, by its row or by tapping it in orbit, then pin mission sites and markers on it. Its planet hangs in the sky and leads back.',
    'Planets with seven moons no longer freeze the planet view, and four gas giants that were charted as solid worlds are fixed.',
    'Star and planet data checked twice against canon and corrected: worlds, orbits, moons, capitals, populations, jump point travel times, recharge times and stations.',
    'Systems with no survey on record now follow real star surveys: lone planets, single gas giants, packed rocky systems, and far fewer Terra-like worlds.',
    'Missions saved before the correction still open on the right planet.',
    'Every system checked against its article: orbital stations, star clusters, nebulae and lone stars are no longer shown as planets, and worlds that are moons are drawn beside their planet.',
    'Lost worlds restored, colonies wrongly shown as gas giants fixed, and map names and positions brought up to 3050. Older chart names still work in search.',
    'On a table, secret and lost systems stay hidden from players until the GM reveals them on the system card. They are no longer part of the page, and a mission set there shows players no place until then.',
    'Moon counts, HPG classes for 3050 and small populations corrected; placeholder continent names removed.',
    'Worlds go by the name they had in 3050, crowded worlds are liveable, and twelve more multiple-star systems are drawn, including Rigil Kentarus with its three suns.',
    'Star Atlas: the mission log folds into one line per operation; open an operation to see its missions.',
    'Multiple-star systems (Mizar, Algol, Alkaid, Cor Caroli, Sirius, Dubhe and more): every star listed on the system card and drawn in the system view.',
    'Melville drawn as an island instead of claiming a huge area of empty space.']],
  ['2026.12.21b', [
    'Planet zoom: − / + buttons, mouse wheel or two-finger pinch. Close-together sites spread apart.',
    'Missing in action: "missing since" date, and the mission they went missing on.',
    'Killed in action: the mission they died on. Each mission sheet lists its casualties.',
    'Full mission site names on the planet view (no more cut-off labels).',
    'Always uses the dark look, including on iPhones set to Light Mode.',
    'Only the GM can add or change pilot pictures.',
    'This version log.']],
  ['2026.12.21', [
    'Clan space: a red border line and shading replace the flashing occupation effects; dropped once the Clan Civil War era begins.',
    'Periphery worlds reported as unknown but held by the Clans show their true owner.',
    'Tables seat up to 8 players plus the GM; the access point shows the right seat count.',
    'Only the GM can move or remove mission sites on the atlas.']],
  ['2026.12.20', [
    'Local Postings: side jobs, the GM job board and rolls.',
    'Compact dice and hit tools.',
    'Generated surfaces for every charted world.',
    'Mission locations link to their spot in the Star Atlas.',
    'Fixes to the single-user page: same-name pilots, the posting board and "Acting as".']],
  ['Earlier', ['Personnel files, Combat Ledger, Operations, the Star Atlas, and the LAN and online tables.']]
];
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const block = '<!-- version log -->\n<details id="vlog"><summary>Version log</summary><dl>' + LOG.map(([v, l]) => `<dt>${esc(v)}</dt><dd><ul>${l.map(x => '<li>' + esc(x) + '</li>').join('')}</ul></dd>`).join('') + '</dl></details>\n<!-- end of version log -->\n';
const a = s.indexOf('<!-- version log -->');
if (a >= 0) { const b = s.indexOf('<!-- end of version log -->\n', a) + '<!-- end of version log -->\n'.length; s = s.slice(0, a) + block + s.slice(b); }
else { const i = s.indexOf('<div id="rst" class="sec cs"'); const j = s.indexOf('</div></div>\n', i) + '</div></div>\n'.length; if (i < 0 || j < 13) throw new Error(f + ': no purge box'); s = s.slice(0, j) + block + s.slice(j); }
fs.writeFileSync(f, s); console.log(f, s.length - n0);

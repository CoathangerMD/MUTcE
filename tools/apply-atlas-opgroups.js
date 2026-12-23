// Star Atlas side panel: mission lists grouped under their operations as fold-out headers, so a long
// mission log takes one line per operation. The operation holding the selected mission opens by itself;
// any header can be opened or closed. Missions in no operation go under "Unassigned missions".
// Safe to run more than once.
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
if (s.includes('/* ===== mission groups ===== */')) { console.log(f, 'already done'); process.exit(0); }
const a = s.indexOf('const ATLAS=(()=>{'), b = s.indexOf('/* ===== mission location links', a);
let A = s.slice(a, b);
const before = A;
A = A.replace(/\b(ms|LM\(\))\.map\(mrow\)\.join\(''\)/g, 'MLIST($1)');
if ((before.match(/\.map\(mrow\)\.join\(''\)/g) || []).length !== 3 || A.includes(".map(mrow).join('')")) throw new Error(f + ': unexpected mission lists');
const i = A.indexOf('function mrow('); if (i < 0) throw new Error(f + ': no mrow');
A = A.slice(0, i) + `/* ===== mission groups ===== */
function MLIST(ms){const ops=(S.missions||[]).filter(x=>x&&x.kind==='operation'),by=new Map();
 ms.forEach(m=>{const k=ops.some(o=>o.id===m.opId)?m.opId:'';(by.get(k)||by.set(k,[]).get(k)).push(m)});
 if(!ops.length||(by.size===1&&by.has('')))return ms.map(mrow).join('');
 V.opo=V.opo||{};const sel=curM(),seq=(x,y)=>(x.seq||0)-(y.seq||0);let o='';if(sel&&V.opoMid!==sel.id){V.opoMid=sel.id;V.opo[ops.some(op=>op.id===sel.opId)?sel.opId:'-']=true}
 const grp=(key,title,L)=>{const open=V.opo[key]!=null?V.opo[key]:!!(sel&&L.includes(sel));
  o+=\`<div class="opg"><button type="button" class="opgh\${open?' on':''}" data-opg="\${E(key)}" aria-expanded="\${open}"><span class="opgc">\${open?'\\u25be':'\\u25b8'}</span> \${E(title)}<span class="opgn">\${L.length}</span></button>\${open?L.slice().sort(seq).map(mrow).join(''):''}</div>\`};
 ops.slice().sort(seq).forEach(op=>{const L=by.get(op.id);if(L)grp(op.id,(op.seq?'OP-'+String(op.seq).padStart(3,'0')+' \\u00b7 ':'')+(op.title||'Untitled operation'),L)});
 if(by.get(''))grp('-','Unassigned missions',by.get(''));return o}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#atlas-root [data-opg]');if(!t)return;V.opo=V.opo||{};const k=t.dataset.opg;V.opo[k]=t.getAttribute('aria-expanded')!=='true';side()});
/* ===== end of mission groups ===== */
` + A.slice(i);
s = s.slice(0, a) + A + s.slice(b);
const css = "#atlas-root .opg{margin:2px 0}#atlas-root .opgh{display:flex;align-items:center;gap:6px;width:100%;text-align:left;font:700 11px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;padding:6px 8px}#atlas-root .opgh.on{border-color:var(--acc,#d4a62a)}#atlas-root .opgc{width:10px}#atlas-root .opgn{margin-left:auto;opacity:.7}#atlas-root .opg .mrow{margin-left:10px}\n";
const st = s.indexOf('</style>\n</head>'); if (st < 0) throw new Error(f + ': no head style'); s = s.slice(0, st) + css + s.slice(st);
fs.writeFileSync(f, s); console.log(f, 'patched', s.length - n0);

// Operations in the Operations Log fold up: an arrow next to each operation hides its missions and shows them again. With two or more operations
// there is also a button for all of them. Every device remembers its own folds; nothing of it is saved in the campaign or sent to the table.
// Usage: node apply-opfold.js <page.html> [--undo]      Undone first and applied last, after apply-log.js: it puts its own day on top of the version log.
const fs = require('fs'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8');
const A = '/* ===== folding operations ===== */\n', Z = '/* ===== end of folding operations ===== */\n';
const JS = A + `let OPF=null,OPSEL;
const opFold=()=>{if(!OPF){let a=[];try{a=JSON.parse(localStorage.getItem('mutceOpFold')||'[]')}catch(e){}OPF=new Set(Array.isArray(a)?a:[])}return OPF};
const opKeep=()=>{try{localStorage.setItem('mutceOpFold',JSON.stringify([...opFold()].slice(-300)))}catch(e){}};
function opBlock(o,head,kids,sel){
  const box=h('div',{class:'mkids'},...kids),arrow=h('button',{type:'button',class:'opfold'}),row=h('div',{class:'oph'+(kids.some(k=>k.dataset.mid===sel)?' in':'')},arrow,head);
  const draw=()=>{const shut=opFold().has(o.id);box.hidden=shut;row.classList.toggle('shut',shut);arrow.textContent=shut?'\\u25b8':'\\u25be';arrow.setAttribute('aria-expanded',String(!shut));
    arrow.setAttribute('aria-label',(shut?'Show':'Hide')+' the missions of '+(o.title||'Untitled'));arrow.title=shut?'Show its missions':'Hide its missions'};
  row.foldTo=shut=>{opFold().delete(o.id);if(shut)opFold().add(o.id);draw()};
  arrow.addEventListener('click',()=>{row.foldTo(!opFold().has(o.id));opKeep();const all=document.querySelector('.opall');if(all&&all.draw)all.draw()});draw();return[row,box]}
function opAll(side){
  const rows=[...side.querySelectorAll('.oph')];if(rows.length<2)return;
  const b=h('button',{type:'button',class:'opall'}),open=()=>rows.some(r=>!r.classList.contains('shut'));b.draw=()=>{b.textContent=open()?'\\u25be Collapse all operations':'\\u25b8 Expand all operations'};
  b.addEventListener('click',()=>{const shut=open();rows.forEach(r=>r.foldTo(shut));opKeep();b.draw()});b.draw();side.querySelector('.mfilter').after(b)}
` + Z;
const CSS = '.oph{display:flex;gap:6px;align-items:stretch}.oph .mrow{flex:1;min-width:0}.opfold{flex:none;width:44px;min-height:44px;padding:0;font-size:18px;line-height:1;color:var(--acc)}.mkids{display:flex;flex-direction:column;gap:6px}.mkids[hidden]{display:none}.oph.shut.in .mrow.op{border-color:var(--acc)}.opall{min-height:44px;font-size:12px;color:var(--dim);text-align:left}\n';
if (UNDO && !s.includes(A)) { console.log(f, 'nothing to undo'); process.exit(0); }
const TOP = '<summary>Version log</summary><dl>', LOG = '<dt>2026.12.27</dt><dd><ul><li>Operations: the arrow next to an operation folds its missions away. Every device remembers what you folded.</li></ul></dd>';
const L = [
  ['function missionsView(){\n', JS + 'function missionsView(){\n'],
  ['.mrow.sub{margin-left:14px;', CSS + '.mrow.sub{margin-left:14px;'],
  ['    side.append(rowOf(o,false));kids.forEach(k=>side.append(rowOf(k,true)));shown++});\n', '    if(kids.length)side.append(...opBlock(o,rowOf(o,false),kids.map(k=>rowOf(k,true)),m&&m.id));else side.append(rowOf(o,false));shown++});opAll(side);\n'],
  ['  let shown=0;\n  opList()', "  if(OPSEL!==undefined&&OPSEL!==S.msel&&m&&m.opId&&opFold().delete(m.opId))opKeep();OPSEL=S.msel; // a mission opened from somewhere else is not left hidden\n  let shown=0;\n  opList()"],
  [TOP, TOP + LOG],
];
// table pages lock the buttons of this tab for players; folding is only about their own screen
const LOCK = "el.matches('.mrow,.mfilter,", OPEN = "el.matches('.opfold,.opall,.mrow,.mfilter,"; if (s.includes(LOCK) || s.includes(OPEN)) L.push([LOCK, OPEN]);
if (UNDO || s.includes(A)) L.slice().reverse().forEach(([x, y]) => { if (s.split(y).length !== 2) throw new Error(f + ': an earlier version of this change is in the page: ' + y.slice(0, 60)); s = s.replace(y, () => x); });
if (!UNDO) L.forEach(([x, y]) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 60)); s = s.replace(x, () => y); });
fs.writeFileSync(f, s); console.log(f, 'folding operations', UNDO ? 'taken out' : 'in');

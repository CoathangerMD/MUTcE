// The Deep Periphery on the star atlas: 169 more systems and 16 nebulae, off until the button next to the dates is pressed.
// With it come 286 small systems along the edge of the Inner Sphere (small-systems.json): lost colonies of the Star League years,
// bandit worlds and a few stars nobody lives at. They are always on the chart. A third button adds the 47 systems of the Clan homeworlds
// (homeworlds.json), with their true owners on every map.
// For the single-user page and the LAN page. Usage: node apply-deep.js <page.html> [--undo]
// Data: tools/deep-periphery.json, from MegaMek Data (C) The MegaMek Team and Sarna.net (both CC BY-NC-SA).
// Goes on after apply-route.js and before apply-log.js; comes off before every other atlas tool.
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const rd = n => JSON.parse(fs.readFileSync(path.join(__dirname, n), 'utf8')), D = rd('deep-periphery.json'), E = rd('small-systems.json'), W = rd('homeworlds.json'), J = JSON.stringify;
const LAN = /VIS=SYS\.filter\(s=>(on\(s\)&&)?inV\(s\)&&!HID\(s\)\)/.test(s);
const B = (n, x) => `/*dp-${n}*/${x}/*dp-end*/`;
// blocks that go in before or after a line that stays as it is: [name, text, line, after?]
const IN = [
  ['sys', `const RGN=[['is','Inner Sphere','Inner Sphere and the Periphery states'],['dp','Deep Periphery','Deep Periphery'],['hw','Homeworlds','Clan homeworld cluster']],HWR=${J(W.sys)},DPS=${J(D.sys)},SMS=${J(E.sys)};FAC.X=FAC.X||['Apocryphal','#9a8a6a'];FAC.DD=FAC.DD||["Duchy of Don't",'#9a8a6a'];Object.entries({C:['Several Clans','#5fa8a0'],CBR:['Clan Burrock','#714834'],CBS:['Clan Blood Spirit','#B05739'],CCC:['Clan Cloud Cobra','#4D7E77'],CCY:['Clan Coyote','#ab9b90'],CFM:['Clan Fire Mandrill','#b29e9b'],CIH:['Clan Ice Hellion','#A8C1B3'],CSA:['Clan Star Adder','#989b97'],SLIE:['Star League-in-Exile','#8E926F']}).forEach(([k,v])=>{if(!FAC[k])FAC[k]=v});[[DPS,'dp'],[SMS,'is'],[HWR,'hw']].forEach(([L,rg])=>L.forEach(a=>{SYS.push({n:a[0],x:a[1],y:a[2],k:'s',sp:'',rc:'',st:'',rg});OW[a[0]]=a[3]}));\n`, "SYS.forEach(s=>{const v=OW[s.n]||'UN',a=v.split(',')"],
  ['on', "const on=s=>V.rg[s.rg||'is'],RGSHOW=s=>{if(s&&!on(s)){V.rg[s.rg||'is']=1;Object.assign(vb,fitBox());Object.assign(VB0,vb);chrome()}};\n", 'function fitBox(){let a=1e9'],
  ['bar', "{const r=$('#at-rg');if(r){const h=RGN.map(([k,l,t])=>`<button data-rg=\"${k}\" class=\"${V.rg[k]?'on':''}\" aria-pressed=\"${!!V.rg[k]}\" title=\"${t}: ${SYS.filter(s=>(s.rg||'is')===k).length} systems. Click to show or hide\">${l}</button>`).join('');if(r.dpH!==h){r.innerHTML=h;r.dpH=h}}}\n  ", "{const q=$('#at-ph'),h=ERABAR(1);"],
  ['mm', `Object.assign(MMPL,${J(D.mm)},${J(E.mm)},${J(W.mm)});\n`, ',PLA={};\n', 1],
  ['neb', `{const O=${J(D.nebo)};${J(D.neb)}.forEach(([n,k,rg,x,y,b,t,d])=>NEB.push({n,k,rg,x,y,b,t,d}));NEB.sort((a,b)=>O.indexOf(a.n)-O.indexOf(b.n))}\n`, 'let NEBO=null;const NEBOFF='],
  ['rt', `Object.assign(RTTECH,${J(D.rt)},${J(E.rt)},${J(W.rt)});\n`, 'const RTON=s=>'],
  ['note', "let HWP=null;const HWW=p=>{if(!HWP){HWP=new Set();HWR.forEach(a=>(PL[(sysBy(a[0])||{}).n]||[]).forEach(q=>{HWP.add(q);(q.mb||[]).forEach(m=>HWP.add(m))}))}return HWP.has(p)};const DPCL={},DPCR=/\\bClans?\\b/;DPS.concat(SMS).forEach(a=>((MMPL[a[0]]||{}).p||[]).forEach(q=>q.forEach(o=>{if(o&&o.n&&DPCR.test(o.note||(o.nts?JSON.stringify(o.nts):'')))DPCL[o.n]=a[0]})));function DPKNOWN(n){const s=sysBy(DPCL[n]);if(!s||!s.o)return true;for(let i=0;i<=V.ph;i++)if(/^Clan /.test((FAC[TRUEO(s,i)]||[''])[0]))return true;return false} // what a far world has to do with the Clans is not known before the invasion\n", 'const PNOTE=p=>{'],
  ['click', "\n else if(d.rg!==undefined){V.rg[d.rg]=V.rg[d.rg]?0:1;if(!V.rg.is&&!V.rg.dp&&!V.rg.hw)V.rg[d.rg]=1;Object.assign(vb,fitBox());Object.assign(VB0,vb);{const q=V.sel&&sysBy(V.sel);if(q&&!on(q))V.sel=null}if(V.l==='sec')draw();side();chrome()}", " else if(d.a==='follow'){V.follow=!V.follow;applyFollow();redrawAll()}", 1],
  ['css', '#atlas-root #at-rg button{min-height:34px;font-size:12px;padding:6px 10px}#atlas-root #at-rg button+button{border-left:1px solid var(--acc)}#atlas-root #at-rg button.on+button.on{border-left-color:#06120e}', '/*er-css*/'],
];
// text that is changed: [old, new]
const RE = [
  ["if(q!==s){const e=Math.hypot(q.sx-s.sx,q.sy-s.sy)", "if(q!==s&&((s.rg||'is')!=='is'||(q.rg||'is')==='is')){const e=Math.hypot(q.sx-s.sx,q.sy-s.sy)"],
  ['ph:0,follow:false};\n', 'ph:0,follow:false,rg:{is:1,dp:0,hw:0}};\n'],
  ['d=-1e9;SYS.forEach(s=>{if(s.sx<a)a=s.sx;', 'd=-1e9;SYS.forEach(s=>{if(!on(s))return;if(s.sx<a)a=s.sx;'],
  ...(LAN ? [['VIS=SYS.filter(s=>inV(s)&&!HID(s))', 'VIS=SYS.filter(s=>on(s)&&inV(s)&&!HID(s))'], ['b=>{if((b.i>a.i||!inV(b))&&!HID(b))o+=', 'b=>{if(on(b)&&(b.i>a.i||!inV(b))&&!HID(b))o+='], ['{const cnt={};SYS.forEach(s=>{if(HID(s))return;', '{const cnt={};SYS.forEach(s=>{if(HID(s)||!on(s))return;']]
    : [['VIS=SYS.filter(inV)', 'VIS=SYS.filter(s=>on(s)&&inV(s))'], ['b=>{if(b.i>a.i||!inV(b))o+=', 'b=>{if(on(b)&&(b.i>a.i||!inV(b)))o+='], ['{const cnt={};SYS.forEach(s=>{const q=own(s);', '{const cnt={};SYS.forEach(s=>{if(!on(s))return;const q=own(s);']]),
  ['SYS.forEach(s=>{if(s.far&&(inV(s)||inV(s.far.s))', 'SYS.forEach(s=>{if(s.far&&on(s)&&on(s.far.s)&&(inV(s)||inV(s.far.s))'],
  ['${s.far.d.toFixed(1)} LY · TWO-JUMP ROUTE</text>', "${s.far.d.toFixed(1)} LY · ${s.far.d<=60?'TWO-JUMP ROUTE':'NO CHARTED ROUTE'}</text>"],
  ['${s.far.d.toFixed(1)} ly (two jumps, via a deep-space stop)</b>', "${s.far.d.toFixed(1)} ly (${s.far.d<=60?'two jumps, via a deep-space stop':'at least '+Math.ceil(s.far.d/30)+' jumps, all through uncharted space'})</b>"],
  ["V.hf=null;V.sel=s.n;const w=60;", "V.hf=null;RGSHOW(s);V.sel=s.n;const w=60;"],
  ["if(!m||!m.sys)return;{const p=phaseFor(m.date)", "if(!m||!m.sys)return;RGSHOW(sysBy(m.sys));{const p=phaseFor(m.date)"],
  ["if(!keep)V.assign=null;{const p=phaseFor(m.date)", "if(!keep)V.assign=null;RGSHOW(q0);{const p=phaseFor(m.date)"],
  ['[data-phstep],[data-hf]', '[data-phstep],[data-rg],[data-hf]'],
  ['aria-label=\\"Phase of 3050\\"></div>\\n<span class=\\"at-q\\">', 'aria-label=\\"Phase of 3050\\"></div><div class=\\"ph\\" id=\\"at-rg\\" role=\\"group\\" aria-label=\\"Regions of space\\"></div>\\n<span class=\\"at-q\\">'],
  ['to step from 2750 to 3067.</p>', 'to step from 2750 to 3067. The Deep Periphery and Homeworlds buttons add the far charts.</p>'],
  ["if(t&&L&&!FELL(p.n,L[0]))t=t.replace(L[1],'').trim();return(p.stn", "if(t&&L&&!FELL(p.n,L[0]))t=t.replace(L[1],'').trim();if(DPCR.test(t)&&!HWW(p)&&(ATY()<3049||DPCL[p.n]&&!DPKNOWN(p.n)))t=t.split(/(?<=[.!?]) /).filter(x=>!DPCR.test(x)).join(' ');return(p.stn"],
];
const once = (x, y) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 90)); s = s.replace(x, () => y); };
const has = s.includes('/*dp-sys*/');
if (UNDO && !has) { console.log(f, 'no Deep Periphery'); process.exit(0); }
if (has) { IN.forEach(([n]) => { const i = s.indexOf(`/*dp-${n}*/`), j = s.indexOf('/*dp-end*/', i); if (i < 0 || j < 0) throw new Error(f + ': half a block: ' + n); s = s.slice(0, i) + s.slice(j + 10); }); RE.forEach(([x, y]) => once(y, x)); }
if (!UNDO) { RE.forEach(([x, y]) => once(x, y)); IN.forEach(([n, t, at, after]) => once(at, after ? at + B(n, t) : B(n, t) + at)); }
fs.writeFileSync(f, s); console.log(f, 'Deep Periphery', UNDO ? 'taken out' : 'in', s.length - n0);

// System map zoom, safe to run more than once. Zoom with the − / + buttons, the mouse wheel or a two-finger pinch, drag to move.
// Orbits spread apart as you zoom while planets, moons and names grow only a little, so crowded systems open up.
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
if (s.includes('/* ===== system zoom ===== */')) { console.log(f, 'already done'); process.exit(0); }
const one = (a, b, n1) => { const n = s.split(a).length - 1; if (n !== (n1 || 1)) throw new Error(f + ': found ' + n + 'x: ' + a.slice(0, 80)); s = s.split(a).join(b); };
one('function sysTick(){', `/* ===== system zoom ===== */
const SB={x:0,y:0,w:800,h:600,s:null},SYZ=()=>V.l==='sys'?800/SB.w:1,SYK=()=>Math.pow(SYZ(),-.72);
function SYVB(){if(SB.s!==V.sys)Object.assign(SB,{x:0,y:0,w:800,h:600,s:V.sys});M.setAttribute('viewBox',SB.x+' '+SB.y+' '+SB.w+' '+SB.h);const z=SYZ()>1;M.classList.toggle('syz',z);M.style.setProperty('--sk',z?SYK():1)}
function syHud(){$('#at-hud').textContent=SYZ()>1?'ZOOM ×'+SYZ().toFixed(1):''}
const syClamp=()=>{SB.x=Math.max(-SB.w*.35,Math.min(800-SB.w*.65,SB.x));SB.y=Math.max(-SB.h*.35,Math.min(600-SB.h*.65,SB.y))};
function syZoom(f,e){const Z0=SYZ(),Z=Math.max(1,Math.min(16,Z0*f));if(Math.abs(Z-Z0)<1e-6)return;let px=.5,py=.5;if(e){const r=M.getBoundingClientRect();px=(e.clientX-r.left)/r.width;py=(e.clientY-r.top)/r.height}
 const wx=SB.x+px*SB.w,wy=SB.y+py*SB.h;if(Z<=1.001)Object.assign(SB,{x:0,y:0,w:800,h:600});else{SB.w=800/Z;SB.h=600/Z;SB.x=wx-px*SB.w;SB.y=wy-py*SB.h;syClamp()}SYVB();sysTick();syHud()}
const syReset=()=>{Object.assign(SB,{x:0,y:0,w:800,h:600});SYVB();sysTick();syHud()};
/* ===== end of system zoom ===== */
function sysTick(){`);
one("M.setAttribute('viewBox','0 0 800 600');M.innerHTML=sysSvg();sysTick()", 'SYVB();M.innerHTML=sysSvg();sysTick()');
one("if(p.fix){g.setAttribute('transform',`translate(${p.fix[0]} ${p.fix[1]})`);return}", "if(p.fix){g.setAttribute('transform',`translate(${p.fix[0]} ${p.fix[1]}) scale(${SYK()})`);return}");
one("g.setAttribute('transform',`translate(${400+p.rx*Math.cos(a)} ${300+p.ry*Math.sin(a)})`)", "g.setAttribute('transform',`translate(${400+p.rx*Math.cos(a)} ${300+p.ry*Math.sin(a)}) scale(${SYK()})`)");
if (!s.includes('${y+h*SYK()}) scale(')) one("g.setAttribute('transform',`translate(${x+(l?-d:d)} ${y+h})`)", "g.setAttribute('transform',`translate(${x+(l?-d:d)*SYK()} ${y+h*SYK()}) scale(${SYK()})`)");
one("if(V.l!=='sec')return;let px=.5,py=.5;", "if(V.l==='sys'){syZoom(1/f,e);return}if(V.l!=='sec')return;let px=.5,py=.5;");
one("rot:V.rot,py:PY()};M.setPointerCapture", "rot:V.rot,py:PY(),sx:SB.x,sy:SB.y};M.setPointerCapture");
one("if(PT.size===2&&(V.l==='pl'||V.l==='sec'))", "if(PT.size===2)");
one("}else if(V.l==='pl'){V.rot=dr.rot", "}else if(V.l==='sys'){if(SYZ()>1){const k=SB.w/M.clientWidth;SB.x=dr.sx-dx*k;SB.y=dr.sy-dy*k;syClamp();SYVB()}}else if(V.l==='pl'){V.rot=dr.rot");
one("if(V.l!=='sec'&&V.l!=='pl')return;e.preventDefault();", "if(V.l==='sys'&&e.deltaY>0&&SYZ()<=1)return;e.preventDefault();");
one("else if(d.a==='reset'){", "else if(d.a==='reset'&&SYZ()>1)syReset();else if(d.a==='reset'){");
one("if(V.l==='sys'){V.t+=dt;sysTick()}", "if(V.l==='sys'){V.t+=dt*(SYZ()>1?.15:1);sysTick()}");
{ // text and lines keep a readable size at any zoom
 const c = '#atlas-root #at-m{display:block;'; one(c, "#atlas-root #at-m.syz>text.lb{font-size:calc(10px*var(--sk,1))}#atlas-root #at-m.syz .orb{vector-effect:non-scaling-stroke}" + c); }
fs.writeFileSync(f, s); console.log(f, n0, '->', s.length);

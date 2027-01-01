// Melville sits deep in the Periphery, far from the Clan front. Drawn as Clan space it swallowed a huge empty
// area around it. While none of its neighbours is Clan-held, it is now an island: a small red circle round the
// world itself, and it pulls no unclaimed worlds into Clan space. Safe to run more than once.
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
if (s.includes('/* Clan islands */')) { console.log(f, 'already done'); process.exit(0); }
const a = s.indexOf('/* ===== clan border ===== */'), b = s.indexOf('/* ===== end of clan border', a); if (a < 0 || b < 0) throw new Error(f + ': no clan border');
let B = s.slice(a, b);
const one = (x, y) => { const n = B.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 70)); B = B.replace(x, () => y); };
one(" function zone(ph){const z=new Int8Array(SYS.length);SYS.forEach((s,i)=>{z[i]=base(TRUEO(s,ph))});",
 " /* Clan islands */ const ISR=7,ISLES=z=>{const o=new Set();SYS.forEach((s,i)=>{if(s.n==='Melville'&&z[i]===2&&!NB[i].some(j=>z[j]===2))o.add(i)});return o};\n function zone(ph){const z=new Int8Array(SYS.length);SYS.forEach((s,i)=>{z[i]=base(TRUEO(s,ph))});const isl=ISLES(z);z.isl=isl;");
one("if(z[j]===2)c++;", "if(z[j]===2&&!isl.has(j))c++;");
one("if(!sa||!sb||sa===sb)continue;", "if(!sa||!sb||sa===sb)continue;if(z.isl.has(ai)||z.isl.has(bi))continue;");
one("SYS.forEach((s,i)=>{if(z[i]!==2||IN[i]<0)return;", "SYS.forEach((s,i)=>{if(z[i]!==2)return;if(z.isl.has(i)){const pts=[];for(let a=0;a<24;a++)pts.push(s.sx+ISR*Math.cos(a*Math.PI/12),s.sy+ISR*Math.sin(a*Math.PI/12));cells.push([s,pts]);for(let a=0;a<24;a++)segs.push([pts[2*a],pts[2*a+1],pts[(2*a+2)%48],pts[(2*a+3)%48],s,s]);return}if(IN[i]<0)return;");
s = s.slice(0, a) + B + s.slice(b);
fs.writeFileSync(f, s); console.log(f, 'patched', s.length - n0);

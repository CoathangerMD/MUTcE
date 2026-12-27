// The whole timeline on the star atlas: 35 maps from 2750 to 3067, with the Clan invasion month by month.
// For the single-user page and the LAN page. Usage: node apply-timeline.js <page.html> [--undo] [--no-hidden]
// --no-hidden: for a table page, which must not name the systems the GM has yet to reveal.
// Data: tools/timeline.json. Owners before 3049 follow the Sarna Unified Cartography Kit; the invasion follows Sarna.net's
// articles and invasion routes first, then MegaMek Data (C) The MegaMek Team (both CC BY-NC-SA 4.0).
// The public pages hide nothing: from 3049 on a world shows the Clan that really held it (the user, 26 Dec: "Public side can show clan ownership"),
// where the private page and the cloud table show what ComStar had heard. Melville is left alone, that is a claim of the private campaign.
// Goes on after apply-eras.js, before the secret systems are taken out; comes off before apply-eras.js.
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'), HIDE = process.argv.includes('--no-hidden') ? ['Jardine', 'Herakleion', 'Tangerz', 'Mayadi', 'New Dallas', 'Camelot Command'] : [];
let s = fs.readFileSync(f, 'utf8'); const n0 = s.length, D = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8')), J = JSON.stringify;
const A = '/* ===== timeline ===== */', B = '/* ===== end of timeline ===== */\n', AT = '/* ===== multiple stars ===== */', V0 = 'let TLA=-1,TLZ=-1,TLE=-1;/*tl*/';
// [original, replacement]
const L = [
  ['const CWAR=PHASES.findIndex(', 'let CWAR=PHASES.findIndex('],
  ['const phaseFor=t=>{const x=PD(t);if(!x)return null;const y=x.y,m=x.m;', 'const phaseFor=t=>{const x=PD(t);if(!x)return null;if(TLA>=0)return TLPH(x);const y=x.y,m=x.m;'],
  ["get(){const y=typeof ATY==='function'?ATY():3050;let r='';d.knt.", "get(){const y=Math.min(typeof ATY==='function'?ATY():3050,V.ph>=TLA&&V.ph<TLZ?3051:9999);let r='';d.knt."], // the truce changed what the cards say, not New Year 3052
  ["${s.lost&&f!=='FC'?`<div class=\"k\"><span>Fell</span><b>${s.w}</b></div>`:''}", '${TLCARD(s)}'],
  ["function log(){return''}", 'function log(){return TLMON()}'],
  ['const SILN=s=>!!s.sl&&', 'const SILN=s=>!!s.sl&&!TLC(own(s))&&'],
  ['Use the date selector above to step from 3025 to 3067.</p>', 'Use the date selector above to step from 2750 to 3067.</p>'],
];
const cut = () => { const i = s.indexOf(A), j = s.indexOf(B); if (i < 0) return false; if (j < i) throw new Error(f + ': half a block'); s = s.slice(0, i) + s.slice(j + B.length); s = s.split(V0).join(''); L.forEach(([x, y]) => { if (s.split(y).length !== 2) throw new Error(f + ': cannot undo ' + y.slice(0, 80)); s = s.replace(y, () => x); }); return true; };
const had = cut();
if (/\bTL[AZE]\b|TLPH/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
if (!UNDO) {
  L.forEach(([x, y]) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 90)); s = s.replace(x, () => y); });
  const early = {}; for (const k in D.early) { const l = D.early[k].split('|').filter(n => !HIDE.includes(n)); if (l.length) early[k] = l.join('|'); }
  const pick = o => Object.fromEntries(Object.entries(o).filter(([n]) => !HIDE.includes(n)));
  const block = A + `
// PHASES holds the maps, s.o who held a system on each of them. The page starts with the 17 maps it always had; here they become 35.
const TLP=${J(D.ph)},TLI=${J(D.inv)},TL0=${J(early)},TLO=${J(pick(D.o))},TLH=${J(pick(D.h))};
const TLU=new Set(),TLT=e=>e[0].length===7?e[0]+'-01':e[0];// worlds nobody had charted an owner for; the day of an event
const TLC=c=>/^Clan |^Several Clans/.test((FAC[c]||[''])[0]);
(()=>{const nk={'May 3050':'May','Jun 3050':'Jun'},old=PHASES.map(p=>nk[p.b]||p.b),e=TLP.findIndex(p=>p.b===TLI[0]),was=PHASES[V.ph]&&old[V.ph];
 Object.entries(${J(Object.assign({}, D.fac, { C: ['Several Clans', '#5fa8a0'] }))}).forEach(([k,v])=>{if(!FAC[k])FAC[k]=v});
 const six={};Object.keys(TL0).forEach(k=>{const a=k.split(',');TL0[k].split('|').forEach(n=>six[n]=a.length===1?Array(6).fill(a[0]):a)});
 // a new month starts from the last map there was; the late 3049 map starts from the early 3050 one
 let last=0;const from=TLP.map(p=>{const i=old.indexOf(p.b);if(i>=0)last=i;return p.b===TLI[0]?old.indexOf('Early 3050'):i>=0?i:last});
 const set=s=>{if(!Array.isArray(s.o)||s.o.length!==old.length)return;const o=s.o,r=TLO[s.n],h=TLH[s.n];s.o=from.map(i=>o[i]);(six[s.n]||Array(6).fill(o[0])).forEach((c,i)=>s.o[i]=FAC[c]?c:'UN');if(r)r.split(',').forEach((c,j)=>{if(c&&FAC[c])s.o[e+j]=c});if(h){s.iv=h;if(s.o[e-1]==='UN')TLU.add(s.n);[e-1,e,e+1].forEach(i=>h.forEach(v=>{if(TLT(v)<=TLP[i].x&&FAC[v[1]])s.o[i]=v[1]}))}s.lost=null}; // who really held it in 3049 and early 3050

 SYS.forEach(set);PHASES.splice(0,PHASES.length,...TLP);TLA=e;TLE=e+1;TLZ=e+TLI.length-1;CWAR=PHASES.findIndex(p=>/Civil War/i.test(p.t||''));const w=TLP.findIndex(p=>p.b===was);V.ph=w<0?TLE:w;
 if(typeof TRUEFILL==='function'){TRUEFILL(TRUEINF);SYS.forEach(s=>{if(s.iv)TRUEINF.delete(s)})}})(); // no guess where the date is known
// The map for a campaign date. The Clans came to the Periphery in August 3049; earlier dates of that year open the map from before the invasion.
function TLPH(x){const k=x.y*10000+x.m*100+(x.d||15);let r=0;PHASES.forEach((p,i)=>{if(p.x0&&k>=+p.x0.replace(/-/g,''))r=i});return r}
function TLD(d){const q=d.split('-');return(q[2]?+q[2]+' ':'')+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][q[1]-1]+' '+q[0]}
const TLW=e=>e[3]||(FAC[e[1]]||['?'])[0];
// Only what had happened by the date of the map.
function TLSEEN(s,p){if(!s.iv||p<TLA-1)return[];const x=p>TLZ?'9999':PHASES[p].x;return s.iv.filter(e=>TLT(e)<=x)}
function TLCARD(s){return TLSEEN(s,V.ph).map((e,i,L)=>{const c=TLC(e[1]),held=!i&&(!c||TLU.has(s.n));return\`<div class="k"><span>\${held?'Held by':!c?'Retaken by':e[1]==='C'&&i&&TLC(L[i-1][1])?'Shared by':'Taken by'}</span><b>\${E(TLW(e))}\${held&&!e[2]?' since ':', '}\${E(e[2]||TLD(e[0]))}</b></div>\`}).join('')}
const TLIN=(s,p)=>{if(!s.iv||p<TLA||p>TLZ)return[];const a=p===TLA?'3049-07-31':PHASES[p-1].x,b=PHASES[p].x;return s.iv.filter(e=>TLT(e)>a&&TLT(e)<=b)};
// the worlds that changed hands in the month on the map
function TLMON(){if(V.ph<TLA||V.ph>TLZ)return'';const g={};SYS.forEach(s=>{if(typeof HID==='function'&&HID(s)||!on2(s))return;TLIN(s,V.ph).forEach(e=>{(g[TLW(e)]=g[TLW(e)]||[]).push(LBN(s.n))})});
 const k=Object.keys(g).sort((a,b)=>g[b].length-g[a].length);if(!k.length)return\`<div class="ev"><b>\${E(PHASES[V.ph].t.toUpperCase())}</b>No world changed hands.</div>\`;
 return\`<div class="sh">\${E(PHASES[V.ph].t.replace(/ ·.*/,''))}: worlds that changed hands</div>\`+k.map(f=>\`<div class="ev"><b>\${E(f)} · \${g[f].length}</b>\${E(g[f].sort().join(', '))}.</div>\`).join('')}
function on2(s){return !V.rg||!!V.rg[s.rg||'is']} // regions that are switched off do not count
` + B;
  if (s.split(AT).length !== 2 || s.split('const PHASES=[').length !== 2) throw new Error(f + ': no place for the block');
  s = s.replace(AT, () => block + AT).replace('const PHASES=[', () => V0 + 'const PHASES=[');
}
fs.writeFileSync(f, s); console.log(f, 'timeline', UNDO ? (had ? 'taken out' : 'was not there') : 'in', s.length - n0);

// Star atlas: a red border line between Clan-held systems and the Inner Sphere, in place of the red
// glows, pulsing rings and red screen effects that marked the Clan advance. Works on any page with the
// MUTcE atlas (public, LAN, private). Usage: node tools/apply-clan-border.js page.html [more pages]
// Safe to run again: it replaces its own earlier changes.
// Uses Delaunator (ISC licence, Mapbox) to find which systems are neighbours.
const fs = require('fs'), path = require('path');
const B0 = '/* ===== clan border ===== */', B1 = '/* ===== end of clan border ===== */';
const DEL = fs.readFileSync(path.join(__dirname, 'delaunator.min.js'), 'utf8').replace(/\/\/# sourceMappingURL=.*$/m, '').trim();

const CODE = `${B0}
const Delaunator=(function(){var module={exports:{}},exports=module.exports;${DEL}
return module.exports})();
// Neighbouring systems come from a triangulation of the whole chart. Where a Clan-held system and an
// Inner Sphere system are neighbours, the border runs along the edge between their cells (the line
// halfway between them), so the pieces join into one continuous frontier.
const CB=(()=>{let T=null,CC=null,NB=null,IN=null;const cache={},MAXD=60,CELL=22;
 const base=f=>{if(!f||f==='AB'||f==='UN'||f==='IND'||!FAC[f])return 0;return /^Clan/.test(FAC[f][0])?2:1};
 const nx=e=>e%3===2?e-2:e+1;
 function build(){const p=new Float64Array(SYS.length*2);SYS.forEach((s,i)=>{p[2*i]=s.sx;p[2*i+1]=s.sy});T=new Delaunator(p);
  const t=T.triangles,h=T.halfedges,n=t.length/3;CC=new Float64Array(n*2);
  for(let i=0;i<n;i++){const a=SYS[t[3*i]],b=SYS[t[3*i+1]],c=SYS[t[3*i+2]],bx=b.sx-a.sx,by=b.sy-a.sy,cx=c.sx-a.sx,cy=c.sy-a.sy,d=2*(bx*cy-by*cx);
   if(Math.abs(d)<1e-9){CC[2*i]=(a.sx+b.sx+c.sx)/3;CC[2*i+1]=(a.sy+b.sy+c.sy)/3;continue}
   const b2=bx*bx+by*by,c2=cx*cx+cy*cy;CC[2*i]=a.sx+(cy*b2-by*c2)/d;CC[2*i+1]=a.sy+(bx*c2-cx*b2)/d}
  NB=SYS.map(()=>[]);IN=new Int32Array(SYS.length).fill(-1);
  for(let e=0;e<t.length;e++){const a=t[e],b=t[nx(e)];if(IN[b]===-1||h[e]===-1)IN[b]=e;if(h[e]<e){const A=SYS[a],B=SYS[b];if(Math.hypot(A.sx-B.sx,A.sy-B.sy)<=MAXD){NB[a].push(b);NB[b].push(a)}}}}
 // Which side each world is on in an era: 2 Clan space, 1 Inner Sphere, 0 neither. Unclaimed worlds
 // (abandoned, unreported or independent) next to Clan space are absorbed into it; the rest stay outside.
 function zone(ph){const z=new Int8Array(SYS.length);SYS.forEach((s,i)=>{z[i]=base(TRUEO(s,ph))});
  for(let pass=0;pass<2;pass++){const add=[];SYS.forEach((s,i)=>{if(z[i]||base(TRUEO(s,ph)))return;const f=TRUEO(s,ph);if(f!=='UN'&&f!=='AB'&&f!=='IND')return;let c=0,hs=0;NB[i].forEach(j=>{if(z[j]===2)c++;else if(z[j]===1)hs++});if((c>=2&&c>=hs)||(c>=1&&!hs))add.push(i)});if(!add.length)break;add.forEach(i=>z[i]=2)}
  SYS.forEach((s,i)=>{if(!z[i]&&/^(UN|IND)$/.test(TRUEO(s,ph)))z[i]=1});return z}
 function calc(ph){if(cache[ph])return cache[ph];if(!T)build();const t=T.triangles,h=T.halfedges,z=zone(ph),segs=[],cells=[];
  for(let e=0;e<t.length;e++){const o=h[e];if(o<e)continue;const ai=t[e],bi=t[nx(e)],sa=z[ai],sb=z[bi];
   if(!sa||!sb||sa===sb)continue;const A=SYS[ai],Bs=SYS[bi],d=Math.hypot(Bs.sx-A.sx,Bs.sy-A.sy);if(d>MAXD)continue;
   const mx=(A.sx+Bs.sx)/2,my=(A.sy+Bs.sy)/2,L=Math.max(d*.9,8),cl=i=>{let x=CC[2*i],y=CC[2*i+1];const r=Math.hypot(x-mx,y-my);if(r>L){x=mx+(x-mx)*L/r;y=my+(y-my)*L/r}return[x,y]};
   const P=cl(Math.floor(e/3)),Q=cl(Math.floor(o/3));segs.push([P[0],P[1],Q[0],Q[1],A,Bs])}
  // Clan space filled in: each Clan-side world's cell, capped at CELL light years from the world
  SYS.forEach((s,i)=>{if(z[i]!==2||IN[i]<0)return;const e0=IN[i];if(h[e0]===-1&&false)return;const pts=[];let e=e0,guard=0;
   do{const tri=Math.floor(e/3);let x=CC[2*tri],y=CC[2*tri+1];const r=Math.hypot(x-s.sx,y-s.sy);if(r>CELL){x=s.sx+(x-s.sx)*CELL/r;y=s.sy+(y-s.sy)*CELL/r}pts.push(x,y);e=h[nx(e)];}while(e!==-1&&e!==e0&&++guard<64);
   if(e===-1){const r=CELL*.7;for(let a=0;a<8;a++)pts.push(s.sx+r*Math.cos(a*Math.PI/4),s.sy+r*Math.sin(a*Math.PI/4));const c=[];for(let a=0;a<8;a++)c.push(s.sx+r*Math.cos(a*Math.PI/4),s.sy+r*Math.sin(a*Math.PI/4));pts.length=0;pts.push(...c)}
   if(pts.length>=6)cells.push([s,pts])});
  return cache[ph]={segs,cells}}
 return(k,vb)=>{if(CIVIL())return '';const c=calc(V.ph);const x0=vb.x-30,x1=vb.x+vb.w+30,y0=vb.y-30,y1=vb.y+vb.h+30,shown=typeof on==='function'?on:null;let d='',f='';
  c.cells.forEach(([s,p])=>{if(shown&&!shown(s))return;if(s.sx<x0||s.sx>x1||s.sy<y0||s.sy>y1)return;f+='M'+p[0].toFixed(2)+' '+p[1].toFixed(2);for(let i=2;i<p.length;i+=2)f+='L'+p[i].toFixed(2)+' '+p[i+1].toFixed(2);f+='Z'});
  c.segs.forEach(q=>{if(shown&&!(shown(q[4])&&shown(q[5])))return;if((q[0]<x0&&q[2]<x0)||(q[0]>x1&&q[2]>x1)||(q[1]<y0&&q[3]<y0)||(q[1]>y1&&q[3]>y1))return;d+='M'+q[0].toFixed(2)+' '+q[1].toFixed(2)+'L'+q[2].toFixed(2)+' '+q[3].toFixed(2)});
  let o='';if(f)o+='<g class="clanf" pointer-events="none" opacity=".17"><path d="'+f+'" fill="#e0303f" stroke="#e0303f" stroke-width="'+(.5*k).toFixed(3)+'" stroke-linejoin="round"/></g>';
  if(d)o+='<g class="clanb" pointer-events="none"><path d="'+d+'" fill="none" stroke="#e0303f" stroke-opacity=".2" stroke-width="'+(1.3*k).toFixed(3)+'" stroke-linecap="round"/><path d="'+d+'" fill="none" stroke="#050505" stroke-opacity=".7" stroke-width="'+(.7*k).toFixed(3)+'" stroke-linecap="round"/><path d="'+d+'" fill="none" stroke="#ff3347" stroke-width="'+(.32*k).toFixed(3)+'" stroke-linecap="round"/></g>';
  return o}})();
${B1}
`;

const GLOW = /VIS\.forEach\(s=>\{if\(jf\(s\)&&[^)]*\)o\+=`<circle cx="\$\{s\.sx\}" cy="\$\{s\.sy\}" r="\$\{9\}" fill="url\(#atgl\)"\/>`\}\);/;
const CSS = '#atlas-root .map[data-ph] .vig,#atlas-root .map[data-ph] .noise{display:none!important}#atlas-root .map[data-ph] #at-m,#atlas-root .map[data-ph] #at-gc{filter:none!important}#atlas-root .map[data-ph]{box-shadow:inset 0 0 18px rgba(0,0,0,.6)!important;border-color:#1f3b32!important}';

const T0 = '/* ===== true owner ===== */', T1 = '/* ===== end of true owner ===== */';
const TRUE = `${T0}
// From early 3050 on (the Clans' first wave, before Wave Two), a world shown as "allegiance unreported" that
// the Clans are next recorded as holding
// is shown as theirs, with a small flag to say the ownership is inferred, not reported.
const TRUEINF=(()=>{const m=new Map(),w2=(i=>i>=0?i:PHASES.findIndex(p=>/Wave Two/i.test(p.t||'')))(PHASES.findIndex(p=>/Early 3050/i.test(p.t||''))),yr=p=>{const r=/(\\d{4})/.exec((PHASES[p]||{}).t||'');return r?+r[1]:9999};
 if(w2>=0)SYS.forEach(s=>{for(let p=w2;p<s.o.length&&yr(p)<=3052;p++){if(s.o[p]!=='UN')continue;let q=p+1;while(q<s.o.length&&s.o[q]==='UN')q++;
  const f=q<s.o.length&&yr(q)<=3052?s.o[q]:null;if(f&&FAC[f]&&/^Clan/.test(FAC[f][0]))(m.get(s)||m.set(s,[]).get(s))[p]=f}});return m})();
const TRUEO=(s,p)=>{const a=TRUEINF.get(s);return(a&&a[p])||s.o[p]},INFD=s=>{const a=TRUEINF.get(s);return!!(a&&a[V.ph])};
// From the first era the timeline calls the Civil War, Clan space is ordinary space: no invasion border or shading.
const CWAR=PHASES.findIndex(p=>/Civil War/i.test(p.t||'')),CIVIL=()=>CWAR>=0&&V.ph>=CWAR;
${T1}
`;

function patch(src) {
  let s = src;
  const i = s.indexOf(B0);
  if (i >= 0) { const j = s.indexOf(B1, i); if (j < 0) throw new Error('clan border block has no end marker'); s = s.slice(0, i) + s.slice(j + B1.length).replace(/^\n/, ''); }
  const at = s.indexOf('function secSvg(){');
  if (at < 0) throw new Error('no sector map in this page');
  s = s.slice(0, at) + CODE + s.slice(at);
  // the red glow round Clan-held worlds becomes the border line
  if (GLOW.test(s)) s = s.replace(GLOW, () => 'o+=CB(k,vb);');
  else if (!s.includes('o+=CB(k,vb);')) throw new Error('Clan glow not found');
  // no more red inside Clan space: the captured-world rings and crosses, the red jump links between
  // Clan-held worlds and the pink names go; the border line marks the front instead
  const RINGS = /\n  if\((?:vb\.w<=260&&)?(?:V\.ph>=EO&&V\.ph<=EO\+4&&)?s\.o\[(?:EO|0)\]==='FC'&&f!=='FC'\)o\+=`<circle[^\n]*?stroke="#ff5a66" stroke-width="\$\{\.3\*k\}"\/>`;/;
  if (RINGS.test(s)) s = s.replace(RINGS, '');
  else if (s.includes("==='FC'&&f!=='FC')o+=`<circle")) throw new Error('captured-world rings not found');
  s = s.replace(/<line class="lk \$\{jf\(a\)&&jf\(b\)\?'r':''\}"/, () => '<line class="lk"');
  s = s.replace(/ \$\{f==='[^']*'&&s\.lost\?'style="fill:#ff9aa2"':''\}/, () => '');
  // the red vignette, scan lines, tint and glow on the map frame
  if (!s.includes(CSS)) { const k = s.indexOf('</style>'); s = s.slice(0, k) + CSS + '\n' + s.slice(k); }
  // true owner: defined just before own(), which now uses it
  { const i = s.indexOf(T0); if (i >= 0) { const j = s.indexOf(T1, i); s = s.slice(0, i) + s.slice(j + T1.length).replace(/^\n/, ''); } }
  const ow = s.indexOf('const own=s=>');
  if (ow < 0) throw new Error('own() not found');
  s = s.slice(0, ow) + TRUE + s.slice(ow);
  s = s.replace('const own=s=>s.o[V.ph];', 'const own=s=>TRUEO(s,V.ph);');
  if (!s.includes('const own=s=>TRUEO(s,V.ph);')) throw new Error('own() is not the expected shape');
  // a small flag on inferred worlds, and a line in their system card
  const DOT = "o+=(f==='UN'||f==='AB')?`<circle cx=";
  s = s.replace(/if\(INFD\(s\)\)o\+=`<path class="tflag"[^`]*`;\n  /, ''); // an older flag is replaced
  if (!s.includes("if(INFD(s))o+=`<path class=\"tflag\"")) {
    if (!s.includes(DOT)) throw new Error('system dot not found');
    s = s.replace(DOT, "if(INFD(s))o+=`<path class=\"tflag\" d=\"M${s.sx+R*.55} ${s.sy-R*.55}v${-2.6*R}l${1.9*R} ${.65*R}l${-1.9*R} ${.65*R}\" fill=\"${c}\" stroke=\"#d9fff2\" stroke-width=\"${.14*R}\" stroke-linejoin=\"round\"/>`;\n  " + DOT);
  }
  const OCC = "if(V.l!=='sec'&&V.sys&&['JF','CW','GB'].includes(own(sysBy(V.sys))))";
  if (s.includes(OCC)) s = s.replace(OCC, "if(V.l!=='sec'&&V.sys&&!CIVIL()&&['JF','CW','GB'].includes(own(sysBy(V.sys))))");
  const CARD = '<b style="color:${F[1]}">${F[0]}</b></div>';
  if (s.includes(CARD) && !s.includes('Reported as</span>')) s = s.replace(CARD, CARD + "${INFD(s)?'<div class=\"k\"><span>Reported as</span><b>Allegiance unreported · true owner flagged</b></div>':''}");
  return s;
}
module.exports = { patch };
if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) { console.log('Usage: node tools/apply-clan-border.js page.html [more pages]'); process.exit(1); }
  for (const f of files) { const s = fs.readFileSync(f, 'utf8'), t = patch(s); if (t === s) { console.log(f + ' is already up to date.'); continue; } fs.writeFileSync(f, t); console.log('Updated ' + f); }
}

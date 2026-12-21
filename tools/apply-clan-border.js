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
const CB=(()=>{let T=null,CC=null;const cache={},MAXD=60;
 const side=f=>{if(!f||f==='AB'||!FAC[f])return 0;return /^Clan/.test(FAC[f][0])?2:1}; // unreported worlds count as the Inner Sphere side, abandoned ones as neither
 function build(){const p=new Float64Array(SYS.length*2);SYS.forEach((s,i)=>{p[2*i]=s.sx;p[2*i+1]=s.sy});T=new Delaunator(p);
  const t=T.triangles,n=t.length/3;CC=new Float64Array(n*2);
  for(let i=0;i<n;i++){const a=SYS[t[3*i]],b=SYS[t[3*i+1]],c=SYS[t[3*i+2]],bx=b.sx-a.sx,by=b.sy-a.sy,cx=c.sx-a.sx,cy=c.sy-a.sy,d=2*(bx*cy-by*cx);
   if(Math.abs(d)<1e-9){CC[2*i]=(a.sx+b.sx+c.sx)/3;CC[2*i+1]=(a.sy+b.sy+c.sy)/3;continue}
   const b2=bx*bx+by*by,c2=cx*cx+cy*cy;CC[2*i]=a.sx+(cy*b2-by*c2)/d;CC[2*i+1]=a.sy+(bx*c2-cx*b2)/d}}
 function segs(ph){if(cache[ph])return cache[ph];if(!T)build();const t=T.triangles,h=T.halfedges,out=[];
  for(let e=0;e<t.length;e++){const o=h[e];if(o<e)continue;const A=SYS[t[e]],Bs=SYS[t[e%3===2?e-2:e+1]],sa=side(A.o[ph]),sb=side(Bs.o[ph]);
   if(!sa||!sb||sa===sb)continue;const dx=Bs.sx-A.sx,dy=Bs.sy-A.sy,d=Math.hypot(dx,dy);if(d>MAXD)continue;
   const mx=(A.sx+Bs.sx)/2,my=(A.sy+Bs.sy)/2,L=Math.max(d*.9,8),cl=i=>{let x=CC[2*i],y=CC[2*i+1];const r=Math.hypot(x-mx,y-my);if(r>L){x=mx+(x-mx)*L/r;y=my+(y-my)*L/r}return[x,y]};
   const P=cl(Math.floor(e/3)),Q=cl(Math.floor(o/3));out.push([P[0],P[1],Q[0],Q[1],A,Bs])}
  return cache[ph]=out}
 return(k,vb)=>{const s=segs(V.ph);if(!s.length)return '';const x0=vb.x-20,x1=vb.x+vb.w+20,y0=vb.y-20,y1=vb.y+vb.h+20;let d='';
  const shown=typeof on==='function'?on:null;s.forEach(q=>{if(shown&&!(shown(q[4])&&shown(q[5])))return;if((q[0]<x0&&q[2]<x0)||(q[0]>x1&&q[2]>x1)||(q[1]<y0&&q[3]<y0)||(q[1]>y1&&q[3]>y1))return;d+='M'+q[0].toFixed(2)+' '+q[1].toFixed(2)+'L'+q[2].toFixed(2)+' '+q[3].toFixed(2)});
  return d?'<g class="clanb" pointer-events="none"><path d="'+d+'" fill="none" stroke="#e0303f" stroke-opacity=".2" stroke-width="'+(1.3*k).toFixed(3)+'" stroke-linecap="round"/><path d="'+d+'" fill="none" stroke="#050505" stroke-opacity=".7" stroke-width="'+(.7*k).toFixed(3)+'" stroke-linecap="round"/><path d="'+d+'" fill="none" stroke="#ff3347" stroke-width="'+(.32*k).toFixed(3)+'" stroke-linecap="round"/></g>':''}})();
${B1}
`;

const GLOW = /VIS\.forEach\(s=>\{if\(jf\(s\)&&[^)]*\)o\+=`<circle cx="\$\{s\.sx\}" cy="\$\{s\.sy\}" r="\$\{9\}" fill="url\(#atgl\)"\/>`\}\);/;
const CSS = '#atlas-root .map[data-ph] .vig,#atlas-root .map[data-ph] .noise{display:none!important}#atlas-root .map[data-ph] #at-m,#atlas-root .map[data-ph] #at-gc{filter:none!important}#atlas-root .map[data-ph]{box-shadow:inset 0 0 18px rgba(0,0,0,.6)!important;border-color:#1f3b32!important}';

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
  return s;
}
module.exports = { patch };
if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) { console.log('Usage: node tools/apply-clan-border.js page.html [more pages]'); process.exit(1); }
  for (const f of files) { const s = fs.readFileSync(f, 'utf8'), t = patch(s); if (t === s) { console.log(f + ' is already up to date.'); continue; } fs.writeFileSync(f, t); console.log('Updated ' + f); }
}

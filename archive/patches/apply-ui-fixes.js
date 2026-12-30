// Player-test fixes, safe to run more than once:
//  1. Mission site names on the planet view are no longer cut at 22 characters: long names wrap
//     onto extra lines, and names near the right edge sit to the left of the marker.
//  2. The page always uses the dark palette (iOS in light mode was getting the pale one).
//  3. Pilot pictures can only be added or changed by the GM; players see the picture only.
//     Pictures are saved as JPEG when the browser cannot make WebP (older iPhones).
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const once = (a, b) => { if (s.includes(b)) return; if (!s.includes(a)) throw new Error(f + ': not found: ' + a.slice(0, 70)); s = s.replace(a, b); };
// 1
once('<text class="lb" x="10" y="4" font-size="11" style="fill:#e6f7ef;paint-order:stroke;stroke:#06120e;stroke-width:3px">${E((m.title||\'\').slice(0,22))}</text>',
  '${SITELBL(m.title||\'\',q.x)}');
once('const proj2=m=>proj(m',
  `function SITELBL(t,x){const w=String(t).trim().split(/\\s+/),L=[];let c='';w.forEach(x=>{if(c&&(c+' '+x).length>22){L.push(c);c=x}else c=c?c+' '+x:x});if(c)L.push(c);const r=x>560;return \`<text class="lb" x="\${r?-10:10}" y="\${4-(L.length-1)*6}" font-size="11" text-anchor="\${r?'end':'start'}" style="fill:#e6f7ef;paint-order:stroke;stroke:#06120e;stroke-width:3px">\${L.map((l,i)=>\`<tspan x="\${r?-10:10}" dy="\${i?12:0}">\${E(l)}</tspan>\`).join('')}</text>\`}
const proj2=m=>proj(m`);
// 2
once('<html lang="en">', '<html lang="en" data-theme="dark">');
if (!s.includes('<meta name="theme-color"')) once('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="color-scheme" content="dark">\n<meta name="theme-color" content="#0f1514">');
if (!/html\{background:var\(--bg\)\}/.test(s)) once('body{margin:0;background:var(--bg);', 'html{background:var(--bg)}\nbody{margin:0;background:var(--bg);');
// 3
once("p.pic=c.toDataURL('image/webp',0.85);save();sync()",
  "let d=c.toDataURL('image/webp',0.85);if(!d.startsWith('data:image/webp'))d=c.toDataURL('image/jpeg',0.85);p.pic=d;save();sync()");
once("  sync();\n  return h('div',{class:'pw'},view,h('div',{class:'row',style:'gap:6px'},up,rm),inp);",
  "  sync();\n  if(typeof isPlayer==='function'&&isPlayer()&&!lbl)return h('div',{class:'pw'},view); // only the GM adds or changes pilot pictures\n  return h('div',{class:'pw'},view,h('div',{class:'row',style:'gap:6px'},up,rm),inp);");
fs.writeFileSync(f, s); console.log(f, s.length - n0 ? 'patched' : 'already done');

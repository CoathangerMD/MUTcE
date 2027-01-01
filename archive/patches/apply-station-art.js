// Named stations up close: a drawing of the station itself (a shipyard with its ships, a drydock, a factory, a habitat, a
// fortress, a research post, a way station, a hollowed rock, a string of posts, a laid-up fleet) in place of one round hull for all.
// node tools/apply-station-art.js <page.html>            the very last step (safe to run again)
// node tools/apply-station-art.js <page.html> --undo     run this first of all before the other atlas tools
const fs = require('fs'), path = require('path');
const f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const A = '/* ===== station pictures ===== */', B = '/* ===== end of station pictures ===== */\n', AT = '/* ===== planet zoom ===== */';
const CSS = '@keyframes atstb{0%,100%{opacity:1}55%{opacity:.12}72%{opacity:1}}#atlas-root .stb1,#atlas-root .stb2,#atlas-root .stb3{animation:atstb 2.8s steps(1) infinite}#atlas-root .stb2{animation-duration:3.7s;animation-delay:-1.1s}#atlas-root .stb3{animation-duration:1.9s;animation-delay:-.6s}@media(prefers-reduced-motion:reduce){#atlas-root .stb1,#atlas-root .stb2,#atlas-root .stb3{animation:none}}';
const L = [
  ["function plSetup(){const P=curP(),q=rng(V.sys+P.n)", "function plSetup(){const P=curP();V.stv=P.stn?1:0;V.dh='';const q=rng(V.sys+P.n)"],
  ["if(Math.hypot(sx-400,sy-290)>196)o+=`<circle", "if(P.stn||Math.hypot(sx-400,sy-290)>196)o+=`<circle"],
  ["opacity=\"${so}\"/>`}o+='</g>';\n M.setAttribute('viewBox','0 0 800 600');M.innerHTML=o+", "opacity=\"${so}\"/>`}o+='</g>';if(P.stn)o+=STNSET(P);\n M.setAttribute('viewBox','0 0 800 600');M.innerHTML=o+"],
  ["const proj=(la,lo)=>{const l=lo+V.rot,", "const proj=(la,lo)=>{if(V.stv&&V.l==='pl')return STNP(la,lo);const l=lo+V.rot,"],
  ["dy=(290-uy)/190;V.pz=Z;", "dy=(290-uy)/190,su=V.stv?STX()+(sx-400)/Z0:0;V.pz=Z;"],
  ["else if(dx*dx+dy*dy<1){const la=Math.asin(dy)", "else if(V.stv){V.rot=-Math.max(-340,Math.min(340,su-(sx-400)/Z))/340*Math.PI;V.py=uy-(sy-290)/Z}\n  else if(dx*dx+dy*dy<1){const la=Math.asin(dy)"],
  ["const cp=M.querySelector('#atcp circle');if(cp){", "const cp=M.querySelector('#atcp circle');if(cp&&!P.stn){"],
  ["if(st)st.style.display=Z>1?'none':''}", "if(st&&!P.stn)st.style.display=Z>1?'none':''}if(P.stn)STNMV(Z);"],
  ["if(P.sat&&Z===1)o+=SKYP(P);", "if(P.sat&&!P.stn&&Z===1)o+=SKYP(P);"],
  ["if(P.stn)o+=`<g stroke=\"#06120e\" stroke-width=\"2\"><rect x=\"${cx-R*1.55}\" y=\"${cy-R*.09}\" width=\"${R*3.1}\" height=\"${R*.18}\" fill=\"#6f828c\"/>${[-1,1].map(k=>`<rect x=\"${cx+k*R*1.62-R*.2}\" y=\"${cy-R*.52}\" width=\"${R*.4}\" height=\"${R*1.04}\" fill=\"#3f6f92\"/>`+[-.26,0,.26].map(q=>`<line x1=\"${cx+k*R*1.62-R*.2}\" x2=\"${cx+k*R*1.62+R*.2}\" y1=\"${cy+R*q}\" y2=\"${cy+R*q}\"/>`).join('')).join('')}</g>`;o+=`<circle", "if(!P.stn){o+=`<circle"],
  ["if(P.stn)o+=STNHULL(R,cx,cy);o+=`</g><circle cx=\"${cx}\" cy=\"${cy}\" r=\"${R}\" fill=\"url(#atsh)\"/><circle cx=\"${cx}\" cy=\"${cy}\" r=\"${R}\" fill=\"none\" stroke=\"${P.L}\" stroke-opacity=\".6\"/>`;", "o+=`</g><circle cx=\"${cx}\" cy=\"${cy}\" r=\"${R}\" fill=\"url(#atsh)\"/><circle cx=\"${cx}\" cy=\"${cy}\" r=\"${R}\" fill=\"none\" stroke=\"${P.L}\" stroke-opacity=\".6\"/>`}"],
  ["$('#at-dyn').innerHTML=o+front+(P.ring&&Z===1?ringArc(1):'')}", "{const h=o+front+(P.ring&&Z===1?ringArc(1):'');if(!P.stn||h!==V.dh){$('#at-dyn').innerHTML=h;V.dh=P.stn?h:''}}}"],
  ["y=(e.clientY-r.top)/r.height*600,dx=(x-400)/PZ()/190,", "y=(e.clientY-r.top)/r.height*600;if(V.stv&&V.l==='pl'){const la=(290-PY()-(y-290)/PZ())/200*Math.PI/2,lo=(STX()+(x-400)/PZ())/340*Math.PI;return Math.abs(la)>Math.PI/2||Math.abs(lo)>Math.PI?null:{x,y,la,lo}}const dx=(x-400)/PZ()/190,"],
  ["V.rot=dr.rot+dx*.008/PZ();", "V.rot=V.stv?(PZ()>1?Math.max(-Math.PI,Math.min(Math.PI,dr.rot+dx*(800/M.clientWidth)/PZ()/340*Math.PI)):dr.rot):dr.rot+dx*.008/PZ();"],
  ["(u?`LAT ${deg(u.la)}", "(u&&!V.stv?`LAT ${deg(u.la)}"],
  ["if(V.spin&&!dr)V.rot+=", "if(V.spin&&!dr&&!V.stv)V.rot+="],
  ["<button class=\"csbtn ${V.spin?'on':''}\" data-a=\"spin\">Spin</button>${PZ()>1", "${p.stn?'':`<button class=\"csbtn ${V.spin?'on':''}\" data-a=\"spin\">Spin</button>`}${PZ()>1"],
  ["title=\"Back to the whole world\"", "title=\"Back to the whole view\""],
];
{ const i = s.indexOf(A), j = s.indexOf(B); if (i >= 0) { if (j < i) throw new Error(f + ': half a block'); s = s.slice(0, i) + s.slice(j + B.length); } }
s = s.replace(/\/\*st-css\*\/[^]*?\/\*st-end\*\//, ''); L.forEach(([x, y]) => { s = s.split(y).join(x); });
if (/STNSET|STNMV|V\.stv/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
if (!UNDO) {
  L.forEach(([x, y]) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 90)); s = s.replace(x, () => y); });
  if (s.split(AT).length !== 2) throw new Error(f + ': no place for the pictures');
  s = s.replace(AT, () => A + '\n' + fs.readFileSync(path.join(__dirname, 'station-art.js'), 'utf8').trim() + '\n' + B + AT);
  s = s.replace('</style>', () => '/*st-css*/' + CSS + '/*st-end*/</style>');
}
fs.writeFileSync(f, s); console.log(f, 'station pictures', UNDO ? 'taken out' : 'applied', s.length - n0);

// The rings of distance on the sector map stand around the system you click, not around one fixed world, and the cards give the
// distance to Terra.   node tools/apply-rings.js <page.html> [--undo]    (safe to run again; undo it before the other atlas tools)
const fs = require('fs'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const D = '<div class="k"><span>Distance to ';
// [original, replacement, fewest, most]
const L = [
  ["if(vb.w<=700)[10,20,30,40,60,100,150,200].forEach(r=>o+=`<circle class=\"rg\" r=\"${r}\"/><text class=\"lb\" x=\"${r*.71+.4}\" y=\"${-r*.71}\" font-size=\"${1.6*k}\">${r} LY</text>`);",
   "{const c=V.sel&&sysBy(V.sel),far=vb.w>400,w=far?vb.w*.0021:.17*k;if(c&&(typeof on!=='function'||on(c))){o+='<g style=\"pointer-events:none\">';[10,20,30,40,60,100,150,200].filter(r=>r>vb.w*(far?.034:.022)&&r<vb.w*1.1).forEach(r=>o+=`<circle class=\"rg${r===30?' j':''}\" cx=\"${c.sx}\" cy=\"${c.sy}\" r=\"${r}\" style=\"stroke-width:${r===30?w*1.5:w};stroke-dasharray:${w*4} ${w*(far?3:7)}${far?';stroke:#9be8d3;stroke-opacity:.8':''}\"/><text class=\"lb\" x=\"${c.sx+r*.71+.4*k}\" y=\"${c.sy-r*.71}\" font-size=\"${1.6*k}\">${r} LY${r===30?' · ONE JUMP':''}</text>`);o+='</g>'}}", 1, 1],
  [D + "Blackjack</span><b>${s.d.toFixed(1)} ly</b></div>", D + "Terra</span><b>${Math.hypot(s.x,s.y).toFixed(1)} ly</b></div>", 0, 1],
  [D + "Blackjack</span><b>${Math.hypot(b.x-BJ.x,b.y-BJ.y).toFixed(1)} ly</b></div>", D + "Terra</span><b>${Math.hypot(b.x,b.y).toFixed(1)} ly</b></div>", 0, 1],
  ["Real X:Y positions in light years, centred on Blackjack; lines join worlds within one 30 ly jump.", "Real X:Y positions in light years; lines join worlds within one 30 ly jump. Click a system to see rings of distance around it.", 0, 1],
  ["Real X:Y positions in light years, centred on Sol; lines join worlds within one 30 ly jump.", "Real X:Y positions in light years, centred on Sol; lines join worlds within one 30 ly jump. Click a system to see rings of distance around it.", 0, 1],
  [".rg{fill:none;stroke:#1f3b32;stroke-dasharray:.6 1.4;stroke-width:.2}", ".rg{fill:none;stroke:#3a7565;stroke-dasharray:.6 1.4;stroke-width:.2}#atlas-root .rg.j{stroke:#d4a62a;stroke-opacity:.75}", 1, 1],
];
L.forEach(([x, y]) => { s = s.split(y).join(x); });
if (!UNDO) L.forEach(([x, y, a, b]) => { const p = s.split(x), n = p.length - 1; if (n < a || n > b) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 90)); s = p.join(y); });
fs.writeFileSync(f, s); console.log(f, 'rings', UNDO ? 'taken out' : 'applied', s.length - n0);

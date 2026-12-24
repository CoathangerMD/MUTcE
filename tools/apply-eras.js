// The date bar of the atlas: an era to choose, its years, and the months of a year that has several maps. For the single-user
// page and the LAN page.   node tools/apply-eras.js <page.html> [--undo]      (safe to run again; undo it before the other atlas tools)
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const A = '/* ===== era bar ===== */', B = '/* ===== end of era bar ===== */\n', AT = '/* ===== multiple stars ===== */', bar = x => fs.readFileSync(path.join(__dirname, 'era-bar.' + x), 'utf8').trim();
const X = "{const ph=$('#at-ph');if(!ph.firstChild)ph.innerHTML='<button type=\"button\" data-phstep=\"-1\" title=\"Earlier\" aria-label=\"Earlier phase\">◀</button><select id=\"at-phs\" aria-label=\"Date of the chart\">'+PHASES.map((p,i)=>`<option value=\"${i}\">${p.t}</option>`).join('')+'</select><button type=\"button\" data-phstep=\"1\" title=\"Later\" aria-label=\"Later phase\">▶</button>';const sl=$('#at-phs');if(sl)sl.value=V.ph}";
const Y = "{const q=$('#at-ph'),h=ERABAR(1);if(q.phh!==h){q.innerHTML=h;q.phh=h}}";
{ const i = s.indexOf(A), j = s.indexOf(B); if (i >= 0) { if (j < i) throw new Error(f + ': half a block'); s = s.slice(0, i) + s.slice(j + B.length); } }
s = s.replace(/\/\*er-css\*\/[^]*?\/\*er-end\*\//, '').split(Y).join(X);
if (/ERABAR/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
if (!UNDO) {
  for (const t of [X, AT]) if (s.split(t).length !== 2) throw new Error(f + ': found ' + (s.split(t).length - 1) + 'x: ' + t.slice(0, 80));
  s = s.replace(X, () => Y).replace(AT, () => A + '\n' + bar('js') + '\n' + B + AT).replace('</style>', () => '/*er-css*/' + bar('css') + '/*er-end*/</style>');
}
fs.writeFileSync(f, s); console.log(f, 'era bar', UNDO ? 'taken out' : 'applied', s.length - n0);

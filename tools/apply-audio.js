// Mission audio: a recording for the briefing and one for the debrief of every mission, with its waveform (audio.js, audio.css).
// node tools/apply-audio.js <page.html> [--undo]     (safe to run again; undo it before the other tools)
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const A = '/* ===== mission audio ===== */', B = '/* ===== end of mission audio ===== */\n', AT = 'function missionSheet(m){', file = x => fs.readFileSync(path.join(__dirname, 'audio.' + x), 'utf8').trim(), NET = /let ME=null,TOKEN=null/.test(s);
// [original, replacement, times on a single-user page, times on a table page]
const L = [
  ["intelligence…',4))));", "intelligence…',4)),audioSlot(m,'b')));", 1, 1],
  ["what is left unresolved…',5)),", "what is left unresolved…',5)),audioSlot(m,'d'),", 1, 1],
  ["consequences, loose ends…',5)),", "consequences, loose ends…',5)),audioSlot(m,'d'),", 1, 1],
  ["const data=JSON.stringify(S,null,1),name='comstar-unit-archive-'", "const data=await auArchive(S),name='comstar-unit-archive-'", 1, 1],
  ["msg('Archive ready')}", "msg('Archive ready.'+auLeft())}", 1, 1],
  ["msg('Records archived')}", "msg('Records archived.'+auLeft())}", 1, 1],
  ["$('#bk').value=data;msg('File archive unavailable here. Copy the text below')", "$('#bk').value=JSON.stringify(S,null,1);msg('File archive unavailable here. Copy the text below'+(auIds(S.missions).length?' (without the recordings)':''))", 1, 1],
  ["const {r,done}=pendingImport;", "const {r,done}=pendingImport,AF=r.audioFiles;delete r.audioFiles;", 1, 1],
  ["save();render();closeIr();done(r)});", "save();render();closeIr();done(r);auRestore(AF,S.missions)});", 1, 1],
  ["try{localStorage.removeItem('mercTracker')}catch(e){}\n  save();rsm.hidden=true;", "try{localStorage.removeItem('mercTracker')}catch(e){}auWipe();\n  save();rsm.hidden=true;", 1, 1],
  ["<p>Copy this text and keep it in a secure archive. To restore, paste archived text here and press Restore.</p>", "<p>Copy this text and keep it in a secure archive. To restore, paste archived text here and press Restore. Mission audio is not in the text; “Archive records” makes a file that holds it.</p>", 1, 1],
  ["el.matches('.mrow,.mfilter,.atlink,.atshow'))", "el.matches('.mrow,.mfilter,.atlink,.atshow')||!!el.closest('.aud'))", 0, 1],
  ["const data=JSON.stringify(out,null,1),name='mutce-single-user-save-'", "const data=await auArchive(out),name='mutce-single-user-save-'", 0, 1],
  ["$('#bkd').open=true;$('#bk').value=data;\n    alert(", "$('#bkd').open=true;$('#bk').value=JSON.stringify(out,null,1);\n    alert(", 0, 1],
  ["the unit dossier and your GM pilots.'", "the unit dossier and your GM pilots. Mission audio is not in it; use Archive records for a file with the recordings.'", 0, 1],
];
{ const i = s.indexOf(A), j = s.indexOf(B); if (i >= 0) { if (j < i) throw new Error(f + ': half a block'); s = s.slice(0, i) + s.slice(j + B.length); } }
s = s.replace(/\/\*au-css\*\/[^]*?\/\*au-end\*\//, ''); L.forEach(([x, y]) => { s = s.split(y).join(x); });
if (/audioSlot|auArchive/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
if (!UNDO) {
  L.forEach(([x, y, a, b]) => { const p = s.split(x), n = p.length - 1, w = NET ? b : a; if (n !== w) throw new Error(f + ': found ' + n + 'x, expected ' + w + ': ' + x.slice(0, 90)); s = p.join(y); });
  if (s.split(AT).length !== 2) throw new Error(f + ': no mission sheet');
  s = s.replace(AT, () => A + '\n' + file('js') + '\n' + B + AT).replace('</style>', () => '/*au-css*/' + file('css') + '/*au-end*/</style>');
}
fs.writeFileSync(f, s); console.log(f, 'mission audio', UNDO ? 'taken out' : 'applied', s.length - n0);

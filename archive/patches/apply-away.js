// Table pages: a player who comes back after an hour gets the sign-in terminal again (away.js).
// node tools/apply-away.js <page.html> [--undo]     (a single-user page is left alone. Apply it before apply-sync.js, undo it after.)
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
if (/let ME=null,TOKEN=null/.test(s)) {
  const JS = fs.readFileSync(path.join(__dirname, 'away.js'), 'utf8').trim(), A = '/* ===== away from the table ===== */', Z = '/* ===== end of away from the table ===== */';
  const L = [ // [text of the page, what takes its place]
    // the fine lines over the terminal: Safari's engine turns a very long row of them into wide bands, so they are drawn in pieces of 96 px
    ["rgba(0,0,0,.26) 2px,rgba(0,0,0,.26) 3px)}", "rgba(0,0,0,.26) 2px,rgba(0,0,0,.26) 3px);background-size:100% 96px}"],
    ["async function showJoin(msg){\n  stopTerm();\n  $('#fileref').textContent='ROM/MUTE/--/------';\n", "async function showJoin(msg){\n  stopTerm();const nth=showJoin.n=(showJoin.n||0)+1,away=!!AWAYUP; // away: a player who was here before, with their page underneath\n  if(!away)$('#fileref').textContent='ROM/MUTE/--/------';\n"],
    ["b.textContent='';document.body.classList.remove('player');\n  $('#tablebar').hidden=true;$('#feedbar').hidden=true;\n", "b.textContent='';if(!away){document.body.classList.remove('player');\n  $('#tablebar').hidden=true;$('#feedbar').hidden=true}\n"],
    ["let saved=(lsGet('mutceCallsign')||'').trim();", "let saved=(away?AWAYUP.n:lsGet('mutceCallsign')||'').trim();"],
    ["  say('> CONTACTING TABLE SERVER...');\n", "  say('> CONTACTING TABLE SERVER...');if(away){await tableThere();if(nth!==showJoin.n)return}\n"],
    ["  const sid=termSession();\n  const lines=", "  if(nth!==showJoin.n)return;if(away&&!L)awayRetry();\n  const sid=termSession();\n  const lines="],
    ["const go=async body=>{try{const r=await api('/api/join',{json:body});TOKEN=r.token;", "const go=async body=>{try{if(away&&await goOn(body))return;const r=await api('/api/join',{json:body});if(away)forget();TOKEN=r.token;"],
    ["()=>showJoin()));foot();return}", "()=>showJoin()));if(away&&ME)ctr.append(row('[C] CARRY ON WITHOUT IT','your page as you left it. Changes are sent once the table is back.',()=>goOn(ME)));foot();return}"],
    ["feedRender()}\nasync function boot(){", "feedRender();signedIn()}\nasync function boot(){"],
    ["if(!TOKEN){showJoin();return}\n", "if(!TOKEN){showJoin();return}\n  if(beenAway()&&hereNote()){awayOn(hereNote().n);return}\n  const first=!hereNote(); // no note yet: the first visit since the table learned this\n"],
    ["  try{await start()}catch(e){if(e.status===401){TOKEN=null;showJoin(", "  try{await start();if(first&&isPlayer()){lsDel(HEREKEY);awayOn(ME.name)}}catch(e){if(e.status===401){TOKEN=null;showJoin("],
    ["function signedOut(msg){\n  lsDel('mercToken');", "function signedOut(msg){forget();showJoin(msg)}\nfunction forget(){awayOff();lsDel(HEREKEY);lsDel('mercToken');"],
    ["{const lm=$('#leavem');if(lm)lm.remove()}showJoin(msg)}", "{const lm=$('#leavem');if(lm)lm.remove()}}"],
  ];
  const i = s.indexOf(A); if (i >= 0) { const j = s.indexOf(Z); if (j < i) throw new Error(f + ': half of the block is missing'); s = s.slice(0, i) + s.slice(j + Z.length + 1); }
  L.forEach(([x, y]) => { s = s.split(y).join(x); });
  if (/AWAYUP|HEREKEY/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
  if (!UNDO) L.concat([['\nboot();\n</script>', '\n' + JS + '\nboot();\n</script>']]).forEach(([x, y]) => { const p = s.split(x); if (p.length !== 2) throw new Error(f + ': found ' + (p.length - 1) + 'x: ' + x.slice(0, 80)); s = p.join(y); });
}
fs.writeFileSync(f, s); console.log(f, 'away', UNDO ? 'taken out' : 'applied', s.length - n0);

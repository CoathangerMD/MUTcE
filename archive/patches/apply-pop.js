// Table pages: the GM can open a text window on the players' screens (pop.js). Needs a table server that knows /api/pop; with an older one the button stays away.
// node tools/apply-pop.js <page.html> [--undo]     (a single-user page is left alone. Apply it after apply-crt.js, undo it before.)
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
if (/let ME=null,TOKEN=null/.test(s)) {
  const JS = fs.readFileSync(path.join(__dirname, 'pop.js'), 'utf8').trim(), A = '/* ===== pop-ups from the GM ===== */', Z = '/* ===== end of pop-ups from the GM ===== */', MONO = 'ui-monospace,Menlo,Consolas,"Liberation Mono",monospace';
  const SEATS = `<div id="seatm" class="modal" hidden><div class="jbox" role="dialog" aria-modal="true" aria-labelledby="seath"><div class="mh-strip"></div><div class="mbody" id="seatb"></div></div></div>\n`, SP = '#tablebar .sp{flex:1}\n';
  const L = [ // [text of the page, what takes its place]
    [SEATS, SEATS + `<div id="popm" class="modal" hidden><div class="jbox" role="dialog" aria-modal="true" aria-labelledby="poph"><div class="mh-strip"></div><div class="mbody" id="popb"></div></div></div>\n`],
    [SP, SP + `#popw{position:fixed;z-index:130;left:50%;top:24%;transform:translateX(-50%);width:400px;max-width:calc(100vw - 36px);max-height:58vh;overflow:auto;box-sizing:border-box;padding:18px 46px 17px 18px;background:#06120e;border:1px solid #35c9b0;border-left:4px solid #c9a227;box-shadow:0 0 26px rgba(53,201,176,.35),0 0 0 200vmax rgba(0,0,0,.6);color:#e6efe9;font:18px/1.5 ${MONO};cursor:pointer;animation:popin .2s ease-out}
#popw.long{font-size:15px}#popw .pop-t{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}#popw .pop-x{position:absolute;top:2px;right:2px;width:42px;height:42px;padding:0;background:transparent;border:0;color:#8fa59a;font:20px/1 ${MONO};cursor:pointer}
@keyframes popin{from{opacity:0;transform:translate(-50%,-14px)}to{opacity:1;transform:translate(-50%,0)}}@media (prefers-reduced-motion:reduce){#popw{animation:none}}
#popb textarea{width:100%;box-sizing:border-box;min-height:96px;background:#0b1f19;color:#cfeee3;border:1px solid #1f6f5f;border-radius:6px;padding:9px;font:16px/1.45 ${MONO};margin:0 0 10px;resize:vertical}
#popto{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}#popto .popc{margin:0;padding:8px 13px;min-height:40px;border-radius:20px;border-color:#1f6f5f;font-size:14px}#popto .popc.on{background:#35c9b0;color:#06120e;border-color:#35c9b0;font-weight:700}
.poprow{display:flex;flex-wrap:wrap;gap:10px;align-items:center}#popgo{font-weight:700}#popgo,#popshut{margin:0}#popgo:disabled{opacity:.5;cursor:default}#popsay{font-size:13px;color:#e8b84a}
.popi{border-top:1px solid #134b40;padding:10px 0 8px}.popi-t{white-space:pre-wrap;overflow-wrap:anywhere;max-height:5.6em;overflow:auto;line-height:1.4}.popi-s{display:flex;flex-wrap:wrap;gap:2px 12px;margin:6px 0;font-size:12px;color:#8fb5a8}.popi-s .ok{color:#7fe3c0}.popi-b button{padding:7px 12px;font-size:13px;margin:0 6px 0 0}
`],
    ["  if(ME.role==='gm')b.append(h('button',{type:'button',textContent:'Seats',on:{click:seatsModal}}));\n", "  if(ME.role==='gm')b.append(h('button',{type:'button',textContent:'Seats',on:{click:seatsModal}}));\n  if(ME.role==='gm'&&POPS!==null)b.append(h('button',{type:'button',title:'Open a text window on the players\\u2019 screens',textContent:'Pop-up',on:{click:popModal}}));\n"],
    ["  es.addEventListener('chat',e=>onChat(JSON.parse(e.data)));\n", "  es.addEventListener('chat',e=>onChat(JSON.parse(e.data)));\n  es.addEventListener('pops',e=>popIn(JSON.parse(e.data)));\n"],
    ["ADOPTED=true;remoteRender(true);feedRender()}", "ADOPTED=true;remoteRender(true);feedRender();popIn(d.pops)}"],
    ["$('#seatm').hidden=true;{const lm=", "$('#seatm').hidden=true;popReset();{const lm="],
    ["  tablebar();if(!$('#seatm').hidden)seatsModal()}\n// Private", "  tablebar();if(!$('#seatm').hidden)seatsModal();if(!$('#popm').hidden)popBar()}\n// Private"],
  ];
  const i = s.indexOf(A); if (i >= 0) { const j = s.indexOf(Z); if (j < i) throw new Error(f + ': half of the block is missing'); s = s.slice(0, i) + s.slice(j + Z.length + 1); }
  L.slice().reverse().forEach(([x, y]) => { s = s.split(y).join(x); });
  if (/popIn\(|popm|popReset/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
  if (!UNDO) L.concat([['\nboot();\n</script>', '\n' + JS + '\nboot();\n</script>']]).forEach(([x, y]) => { const p = s.split(x); if (p.length !== 2) throw new Error(f + ': found ' + (p.length - 1) + 'x: ' + x.slice(0, 80)); s = p.join(y); });
}
fs.writeFileSync(f, s); console.log(f, 'pop-ups', UNDO ? 'taken out' : 'applied', s.length - n0);

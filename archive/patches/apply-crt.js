// Table pages: the sign-in terminal hums like an old screen (crt.js), with a switch at its foot.
// node tools/apply-crt.js <page.html> [--undo]     (a single-user page is left alone. Apply it after apply-away.js, undo it before.)
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
if (/let ME=null,TOKEN=null/.test(s)) {
  const JS = fs.readFileSync(path.join(__dirname, 'crt.js'), 'utf8').trim(), A = '/* ===== screen hum ===== */', Z = '/* ===== end of screen hum ===== */', FOOT = '#joinm.term .t-foot{margin-top:8px;color:#8fa59a;font-size:10px;line-height:1.7;white-space:pre-line}\n';
  const L = [ // [text of the page, what takes its place]
    [FOOT, FOOT + `#joinm.term .jbox button.t-snd{display:block;margin:20px 0 -22px;padding:13px 12px 13px 0;background:transparent;border:0;border-radius:0;color:#8fa59a;font:11px ui-monospace,Menlo,Consolas,"Liberation Mono",monospace;text-align:left;cursor:pointer}
#joinm.term .jbox button.t-snd:hover{color:#c9a227}
#joinm.term .jbox button.t-snd:focus-visible{outline:2px solid #c9a227;outline-offset:2px}
`],
    ["const foot=()=>ctr.append(h('div',{class:'t-rule'", "const foot=()=>ctr.append(crtSwitch(),h('div',{class:'t-rule'"],
  ];
  const i = s.indexOf(A); if (i >= 0) { const j = s.indexOf(Z); if (j < i) throw new Error(f + ': half of the block is missing'); s = s.slice(0, i) + s.slice(j + Z.length + 1); }
  L.forEach(([x, y]) => { s = s.split(y).join(x); });
  if (/crtSwitch|t-snd/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
  if (!UNDO) L.concat([['\nboot();\n</script>', '\n' + JS + '\nboot();\n</script>']]).forEach(([x, y]) => { const p = s.split(x); if (p.length !== 2) throw new Error(f + ': found ' + (p.length - 1) + 'x: ' + x.slice(0, 80)); s = p.join(y); });
}
fs.writeFileSync(f, s); console.log(f, 'hum', UNDO ? 'taken out' : 'applied', s.length - n0);

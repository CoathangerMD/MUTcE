// Less work for the device, same look. The light in the header sweeps without the page being laid out again for every step, and the atlas runs one
// drawing loop (each redraw used to start another one), at 30 pictures a second at most and fewer on a slow device.
// node tools/apply-calm.js <page.html> [--undo]     (safe to run again; put it in after the other atlas tools, take it out before them)
const fs = require('fs'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const L = [
  ["@keyframes mhsweep{to{left:130%}}", "@keyframes mhsweep{to{transform:translateX(533.34%)}}"],
  ["function loop(ts){if(!RUN)return;const dt=Math.min(.05,(ts-last)/1000||0);last=ts;", `// Drawing may take half of the time, so taps and scrolling always get through. Full speed while you drag, zoom or scroll.
let LOOPS=0,TOOK=0,DREW=0,HOT=-1e9;['pointerdown','pointermove','wheel','touchmove'].forEach(x=>addEventListener(x,()=>{HOT=performance.now()},{passive:true,capture:true}));
function loop(ts){if(!RUN){LOOPS=0;return}if(DREW){TOOK=TOOK*.8+Math.min(1000,ts-DREW)*.2;DREW=0} // how long the last picture kept the browser busy
 if(performance.now()-HOT>400&&ts-last<Math.max(RM?200:31,TOOK>24?TOOK*2:0)){requestAnimationFrame(loop);return}
 const dt=Math.min(.4,(ts-last)/1000||0);last=ts;if(V.l==='pl'||V.l==='sys')DREW=ts;`],
  ["requestAnimationFrame(loop)},stop(){RUN=false}", "if(!LOOPS){LOOPS=1;requestAnimationFrame(loop)}},stop(){RUN=false}"],
];
L.forEach(([x, y]) => { s = s.split(y).join(x); });
if (/LOOPS/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
if (!UNDO) L.forEach(([x, y]) => { const p = s.split(x); if (p.length !== 2) throw new Error(f + ': found ' + (p.length - 1) + 'x: ' + x.slice(0, 90)); s = p.join(y); });
fs.writeFileSync(f, s); console.log(f, 'calm', UNDO ? 'taken out' : 'applied', s.length - n0);

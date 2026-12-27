// A click on the map no longer changes its date. The frame of the map carries a data-ph mark of its own (it is there for the colours), and the
// atlas took it for a date button, so a click anywhere on the map went to the first date.
// Usage: node apply-mapclick.js <page.html> [--undo]      Not needed on the private page.
const fs = require('fs'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8');
const X = '[data-a],[data-ph],', Y = '[data-a],button[data-ph],', a = UNDO ? Y : X, b = UNDO ? X : Y;
if (/let EO=6;/.test(s) || (s.includes(b) && !s.includes(a))) { console.log(f, 'nothing to do'); process.exit(0); }
if (s.split(a).length !== 2) throw new Error(f + ': found ' + (s.split(a).length - 1) + 'x: ' + a);
fs.writeFileSync(f, s.replace(a, () => b)); console.log(f, 'map click', UNDO ? 'as it was' : 'fixed');

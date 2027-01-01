// The jump route planner under the star chart: how long a trip takes, day by day.
// node tools/apply-route.js <page.html> [--undo] [--more <table.json>]     (safe to run again; put it in after the other atlas tools, take it out before them)
// route.js is the code, route.css the look, route-tech.json the tech rating (A best to F) of the systems with a recharge station, by year:
// "BC2897B3042" is B, C from 2897, B again from 3042. From MegaMek Data (C) The MegaMek Team, CC BY-NC-SA 4.0. --more adds systems only some pages have.
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'), m = process.argv.indexOf('--more'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const rd = x => fs.readFileSync(path.join(__dirname, x), 'utf8');
s = s.replace(/\/\*rt-css\*\/[\s\S]*?\/\*rt-end\*\/\n/, '').replace(/\/\* ===== jump routes ===== \*\/\n[\s\S]*?\/\* ===== end of jump routes ===== \*\/\n/, '').replace('<div id=\\"at-rt\\" hidden></div>', '');
if (/RTTECH|at-rt/.test(s)) throw new Error(f + ': part of an earlier planner is still in the page');
if (!UNDO) {
  const T = Object.assign({}, JSON.parse(rd('route-tech.json')), m > 0 ? JSON.parse(fs.readFileSync(process.argv[m + 1], 'utf8')) : {});
  const put = (a, b) => { const p = s.split(a); if (p.length !== 2) throw new Error(f + ': found ' + (p.length - 1) + 'x: ' + a.slice(0, 80)); s = p.join(b); };
  put('#atlas-root .at-date{background', '/*rt-css*/' + rd('route.css') + '/*rt-end*/\n#atlas-root .at-date{background');
  put('<aside id=\\"at-sd\\"></aside></div>', '<div id=\\"at-rt\\" hidden></div><aside id=\\"at-sd\\"></aside></div>');
  // a function, so that no $ in the code is taken for a pattern
  put('function secSvg(){const k=vb.w/100;', rd('route.js').replace('/*RTTECH*/{}', () => JSON.stringify(T)) + 'function secSvg(){const k=vb.w/100;');
}
fs.writeFileSync(f, s); console.log(f, 'route planner', UNDO ? 'taken out' : 'put in', s.length - n0);

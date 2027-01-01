// The star chart's positions, set to Sarna.net's exact coordinates where the chart was a fraction of a light-year off.
// Usage: node apply-positions.js page.html     Safe to run more than once.
const fs = require('fs'), path = require('path'), f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'), n = 0, miss = [];
const P = JSON.parse(fs.readFileSync(path.join(__dirname, 'sarna-positions.json'), 'utf8'));
for (const [k, [x, y]] of Object.entries(P)) {
  const q = JSON.stringify(k) + ',', i = (() => { for (let i = s.indexOf('[' + q); i >= 0; i = s.indexOf('[' + q, i + 1)) if (/^-?[\d.]+,-?[\d.]+,\[/.test(s.substr(i + 1 + q.length, 60))) return i; return -1 })();
  if (i < 0) { miss.push(k); continue }
  const j = i + 1 + q.length, m = /^-?[\d.]+,-?[\d.]+/.exec(s.substr(j, 60))[0], w = x + ',' + y;
  if (m !== w) { const [a, b] = m.split(',').map(Number); if (Math.hypot(a - x, b - y) > 1) throw new Error(k + ' would move too far'); s = s.slice(0, j) + w + s.slice(j + m.length); n++ }
}
fs.writeFileSync(f, s); console.log(f, 'positions', n, miss.length ? 'not on this chart: ' + miss.length : '');

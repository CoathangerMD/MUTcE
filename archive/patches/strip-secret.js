// Takes the secret systems out of a table page, using secret-systems.json. Run it last, after every data tool.
// Usage: node strip-secret.js page.html secret-systems.json
const fs = require('fs');
const [f, j] = process.argv.slice(2); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length, L = JSON.parse(fs.readFileSync(j, 'utf8'));
const q = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
L.forEach(({ s: { n } }) => {
  // the MMPL entry: from its key to the matching closing brace
  for (let i; (i = s.indexOf('"' + n + '":{"sp"')) >= 0;) { let k = s.indexOf('{', i), d = 0, str = false; for (; k < s.length; k++) { const c = s[k]; if (str) { if (c === '\\') k++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{') d++; else if (c === '}' && !--d) break; }
    s = s[k + 1] === ',' ? s.slice(0, i) + s.slice(k + 2) : s.slice(0, i - 1) + s.slice(k + 1); }
  s = s.replace(new RegExp('\\["' + q(n) + '",[^\\[\\]]*(?:\\[[^\\[\\]]*\\])?[^\\[\\]]*\\],?', 'g'), '');       // chart rows
  s = s.replace(new RegExp('"' + q(n) + '":(?:"[^"]*"|\\[[^\\[\\]]*\\]|-?[\\d.]+),?', 'g'), '');                 // owner and other small tables
  s = s.replace(new RegExp("\\n?[ \\t]*'" + q(n) + "':\\{[^{}]*(?:\\{[^{}]*\\}[^{}]*)*\\},?", 'g'), '');          // hand-written survey rows
});
// a system filed under another name: only its record goes, since that name can also belong to something else
L.forEach(({ m }) => (m || []).forEach(n => { for (let i; (i = s.indexOf('"' + n + '":{"sp"')) >= 0;) { let k = s.indexOf('{', i), d = 0, str = false; for (; k < s.length; k++) { const c = s[k]; if (str) { if (c === '\\') k++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{') d++; else if (c === '}' && !--d) break; }
  s = s[k + 1] === ',' ? s.slice(0, i) + s.slice(k + 2) : s.slice(0, i - 1) + s.slice(k + 1); } }));
s = s.replace(/\],\]/g, ']]'); // the comma left behind where the last row of a list went. Only after a row: ",]" also stands in the page's own code
fs.writeFileSync(f, s); console.log(f, 'stripped', s.length - n0);
L.forEach(x => x.a.forEach(n => { const c = s.split(n).length - 1; if (c) { const i = s.indexOf(n); console.log('  still there:', n, c + 'x', s.slice(Math.max(0, i - 80), i + 60).replace(/\n/g, ' ')); } }));

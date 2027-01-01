// Table pages: two people can change the same record at once, a dead link is noticed, and somebody else's change never disturbs your typing.
// node tools/apply-sync.js <page.html> [--undo]     (table pages only; a single-user page is left alone. Apply it last, undo it first.)
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const parts = x => { const o = {}; fs.readFileSync(path.join(__dirname, x), 'utf8').split(/^\/\/@ /m).slice(1).forEach(p => { const i = p.indexOf('\n'); o[p.slice(0, i).trim()] = p.slice(i + 1).replace(/\n$/, ''); }); delete o.end; return o; };
if (/let ME=null,TOKEN=null/.test(s)) {
  const A = parts('sync-old.js'), B = parts('sync.js');
  const swap = (from, to, must) => Object.keys(from).forEach(k => { const p = s.split(from[k]); if (p.length !== 2) { if (must) throw new Error(f + ': "' + k + '" found ' + (p.length - 1) + 'x'); return; } s = p.join(to[k]); });
  if (Object.keys(A).join() !== Object.keys(B).join()) throw new Error('sync.js and sync-old.js have different parts');
  if (s.includes('function takeField(')) swap(B, A, true);
  if (/takeField|onHb\(/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
  if (!UNDO) swap(A, B, true);
}
fs.writeFileSync(f, s); console.log(f, 'sync', UNDO ? 'taken out' : 'applied', s.length - n0);

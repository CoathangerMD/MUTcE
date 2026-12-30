// Star atlas mission sites: a "Move site" button for the GM, and a read-only site panel for players.
// Players already could not change a site (the table server refuses it), but their panel showed
// working-looking fields and a "Remove from map" button. Now only the GM sees site controls.
// Usage: node tools/apply-site-tools.js page.html [more pages]. Safe to run again.
const fs = require('fs');
const ED = "(typeof ATRO!=='function'||!ATRO())";
function patch(src) {
  let s = src;
  const ROW = '<div class="row"><button class="csbtn" data-a="ops">Open in Operations</button><button class="csbtn" data-a="del">Remove from map</button></div>';
  if (s.includes(ROW)) s = s.replace(ROW, '<div class="row"><button class="csbtn" data-a="ops">Open in Operations</button>${' + ED + '?`<button class="csbtn${V.assign===m.id?\' on\':\'\'}" data-a="move">${V.assign===m.id?\'Tap the new spot…\':\'Move site\'}</button><button class="csbtn" data-a="del">Remove from map</button>`:\'\'}</div>');
  else if (!s.includes('data-a="move"')) throw new Error('site panel buttons not found');
  const SD = "$('#at-sd').innerHTML=o}";
  if (!s.includes("$('#at-sd').querySelectorAll('[data-f]')")) {
    if (!s.includes(SD)) throw new Error('site panel end not found');
    s = s.replace(SD, "$('#at-sd').innerHTML=o;if(!" + ED + ")$('#at-sd').querySelectorAll('[data-f]').forEach(x=>{x.disabled=true})}");
  }
  if (!s.includes("d.a==='move'")) {
    const DEL = "else if(d.a==='del'){";
    if (!s.includes(DEL)) throw new Error('remove action not found');
    s = s.replace(DEL, "else if(d.a==='move'){if(!" + ED + ")return;const m=curM();if(!m)return;if(V.assign===m.id){V.assign=null;V.add=false;M.classList.remove('add')}else{V.assign=m.id;V.add=true;M.classList.add('add')}side()}\n  " + DEL);
  }
  // pages whose globe click has no "place an existing mission" step get one
  const NEWM = "else if(V.add){const m=newMission(null);";
  if (s.includes(NEWM) && !s.includes('else if(V.add&&V.assign){')) {
    s = s.replace(NEWM, "else if(V.add&&V.assign){const m=S.missions.find(x=>x.id===V.assign);V.assign=null;if(m)Object.assign(m,{sys:V.sys,pl:V.pl,lat:u.la,lon:u.lo});V.mid=m?m.id:null;V.add=false;M.classList.remove('add');save();side()}\n  " + NEWM);
    const ADD = "else if(d.a==='add'){";
    if (s.includes(ADD) && !s.includes("else if(d.a==='add'){V.assign=null;")) s = s.replace(ADD, ADD + 'V.assign=null;');
  }
  return s;
}
module.exports = { patch };
if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) { console.log('Usage: node tools/apply-site-tools.js page.html [more pages]'); process.exit(1); }
  for (const f of files) { const s = fs.readFileSync(f, 'utf8'), t = patch(s); if (t === s) { console.log(f + ' is already up to date.'); continue; } fs.writeFileSync(f, t); console.log('Updated ' + f); }
}

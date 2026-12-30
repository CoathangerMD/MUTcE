// Some systems on the chart have been renamed (the "(3130+)" labels, the Erit Cluster). Missions, contacts and
// points of interest saved under the old name are found under the new one. Saved data is not changed.
// node tools/apply-oldnames.js <page.html> [--undo]
// Safe to run again. Run it last, and run it with --undo before the other atlas tools, which look for the original text.
const fs = require('fs');
const f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
// [original, replacement, fewest, most]
const L = [
  ["/* end of secret systems */", "/* end of secret systems */\nconst SNM=n=>SYSA&&SYSA[n]&&!SYS.some(s=>s.n===n)?SYSA[n]:n; // the present name of a system that was renamed", 1, 1],
  ["S.missions.filter(m=>m.sys===s&&", "S.missions.filter(m=>SNM(m.sys)===s&&", 1, 1],
  ["S.missions.filter(m=>m.sys===V.sys&&", "S.missions.filter(m=>SNM(m.sys)===V.sys&&", 1, 1],
  ["S.missions.filter(x=>x.sys===s.n)", "S.missions.filter(x=>SNM(x.sys)===s.n)", 1, 1],
  ["S.missions.filter(x=>x.sys===V.sys&&", "S.missions.filter(x=>SNM(x.sys)===V.sys&&", 1, 1],
  ["S.missions.find(m=>m.sys===V.sys&&", "S.missions.find(m=>SNM(m.sys)===V.sys&&", 1, 1],
  ["if(m&&m.sys===V.sys&&", "if(m&&SNM(m.sys)===V.sys&&", 1, 1],
  ["q=m&&m.sys===V.sys&&", "q=m&&SNM(m.sys)===V.sys&&", 1, 1],
  ["V.sys===m.sys", "V.sys===SNM(m.sys)", 1, 1],
  ["V.sys=m.sys;", "V.sys=SNM(m.sys);", 3, 4],
  ["const q0=sysBy(sys);if(!q0)return;", "const q0=sysBy(sys);if(!q0)return;sys=q0.n;", 1, 1],
  ["HASP(m.sys,MPL(m))", "HASP(SNM(m.sys),MPL(m))", 0, 1],
  ["function MPL(m){if(!m||!m.pl)return m&&m.pl;", "function MPL(m){if(!m||!m.pl)return m&&m.pl;if(SNM(m.sys)!==m.sys)m={...m,sys:SNM(m.sys)};", 1, 1],
  ["LBN(m.sys)", "LBN(SNM(m.sys))", 1, 1],
  ["is pinned to ${E(m.sys)}", "is pinned to ${E(SNM(m.sys))}", 0, 1],
  ["' (on '+x.sys+' › '", "' (on '+SNM(x.sys)+' › '", 0, 1],
  ["p&&p.s===n", "p&&SNM(p.s)===n", 1, 1],
  ["p&&p.s!==n", "p&&SNM(p.s)!==n", 1, 1],
  ["mpl:MPL,focus:FOCUS,", "mpl:MPL,sn:SNM,focus:FOCUS,", 1, 1],
  ["link(m.sys+' › '", "link((ATLAS.sn?ATLAS.sn(m.sys):m.sys)+' › '", 1, 1],
  ["m => m.sys === a.sys", "m => ATLAS.sn(m.sys) === a.sys", 0, 3],
  ["' \\u00b7 ' + m.sys + ' \\u203a '", "' \\u00b7 ' + ATLAS.sn(m.sys) + ' \\u203a '", 0, 1],
  ["Object.keys(PL).forEach(k=>{if(!sysBy(k))return;", "Object.keys(PL).forEach(k=>{if(SNM(k)!==k||!sysBy(k))return;", 1, 1],
  // a hidden system filed under another name: only a seat that may see the system is told
  ["PL[s.n]=x.p;SECRET.push(s.n);ch=1", "PL[s.n]=x.p;SECRET.push(s.n);if(s.was)(SYSA=SYSA||{})[s.was]=s.n;ch=1", 1, 1],
  ["delete PL[n];SECRET.splice(SECRET.indexOf(n),1);ch=1", "delete PL[n];SECRET.splice(SECRET.indexOf(n),1);if(SYSA)Object.keys(SYSA).forEach(k=>{if(SYSA[k]===n)delete SYSA[k]});ch=1", 1, 1],
];
L.forEach(([x, y]) => { s = s.split(y).join(x); });
if (/\bSNM\b|ATLAS\.sn\b/.test(s)) throw new Error(f + ': an earlier version of this change is still in the page');
if (!UNDO) L.forEach(([x, y, a, b]) => { const p = s.split(x), n = p.length - 1; if (n < a || n > b) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 80)); s = p.join(y); });
fs.writeFileSync(f, s); console.log(f, 'old names', UNDO ? 'taken out' : 'applied', s.length - n0);

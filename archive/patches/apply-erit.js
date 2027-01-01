// The chart had one dot for the Erit Cluster. Sarna names four settled systems in it, so the other three get a place of their own
// inside the Dark Nebula. Their planets come from audit/erit.py. Safe to run more than once.
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const A = '/* ===== Erit Cluster ===== */', B = '/* ===== end of Erit Cluster ===== */', H = (s.match(/const BJ=[^;]{1,60};/) || ['?'])[0];
const at = JSON.parse(process.argv[3]);
const code = `${A}
{const e=SYS.find(s=>s.n==='Erit Cluster');if(e)Object.entries(${JSON.stringify(at)}).forEach(([n,[x,y]])=>{if(!SYS.some(s=>s.n===n))SYS.push({n,x,y,k:'d',sp:'',rc:'',st:'',o:e.o.slice(),core:false,lost:null})})}
${B}
`;
const i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + s.slice(s.indexOf(B, i) + B.length + 1);
if (s.split(H).length !== 2) throw new Error(f + ': no chart');
s = s.replace(H, () => code + H); fs.writeFileSync(f, s); console.log(f, 'Erit Cluster', s.length - n0);

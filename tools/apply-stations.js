// Stations and recharge points by year: a station shows only in the years it stood, one that circles a planet or moon is
// drawn beside it, and the recharge station line follows the date on the map. Data from apply-mm-data.js (yr, sof, nts, sh, sn).
// Runs after apply-bodies.js. Safe to run more than once.
const A = '/* ===== stations by year ===== */', B = '/* ===== end of stations by year ===== */';
const CH = [
  ["plOf=n=>PL[n]||[]", "plOf=n=>{const P=PL[n]||[];return P.some(p=>p.yr)?P.filter(STNON):P}"],
  ["function sysSvg(){const s=sysBy(V.sys),", "function sysSvg(){plOf(V.sys).forEach(p=>{if(p.stn)p.rxs=0});const s=sysBy(V.sys),"],
  ["o+=`${p.fix?`<line x1=\"400\" y1=\"${p.fix[1]<300?272:342}\" x2=\"400\"", "o+=`${p.sat?'':p.fix?`<line x1=\"400\" y1=\"${p.fix[1]<300?272:342}\" x2=\"${p.fix[0]}\""],
  ["(p.stn?STNG(sz,p.L)+(n?", "(p.stn&&p.sat?STNSM(p,n):p.stn?STNG(sz,p.L)+(n?"],
  ["`<text class=\"lb\" y=\"${sz+(p.mof?24:13)}\" text-anchor=\"middle\" font-size=\"10\">${E(p.n)}", "`<text class=\"lb\"${p.stn&&p.sat?' x=\"19\" y=\"4\" font-size=\"9\" opacity=\".85\"':` y=\"${sz+(p.mof?24:13)}\" text-anchor=\"middle\" font-size=\"10\"`}>${E(MAPN(p))}"],
  ["(p.fix?' · '+STNW[p.stn].toLowerCase():'')", "(p.fix&&!p.sat?' · '+STNW[p.stn].toLowerCase():'')"],
  ["</text></g>`});return o}", "</text></g>`});return o+RCSVG(s)}"],
  ["const p=P[+g.dataset.i];if(p.fix){", "const p=P[+g.dataset.i];if(p.stn&&p.sat){STNTICK(g,p,P);return}if(p.fix){"],
  ["<b>${s.rc}</b></div>${s.st?`<div class=\"k\"><span>Recharge station</span><b>${s.st}</b></div>`:''}", "<b>${s.rc}</b></div>${RCS(s)?`<div class=\"k\"><span>Recharge station</span><b>${E(RCS(s))}</b></div>`:''}"],
  ["p.stn?STNW[p.stn].toLowerCase():'',", "p.stn?STNAT(p):'',"],
  ["['Location',p.stn?STNW[p.stn]:null]", "['Location',p.stn&&!p.sat?STNW[p.stn]:null]"],
  ["if(p.note)o+=`<p class=\"hint\">${E(p.note)}</p>`;", "if(PNOTE(p))o+=`<p class=\"hint\">${E(PNOTE(p))}</p>`;"],
  ["o+=MOONLIST(V.sys,p);", "o+=MOONLIST(V.sys,p)+STNLIST(V.sys,p);"],
  // a mission at a station still opens in a year when the station is not there
  ["||MFND(V.sys,V.pl)", "||MFND(V.sys,V.pl)||(PL[V.sys]||[]).find(p=>p.stn&&p.n===V.pl)"],
  // moons: MegaMek's named ones that have no page of their own are listed by name
  ["((p.mo&&p.mo.length)||'none listed')", "(MNT(p)||'none listed')"],
  ["(MNT(p)||'none listed')+(p.minor?', plus '+p.minor+' minor and irregular moons':'')]", "(MNT(p)||'none listed')]"],
  ["['Known moons',p.mt],", "['Moon names',p.mn&&p.mn.split('|').join(', ')],['Known moons',p.mt],"],
  ["if(P.minor){const r2=rng(", "if(P.minor||P.mn){const r2=rng("],
  ["i<Math.min(P.minor,70)", "i<Math.min((P.minor||0)+(P.mn?P.mn.split('|').length:0),70)"],
  ["font-size=\"9\" style=\"fill:#7d968c\">+${P.minor} MINOR AND IRREGULAR MOONS</text>", "font-size=\"9\" style=\"fill:#7d968c\">${E(MNT({...P,mo:[]})).toUpperCase()}</text>"],
  // independent worlds take no side when the Clan border is drawn
  ["if(!f||f==='AB'||f==='UN'||!FAC[f])return 0;", "if(!f||f==='AB'||f==='UN'||f==='IND'||!FAC[f])return 0;"],
  ["if(f!=='UN'&&f!=='AB')return;", "if(f!=='UN'&&f!=='AB'&&f!=='IND')return;"],
  ["if(!z[i]&&TRUEO(s,ph)==='UN')z[i]=1", "if(!z[i]&&/^(UN|IND)$/.test(TRUEO(s,ph)))z[i]=1"],
];
const late = y => CH.reduce((t, [a, b]) => t.split(a).join(b), y);
module.exports = { CH, late };
if (require.main === module) {
  const fs = require('fs'), f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
  const code = `${A}
// the year on the map: the first four figures in the name of the date chosen
function ATY(){try{const p=typeof PHV==='function'?PHV():PHASES[V.ph],m=/\\d{4}/.exec(p&&p.t||'');return m?+m[0]:3050}catch(e){return 3050}}
function STNON(p){if(!p.yr)return true;const y=ATY();return p.yr.some(r=>y>=r[0]&&y<r[1])}
function ATYR(L){if(!L)return undefined;const y=ATY();let v;L.forEach(r=>{if(r[0]<=y)v=r[1]});return v}
// what the invasion did to a world stays off its card until the map on show, or an earlier one, has that world in Clan hands
const INVN={Romulus:['JF',/The Clan invasion left[^]*?as a warning\\.\\s*/],Constance:['GB',/In April 3050 the defenders[^]*?Clan invaders\\.\\s*/],Idlewind:['CSJ',/\\s*In the Clan invasion, Smoke[^]*?street by street\\./]};
function FELL(n,c){if(typeof V49==='function'&&V49())return false;const s=sysBy(n);if(!s||!s.o)return false;for(let i=0;i<=V.ph;i++)if(TRUEO(s,i)===c)return true;return false}
const PNOTE=p=>{let t=(p.nts?ATYR(p.nts):p.note)||'';const L=INVN[p.n];if(t&&L&&!FELL(p.n,L[0]))t=t.replace(L[1],'').trim();return(p.stn&&!STNON(p)?'Not standing in '+ATY()+'. ':'')+t};
const STNAT=p=>p.sat?(/^Asteroid s/.test(p.ty)?'shares the orbit of ':'in orbit of ')+p.sat.replace(/ \\(.*/,''):STNW[p.stn].toLowerCase();
const RCN={Z:'Zenith',N:'Nadir'};
// moons in words, and the short name a planet carries on the system map
const MNT=p=>{const n=((p.mo&&p.mo.length)||0)+(p.mn?p.mn.split('|').length:0);return n?n+(p.minor?', plus '+p.minor+' minor and irregular moons':(p.mo&&p.mo.length?'':n>1?' moons':' moon')):p.minor?p.minor+' minor and irregular moons':''};
const MAPN=p=>p.cw||!/ \\([^)]* [IVX]+\\)$/.test(p.n)?p.n:p.n.replace(/ \\(.*/,'');
// recharge stations: letters by year. Z zenith, N nadir, L a named place, X present but the jump point was not recorded
function RCS(s){if(!s.sh)return s.st||'';const c=ATYR(s.sh);if(c==null)return'';if(!c)return'None';const n=s.sn||{};return[...c].map(k=>k==='L'?'At the '+n.L:k==='X'?'Yes, jump point not recorded':RCN[k]+(n[k]?' ('+n[k]+')':'')).join(', ')}
function RCSVG(s){if(!s.sh||!s.sp)return'';const P=plOf(s.n),n=s.sn||{};return[...(ATYR(s.sh)||'')].map(k=>{const w={Z:'zenith',N:'nadir'}[k];if(!w||P.some(p=>p.stn===w&&(p.n===n[k]||/recharge/i.test(p.ty))))return'';const x=P.some(p=>p.stn===w)?606:400,y=k==='Z'?52:520;
 return\`<line x1="400" y1="\${y<300?272:342}" x2="\${x}" y2="\${y<300?y+31:y-11}" stroke="#5d7a70" stroke-dasharray="2 5" stroke-opacity=".55"/><g transform="translate(\${x} \${y})" class="rcs">\${STNG(5,'#8fa8a0')}<text class="lb" y="17" text-anchor="middle" font-size="9" opacity=".85">\${E(n[k]?n[k]+' · ':'')}\${RCN[k]} recharge station</text></g>\`}).join('')}
const STNSM=(p,n)=>'<circle r="13" fill="transparent"/>'+STNG(4.6,p.L)+(n?\`<circle cx="0" cy="-12" r="6.5" fill="#d4a62a"/><text x="0" y="-8.8" font-size="8.5" text-anchor="middle" fill="#06120e">\${n}</text>\`:'');
// a station that circles a planet moves with it; one at a moon is drawn beside the moon's planet
function STNTICK(g,p,P){const q=P.find(q=>q.n===p.sat)||P.find(q=>(q.mo||[]).includes(p.sat));if(!q)return;const a=q.a+V.t*.5/Math.pow(q.rx/100,1.5),L=P.filter(o=>o.stn&&(o.sat===p.sat||(q.mo||[]).includes(o.sat)||o.sat===q.n)),k=L.indexOf(p),x=400+q.rx*Math.cos(a),y=300+q.ry*Math.sin(a),d=(q.sz||11)+(q.mark?22:17),l=x>600,h=-d*.35-(k-(L.length-1)/2)*-15+(L.length>1?4:0);
 g.setAttribute('transform',\`translate(\${x+(l?-d:d)*SYK()} \${y+h*SYK()}) scale(\${SYK()})\`);const t=g.querySelector('text.lb');if(t&&t.getAttribute('text-anchor')!==(l?'end':'start')){t.setAttribute('text-anchor',l?'end':'start');t.setAttribute('x',l?-13:13)}}
function STNLIST(sys,p){if(p.stn)return'';const L=plOf(sys).filter(q=>q.stn&&q.sat===p.n);return L.length?\`<div class="sh">In orbit</div>\`+L.map(q=>\`<div class="prow" data-enterp="\${E(q.n)}"><b>\${E(q.n)}</b><small>\${E([q.ty,mc(sys,q.n)+' site(s)'].join(' · '))}</small></div>\`).join(''):''}
${B}
`;
  const i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + s.slice(s.indexOf(B, i) + B.length + 1);
  const m = '/* ===== end of stations, clusters and moons ===== */\n'; if (s.split(m).length !== 2) throw new Error(f + ': no station block');
  s = s.replace(m, () => m + code);
  for (const [a, b] of CH) { if (s.includes(b)) continue; const n = s.split(a).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + a.slice(0, 90)); s = s.replace(a, () => b); }
  fs.writeFileSync(f, s); console.log(f, 'stations', s.length - n0);
}

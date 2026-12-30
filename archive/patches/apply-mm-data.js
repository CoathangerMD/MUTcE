// Planet and star data from Sarna.net and MegaMek Data (C) The MegaMek Team, CC BY-NC-SA 4.0. Sarna wins where
// they disagree. A body is made up only where Sarna needs a planet that MegaMek does not have.
// Melville always keeps its own data, and so does Blackjack on the private builds.
// Usage: node apply-mm-data.js page.html data.json [--keep-core]   (--keep-core on the private campaign builds)
const fs = require('fs');
const [f, dataFile] = process.argv.slice(2), KEEP = process.argv.includes('--keep-core');
let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const data = fs.readFileSync(dataFile, 'utf8');
const A = '/* ===== canon planet data ===== */', B = '/* ===== end of canon planet data ===== */';
// the hidden system is only renamed on the page that has it, so its real name is not in the others
const REN = JSON.stringify([['Erit Cluster', 'Drovahchein']].concat(/\["Dark Nebula",-?[\d.]+,-?[\d.]+,\[/.test(s) ? [['Dark Nebula', 'Camelot Command']] : []));
const code = `${A}
// Planet and star data: MegaMek Data (C) The MegaMek Team, CC BY-NC-SA 4.0 (github.com/MegaMek/mm-data),
// corrected from Sarna.net (CC BY-NC-SA). Fields with no sourcebook behind them are marked as estimates.
const MMPL=${data},PLA={};
{const ROM=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII','XXIII','XXIV','XXV'],
 LF=['None','Microbes','Plants','Insects','Fish','Amphibians','Reptiles','Birds','Mammals','Intelligent life'],
 PRS=['Vacuum','Trace','Thin','Low','Standard','High','Very high'],ATM=['no atmosphere','breathable','tainted','tainted, caustic','toxic','toxic, caustic'],
 COL={earth:'#5f8f9a',mars:'#b5653f',mercury:'#9a8f86',venus:'#e0c27a',jupiter:'#c9a070',saturn:'#d9c08a',uranus:'#9fd0d8',neptune:'#5f86c8',G:'#c9a070',I:'#8fb4d8',hell:'#c9552a',greenhouse:'#d9b56a',frozen:'#cfe3ee',wet:'#4f7fa8',dry:'#c99a52',green:'#6f9a6a',badwater:'#7f9a7a',rock:'#a9805f',barren:'#8f8f86'},
 SZ={G:15,I:13,S:11,T:9,D:6};
 const ty=(c,t,w,pr)=>{const k=c[0],big=k==='S'?' (super-earth)':k==='D'?' (dwarf)':'';let ic=c.slice(1);ic={earth:'green',venus:'greenhouse',mars:'rock',mercury:'barren',jupiter:'gasg',saturn:'gasg',uranus:'iceg',neptune:'iceg'}[ic]||ic;
  if(k==='A')return'Asteroid';if(k==='G'||ic==='gasg')return'Gas giant';if(k==='I'||ic==='iceg')return'Ice giant';
  if(ic==='hell')return'Molten lava world'+big;if(ic==='greenhouse')return'Greenhouse world'+big;if(ic==='frozen')return'Frozen ice world'+big;
  if(['green','wet','dry','badwater'].includes(ic)&&w!=null){if(w>=80)return'Ocean world'+big;if(w<20)return'Arid desert world'+big;if(t!=null&&t>=38&&w<35)return'Arid terrestrial world'+big;if(t!=null&&t>=32&&w>=40)return'Tropical terrestrial world'+big;if(t!=null&&t<5)return'Cold terrestrial world'+big;return'Temperate terrestrial world'+big}
  if(['green','wet','dry','badwater'].includes(ic))return'Temperate terrestrial world'+big;
  if(t!=null&&t>150)return'Scorched airless world'+big;if(pr!=null&&pr<=1)return(t!=null&&t<-50?'Cold airless rocky world':'Airless rocky world')+big;return(t==null||t<-15?'Cold desert world':t>55?'Scorched desert world':'Barren desert world')+big};
 const pop=n=>n>=1e9?(n/1e9).toFixed(1)+' billion':n>=1e7?Math.round(n/1e6)+' million':n>=1e6?(n/1e6).toFixed(1).replace('.0','')+' million':n>=1e4?Math.round(n/1e3)+' thousand':n>=1e3?String(Math.round(n/100)*100).replace(/(\\d)(\\d{3})$/,'$1,$2'):String(n);
 const ORDW=['','1st','2nd','3rd'];const ord=n=>ORDW[n]||n+'th';
 const xp=(sn,a)=>{const [nm,pos,au,c,g,pr,at,t,w,li,mo,minor,lm,cap,pp,hpg,m,ring,ov0]=a,ov=ov0||{},canon=!!(m&1)||!!ov.canon,k=c[0],o={pos,au,doc:true};
  if(k==='A'&&!ov.canon){Object.assign(o,{belt:true,n:nm||'Asteroid belt',use:'Asteroid belt · orbit '+pos,mo:[]});return o}
  if(ov.uns)return Object.assign(o,{n:ov.n||nm||sn+' '+(ROM[pos]||pos),ty:'Planet, not surveyed',uns:1,L:'#7f8d88',sz:8,w:null,mo:[]}); // counted by Sarna, described by nobody
  o.n=ov.n||nm||sn+' '+(ROM[pos]||pos);o.ty=ov.ty||ty(c,t,w,pr);o.L=(/^Ocean/.test(o.ty)?'#4f7fa8':/^Arid/.test(o.ty)?'#c99a52':/^Tropical/.test(o.ty)?'#5f9a5a':/^Cold (terrestrial|arid)/.test(o.ty)?'#8fa8a0':/^Temperate/.test(o.ty)?'#6f9a6a':null)||COL[c.slice(1)]||COL[k]||'#8f8f86';o.sz=SZ[k]||9;
  if(g!=null)o.g=g.toFixed(2);if(pr!=null)o.at=PRS[pr]+(pr>0&&at!=null?' ('+ATM[at]+')':'');
  const gas=k==='G'||k==='I'||/gasg|iceg/.test(c);if(gas)o.gas=1;if(t!=null)o.tp=(canon&&!gas?'':'About ')+String(t).replace('-','−')+(gas?'°C at the cloud tops':'°C'+(at===1||at===2?' equatorial':' at the equator'));o.w=w==null?0:w;if(gas){o.g=(g!=null?g.toFixed(2):'1.00')+' g (at the 1-bar level)';o.at='Hydrogen and helium'+(k==='I'||/iceg/.test(c)?' with methane':'')}
  if(pr===0&&!gas)o.at='None (vacuum)';else if(at===4&&!gas)o.at=PRS[pr]+' (unbreathable)';else if(at===5&&!gas)o.at=PRS[pr]+' (unbreathable, corrosive)'
  if(li!=null&&(canon||li>0))o.li=LF[li];o.mo=mo||[];if(minor)o.minor=minor;if(ov.mn)o.mn=ov.mn;const lv=(lm||[]).filter(x=>x!=='None');if(lv.length)o.lm=lv;if(cap)o.cap=cap;if(ring)o.ring=1;
  if(pp)o.pp='About '+pop(pp);if(hpg&&hpg!=='X')o.hpg=hpg;
  ['g','at','tp','cap','pp','note','jp','dome'].forEach(x=>{if(ov[x])o[x]=ov[x]});if(o.tp)o.tp=o.tp.replace(/ (equatorial|at the equator)/,'').replace(/(^|[ (–])-(?=\\d)/g,'$1−');
  if(ov.ty)o.ty=ov.ty;if(ov.od)o.od=ov.od;if(ov.mof)o.mof=ov.mof;if(ov.stn){o.stn=ov.stn;if(ov.sof)o.sat=ov.sof;if(ov.yr)o.yr=ov.yr;if(ov.nts)o.nts=ov.nts;o.pos=0;o.au=null;o.w=null;o.L='#9fb0ba';o.sz=9;delete o.at}
  if(canon&&!ov.stn&&(pp||ov.pp||at===1))o.mark=(pp||ov.pp)?'Inhabited world':'Habitable world';
  if(canon)o.cw=1;if(ov.L)o.L=ov.L;if(ov.lost)o.lost=1;if(ov.inh)o.mark='Inhabited world';
  if(ov.ms)o.mb=ov.ms.map(r=>{const q=xp(sn,r);q.sat=o.n;if(q.mark)q.mark=q.mark.replace('world','moon');return q}); // named moons, each a place of its own
  return o};
 const OWK=PHASES.map(p=>({'May 3050':'May','Jun 3050':'Jun'})[p.b]||p.b); // who held it, corrected from Sarna's dated lists
 SYS.forEach(sy=>{const d=MMPL[sy.n];if(!d)return;const old=PL[sy.n]||[];
  if(sy.n==='Melville'||(${KEEP}&&sy.n==='Blackjack')){d.p.forEach(a=>{const w=xp(sy.n,a);(w.mb||[]).forEach(q=>{const h=old.find(x=>(x.mo||[]).includes(q.n));if(h){q.sat=h.n;(h.mb=h.mb||[]).push(q)}})});return} // the campaign's own systems keep their own data
  if(d.oo&&sy.o)for(const k in d.oo){const i=OWK.indexOf(k);if(i>=0)sy.o[i]=d.oo[k]}
  if(d.sl)sy.sl=1;if(d.fl&&sy.lost!=null){const i=OWK.indexOf('Late 3050');if(i>=0){sy.lost=i;sy.w=d.fl}}
  if(d.nl){sy.lost=null;delete sy.w} // still held when the invasion halted
  if(d.cl)sy.cl=d.cl;
  if(d.sp)sy.sp=d.sp;delete sy.spe;if(d.rc)sy.rc=d.rc;delete sy.st;delete sy.sh;delete sy.sn;if(d.sh)sy.sh=d.sh;if(d.sn)sy.sn=d.sn;if(d.st&&d.st!=='None')sy.st=d.st;if(d.n)sy.pn=d.n;if(d.lb&&!SYS.some(q=>q!==sy&&(q.lb||q.n)===d.lb))sy.lb=d.lb;if(d.kd){sy.kd=d.kd;sy.kn=d.kn;if(!d.sp){delete sy.sp;delete sy.rc;delete sy.st}}
  if(d.knt)Object.defineProperty(sy,'kn',{enumerable:true,configurable:true,get(){const y=typeof ATY==='function'?ATY():3050;let r='';d.knt.forEach(k=>{if(k[0]<=y)r=k[1]});return r}}); // what the card says changes with the year on the map
  const nw=d.p.map(a=>xp(sy.n,a));
  if(sy.n==='Sol'){ // Sol keeps its real maps, moons and orbits; the settled worlds take the canon survey values
   nw.forEach(p=>{const q=old.find(x=>p.n.replace(/ \\(.*/,'')===x.n);if(!q||!['Terra','Mars','Venus'].includes(q.n))return;['g','at','tp','w','li','cap','pp','hpg','jp','lm'].forEach(k=>{if(p[k]!=null)q[k]=p[k]});if(q.n==='Mars')q.ty='Arid terrestrial world';if(q.n!=='Terra'){q.mark='Inhabited world';delete q.hab;delete q.cond;delete q.use}});if(d.sx)old.forEach(q=>Object.assign(q,d.sx[q.n]||{}));PL[sy.n]=old.filter(q=>!q.stn).concat(nw.filter(p=>p.stn));return}
  // carry the lore notes and hedgehog defences over, and remember where the old planet names went
  const main=nw.find(p=>p.mark)||nw.find(p=>p.cw),num=n=>(/ ([IVX]+)\\)?$/.exec(n)||[])[1],al={};
  old.forEach(q=>{if(q.belt)return;let p=q.mark?(nw.find(p=>p.cw&&p.n===q.n)||nw.find(p=>p.cw&&num(p.n)&&num(p.n)===num(q.n))||main):nw.find(p=>p.n===q.n)||nw.find(p=>!p.belt&&!p.cw&&p.pos===q.pos)||nw.find(p=>!p.belt&&!p.cw)||main;if(!p)return;
   if(p.n!==q.n)al[q.n]=p.n;if(q.mark){if(q.hedge)p.hedge=1;if(q.note&&!p.note&&!/^Records disagree/.test(q.note))p.note=q.note}});
  if(Object.keys(al).length)PLA[sy.n]=al;
  PL[sy.n]=nw});}
// futLabel: a system label that also carries a name from after 3067 shows only the older one
SYS.forEach(s=>{const m=/^(.*?) \\((.+) \\((\\d{4})\\+\\)\\)$/.exec(s.n);if(!m||+m[3]<=3067)return;const old=s.n;let n=m[1];if(SYS.some(x=>x.n===n))n+=' (Rim Worlds)';(SYSA=SYSA||{})[old]=n;PL[n]=PL[old];if(PLA[old])PLA[n]=PLA[old];s.n=n});
${REN}.forEach(([a,b])=>{const s=SYS.find(s=>s.n===a);if(!s)return;(SYSA=SYSA||{})[a]=b;PL[b]=PL[a];if(PLA[a])PLA[b]=PLA[a];s.n=b;if(s.lb===b)delete s.lb}); // a chart name that turned out to be something else
if(typeof TRUEFILL==='function')TRUEFILL(TRUEINF); // the owners above replace the old ones
// Where a mission saved before the canon data sits now. Missions placed since then carry pv, so they stay exactly where they were put.
// Orbit sizes for the system view: spread over the screen by distance on a log scale, never closer than the planets are wide.
function ORBX(P){const n=P.length,A=P.map(p=>p.au||0);if(!n||A.some(a=>a<=0))return null;const lo=Math.min(...A),hi=Math.max(...A);if(n===1)return[170];const lim=365,st=n>9?62:78,gap=Math.min(34,(lim-st)/(n-1)),o=A.map((a,i)=>[a,i]).sort((a,b)=>a[0]-b[0]),r=[];
 let last=-1e9;o.forEach(([a,i],k)=>{const f=hi>lo?Math.log(a/lo)/Math.log(hi/lo):k/(n-1);last=Math.max(last+gap,st+f*(Math.min(lim,st+55*(n-1)+40)-st));last=Math.min(last,lim-gap*(n-1-k));r[i]=Math.round(last)});return r}
function MPL(m){if(!m||!m.pl)return m&&m.pl;const L=PL[m.sys]||[],a=(PLA[m.sys]||{})[m.pl];if(!m.pv&&a)return a;if(L.some(p=>p.n===m.pl)||MFND(m.sys,m.pl))return m.pl;
 const r=L.find(p=>p.n.endsWith(' ('+m.pl+')'));if(r)return r.n; // 'Tharkad I' is now 'Durant (Tharkad I)'
 const c=((MMPL[m.sys]||{}).al||{})[m.pl];if(c&&L.some(p=>p.n===c))return c;
 const b=m.pl.replace(/ \\(.*/,''),q=L.find(p=>p.cw&&p.n.replace(/ \\(.*/,'')===b)||L.find(p=>p.mark)||L.find(p=>!p.belt);return q?q.n:m.pl}
${B}
`;
const i = s.indexOf(A);
if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(B, i) + B.length + 1);
else { const M = '/* ===== multiple stars ===== */'; if (!s.includes(M)) throw new Error(f + ': no anchor'); s = s.replace(M, () => code + M); }
const fix = (x, y, many) => { if (y.includes(x) && s.includes(y)) return; const n = s.split(x).length - 1; if (!n) { if (s.includes(y)) return; throw new Error(f + ': not found: ' + x.slice(0, 80)); } if (n > 1 && !many) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 80)); s = s.split(x).join(y); };
const swap = (list, y) => { if (s.includes(y)) return; const x = list.find(z => s.includes(z)); if (!x) throw new Error(f + ': none found for ' + y.slice(0, 70)); s = s.replace(x, () => y); };
// cards: no source or estimate labels
swap(["['Survey status',p.sv||(p.g?'Confirmed':null)],['Estimated values',p.ev],['Sources differ',p.sd]", "['Survey status',p.sv||(p.g?'Confirmed':null)],['Estimated values',p.ev]", "['Survey status',p.g?'Confirmed':null]"], "['Survey status',p.uns?'Not surveyed':p.g?'Confirmed':null]");
swap(["const bdg=p=>p.doc===false?'<span class=\"mst planned\">no survey</span>':'<span class=\"mst success\">confirmed</span>';"], "const bdg=p=>p.doc===false||p.uns?'<span class=\"mst planned\">not surveyed</span>':'<span class=\"mst success\">confirmed</span>';");
if (s.includes("${s.sp}${s.spe?' (estimate)':''}")) s = s.split("${s.sp}${s.spe?' (estimate)':''}").join('${s.sp}');
swap(["['Surface water',p.wt||(p.w!=null&&p.w!==''?(p.xt?'About '+p.w+'% (estimate)':p.w+'%'):null)]", "['Surface water',p.w?(p.xt?'About '+p.w+'% (estimate)':p.w+'%'):null]"], "['Surface water',p.w!=null&&p.w!==''&&!p.gas?p.w+'%':null]");
swap(["['Surface gravity',p.g&&(/level\\)/.test(p.g)?p.g:p.g+' g')]"], "['Surface gravity',p.g&&(/level\\)| g /.test(p.g+' ')?p.g:p.g+' g')]");
fix("${p.mark?'<span class=\"mst active\">★ habitable</span>':''}", "${p.mark?'<span class=\"mst active\">★ '+(p.dome?'settled':'habitable')+'</span>':''}");
if (!s.includes("'The only settled world in the system.':'The only habitable world in the system.'")) fix("===1?'The only habitable world in the system.':'A habitable world.'}", "===1?(p.dome?'The only settled world in the system.':'The only habitable world in the system.'):(p.dome?'A settled world.':'A habitable world.')}");
// missions find their planet through MPL
fix("mc=(s,p)=>S.missions.filter(m=>m.sys===s&&(p==null||m.pl===p)).length", "mc=(s,p)=>S.missions.filter(m=>m.sys===s&&(p==null||MPL(m)===p)).length");
fix("m.sys===V.sys&&m.pl===V.pl", "m.sys===V.sys&&MPL(m)===V.pl", true);
fix("V.sys===m.sys&&V.pl===m.pl)", "V.sys===m.sys&&V.pl===MPL(m))");
fix("V.sys=m.sys;V.pl=m.pl;", "V.sys=m.sys;V.pl=MPL(m);", true);
fix("V.sel=m.pl;V.l=m.pl?'pl':'sys'", "V.sel=V.pl;V.l=V.pl?'pl':'sys'");
fix("› ${E(m.pl)}", "› ${E(MPL(m))}", true);
fix("Object.assign(m,{sys:V.sys,pl:V.pl,", "Object.assign(m,{pv:2,sys:V.sys,pl:V.pl,", true);
fix("x.pl===V.pl", "MPL(x)===V.pl");
fix("link(m.sys+' › '+m.pl+(m.land", "link(m.sys+' › '+(ATLAS.mpl?ATLAS.mpl(m):m.pl)+(m.land");
if(!s.includes("const OX=s.n==='Sol'?null:ORBX("))fix("plOf(s.n).forEach((p,i)=>{const rx=p.au?", "const OX=s.n==='Sol'?null:ORBX(plOf(s.n));plOf(s.n).forEach((p,i)=>{const rx=OX?OX[i]:p.au?");
if (s.includes("siteOk=m=>!!(m&&m.sys&&sysBy(m.sys)&&plOf(m.sys).some(p=>p.n===m.pl));") || s.includes("siteOk=m=>!!(m&&m.sys&&sysBy(m.sys)&&plOf(m.sys).some(p=>p.n===MPL(m)));")) fix("siteOk=m=>!!(m&&m.sys&&sysBy(m.sys)&&plOf(m.sys).some(p=>p.n===m.pl));", "siteOk=m=>!!(m&&m.sys&&sysBy(m.sys)&&plOf(m.sys).some(p=>p.n===MPL(m)));");
fix("focus:FOCUS,", "mpl:MPL,focus:FOCUS,");
if (s.includes('intelGo(m){')) { fix("intelGo(m){if(!sysBy(m.sys))return;", "intelGo(m){if(!sysBy(m.sys))return;m={...m,pv:2};");
  fix("m => m.sys === a.sys && m.pl === a.pl", "m => m.sys === a.sys && ATLAS.mpl({ ...m, pv: 2 }) === a.pl", true); }
if (s.includes("x.sys+' › '+x.pl+')'")) fix("x.sys+' › '+x.pl+')'", "x.sys+' › '+MPL(x)+')'");
fs.writeFileSync(f, s); console.log(f, s.length - n0);

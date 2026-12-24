// Places on the star map that are not planets: orbital stations, star clusters, nebulae, lone stars, and worlds that
// are moons of a gas giant. The data (stn, ty, mof, kd, kn) comes from apply-mm-data.js. Safe to run more than once.
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
// z: text from a later step that already contains this change
const { late } = require('./apply-stations.js'); // changes made by the station step that follows
const one = (x, y, z) => { if (s.includes(y) || s.includes(late(y)) || z && s.includes(z)) return; const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 80)); s = s.replace(x, () => y); };
const A = '/* ===== stations, clusters and moons ===== */', B = '/* ===== end of stations, clusters and moons ===== */';
const code = `${A}
const STNW={zenith:'Zenith jump point',nadir:'Nadir jump point',orbit:'In orbit around the star',belt:'In the asteroid belt',pl:'In orbit',jump:'At a jump point'};
const STNG=(z,c)=>\`<g stroke="#06120e" stroke-width="1"><rect x="\${-z*1.7}" y="\${-z*.22}" width="\${z*3.4}" height="\${z*.44}" fill="#7f929c"/><rect x="\${-z*2.1}" y="\${-z*.7}" width="\${z*.7}" height="\${z*1.4}" fill="#5f8fb0"/><rect x="\${z*1.4}" y="\${-z*.7}" width="\${z*.7}" height="\${z*1.4}" fill="#5f8fb0"/><circle r="\${z*.72}" fill="\${c}"/><circle r="\${z*.3}" fill="#ffd98a"/></g>\`;
// where a station sits in the system view: above or below the star at a jump point, otherwise on an outer ring
function STNPOS(P){P.forEach(p=>{if(!p.stn)return;const same=P.filter(q=>q.stn===p.stn),dx=(same.indexOf(p)-(same.length-1)/2)*190;p.fix=p.stn==='zenith'?[400+dx,52]:p.stn==='nadir'?[400+dx,520]:p.stn==='jump'?[610,64]:null;if(p.stn==='belt'){const b=P.find(q=>q.belt&&q.rx);if(b){p.rx=b.rx;p.ry=b.ry;return}}if(!p.fix){p.rx=Math.min(385,Math.max(150,...P.filter(q=>!q.stn).map(q=>q.rx||0))+22);p.ry=p.rx*.55}})}
// a cluster or nebula has no single star, so the system view shows the whole field
function CLUSVG(s,o){const r=rng('clu'+s.n),neb=s.kd==='Nebula',C=['#cfe0ff','#e6eeff','#fff4d8','#ffe9a8','#ffc27a','#ff9a6a'],big=/thousand/.test(s.kn||'')?170:/hundred/.test(s.kn||'')?130:/^Seven /.test(s.kn||'')?7:/forty/.test(s.kn||'')?40:70;
 o+='<defs>'+['#7fb8d8','#b08ad0','#d88a8a'].map((c,i)=>\`<radialGradient id="atcl\${i}"><stop offset="0" stop-color="\${c}" stop-opacity="\${neb?.42:.16}"/><stop offset="1" stop-color="\${c}" stop-opacity="0"/></radialGradient>\`).join('')+'</defs>';
 for(let i=0;i<(neb?14:4);i++){const a=r()*6.283,d=r()*(neb?170:70);o+=\`<ellipse cx="\${400+d*1.3*Math.cos(a)}" cy="\${290+d*Math.sin(a)}" rx="\${110+r()*110}" ry="\${70+r()*80}" fill="url(#atcl\${i%3})"/>\`}
 if(!neb)for(let i=0;i<big;i++){const a=r()*6.283,d=Math.pow(r(),big<10?.5:.8)*210,z=big<10?6:1.2+Math.pow(r(),4)*5,c=C[Math.floor(Math.pow(r(),/young|blue/.test(s.kn||'')?2.2:1)*C.length)],x=400+d*1.25*Math.cos(a),y=290+d*Math.sin(a);o+=(z>3.2?\`<circle cx="\${x}" cy="\${y}" r="\${z*3}" fill="\${c}" opacity=".14"/>\`:'')+\`<circle cx="\${x}" cy="\${y}" r="\${z}" fill="\${c}"/>\`}
 return o+\`<text class="lb" x="400" y="556" text-anchor="middle" font-size="12">\${E(s.n.toUpperCase())} · \${E(s.kd.toUpperCase())}</text>\`}
// ---- named moons: places of their own, opened from their planet. A moon object looks like a planet's and has sat = its planet's name.
// Sol's moons: [gravity, temperature, type, note, atmosphere]
const SOLM={Luna:['0.17','−173°C (night), 117°C (day)','Airless rocky moon'],Phobos:['Under 0.01','About −40°C','Small captured asteroid'],Deimos:['Under 0.01','About −40°C','Small captured asteroid'],Io:['0.18','About −130°C, far hotter at the vents','Volcanic moon','The most volcanically active body in the system.'],Europa:['0.13','About −160°C','Icy moon','An ice shell over a deep ocean.'],Ganymede:['0.15','About −163°C','Icy moon','The largest moon in the system.'],Callisto:['0.13','About −139°C','Icy, cratered moon'],Titan:['0.14','About −179°C','Moon with a thick atmosphere','Methane lakes and rain under an orange haze. Home of the Titan shipyards.','High (nitrogen and methane, unbreathable)'],Enceladus:['0.01','About −198°C','Icy moon','Water vents from cracks near the south pole.'],Tethys:['0.01','About −187°C','Icy moon'],Dione:['0.02','About −186°C','Icy moon'],Rhea:['0.03','About −197°C','Icy, cratered moon'],Iapetus:['0.02','About −143°C','Icy moon','One side is dark as coal, the other bright.'],Mimas:['Under 0.01','About −209°C','Icy, cratered moon'],Miranda:['Under 0.01','About −213°C','Icy moon'],Ariel:['0.03','About −213°C','Icy moon'],Umbriel:['0.02','About −198°C','Icy, cratered moon'],Titania:['0.04','About −203°C','Icy, cratered moon'],Oberon:['0.04','About −203°C','Icy, cratered moon'],Triton:['0.08','About −235°C','Icy moon','Circles Neptune backwards.','Trace (nitrogen, unbreathable)'],Charon:['0.03','About −220°C','Icy moon','Charon and Pluto always show each other the same face.']};
function MGEN(sys,p,n){const q={n,pos:0,au:null,doc:true,mo:[],w:0,sz:7,L:'#a39f98',at:'None (vacuum)',sat:p.n};
 if(sys==='Sol'){const d=SOLM[n]||['Under 0.01',{Jupiter:'About −160°C',Saturn:'About −195°C',Uranus:'About −210°C',Neptune:'About −222°C',Pluto:'About −230°C'}[p.n]||'About −60°C',p.n==='Jupiter'?'Small rocky moon':'Small icy moon'];q.g=d[0];q.tp=d[1];q.ty=d[2];if(d[3])q.note=d[3];if(d[4])q.at=d[4];if(MOONF[n]){if(!BODY[n])BODY[n]=MOONF[n];q.map=1;q.tex=n}return q}
 const r=rng('moon|'+sys+'|'+n),m=/(-?\\d+)\\s*°\\s*c/i.exec(String(p.tp||'').replace(/[−–]/g,'-')),t=Math.round((m?+m[1]-38:-60)+r()*20-10);q.g=(.03+r()*.14).toFixed(2);q.tp='About '+String(t).replace('-','−')+'°C at the equator';q.ty=t<-95?'Icy moon':r()<.5?'Cratered moon':'Airless rocky moon';return q}
function MB(sys,p){if(!p||p.belt||p.stn||p.sat||!p.mo||!p.mo.length)return[];if(!p.mbd){const h=p.mb||[];p.mb=p.mo.map(n=>h.find(q=>q.n===n)||MGEN(sys,p,n));p.mbd=1}return p.mb}
function MFND(sys,n){if(!n)return undefined;for(const p of PL[sys]||[]){const q=MB(sys,p).find(q=>q.n===n);if(q)return q}return undefined}
const HASP=(sys,n)=>(PL[sys]||[]).some(p=>p.n===n)||!!MFND(sys,n);
const MMC=(sys,p)=>MB(sys,p).reduce((a,q)=>a+mc(sys,q.n),0);
const MARKN=sys=>(PL[sys]||[]).reduce((a,p)=>a+(p.mark?1:0)+MB(sys,p).filter(q=>q.mark).length,0);
const PLW=()=>{const p=curP();return p&&p.sat&&!p.lost?p.sat+' › '+p.n:V.pl}; // where a new site is: a moon is written after its planet
function MOONLIST(sys,p){const L=MB(sys,p);return L.length?\`<div class="sh">\${L.length>1?'Moons':'Moon'}</div>\`+L.map(q=>{const n=mc(sys,q.n);return\`<div class="prow" data-enterp="\${E(q.n)}"><b>\${E(q.n)}</b>\${q.mark?\`<span class="mst active">★ \${/^Inh/.test(q.mark)?'inhabited':'habitable'}</span>\`:''}<small>\${E([q.ty,q.g+' g',q.lost?'which planet it circles is not stated':'',n+' site(s)'].filter(Boolean).join(' · '))}</small></div>\`}).join(''):''}
// from a moon, its planet hangs in the sky and is the way back
function SKYP(P){const p=plOf(V.sys).find(q=>q.n===P.sat);if(!p||P.lost)return'';const x=704,y=104,r=p.gas?66:50;return\`<g data-mn="\${E(p.n)}" style="cursor:pointer"><circle cx="\${x}" cy="\${y}" r="\${r}" fill="\${p.L}"/>\${p.ic?\`<image href="\${iconOf(p.ic)}" x="\${x-r}" y="\${y-r}" width="\${2*r}" height="\${2*r}"/>\`:p.gas?[-.45,-.1,.3].map(k=>\`<path d="M\${x-r*Math.sqrt(1-k*k)} \${y+r*k}h\${2*r*Math.sqrt(1-k*k)}" stroke="#000" stroke-opacity=".16" stroke-width="\${r*.13}"/>\`).join(''):''}\${p.ring?\`<ellipse cx="\${x}" cy="\${y}" rx="\${r*1.45}" ry="\${r*.26}" fill="none" stroke="\${p.L}" stroke-opacity=".7" stroke-width="4" transform="rotate(-16 \${x} \${y})"/>\`:''}<circle cx="\${x}" cy="\${y}" r="\${r}" fill="url(#atsh)"/><text class="lb" x="\${x}" y="\${y+r+17}" text-anchor="middle" font-size="10">\${E(p.n.toUpperCase())}</text></g>\`}
${B}
`;
const i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + s.slice(s.indexOf(B, i) + B.length + 1);
one('function sysSvg(){', 'function sysSvg(){'); s = s.replace('function sysSvg(){', () => code + 'function sysSvg(){');
// ---- map positions corrected to Sarna's coordinates
const POS = {"Ahlat":[208.48,-512.07],"Wheeler":[197.85,-501.14],"Chaadan":[18.22,-512.48],"Tiburon":[76.37,-510.32],"Epsilon Pegasus":[405.006,601.855],"Juniper":[9.725,132.699],"Alamagordo":[-69.89,-373.47],"EC821-387D":[-204.816,1732.826],"Fasa":[-144.092,1625.059],"Arcadia (C)":[-115.655,1608.8],"Babylon":[-123.508,1600.89],"Circe":[-122.574,1614.831],"Dagda (C)":[-132.266,1603.856],"Eden":[-133.451,1613.747],"Radulov (Tanis (2600+), Alexandra, Stacha)":[-57.373,1603.16],"Alloway":[-9.55,-452.23],"Balawat":[-52.05,-510.48],"Bellerophon":[12.05,-471.94],"Bonavista":[-52.02,-447.79],"Don't (Mantharaka (3022+))":[38.19,-492.91],"Sacromonte":[58.85,-462.41],"Pyrrhus":[208.48,-449.63],"Aragon":[-667.891,1127.933],"Asturias":[-719.505,1103.647],"Castile":[-657.867,1108.36],"Córdoba":[-689.778,1152.488],"Fell Wind":[-771.887,1047.393],"Galicia":[-664.451,1143.65],"Glory (EI)":[-688.883,1018.071],"Granada":[-674.829,1162.567],"Graystone":[-680.427,1055.24],"Hallelujah":[-667.304,970.668],"Holdout":[-731.252,1050.247],"Khanquest":[-714.573,993.081],"León":[-691.214,1103.012],"Navarre":[-713.918,1146.972],"Ascua (Valencia)":[-708.323,1123.766],"Winston":[-747.634,1085.037],"Flannagan's Nebulea":[192.33,-389.52]};
{ const line = 'const POSF=' + JSON.stringify(POS) + ';SYS.forEach(s=>{const p=POSF[s.n];if(p){s.x=p[0];s.y=p[1]}});\n', i = s.indexOf('const POSF=');
  if (i >= 0) s = s.slice(0, i) + s.slice(s.indexOf('\n', i) + 1);
  const m = s.match(/const BJ=SYS(?:\[0\]|\.find\([^\n]*?\)\|\|SYS\[0\]);SYS\.forEach\(\(s,i\)=>\{s\.i=i/); if (!m) throw new Error(f + ': no position anchor');
  s = s.replace(m[0], () => line + m[0]); }
// ---- who holds what in 3050, where Sarna's dated lists differ. Stages: Early 3050 (no losses yet), May, June, late 3050, January 3051, 3052 ...
const OWN = { FC: ['Anywhere', 'Barcelona', 'Bensinger', 'Bone-Norman', 'Here', 'Persistence', 'Steelton', 'Toland', 'Treeline', 'Trell'] }; // the first wave takes these later in the year
const OWNX = { Rubigen: ['FR', 'Early 3050', 'Jan 3051'], Perrot: ['FR', 'Early 3050', 'Jan 3051'], Asta: ['FC', 'Early 3050', 'Jan 3051'], Elissa: ['CW', '3052', '3052'], "Star's End": ['CW', '3052', '3067'], Brinton: ['UN', 'Early 3050', 'Jan 3051'] }; // by date, first to last
{ const line = 'const OWNF=' + JSON.stringify(OWN.FC) + ',OWNX=' + JSON.stringify(OWNX) + ",OWI=k=>PHASES.findIndex(p=>p.b===k),OWE=PHASES.findIndex(p=>/^Early 3050/.test(p.t||''));Object.assign(FAC,{IND:['Independent world','#C9CDB8'],NIA:['Niops Association','#CDAD00'],FRD:['Fiefdom of Randis','#1E90FF'],BOS:['Barony of Strang','#A43695']});if(OWE>=0)SYS.forEach(s=>{if(!s.o)return;if(OWNF.includes(s.n))s.o[OWE]='FC';const w=OWNX[s.n];if(w&&OWI(w[1])>=0)for(let i=OWI(w[1]);i<=(OWI(w[2])<0?s.o.length-1:OWI(w[2]));i++)s.o[i]=w[0]});\n", i = s.indexOf('const OWNF=');
  if (i >= 0) s = s.slice(0, i) + s.slice(s.indexOf('\n', i) + 1);
  s = s.replace('const POSF=', () => line + 'const POSF='); }
// ---- the name in use in 3050 on the map, cards, search and mission list; the older chart name stays searchable
one("function crumb(){", "const LBN=n=>{const q=SYS.find(s=>s.n===n);return q&&q.lb||n};\nfunction crumb(){");
one("(V.l==='sys'?`<b>${E(V.sys)}</b>`:`<button data-go=\"sys\">${E(V.sys)}</button>`)", "(V.l==='sys'?`<b>${E(LBN(V.sys))}</b>`:`<button data-go=\"sys\">${E(LBN(V.sys))}</button>`)");
one("<small>${E(m.sys)} › ${E(MPL(m))}", "<small>${E(LBN(m.sys))} › ${E(MPL(m))}");
s=s.split('${s.lb?`<div class="k"><span>Also charted').join('${s.lb&&s.n.replace(/ \\(.*/,\'\')!==s.lb?`<div class="k"><span>Also charted');
one("return`<h2>${E(s.n)}</h2><div class=\"k\"><span>${E(PH", "return`<h2>${E(s.lb||s.n)}</h2>${s.lb&&s.n.replace(/ \\(.*/,'')!==s.lb?`<div class=\"k\"><span>Also charted as</span><b>${E(s.n.replace(/ \\(.*/,''))}</b></div>`:''}<div class=\"k\"><span>${E(PH");
one("text-anchor=\"middle\">${E(s.n)}</text></g>`:'</g>'", "text-anchor=\"middle\">${E(s.lb||s.n)}</text></g>`:'</g>'");
s = s.split("${E(s.n.toUpperCase())}").join("${E((s.lb||s.n).toUpperCase())}");
one("const n=qn(s.n);if(n.startsWith(q))a.push(s);else if(n.includes(q))b.push(s)", "const n=qn(s.n);const l=s.lb?qn(s.lb):n;if(n.startsWith(q)||l.startsWith(q))a.push(s);else if(n.includes(q)||l.includes(q))b.push(s)");
one("data-q=\"${E(s.n)}\">${E(s.n)}<small>", "data-q=\"${E(s.n)}\">${E(s.lb||s.n)}${s.lb?' ('+E(s.n.replace(/ \\(.*/,''))+')':''}<small>");
one("const b=nm(strip(s.n));if(b&&b!==f)add(sy,b,{s,full:0})", "const b=nm(strip(s.n));if(b&&b!==f)add(sy,b,{s,full:0});if(s.lb){const l=nm(strip(s.lb));if(l&&l!==f&&l!==b)add(sy,l,{s,full:1})}");
s = s.split("location:V.sys+' › '+V.pl").join("location:LBN(V.sys)+' › '+V.pl").split("m.location=V.sys+' › '+V.pl").join("m.location=LBN(V.sys)+' › '+V.pl");
one("<b>${E(s.far.s.n)},", "<b>${E(s.far.s.lb||s.far.s.n)},");
// ---- system view
one(" o+=s.ms?MSTAR(s):`<circle cx=\"400\" cy=\"300\" r=\"90\"", " if(s.kd&&!s.sp&&!plOf(s.n).length)return CLUSVG(s,o);o+=s.ms?MSTAR(s):`<circle cx=\"400\" cy=\"300\" r=\"90\"");
one("const OX=s.n==='Sol'?null:ORBX(plOf(s.n));plOf(s.n).forEach((p,i)=>{const rx=", "const OX=s.n==='Sol'?null:ORBX(plOf(s.n).filter(p=>!p.stn));plOf(s.n).filter(p=>!p.stn).concat(plOf(s.n).filter(p=>p.stn)).forEach((p,i)=>{if(p.stn&&!p.rxs){STNPOS(plOf(s.n));p.rxs=1}const rx=p.stn?p.rx:");
one("ry=rx*.55;p.rx=rx;p.ry=ry;", "ry=rx*.55;p.rx=rx;p.ry=ry;i=plOf(s.n).indexOf(p);");
one("o+=`<ellipse class=\"orb\" cx=\"400\" cy=\"300\" rx=\"${rx}\" ry=\"${ry}\"/><g class=\"pl\"", "o+=`${p.fix?`<line x1=\"400\" y1=\"${p.fix[1]<300?272:342}\" x2=\"400\" y2=\"${p.fix[1]<300?p.fix[1]+34:p.fix[1]-14}\" stroke=\"#5d7a70\" stroke-dasharray=\"2 5\" stroke-opacity=\".7\"/>`:`<ellipse class=\"orb\" cx=\"400\" cy=\"300\" rx=\"${rx}\" ry=\"${ry}\"${p.stn?' stroke-dasharray=\"2 6\"':''}/>`}<g class=\"pl\"");
s = s.split('fill="#c9a070" stroke="#06120e" stroke-width="2"/><path d="M-33 5h28M-34 11h30" stroke="#a87f52" stroke-width="2.5"/>`').join('fill="#c9a070" stroke="#06120e" stroke-width="2"/>${/gas giant/.test(p.mof)?\'<path d="M-33 5h28M-34 11h30" stroke="#a87f52" stroke-width="2.5"/>\':\'\'}`');
one("(p.doc?`${p.hedge?`<circle r=\"${sz+5}\"", "(p.stn?STNG(sz,p.L)+(n?`<circle cx=\"${sz+8}\" cy=\"${-sz-3}\" r=\"7\" fill=\"#d4a62a\"/><text x=\"${sz+8}\" y=\"${-sz+.5}\" font-size=\"9\" text-anchor=\"middle\" fill=\"#06120e\">${n}</text>`:''):p.doc?`${p.mof?`<circle cx=\"-19\" cy=\"9\" r=\"15\" fill=\"#c9a070\" stroke=\"#06120e\" stroke-width=\"2\"/>${/gas giant/.test(p.mof)?'<path d=\"M-33 5h28M-34 11h30\" stroke=\"#a87f52\" stroke-width=\"2.5\"/>':''}`:''}${p.hedge?`<circle r=\"${sz+5}\"");
one("${p.doc&&!p.pos?' · orbit not stated':''}</text></g>`});return o}", "${p.stn?(p.fix?' · '+STNW[p.stn].toLowerCase():''):p.doc&&!p.pos?' · orbit not stated':''}</text></g>`});return o}");
one("const p=P[+g.dataset.i],a=p.a+", "const p=P[+g.dataset.i];if(p.fix){g.setAttribute('transform',`translate(${p.fix[0]} ${p.fix[1]})`);return}const a=p.a+", "translate(${p.fix[0]} ${p.fix[1]}) scale(${SYK()})");
one("SYSTEM NOT YET SURVEYED IN THIS ATLAS</text>`;", "SYSTEM NOT YET SURVEYED IN THIS ATLAS</text>`;if(s.kd&&!plOf(s.n).length)o+='<text class=\"lb\" x=\"400\" y=\"520\" text-anchor=\"middle\" font-size=\"11\">NO PLANETS CHARTED</text>';");
one('`<text class="lb" y="${sz+13}" text-anchor="middle" font-size="10">${E(p.n)}', '`<text class="lb" y="${sz+(p.mof?24:13)}" text-anchor="middle" font-size="10">${E(p.n)}');
// ---- cards
one("<div class=\"k\"><span>X : Y</span>", "${s.kd?`<div class=\"k\"><span>Type</span><b>${E(s.kd)}</b></div><p class=\"hint\">${E(s.kn)}</p>`:''}<div class=\"k\"><span>X : Y</span>");
one("<div class=\"sh\">Worlds</div>`+(P.length?P.map(", "<div class=\"sh\">${P.length&&P.every(p=>p.stn)?'Stations':P.some(p=>p.stn)?'Worlds and stations':'Worlds'}</div>`+(P.length?P.map(");
one("[p.pos?'orbit '+p.pos:'orbit not stated',", "[p.stn?p.ty:p.mof?'moon of the '+p.mof:p.pos?'orbit '+p.pos:'orbit not stated',p.stn?STNW[p.stn].toLowerCase():'',");
one("'<p class=\"hint\">No survey data loaded for this system yet.</p>')", "s.kd?`<p class=\"hint\">${/cluster|nebula/i.test(s.kd)?'This marks a '+s.kd.toLowerCase()+', not one system, so there are no worlds to open here.':'No planets charted.'}</p>`:'<p class=\"hint\">No survey data loaded for this system yet.</p>')");
one("<div class=\"sh\">World</div><h2>${E(p.n)}</h2>", "<div class=\"sh\">${p.stn?'Station':p.mof?'Moon':'World'}</div><h2>${E(p.n)}</h2>", "p.mof||p.sat?'Moon'");
one("['System position',p.pos?", "['Location',p.stn?STNW[p.stn]:null],['Orbits',p.mof?'The '+p.mof:null],['System position',p.stn?null:p.pos?", "p.sat?(p.lost?'Not stated'");
one("'Fifth','Sixth','Seventh'][p.pos]:'not stated']", "'Fifth','Sixth','Seventh'][p.pos]||p.pos+'th':'not stated']");
one("['Moons',((p.mo", "['Moons',p.stn||p.mof?null:((p.mo", "['Moons',p.stn||p.mof||p.sat?null");
one("['Population',p.pp]", "[p.stn?'Crew':'Population',p.pp]");
one("V.add?'Click the planet…'", "V.add?(p.stn?'Click the station…':'Click the planet…')");
// ---- close-up: a station is a hull with docking arms, not a globe with continents
one("nw=P.gas||P.map?0:", "nw=P.gas||P.map||P.stn?0:"); one("nl=P.gas||P.map?0:", "nl=P.gas||P.map||P.stn?0:");
one("ROM SURFACE SURVEY'}", "ROM '+(P.stn?'STATION':'SURFACE')+' SURVEY'}");
one(" o+=`</g><circle cx=\"${cx}\" cy=\"${cy}\" r=\"${R}\" fill=\"url(#atsh)\"/>", " if(P.stn)o+=STNHULL(R,cx,cy);o+=`</g><circle cx=\"${cx}\" cy=\"${cy}\" r=\"${R}\" fill=\"url(#atsh)\"/>");
one("if(P.ring&&Z===1)o+=ringArc(0);", "if(P.ring&&Z===1)o+=ringArc(0);if(P.stn)o+=`<g stroke=\"#06120e\" stroke-width=\"2\"><rect x=\"${cx-R*1.55}\" y=\"${cy-R*.09}\" width=\"${R*3.1}\" height=\"${R*.18}\" fill=\"#6f828c\"/>${[-1,1].map(k=>`<rect x=\"${cx+k*R*1.62-R*.2}\" y=\"${cy-R*.52}\" width=\"${R*.4}\" height=\"${R*1.04}\" fill=\"#3f6f92\"/>`+[-.26,0,.26].map(q=>`<line x1=\"${cx+k*R*1.62-R*.2}\" x2=\"${cx+k*R*1.62+R*.2}\" y1=\"${cy+R*q}\" y2=\"${cy+R*q}\"/>`).join('')).join('')}</g>`;");
s = s.replace(B, () => `function STNHULL(R,cx,cy){let o=\`<circle cx="\${cx}" cy="\${cy}" r="\${R}" fill="#33424a"/>\`;const r=rng('hull');for(let i=0;i<70;i++){const la=(Math.floor(r()*11)-5)*.24,lo=Math.floor(r()*24)*.2618,q=proj(la,lo),lit=r()<.45;if(q.z<.08)continue;o+=\`<rect x="\${q.x-R*.028*q.z}" y="\${q.y-R*.016}" width="\${R*.056*q.z}" height="\${R*.032}" fill="\${lit?'#ffd98a':'#5c6d76'}" opacity="\${lit?.9:.7}"/>\`}
 [-.36,.36].forEach(t=>{o+=\`<rect x="\${cx-R}" y="\${cy-R*t-R*.03}" width="\${2*R}" height="\${R*.06}" fill="#4c5b63" opacity=".8"/>\`});return o}\n` + B);
one("function globeSrc(P){", "function globeSrc(P){if(P.stn)return null;");
if (s.includes('data-a="surf"')) {
  one('<button class="csbtn" data-a="surf"', '${p.stn?\'\':`<button class="csbtn" data-a="surf"');
  one('>Save surface map</button></div>', '>Save surface map</button>`}</div>');
}
// a mission whose world no longer exists opens the system instead of an empty close-up
if (!s.includes("if(l==='pl'&&!curP())l='sys';")) { const m = s.match(/function go\(l,fx\)\{/); if (!m) throw new Error(f + ': no go()'); s = s.replace(m[0], () => m[0] + "if(l==='pl'&&!curP())l='sys';"); }
// ---- moons as places: opening, pins, cards, links
one("curP=()=>plOf(V.sys).find(p=>p.n===V.pl)", "curP=()=>plOf(V.sys).find(p=>p.n===V.pl)||MFND(V.sys,V.pl)");
if (s.includes('siteOk=m=>')) one("plOf(m.sys).some(p=>p.n===MPL(m))", "HASP(m.sys,MPL(m))");
one("p.a=rng(p.n).call()*6.28;const n=mc(s.n,p.n);", "p.a=rng(p.n).call()*6.28;const n=mc(s.n,p.n)+MMC(s.n,p);");
one("mc(s.n,p.n)+' site(s)']", "(mc(s.n,p.n)+MMC(s.n,p))+' site(s)'+(MMC(s.n,p)?', '+MMC(s.n,p)+' on its moons':'')]");
one("if(V.pl)o+=` › <b>${E(V.pl)}</b>`", "if(V.pl){const p=curP();if(p&&p.sat&&!p.lost)o+=` › <button data-enterp=\"${E(p.sat)}\">${E(p.sat)}</button>`;o+=` › <b>${E(V.pl)}</b>`}");
one("${p.stn?'Station':p.mof?'Moon':'World'}", "${p.stn?'Station':p.mof||p.sat?'Moon':'World'}");
{ const y = "${MARKN(V.sys)===1?", x = "${(PL[V.sys]||[]).filter(q=>q.mark).length===1?"; one(x, y); }
one("(p.dome?'A settled world.':'A habitable world.')", "(p.sat?(/^Inh/.test(p.mark)?'People live on this moon.':'A habitable moon.'):p.dome?'A settled world.':'A habitable world.')");
one("['Orbits',p.mof?'The '+p.mof:null]", "['Orbits',p.mof?'The '+p.mof:p.sat?(p.lost?'Not stated':p.sat):null]");
one("['System position',p.stn?null:", "['System position',p.stn||p.sat?null:");
one("['Moons',p.stn||p.mof?null:((p.mo&&p.mo.join(', '))||'none listed')", "['Moons',p.stn||p.mof||p.sat?null:((p.mo&&p.mo.length)||'none listed')");
one("if(p.loc&&p.loc.length)o+=`<div class=\"sh\">Known", "o+=MOONLIST(V.sys,p);if(p.loc&&p.loc.length)o+=`<div class=\"sh\">Known");
s = s.split("LBN(V.sys)+' › '+V.pl").join("LBN(V.sys)+' › '+PLW()");
one("pl:(pl&&(PL[sys]||[]).some(p=>p.n===pl))?pl:null", "pl:(pl&&HASP(sys,pl))?pl:null");
// moving moons: all of them stay in view, each can be tapped, and seven or more no longer stop the drawing
s = s.split("P.mo.length>1?1.4+.6*i/(P.mo.length-1):1.55,").join("P.mo.length>1?1.38+.42*i/(P.mo.length-1):1.55,");
one("const a=V.t*(.55-i*.2)+i*2.4,rr=P.mf?1.35+.65*P.mf[i]:1.55+i*.45,", "const a=V.t*.55/(1+i*.6)+i*2.4,rr=P.mf?1.35+.65*P.mf[i]:P.mo.length>1?1.38+.42*i/(P.mo.length-1):1.55,");
one("el=`${MOON(P,m,i,x,y)}${P.mo.length<=6||P.mr[i]>.008?", "el=`<g data-mn=\"${E(m)}\" style=\"cursor:pointer\"><circle cx=\"${x}\" cy=\"${y}\" r=\"${P.mo.length>7?11:19}\" fill=\"transparent\"/>${MOON(P,m,i,x,y)}${P.mo.length<=7||P.mr&&P.mr[i]>.008?");
one("${E(m.toUpperCase())}</text>`:''}`;if(Math.sin(a)<0)", "${E(m.toUpperCase())}</text>`:''}</g>`;if(Math.sin(a)<0)");
one("(P.mo||[]).forEach((m,i)=>{const a=V.t*", "if(P.sat&&Z===1)o+=SKYP(P);(P.mo||[]).forEach((m,i)=>{const a=V.t*");
one("else{const u=unp(e);if(!u)return;", "else{const mg=el&&el.closest&&el.closest('[data-mn]');if(mg&&!M.classList.contains('add')){enterP(mg.dataset.mn);return}const u=unp(e);if(!u)return;");
s = s.split("i<h[1]+h[2]&&h[2]>=n))continue;const full").join("i<h[1]+h[2]&&h[2]>=n&&!(h[3]==='pc'&&h[2]===n&&t.includes('› '+q.n))))continue;const full");
if (s.includes('Also lost to ${FAC')) one("${g[f].map(E).join(', ')}.</div>", "${g[f].map(n=>E(LBN(n))).join(', ')}.</div>");
// a location line that names a system or world and one of its moons opens the moon
one("  if(CACHE.size>300)CACHE.clear();CACHE.set(t,out);return out};", `  {const H=[];['pl','sy','pc'].forEach(w=>hits[w].forEach(h=>h.c.forEach(c=>H.push([w==='sy'?c.s.n:c.sys,h.i,h.n,w]))));let b=null;
   new Set(H.filter(h=>h[3]!=='pc').map(h=>h[0])).forEach(sys=>(PL[sys]||[]).forEach(p=>MB(sys,p).forEach(q=>{const k=nm(q.n).split(' '),n=k.length;for(let i=0;i+n<=low.length;i++){if(low.slice(i,i+n).join(' ')!==k.join(' ')||n===1&&/^[a-z]/.test(raw[i])&&(caps||raw[i].length<5))continue;
    if(H.some(h=>h[0]===sys&&h[1]<i+n&&i<h[1]+h[2]&&h[2]>=n&&!(h[3]==='pc'&&h[2]===n&&t.includes('› '+q.n))))continue;const full=H.some(h=>h[0]===sys&&h[3]==='pl')?1:0;if(!b||n>b.n||n===b.n&&full>b.full)b={n,full,sys,pl:q.n}}})));if(b)out={sys:b.sys,pl:b.pl}}
  if(CACHE.size>300)CACHE.clear();CACHE.set(t,out);return out};`);
one("<text class=\"lb\" x=\"${x+MR(P,i)+6}\" y=\"${y+4}\" font-size=\"10\">${E(m.toUpperCase())}</text>", "<text class=\"lb\" x=\"${x>640?x-MR(P,i)-6:x+MR(P,i)+6}\" y=\"${y+4}\" font-size=\"10\"${x>640?' text-anchor=\"end\"':''}>${E(m.toUpperCase())}</text>");
// no air, no glow
one("<stop offset=\".92\" stop-color=\"${P.L}\" stop-opacity=\".45\"/>", "<stop offset=\".92\" stop-color=\"${P.L}\" stop-opacity=\"${/^None/.test(P.at||'')&&!P.stn?.07:.45}\"/>");
fs.writeFileSync(f, s); console.log(f, 'patched', s.length - n0);

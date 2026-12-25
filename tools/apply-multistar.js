// Multiple-star systems from Sarna (in-universe descriptions only). The system card lists every star with
// a short note; the system view draws the close companions beside the primary and the distant ones out at
// the edge, with their distance. The single class the rest of the atlas uses (s.sp) is left alone, so
// generated planets do not change. Safe to run more than once.
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;

const one = (x, y) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + x.slice(0, 70)); s = s.replace(x, () => y); };
// each star: [class, name, distance]  distance: 0 = beside the primary, a number or text such as '500+' = AU out, 'far' = distant, AU not given
const DATA = {
  'Mizar': ['Quaternary', [['A2V', 'Mizar Aa', 0], ['A2V', 'Mizar Ab', 0], ['A5V', 'Mizar Ba', 350], ['A7V', 'Mizar Bb', 350]], 'The planets circle the close pair Mizar A. The second close pair, Mizar B, orbits about 350 AU out once every 2,100 years. Jump recharging takes unusually long here.'],
  'Algol': ['Four suns', [['G5V', 'Asmoday', 0], ['blue-white', 'Belial', 'far'], ['blue-white', 'Bael', 'far'], ['red dwarf', 'Ahriman', 'far']], 'Asmoday, the yellowish sun, is the main star. Belial and Bael are a small blue-white pair; Ahriman shows as a red dot.'],
  'Alkaid': ['Binary', [['B1V', 'Alkaid A', 0], ['G2V', 'Alkaid B', 0]], 'A hot blue B1V star and a yellow G2V star. The long trip in from the jump points held back settlement.'],
  'Algorab': ['Binary', [['K0V', 'Algorab B', 0], ['A1VI', 'Algorab A', 'near']], 'The five planets circle the smaller orange K0V star. The nearby white A1VI star floods them with radiation, all inside a cloud of gas and dust.'],
  'Cor Caroli': ['Binary', [['F0V', 'Cor Caroli B', 0], ['A0VI', 'Cor Caroli A', 680]], 'Planets and an asteroid belt circle the cooler F0V star. The hot A0VI subdwarf sits about 680 AU away, yet still disrupts communications and navigation.'],
  'Skye': ['Binary', [['G8V', 'Skye A', 0], ['M0V', 'Skye B', 0]], 'A rare habitable world in a binary system.'],
  'Sabik': ['Binary', [['A2V', 'Sabik A', 0], ['A5V', 'Sabik B', 0]], 'Sabik IX orbits between two stars, each about three and a half times the size of Sol.'],
  'Capella': ['Binary', [['G8III', 'Capella A', 0], ['F6III', 'Capella B', 0]], 'A pair of giant stars, orbited by at least seven planets.'],
  'Alhena': ['Binary', [['A5VI', 'Alhena A', 0], ['G2V', 'Alhena B', 0]], 'Alhena II swings between the two suns on an eccentric orbit: long winters, short summers. The smaller inner sun has shown nova-like instability.'],
  'Dubhe': ['Binary', [['F0V', 'Dubhe A', 0], ['K0III', 'Dubhe B', 23]], 'The K0III star circles the F0V primary at 23 AU once every 44 years. Seven worlds.'],
  'Sirius': ['Binary', [['A1V', 'Sirius A', 0], ['white dwarf', 'Sirius B', 10]], 'The white dwarf Sirius B swings in to about 10 AU of the primary every 50 years; the last close pass was in 2993.'],
  'Thuban': ['Binary', [['A0', 'Thuban A', 0], ['A0', 'Thuban B', 0]], 'Two blue-white A0 stars 32 million km apart circle each other every 51 days. The radiation is harsh even at the jump point.'],
  'Weisau': ['Binary', [['F5V', 'Orpheus', 0], ['F7V', 'Eurydice', 0]], 'A close pair, Orpheus and Eurydice, with nine planets and an asteroid field.'],
  'De Berry': ['Binary', [['G', 'De Berry A', 0], ['unknown', 'Companion', 0]], 'Two suns. Little is known about the second one.'],
  'Ptolemy': ['Binary', [['A1V', 'Ptolemy A', 0], ['white dwarf', 'Ptolemy B', 'near']], 'The planets circle Ptolemy A. The white dwarf Ptolemy B follows a stretched 50-year orbit, and every 150 years it passes about 3.5 AU from the gas giant Champollion and its moon Rosetta.'],
  'Aer': ['Binary', [['G2V', 'Finnalon A', 0], ['G3V', 'Finnalon B', 'far']], 'Two yellow stars, Finnalon A and Finnalon B. Under quarantine since the system was abandoned.'],
  'Lamu': ['Binary', [['K0V', 'Tunlmar A', 0], ['K2V', 'Tunlmar B', 0]], 'A pair of orange stars. Under quarantine since the system was abandoned.'],
  'Izar': ['Binary', [['K0V', 'Izar B', 0], ['B5', 'Izar A', 'far']], 'A blue-white B5 giant with a cool orange K0 star far out. Planets formed around both; the living world circles the K0 star.'],
  'Carse': ['Binary', [['G1V', 'Carse A', 0], ['M1V', 'Carse B', 0]], 'A yellow and a red star, orbited by at least four planets.'],
  'Rigil Kentarus': ['Trinary', [['K1V', 'Alpha Centauri B', 0], ['G2V', 'Alpha Centauri A', 'near'], ['red dwarf', 'Proxima Centauri', 'far']], 'Alpha Centauri. The K1V star is the one on the charts; it is paired with a yellow G2V star, and the red dwarf Proxima Centauri circles them both.'],
  'Talitha': ['Quaternary', [['A7IV', 'Talitha Aa', 0], ['M1V', 'Talitha Ab', 5.5], ['M1V', 'Talitha Ba', 132], ['M1V', 'Talitha Bb', 132]], 'A red dwarf circles the white main star at 5 to 6 AU once every eleven years. A pair of red dwarfs keeps about 132 AU away and swaps places as it goes.'],
  'Trinity': ['Trinary', [['G4V', 'Trinity A', 0], ['M0Ib', 'Trinity B', 'far'], ['B9II', 'Trinity C', 'far']], 'A yellow G4V primary with two distant companions: a red supergiant and a blue-white giant.'],
  'Aubisson': ['Binary', [['F9', 'Aubisson A', 0], ['K0', 'Aubisson B', 900]], 'All ten planets circle the yellow-white F9 star. The orange K0 star keeps about 900 AU away, well clear of the outermost world, and looks like a brilliant star in the night sky.'],
  'Lopez': ['Binary', [['M0V', 'Lopez A', 0], ['M5V', 'Lopez B', 40]], 'The planets huddle close to the brighter M0V red dwarf. The dimmer M5V star circles about 40 AU out and adds almost no light.'],
  'Rasalgethi': ['Binary', [['G5II', 'Rasalgethi B', 0], ['M9Ia', 'Rasalgethi A', '500+']], 'The planets circle the yellow G5II giant. The red supergiant on the charts, wider than the orbit of Terra, lies more than 500 AU away; the two take about 3,600 years to go around each other.'],
  'Isesaki': ['Binary', [['M0V', 'Isesaki A', 0], ['M2V', 'Isesaki B', 0]], 'A close binary: two red dwarfs only about 0.05 AU apart, circling each other every four days. The one planet orbits both, so it has two suns that always rise and set together.'],
  'Transfer Station P3': ['Binary', [['K2V', 'P3 A', 0], ['A1VI', 'P3 B', 0]], 'An orange K2V main star with a hot white A1VI subdwarf as a close companion.'],
  'The Eyes in the Dark': ['Binary', [['red giant', 'Eye one', 0], ['red giant', 'Eye two', 0]], 'Two red giants, far out in the Deep Periphery.']
};
if (s.includes('/* ===== multiple stars ===== */')) { const i = s.indexOf('const MSD='), j = s.indexOf('\n', i); s = s.slice(0, i) + 'const MSD=' + JSON.stringify(DATA) + ';' + s.slice(j); /* older distance rule */ s = s.replace("d=typeof x[2]==='number'?x[2]+' AU'", "d=/^\\d/.test(x[2])?x[2]+' AU'"); fs.writeFileSync(f, s); console.log(f, 'star list refreshed', s.length - n0); process.exit(0); }
one("function sysSvg(){", `/* ===== multiple stars ===== */
const MSD=${JSON.stringify(DATA)};
SYS.forEach(s=>{const m=MSD[s.n];if(m)s.ms={k:m[0],s:m[1],note:m[2]}});
const MSC=c=>{c=String(c||'');if(/white dwarf/.test(c))return'#eef3ff';if(/blue-white/.test(c))return'#cfe0ff';if(/red giant/.test(c))return'#ff7a4a';if(/red/.test(c))return'#ff8a5a';return{O:'#a9c4ff',B:'#bcd4ff',A:'#e6eeff',F:'#fff4d8',G:'#ffe9a8',K:'#ffc27a',M:'#ff9a6a'}[c[0]]||'#cfe9de'};
const MSR=c=>{c=String(c||'');if(/white dwarf/.test(c))return 5;if(/red giant|III|II$|I[ab]?$/.test(c))return 17;if(/red/.test(c))return 8;return{O:17,B:16,A:15,F:14,G:13,K:11,M:9}[c[0]]||10};
function MSTAR(s){const m=s.ms,C=m.s.filter(x=>!x[2]),F=m.s.filter(x=>x[2]);let o='<defs>'+m.s.map((x,i)=>{const c=MSC(x[0]);return\`<radialGradient id="atms\${i}"><stop offset="0" stop-color="\${c}"/><stop offset=".25" stop-color="\${c}" stop-opacity=".5"/><stop offset="1" stop-color="\${c}" stop-opacity="0"/></radialGradient>\`}).join('')+'</defs>';
 const gap=C.length>1?Math.max(...C.map(x=>MSR(x[0])))+6:0;
 C.forEach((x,j)=>{const i=m.s.indexOf(x),cx=400+(C.length>1?(j-(C.length-1)/2)*gap*2:0),r=MSR(x[0]);o+=\`<circle cx="\${cx}" cy="300" r="\${r*5.5}" fill="url(#atms\${i})"/><circle cx="\${cx}" cy="300" r="\${r}" fill="\${MSC(x[0])}"/>\`});
 o+=\`<text class="lb" x="400" y="\${300+Math.max(...C.map(x=>MSR(x[0])))+18}" text-anchor="middle" font-size="10">\${E(s.n.toUpperCase())} \${C.length>1?'· '+E(m.k.toUpperCase()):'PRIMARY'} · \${E(C.map(x=>x[0]).join(' + '))}</text>\`;
 const fx=[[704,86],[704,166],[704,246],[96,86]];
 F.forEach((x,j)=>{const i=m.s.indexOf(x),[px,py]=fx[j]||[704,86+80*j],r=Math.min(9,MSR(x[0])),d=/^\\d/.test(x[2])?x[2]+' AU':x[2]==='near'?'nearby':'distant';
  o+=\`<line x1="400" y1="300" x2="\${px}" y2="\${py}" stroke="#5d7a70" stroke-dasharray="2 5" stroke-opacity=".6"/><circle cx="\${px}" cy="\${py}" r="\${r*4}" fill="url(#atms\${i})"/><circle cx="\${px}" cy="\${py}" r="\${r}" fill="\${MSC(x[0])}"/><text class="lb" x="\${px}" y="\${py+r+13}" text-anchor="middle" font-size="10">\${E(x[1].toUpperCase())} · \${E(x[0])}</text><text class="lb" x="\${px}" y="\${py+r+25}" text-anchor="middle" font-size="9" style="opacity:.75">\${E(d)}</text>\`});
 return o}
const MSINFO=s=>\`<div class="k"><span>Stars</span><b>\${E(s.ms.k)}: \${E(s.ms.s.map(x=>x[0]+(x[1]?' ('+x[1]+')':'')).join(', '))}</b></div><p class="hint">\${E(s.ms.note)}</p>\`;
/* ===== end of multiple stars ===== */
function sysSvg(){`);
one("o+=`<circle cx=\"400\" cy=\"300\" r=\"90\" fill=\"url(#atsg)\"/><circle cx=\"400\" cy=\"300\" r=\"14\" fill=\"${sc}\"/><text class=\"lb\" x=\"400\" y=\"332\" text-anchor=\"middle\" font-size=\"10\">${E(s.n.toUpperCase())} PRIMARY${s.sp?' · '+s.sp:''}</text>`;",
 "o+=s.ms?MSTAR(s):`<circle cx=\"400\" cy=\"300\" r=\"90\" fill=\"url(#atsg)\"/><circle cx=\"400\" cy=\"300\" r=\"14\" fill=\"${sc}\"/><text class=\"lb\" x=\"400\" y=\"332\" text-anchor=\"middle\" font-size=\"10\">${E(s.n.toUpperCase())} PRIMARY${s.sp?' · '+s.sp:''}</text>`;");
one("${s.sp?`<div class=\"k\"><span>Spectral class</span><b>${s.sp}</b></div>", "${s.ms?MSINFO(s):''}${s.sp?`${s.ms?'':`<div class=\"k\"><span>Spectral class</span><b>${s.sp}</b></div>`}");
fs.writeFileSync(f, s); console.log(f, 'patched', s.length - n0);

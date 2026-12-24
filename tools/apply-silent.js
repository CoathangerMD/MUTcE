// Periphery worlds that went silent before the invasion was understood. On the Early 3050 map they keep their last known owner,
// drawn faded inside a dashed ring with a question mark, and the card says contact is lost. Safe to run more than once.
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
const HINT = () => { const a = "Hollow markers: abandoned worlds and worlds with no allegiance report.</p>`"; if (s.includes('Faded with a dashed ring') || !s.includes(a)) return;
 s = s.replace(a, () => "Hollow markers: abandoned worlds and worlds with no allegiance report.${SYS.some(SILN)?' Faded with a dashed ring and a question mark: contact lost, last known owner shown.':''}</p>`"); fs.writeFileSync(f, s); };
// the "true owner" list is worked out before the corrected owners are read in, so it is worked out again after them
{ const A = "const TRUEINF=(()=>{const m=new Map(),w2=", B = "[p]=f}});return m})();", E1 = '/* ===== end of canon planet data ===== */';
 if (!s.includes('TRUEFILL')) { if (s.split(A).length !== 2 || s.split(B).length !== 2) throw new Error(f + ': true owner code not found');
  s = s.replace(A, () => 'const TRUEFILL=m=>{m.clear();const w2=').replace(B, () => '[p]=f}});return m},TRUEINF=TRUEFILL(new Map());'); fs.writeFileSync(f, s); } }
if (s.includes('/* ===== silent worlds ===== */')) { HINT(); console.log(f, 'already done'); process.exit(0); }
const one = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(f + ': found ' + n + 'x: ' + a.slice(0, 80)); s = s.replace(a, () => b); };
one('const own=s=>', `/* ===== silent worlds ===== */
Object.entries({OC:['Oberon Confederation','#FFE599'],GV:['Greater Valkyrate','#c27ba0'],BK:['Bandit Kingdoms','#b08d57'],EF:['Elysian Fields','#7fb069'],BOS:['Barony of Strang','#A43695'],RW:['Rim Worlds Republic','#7a5aa6'],SS:['Sarna Supremacy','#c08a5a']}).forEach(([k,v])=>{if(!FAC[k])FAC[k]=v});
const SILN=s=>!!s.sl&&!V.v49&&/^Early 3050/.test((PHASES[V.ph]||{}).t||'');
/* ===== end of silent worlds ===== */
const own=s=>`);
{ const J = ["'JF'", "'\\u0000'"].find(j => s.includes('opacity="${f===' + j + '?.85:1}"/>`;')); if (!J) throw new Error(f + ': no dot code');
 one('r="${R}" fill="${c}" opacity="${f===' + J + '?.85:1}"/>`;', 'r="${R}" fill="${c}" opacity="${SILN(s)?.4:f===' + J + '?.85:1}"/>`;if(SILN(s))o+=`<circle class="siln" cx="${s.sx}" cy="${s.sy}" r="${R*1.75}" fill="none" stroke="${c}" stroke-width="${.2*R}" stroke-dasharray="${.55*R} ${.45*R}"/><text x="${s.sx+R*1.9}" y="${s.sy-R*1.1}" font-size="${2.3*R}" fill="#ffd9a0" font-weight="700">?</text>`;'); }
one("${INFD(s)?'<div class=\"k\"><span>Reported as</span>", "${SILN(s)?'<div class=\"k\"><span>Contact</span><b>Lost since late 3049. Last known owner shown</b></div>':''}${INFD(s)?'<div class=\"k\"><span>Reported as</span>");
HINT(); fs.writeFileSync(f, s); console.log(f, n0, '->', s.length);

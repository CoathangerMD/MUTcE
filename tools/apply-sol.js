// Sol's planets and moons, painted like every other world but laid out by real maps, and small globes with a world's own surface in every
// system view (sol.js, sol-maps.js). The first version of Sol's pictures is kept in sol-old.txt, so the change can be taken out again.
// node tools/apply-sol.js <page.html> [--undo]
const fs = require('fs'), path = require('path'), f = process.argv[2], UNDO = process.argv.includes('--undo'); let s = fs.readFileSync(f, 'utf8'); const n0 = s.length, rd = n => fs.readFileSync(path.join(__dirname, n), 'utf8');
const OLD = rd('sol-old.txt'), A = "/* The layouts of Sol's worlds (", Z = '/* ===== end of small globes ===== */\n', NEW = rd('sol-maps.js').trim() + '\n' + rd('sol.js').trim() + '\n';
const L = [ // [text of the page, what takes its place, how often]
  ["function* build(P,key,W,H,out,G){\n", "function* build(P,key,W,H,out,G){\n if(G&&G.paint){yield*G.paint(P,key,W,H,out,G,{noise,hsh,hx,mx,c01,sm,FW});return} // a world with a painter of its own\n"],
  ["return{get,stop,kind,guide,onready:null}})();", "// a surface that is finished or being painted needs its layout no more\nconst cur=k=>{const e=cache.get(k);if(!e||!e.v&&!(job&&job.key===k))return null;cache.delete(k);cache.set(k,e);return e};\nreturn{build,cur,get,stop,kind,guide,noise,hsh,onready:null}})();"],
  ["function glInit(P){const key=P&&P.earth?'earth':(P&&P.tex)||'mel';if(GL.key===key&&(GL.ready||GL.img))return;GL.key=key;GL.ready=false;if(key!=='mel'){const e=key==='earth'?earthData():bodyData(key);GL.w=e.w;GL.h=e.h;GL.d=e.d;GL.ready=true;return}const im=", "function glInit(P){if(P&&P.tex||GL.img)return;const im="],
  [" if(P.map&&P.earth)return Object.assign({id:'earth'},earthData());\n if(P.map&&P.tex)return Object.assign({id:'tex'+P.tex},bodyData(P.tex));\n if(P.map){if(!GL.ready)return null;if(!GL.g||GL.g.src!==GL.d)GL.g=PSURF.guide(GL);return PSURF.get(P,V.sys+'/'+P.n,GL.g)} // drawn map: its layout, rendered as a surface\n const e=PSURF.get(P,V.sys+'/'+P.n);", " const k=V.sys+'/'+P.n,o=PSURF.cur(k);if(o)return o;const G=SURFG(P);if(G===null)return null; // its layout is still being unpacked\n const e=PSURF.get(P,k,G);"],
  ["if(BODY[a[0]]){q.ic=a[0];q.map=1;q.tex=a[0]}", "if(SOLW[a[0]]){q.map=1;q.tex=a[0]}"],
  ["if(MOONF[n]){if(!BODY[n])BODY[n]=MOONF[n];q.map=1;q.tex=n}", "if(SOLW[n]){q.map=1;q.tex=n;q.L=SOLW[n].L||'#b9b5ad'}"],
  ["${p.ic?`<image href=\"${iconOf(p.ic)}\" x=\"${x-r}\" y=\"${y-r}\" width=\"${2*r}\" height=\"${2*r}\"/>`:p.gas?", "${(u=>u?`<image href=\"${u}\" x=\"${x-r}\" y=\"${y-r}\" width=\"${2*r}\" height=\"${2*r}\"/>`:'')(PIC(V.sys,p,r))||(p.gas?"],
  [".join(''):''}${p.ring?`<ellipse cx=\"${x}\" cy=\"${y}\"", ".join(''):'')}${p.ring?`<ellipse cx=\"${x}\" cy=\"${y}\""],
  ["${p.ic?`<image href=\"${iconOf(p.ic)}\" x=\"${-sz}\" y=\"${-sz}\" width=\"${2*sz}\" height=\"${2*sz}\"/>`:''}", "<image data-pic=\"${E(p.n)}\" href=\"${PIC(s.n,p,sz)}\" x=\"${-sz}\" y=\"${-sz}\" width=\"${2*sz}\" height=\"${2*sz}\"/>"],
  ["function enterP(n){V.pl=n;V.mid=null;V.rot=0;V.pz=1;go('pl',true)}", "function enterP(n){V.pl=n;V.mid=null;V.rot=-SOLLO(V.sys,n);V.pz=1;go('pl',true)}"],
  ["date,lon:0};if(!keep)V.assign=null;", "date,lon:SOLLO(sys,pl)};if(!keep)V.assign=null;"],
  ["(!(P.map&&(P.earth||P.tex))&&!T.v)", "!T.v", '?'],
  // what the articles say about Luna and Titan
  ["Luna:['0.17','−173°C (night), 117°C (day)','Airless rocky moon']", "Luna:['0.17','−173°C (night), 117°C (day)','Airless rocky moon','Settled since the first years of spaceflight. Tycho City lies under a dome.']"],
  ["'Methane lakes and rain under an orange haze. Home of the Titan shipyards.'", "'Methane lakes, swamps and rain under an orange haze. Saipan, a fortress city under one roof, stands on the surface. Home of the Titan shipyards.'"],
  // asteroids and tiny moons have a shape (lumps in sol.js): the picture, the pins, the taps, the zoom and the grid follow it
  ["x:400+Z*190*Math.cos(la)*Math.sin(l),y:290+Z*(290-190*Math.sin(la)-PY())}};", "x:400+Z*190*LUMPQ(la,lo)*Math.cos(la)*Math.sin(l),y:290+Z*(290-190*LUMPQ(la,lo)*Math.sin(la)-PY())}};"],
  ["else if(dx*dx+dy*dy<1){const la=Math.asin(dy),lo=Math.asin(Math.max(-1,Math.min(1,dx/Math.cos(la))))-V.rot,v=(sx-400)/(Z*190*Math.cos(la));V.py=290-190*Math.sin(la)-(sy-290)/Z;", "else if(dx*dx+dy*dy<1){const g=LUMPHIT(dx,dy)||{la:Math.asin(dy),r:1},la=g.la,lo=g.lo!=null?g.lo:Math.asin(Math.max(-1,Math.min(1,dx/Math.cos(la))))-V.rot,v=(sx-400)/(Z*190*g.r*Math.cos(la));V.py=290-190*g.r*Math.sin(la)-(sy-290)/Z;"],
  ["if(dx*dx+dy*dy>1)return null;const la=Math.asin(dy),lam=", "if(dx*dx+dy*dy>1)return null;const g=LUMPHIT(dx,dy);if(g!==undefined)return g&&{x,y,la:g.la,lo:g.lo};const la=Math.asin(dy),lam="],
  [" if(!T){if(GBK!=='none'){ctx.clearRect(0,0,W,H);GBK='none'}return}\n", " if(!T){if(GBK!=='none'){ctx.clearRect(0,0,W,H);GBK='none'}return}\n {const L=LUMP(P,V.sys);if(L){LUMPGL(L,T,ctx,W,H,cx,cy,R);return}}\n"],
  ["if(P.ring&&Z===1)o+=ringArc(0);if(!P.stn){o+=`<circle", "if(P.ring&&Z===1)o+=ringArc(0);if(LUMP(P,V.sys))o+=LUMPGRID();else if(!P.stn){o+=`<circle"],
  ["if(P.stn||Math.hypot(sx-400,sy-290)>196)", "if(P.stn||Math.hypot(sx-400,sy-290)>196||(L=>L&&Math.abs(sy-290)>190*L.ymax+5)(LUMP(P,V.sys)))"],
  [" if(P.minor||P.mn){const r2=rng('minor'+P.n);", " if(P.ty==='Shattered moon'){const b=LUMPBITS(P,cx,cy,R);o+=b[0];front+=b[1]}\n if(P.minor||P.mn){const r2=rng('minor'+P.n);"],
  ["<circle r=\"${sz}\" fill=\"${p.L}\" stroke=\"#06120e\" stroke-width=\"2\"/><image data-pic", "<circle r=\"${LUMP(p,s.n)?sz*.5:sz}\" fill=\"${p.L}\" stroke=\"#06120e\" stroke-width=\"2\"/><image data-pic"],
  ['#atlas-root .k b{color:var(--ink);font-size:12px;text-align:right}', '#atlas-root .k b{color:var(--ink);font-size:12px;text-align:right}#atlas-root .k>span:first-child{flex:none}'], // the labels on a card no longer break in the middle of a word
  // surfaces that did not fit their card: seas missing on big worlds with foul air, cloud decks in thin air, snow at 35 degrees, woods on an asteroid
  [" if(/super-earth/.test(ty))return dense?'cloud':br?(w>=72?'ocean':'temperate'):T!=null&&T>150?'hot':'barren';", " if(/super-earth/.test(ty))return dense?'cloud':br||w>8&&!(T!=null&&T>150)?(w>=72?'ocean':'temperate'):T!=null&&T>150?'hot':'barren';\n if(/captured asteroid|fragment|shattered|misshapen|dark rocky/.test(ty))return'rock';\n if(/comet/.test(ty))return'icerock';\n if(/asteroid/.test(ty))return T!=null&&T<-60?'icerock':/none|vacuum|trace/.test(at)?'rock':'barren';"],
  ["const b=K==='rock'?mx(hx('#8c8680'),L,.35):", "const b=K==='rock'?mx(hx('#8c8680'),L,/^dark/i.test(P.ty)?.9:.35):"], // a moon as dark as charcoal
  ["|overcast|smog|crushing/.test(t))return'cloud';", "|overcast|smog|crushing/.test(t)&&!(w>8&&/^(thin|low|standard)/.test(at)&&/terrestrial/.test(ty)))return'cloud';"],
  [" if(/tundra|cold|cool|subarctic|taiga|frigid/.test(t)||T!=null&&T<2)return", " if(/tundra|cold|cool|subarctic|taiga|frigid/.test(t)&&!(T!=null&&T>18)||T!=null&&T<2)return"],
  [" if(/arid|desert|savann?ah|dune/.test(ty))return", " if(/arid|desert|savann?ah|dune|scorching/.test(ty))return"],
];
const has = s.indexOf(A);
if (has >= 0) { const e = s.indexOf(Z, has); if (e < 0) throw new Error(f + ': half of the block is missing'); s = s.slice(0, has) + OLD + s.slice(e + Z.length); L.slice().reverse().forEach(([x, y, o]) => { const p = s.split(y); if (o === '?' ? p.length > 2 : p.length !== 2) throw new Error(f + ': cannot take out: ' + y.slice(0, 90)); if (o === '?' && !/async function saveSurface/.test(s)) return; s = p.join(x); }); }
if (!UNDO) { L.forEach(([x, y, o]) => { const p = s.split(x); if (o === '?' && p.length === 1) return; if (p.length !== 2) throw new Error(f + ': found ' + (p.length - 1) + 'x: ' + x.slice(0, 90)); s = p.join(y); }); const p = s.split(OLD); if (p.length !== 2) throw new Error(f + ': the first version of Sol is not there'); s = p.join(NEW); }
fs.writeFileSync(f, s); console.log(f, "Sol's worlds", UNDO ? 'taken out' : 'applied', s.length - n0);

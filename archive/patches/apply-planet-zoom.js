// Planet view zoom, safe to run more than once. Zoom with the − / + buttons, the mouse wheel or a two-finger pinch.
// When zoomed, drag left/right turns the world and up/down pans; the point under the cursor or fingers stays put.
// Text and markers keep their size, so sites that sit close together separate as you zoom in.
const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const n0 = s.length;
if (s.includes('/* ===== planet zoom ===== */')) { console.log(f, 'already done'); process.exit(0); }
const one = (a, b, all) => { const n = s.split(a).length - 1; if (!n || (!all && n > 1)) throw new Error(f + ': found ' + n + 'x: ' + a.slice(0, 80)); s = all ? s.split(a).join(b) : s.replace(a, () => b); };
one("const proj=(la,lo)=>{const l=lo+V.rot,z=Math.cos(la)*Math.cos(l);return{z,x:400+190*Math.cos(la)*Math.sin(l),y:290-190*Math.sin(la)}};",
`/* ===== planet zoom ===== */
const PZ=()=>V.l==='pl'&&V.pz>1?V.pz:1,PY=()=>PZ()>1&&Number.isFinite(V.py)?V.py:290;
const proj=(la,lo)=>{const l=lo+V.rot,z=Math.cos(la)*Math.cos(l),Z=PZ();return{z,x:400+Z*190*Math.cos(la)*Math.sin(l),y:290+Z*(290-190*Math.sin(la)-PY())}};
function plZoom(f,sx,sy){const Z0=PZ(),Z=Math.max(1,Math.min(12,Z0*f));if(Math.abs(Z-Z0)<1e-6)return;if(sx==null){sx=400;sy=290}
 const ux=sx/1,uy=PY()+(sy-290)/Z0,dx=(400+(ux-400)/Z0-400)/190,dy=(290-uy)/190;V.pz=Z;
 if(Z<=1.001){V.pz=1;V.py=290}
 else if(dx*dx+dy*dy<1){const la=Math.asin(dy),lo=Math.asin(Math.max(-1,Math.min(1,dx/Math.cos(la))))-V.rot,v=(sx-400)/(Z*190*Math.cos(la));V.py=290-190*Math.sin(la)-(sy-290)/Z;if(Math.abs(v)<=1)V.rot=Math.asin(v)-lo}
 else V.py=uy-(sy-290)/Z;
 if(V.pz>1)V.py=Math.max(100,Math.min(480,V.py));if((Z0>1)!==(V.pz>1))side();else{const b=ROOT.querySelector('[data-a="pzr"]');if(b)b.textContent='Zoom ×'+V.pz.toFixed(1)+' · Reset'}}
/* ===== end of planet zoom ===== */`);
one("dx=(x-400)/190,dy=(290-y)/190;if(dx*dx+dy*dy>1)return null;", "dx=(x-400)/PZ()/190,dy=(290-(PY()+(y-290)/PZ()))/190;if(dx*dx+dy*dy>1)return null;");
one("function plTick(){const P=curP(),R=190,cx=400,cy=290;", "function plTick(){const P=curP(),Z=PZ(),R=190*Z,cx=400,cy=290+Z*(290-PY());{const cp=M.querySelector('#atcp circle');if(cp){cp.setAttribute('cy',cy);cp.setAttribute('r',R)}const st=M.querySelector('#at-stars');if(st)st.style.display=Z>1?'none':''}");
one("if(P.ring)o+=ringArc(0);", "if(P.ring&&Z===1)o+=ringArc(0);");
one("(P.ring?ringArc(1):'')", "(P.ring&&Z===1?ringArc(1):'')");
one("const r=rng('bg'+P.n);for(let i=0;i<130;i++){", "o+='<g id=\"at-stars\">';const r=rng('bg'+P.n);for(let i=0;i<130;i++){");
one("\n M.setAttribute('viewBox','0 0 800 600');M.innerHTML=o+`<g id=\"at-dyn\">", "o+='</g>';\n M.setAttribute('viewBox','0 0 800 600');M.innerHTML=o+`<g id=\"at-dyn\">");
one("const T=globeSrc(P),sc=W/800,R=190*sc,cx=400*sc,cy=290*H/600;", "const T=globeSrc(P),Z=PZ(),sc=W/800,R=190*sc*Z,cx=400*sc,cy=(290+Z*(290-PY()))*H/600;");
one("+'|'+D+'|'+W+'x'+H;", "+'|'+D+'|'+W+'x'+H+'|'+Z.toFixed(3)+'|'+PY().toFixed(1);");
one("function zoom(f,e){if(V.l!=='sec')return;", "function zoom(f,e){if(V.l==='pl'){let sx,sy;if(e){const r=M.getBoundingClientRect();sx=(e.clientX-r.left)/r.width*800;sy=(e.clientY-r.top)/r.height*600}else{const m=curM(),q=m&&m.sys===V.sys&&m.pl===V.pl&&proj(m.lat,m.lon);if(q&&q.z>0&&q.x>0&&q.x<800&&q.y>0&&q.y<600){sx=q.x;sy=q.y}}plZoom(1/f,sx,sy);return}if(V.l!=='sec')return;");
one("M.addEventListener('wheel',e=>{if(V.l!=='sec')return;", "M.addEventListener('wheel',e=>{if(V.l!=='sec'&&V.l!=='pl')return;");
one("M.addEventListener('pointerdown',e=>{dr={x:e.clientX,y:e.clientY,vx:vb.x,vy:vb.y,mv:0,rot:V.rot};M.setPointerCapture(e.pointerId)});",
 "M.addEventListener('pointerdown',e=>{dr={x:e.clientX,y:e.clientY,vx:vb.x,vy:vb.y,mv:0,rot:V.rot,py:PY()};M.setPointerCapture(e.pointerId)});\n" +
 "{const PT=new Map();let pin=null;const two=()=>{const[a,b]=[...PT.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2}};\n" +
 " M.addEventListener('pointerdown',e=>{PT.set(e.pointerId,{x:e.clientX,y:e.clientY});if(PT.size===2&&(V.l==='pl'||V.l==='sec')){if(dr)clearTimeout(dr.rt);dr=null;pin=two()}});\n" +
 " M.addEventListener('pointermove',e=>{if(!PT.has(e.pointerId))return;PT.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pin&&PT.size===2){const t=two();zoom(pin.d/t.d,{clientX:t.x,clientY:t.y});pin=t}});\n" +
 " const lift=e=>{PT.delete(e.pointerId);if(PT.size<2)pin=null};M.addEventListener('pointerup',lift);M.addEventListener('pointercancel',lift)}");
one("else if(V.l==='pl')V.rot=dr.rot+dx*.008}}", "else if(V.l==='pl'){V.rot=dr.rot+dx*.008/PZ();if(PZ()>1)V.py=Math.max(100,Math.min(480,dr.py-dy*(800/M.clientWidth)/PZ()))}}}");
one("$('#at-hud').textContent=u?`LAT ${deg(u.la)}°  LON ${deg(u.lo)}°`:''", "$('#at-hud').textContent=(u?`LAT ${deg(u.la)}°  LON ${deg(u.lo)}°`:'')+(PZ()>1?`  ZOOM ×${PZ().toFixed(1)}`:'')");
one("if(V.spin&&!dr)V.rot+=dt*.12", "if(V.spin&&!dr)V.rot+=dt*.12/PZ()");
one("function enterP(n){V.pl=n;V.mid=null;V.rot=0;", "function enterP(n){V.pl=n;V.mid=null;V.rot=0;V.pz=1;");
one("if(V.l==='pl'&&V.sys===m.sys&&V.pl===m.pl)V.rot=-m.lon;else{V.sys=m.sys;V.pl=m.pl;V.rot=-m.lon;go('pl',true)}",
 "if(V.l==='pl'&&V.sys===m.sys&&V.pl===m.pl){V.rot=-m.lon;V.py=290-190*Math.sin(m.lat||0)}else{V.sys=m.sys;V.pl=m.pl;V.rot=-m.lon;V.pz=1;go('pl',true)}");
one("V.rot=-(m.lon||0);S.tab='atlas';save();render()};", "V.rot=-(m.lon||0);V.pz=1;S.tab='atlas';save();render()};", true);
one("data-a=\"spin\">Spin</button>", "data-a=\"spin\">Spin</button>${PZ()>1?`<button class=\"csbtn on\" data-a=\"pzr\" title=\"Back to the whole world\">Zoom ×${PZ().toFixed(1)} · Reset</button>`:''}");
one("else if(d.a==='spin'){V.spin=!V.spin;side()}", "else if(d.a==='spin'){V.spin=!V.spin;side()}\n else if(d.a==='pzr'){V.pz=1;V.py=290;side()}");
fs.writeFileSync(f, s); console.log(f, 'patched', s.length - n0);

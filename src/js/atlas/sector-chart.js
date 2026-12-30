function secSvg(){const k=vb.w/100;let o=`<defs><radialGradient id="atgl"><stop offset="0" stop-color="#e0303f" stop-opacity=".35"/><stop offset="1" stop-color="#e0303f" stop-opacity="0"/></radialGradient></defs>`;
 {const c=V.sel&&sysBy(V.sel),far=vb.w>400,w=far?vb.w*.0021:.17*k;if(c&&(typeof on!=='function'||on(c))){o+='<g style="pointer-events:none">';[10,20,30,40,60,100,150,200].filter(r=>r>vb.w*(far?.034:.022)&&r<vb.w*1.1).forEach(r=>o+=`<circle class="rg${r===30?' j':''}" cx="${c.sx}" cy="${c.sy}" r="${r}" style="stroke-width:${r===30?w*1.5:w};stroke-dasharray:${w*4} ${w*(far?3:7)}${far?';stroke:#9be8d3;stroke-opacity:.8':''}"/><text class="lb" x="${c.sx+r*.71+.4*k}" y="${c.sy-r*.71}" font-size="${1.6*k}">${r} LY${r===30?' · ONE JUMP':''}</text>`);o+='</g>'}}
//@if solo
 const jf=s=>own(s)==='\u0000',inV=s=>s.sx>=vb.x-12&&s.sx<=vb.x+vb.w+12&&s.sy>=vb.y-12&&s.sy<=vb.y+vb.h+12,VIS=SYS.filter(s=>on(s)&&inV(s)),LINKS=!(vb.w>260&&VIS.length>1500);
//@else
 const jf=s=>own(s)==='\u0000',inV=s=>s.sx>=vb.x-12&&s.sx<=vb.x+vb.w+12&&s.sy>=vb.y-12&&s.sy<=vb.y+vb.h+12,VIS=SYS.filter(s=>on(s)&&inV(s)&&!HID(s)),LINKS=!(vb.w>260&&VIS.length>1500);
//@end
 o+=NEBSVG(k);o+=CB(k,vb);
//@if solo
 SYS.forEach(s=>{if(s.far&&on(s)&&on(s.far.s)&&(inV(s)||inV(s.far.s))){const q=s.far.s;o+=`<line x1="${s.sx}" y1="${s.sy}" x2="${q.sx}" y2="${q.sy}" stroke="#8fa59a" stroke-opacity="${V.hf&&!(own(s)===V.hf&&own(q)===V.hf)?.07:.55}" stroke-width="${.18*k}" stroke-dasharray="${1.2*k} ${.9*k}"/>${vb.w<260?`<text class="lb" x="${(s.sx+q.sx)/2}" y="${(s.sy+q.sy)/2-.8*k}" font-size="${1.5*k}" text-anchor="middle">${s.far.d.toFixed(1)} LY · ${s.far.d<=60?'TWO-JUMP ROUTE':'NO CHARTED ROUTE'}</text>`:''}`}});
 if(LINKS)VIS.forEach(a=>a.nb.forEach(b=>{if(on(b)&&(b.i>a.i||!inV(b)))o+=`<line class="lk" ${V.hf&&!(own(a)===V.hf&&own(b)===V.hf)?'opacity=".08"':''} x1="${a.sx}" y1="${a.sy}" x2="${b.sx}" y2="${b.sy}"/>`}));
//@else
 SYS.forEach(s=>{if(s.far&&on(s)&&on(s.far.s)&&(inV(s)||inV(s.far.s))&&!HID(s)&&!HID(s.far.s)){const q=s.far.s;o+=`<line x1="${s.sx}" y1="${s.sy}" x2="${q.sx}" y2="${q.sy}" stroke="#8fa59a" stroke-opacity="${V.hf&&!(own(s)===V.hf&&own(q)===V.hf)?.07:.55}" stroke-width="${.18*k}" stroke-dasharray="${1.2*k} ${.9*k}"/>${vb.w<260?`<text class="lb" x="${(s.sx+q.sx)/2}" y="${(s.sy+q.sy)/2-.8*k}" font-size="${1.5*k}" text-anchor="middle">${s.far.d.toFixed(1)} LY · ${s.far.d<=60?'TWO-JUMP ROUTE':'NO CHARTED ROUTE'}</text>`:''}`}});
 if(LINKS)VIS.forEach(a=>a.nb.forEach(b=>{if(on(b)&&(b.i>a.i||!inV(b))&&!HID(b))o+=`<line class="lk" ${V.hf&&!(own(a)===V.hf&&own(b)===V.hf)?'opacity=".08"':''} x1="${a.sx}" y1="${a.sy}" x2="${b.sx}" y2="${b.sy}"/>`}));
//@end
 VIS.forEach(s=>{const f=own(s),c=FAC[f][1],n=mc(s.n),R=(s===BJ?1.3:.95)*(k>1?Math.pow(k,.55):k),fresh=f==='\u0000'&&s.lost===V.ph;
  o+=`<g data-s="${E(s.n)}" style="cursor:pointer" ${V.hf&&f!==V.hf?'opacity=".09"':''}><circle cx="${s.sx}" cy="${s.sy}" r="${3*k}" fill="transparent"/>`;
  if(V.sel===s.n)o+=`<circle cx="${s.sx}" cy="${s.sy}" r="${R+1.2*k}" fill="none" stroke="#d9fff2" stroke-width="${.2*k}"/>`;
  if(n)o+=`<circle cx="${s.sx}" cy="${s.sy}" r="${R+.8*k}" fill="none" stroke="#d4a62a" stroke-width="${.25*k}" stroke-dasharray="${.5*k} ${.5*k}"/>`;
  if(INFD(s))o+=`<path class="tflag" d="M${s.sx+R*.55} ${s.sy-R*.55}v${-2.6*R}l${1.9*R} ${.65*R}l${-1.9*R} ${.65*R}" fill="${c}" stroke="#d9fff2" stroke-width="${.14*R}" stroke-linejoin="round"/>`;
  o+=(f==='UN'||f==='AB')?`<circle cx="${s.sx}" cy="${s.sy}" r="${R}" fill="#06120e" stroke="${c}" stroke-width="${.25*k}" stroke-dasharray="${.4*k} ${.4*k}"/>`:`<circle cx="${s.sx}" cy="${s.sy}" r="${R}" fill="${c}" opacity="${SILN(s)?.4:f==='\u0000'?.85:1}"/>`;if(SILN(s))o+=`<circle class="siln" cx="${s.sx}" cy="${s.sy}" r="${R*1.75}" fill="none" stroke="${c}" stroke-width="${.2*R}" stroke-dasharray="${.55*R} ${.45*R}"/><text x="${s.sx+R*1.9}" y="${s.sy-R*1.1}" font-size="${2.3*R}" fill="#ffd9a0" font-weight="700">?</text>`;
  o+=(vb.w<=150||(s.core&&vb.w<=420)||V.sel===s.n||n)?`<text class="lb" x="${s.sx}" y="${s.sy+R+2*k}" font-size="${1.7*k}" text-anchor="middle">${E(s.lb||s.n)}</text></g>`:'</g>';});
 return o}
const pr=(p,n)=>p.pos||2;

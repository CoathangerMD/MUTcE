/* ===== Sol's worlds =====
   Terra, Luna, Mars and the rest keep their real faces: the layout comes from public NASA/USGS maps and height models (SOLMAP, made by
   tools/sol-maps.js), everything finer is painted the way every other world in the atlas is painted. Small moons nobody has mapped are generated. */
const SOLW={
 // k: how it is painted, m: has a layout, L: its own colour, cr: small craters, lo: the face shown first in the small pictures, s: size of the small picture
 Mercury:{k:'crust',m:1,t:[1.07,1,.92],cr:300,g:.14},Venus:{k:'veil'},Terra:{k:'terra',m:1,h:1,lo:.3},Mars:{k:'mars',m:1,h:1,lo:-1.1},Jupiter:{k:'gas',m:1,lo:2.1},Saturn:{k:'gas',m:1},Uranus:{k:'haze'},Neptune:{k:'gas',m:1,t:[.8,.88,.98],lo:2.6,w:.34},
 Pluto:{k:'crust',m:1,t:[1.05,1,.95],cr:120,g:.12,lo:3.0},Luna:{k:'crust',m:1,t:[1.03,1,.96],cr:300,g:.12,s:224},
 Io:{k:'crust',m:1,cr:0,g:.14,L:'#e0c860'},Europa:{k:'crust',m:1,cr:0,g:.07,r:.5,ln:1,L:'#dcd3c0'},Ganymede:{k:'crust',m:1,cr:120,g:.13,L:'#9a9082'},Callisto:{k:'crust',m:1,cr:300,g:.16,L:'#776d60'},Titan:{k:'titan',m:1,L:'#dba654'},
 Enceladus:{k:'crust',m:1,cr:40,g:.05,r:.7,L:'#eef3f5'},Charon:{k:'crust',m:1,cr:160,g:.12,L:'#a9a29b',s:320},
 // no complete map of these: painted from what the probes saw. b: big craters [latitude, longitude, radius, depth]
 // sh: too small to be round. The half-axes across and at the pole, measured against the long one, and how rough the outline is
 Phobos:{L:'#7f7368',cr:260,b:[[.02,-.86,.42,1.25],[.6,2.5,.34,.9],[-.7,1.1,.3,.9]],gr:1,sh:[.873,.707,.115],lo:-.55},Deimos:{L:'#94897c',cr:60,g:.18,b:[[-1.2,.5,.75,.95],[.35,-1.5,.34,.6]],sh:[.733,.636,.1],lo:.9},Amalthea:{L:'#9a5236',cr:200,b:[[.9,.8,.5,1],[-.5,-1.4,.35,1]],sh:[.584,.512,.1],lo:.8},Himalia:{L:'#77716a',sh:[.72,.7,.08],lo:.7},Metis:{L:'#8a5442',sh:[.667,.567,.09],lo:.8},Adrastea:{L:'#8a5442',sh:[.8,.7,.1],lo:.7},Thebe:{L:'#8f5b45',b:[[0,2.6,.5,1]],sh:[.845,.724,.08],lo:2.2},
 Mimas:{L:'#b9b6b0',cr:760,b:[[-.02,-1.95,.34,1.3]]},Tethys:{L:'#d6d4ce',cr:620,b:[[.57,-2.25,.4,.8]],ch:.8},Dione:{L:'#c9c6c0',cr:460,wi:1},Rhea:{L:'#c6c2bb',cr:760,wi:.45},Iapetus:{L:'#dcd7cc',cr:620,two:1},
 Hyperion:{L:'#a88c70',cr:900,g:.5,b:[[.1,.6,.62,.8]],sh:[.74,.57,.13],lo:.9},Phoebe:{L:'#5a5550',cr:620,b:[[.3,.4,.5,1],[-.5,2.4,.4,.8]],sh:[1,.936,.06]},Janus:{L:'#bab7b1',cr:320,sh:[.912,.745,.07],lo:.6},Epimetheus:{L:'#b7b4ae',cr:300,b:[[-1.1,.4,.5,.8]],sh:[.877,.815,.09],lo:.6},Prometheus:{L:'#bbb8b2',cr:120,sh:[.588,.441,.06],lo:.9},Pandora:{L:'#bbb8b2',cr:160,sh:[.788,.615,.07],lo:.8},
 Miranda:{L:'#aeaca8',cr:420,co:[[-.42,1.25,.5],[-.42,-1.9,.5],[-1.15,-.6,.34]]},Ariel:{L:'#b9b6b1',cr:380,ch:1},Umbriel:{L:'#67635f',cr:620,br:[[-.14,-1.5,.12]]},Titania:{L:'#a69e98',cr:460,ch:.7},Oberon:{L:'#928a85',cr:620,dk:[[-.8,.8,.1],[-.3,.4,.07]]},Puck:{L:'#77726d',cr:260},
 Triton:{L:'#d9cbc0',cr:14,cap:1,g:.2},Proteus:{L:'#686360',cr:340,b:[[-.3,.6,.5,1]],sh:[.945,.918,.05]},Nereid:{L:'#908d88',sh:[.94,.9,.05]},Larissa:{L:'#6e6a65',sh:[.944,.778,.07],lo:.6},Galatea:{L:'#6e6a65',sh:[.902,.706,.07],lo:.6},Despina:{L:'#6e6a65',sh:[.822,.711,.08],lo:.7},
 Styx:{L:'#c4c2bd',sh:[.56,.5,.08],lo:.9},Nix:{L:'#cfcdc9',b:[[.3,.5,.3,.7]],sh:[.667,.625,.07],lo:.8},Kerberos:{L:'#c4c2bd',b:[[.1,1.45,.7,1.2],[-.1,-1.75,.7,1.2]],sh:[.6,.52,.06],lo:.9},Hydra:{L:'#cccac6',sh:[.709,.607,.09],lo:.8}};
// Called by PSURF for a world that has its own painter; same noise, same light, same size as everywhere else.
function* SOLPAINT(P,key,W,H,out,G,X){
 const{noise,hsh,hx,mx,c01,sm,FW}=X,R=SOLW[P.tex]||{},K=R.k||'moon',seed=hsh('Sol/'+P.tex),N=noise(seed),N2=noise(seed^0x9e3779b9),N3=noise(seed^0x51ed270b);let rs=seed||1;const rnd=()=>{rs^=rs<<13;rs^=rs>>>17;rs^=rs<<5;return(rs>>>0)/4294967296};
 const n=W*H,px=new Uint8ClampedArray(n*4),sl=new Float32Array(H),cl=new Float32Array(H),co=new Float32Array(W),so=new Float32Array(W),T2=Math.PI*2,step=Math.max(1,Math.round(8*W/FW)),big=W/FW;
 for(let j=0;j<H;j++){const a=(.5-(j+.5)/H)*Math.PI;sl[j]=Math.sin(a);cl[j]=Math.cos(a)}
 for(let i=0;i<W;i++){const a=((i+.5)/W-.5)*T2;co[i]=Math.cos(a);so[i]=Math.sin(a)}
 // the layout, smoothly between its points; u and v run from 0 to 1
 const M=G&&G.c,Z=G&&G.h,q=[0,0,0],at=(u,v)=>{const w=M.w,h=M.h,d=M.d;let x=(u-Math.floor(u))*w-.5,y=v*h-.5;if(x<0)x+=w;y=y<0?0:y>h-1?h-1:y;const a=x|0,b=y|0,f=x-a,g=y-b,c=a+1===w?0:a+1,e=b+1<h?b+1:b,p=(b*w+a)*4,r=(b*w+c)*4,s=(e*w+a)*4,t=(e*w+c)*4,A=(1-f)*(1-g),B=f*(1-g),C=(1-f)*g,D=f*g;
  q[0]=d[p]*A+d[r]*B+d[s]*C+d[t]*D;q[1]=d[p+1]*A+d[r+1]*B+d[s+1]*C+d[t+1]*D;q[2]=d[p+2]*A+d[r+2]*B+d[s+2]*C+d[t+2]*D;return q},
  hat=(u,v)=>{const w=Z.w,h=Z.h,d=Z.z;let x=(u-Math.floor(u))*w-.5,y=v*h-.5;if(x<0)x+=w;y=y<0?0:y>h-1?h-1:y;const a=x|0,b=y|0,f=x-a,g=y-b,c=a+1===w?0:a+1,e=b+1<h?b+1:b;return(d[b*w+a]*(1-f)+d[b*w+c]*f)*(1-g)+(d[e*w+a]*(1-f)+d[e*w+c]*f)*g};
 const hg=new Float32Array(n),solid=K!=='gas'&&K!=='haze'&&K!=='veil'&&K!=='titan',TC=[215,223,226];let sea=-1e9,lo=1e9,hi=-1e9;
 // 1. height: measured where there is a height map, with ridges and hollows too fine for it added on top
 if(solid){for(let j=0;j<H;j++){for(let i=0;i<W;i++){const x=cl[j]*co[i],y=cl[j]*so[i],z=sl[j];let h;
   // the noise is turned against the map's axes, so its grid never shows
   const X_=.36*x+.48*y-.8*z,Y_=.6*y-.8*x,Z_=.48*x+.64*y+.6*z;
   if(Z){h=hat((i+.5)/W,(j+.5)/H);if(K==='terra'){const a=sm(.2,.6,h);h+=(N2.rdg(X_*10,Y_*10,Z_*10,4)-.42)*(.012+.1*a)+(N.fbm(X_*30,Y_*30,Z_*30,2)-.5)*(.012+.02*a)}else h+=(N2.rdg(X_*8,Y_*8,Z_*8,4)-.42)*.016+(N.fbm(X_*30,Y_*30,Z_*30,2)-.5)*.007}
   else if(M)h=(N.fbm(X_*16,Y_*16,Z_*16,4)-.5)*.05*(R.r==null?1:R.r)+(N2.rdg(X_*26,Y_*26,Z_*26,2)-.4)*.012*(R.r==null?1:R.r);
   else h=(N.fbm(X_*2.6,Y_*2.6,Z_*2.6,5)-.5)*.5+(N2.rdg(X_*4,Y_*4,Z_*4,3)-.4)*.12;
   if(R.ch)h-=R.ch*.075*sm(.86,.97,N3.rdg(X_*1.7+3,Y_*1.7,Z_*1.7,2)); // long canyons
   if(R.gr)h-=.035*sm(.72,1,Math.abs(Math.sin((x*.5+y*.2+z*.84)*17+N3.fbm(x*3,y*3,z*3,2)*1.5))); // grooves
   if(R.co)for(const b of R.co){const t=Math.acos(Math.max(-1,Math.min(1,Math.sin(b[0])*z+Math.cos(b[0])*(x*Math.cos(b[1])+y*Math.sin(b[1])))))/b[2]+(N3.fbm(x*4,y*4,z*4,2)-.5)*.25;if(t<1)h=h*.6+(.018+.02*N2.vn(x*5,y*5,z*5))*Math.sin(t*31+N.fbm(x*7,y*7,z*7,2)*3)*sm(1,.86,t)-.05*sm(.84,.93,t)*sm(1,.96,t)} // ringed ovals
   hg[j*W+i]=h}if(j%step===step-1)yield}
  const pw=W/T2,L=(R.b||[]).map(b=>[b[0],b[1],b[2],b[3]*.3]),nc=Math.round((R.cr==null?300:R.cr)*(big>=1?1:.4));for(let c=0;c<nc;c++){const r=.006+(M?.03:.13)*Math.pow(rnd(),M?3:5);L.push([Math.asin(rnd()*2-1),(rnd()-.5)*T2,r,Math.min(.13,r*1.7)*(.7+rnd()*.6)*(M?.3:1)])}
  let k=0;for(const[la,ln,r,dp]of L){const s0=Math.sin(la),c0=Math.cos(la),ext=r*1.6,j0=Math.max(0,Math.floor((.5-(la+ext)/Math.PI)*H)),j1=Math.min(H-1,Math.ceil((.5-(la-ext)/Math.PI)*H)),cm=Math.cos(Math.min(1.45,Math.abs(la)+ext)),span=Math.min(W/2,Math.ceil(ext/cm*pw)+1),ic=Math.floor((ln/T2+.5)*W),cs=Math.cos(ln),sn=Math.sin(ln);
   for(let j=j0;j<=j1;j++)for(let di=-span;di<=span;di++){const i=((ic+di)%W+W)%W,t=Math.acos(Math.max(-1,Math.min(1,s0*sl[j]+c0*cl[j]*(co[i]*cs+so[i]*sn))))/r;if(t<1.6)hg[j*W+i]+=t<1?-dp*(1-t*t)+dp*.3*t*t*t*t+(r>.25&&t<.16?dp*.5*(1-t/.16):0):dp*.3*Math.exp(-(((t-1)/.22)**2))}
   if(++k%30===0)yield}
  // sea level: Terra's is on the map, Mars gets as much water as its card says
  const sa=[];for(let j=0;j<H;j+=2)for(let i=0;i<W;i+=3){const h=hg[j*W+i];sa.push([h,cl[j]]);if(h<lo)lo=h;if(h>hi)hi=h}
  if(K==='terra')sea=0;else if(K==='mars'&&+P.w>0){sa.sort((a,b)=>a[0]-b[0]);const tot=sa.reduce((s,a)=>s+a[1],0)*c01(+P.w/100);let acc=0;for(const a of sa){acc+=a[1];if(acc>=tot){sea=a[0];break}}}yield}
 const S=38*big*(K==='mars'?2.1:K==='terra'?1:.9),deep=Math.max(1e-6,sea-lo),land=Math.max(1e-6,hi-Math.max(lo,sea)),LC=hx(R.L||P.L),C={snow:hx('#eef2f4'),ice:hx('#dde8ee'),shal:hx('#2b6f99'),deepS:hx('#0c2a55'),cloud:hx('#f3f6f7'),beach:hx('#c9b78a')};
 // 2. colour
 for(let j=0;j<H;j++){const la=Math.asin(sl[j]),al=Math.abs(la),v=(j+.5)/H;for(let i=0;i<W;i++){const k=j*W+i,u=(i+.5)/W,x=cl[j]*co[i],y=cl[j]*so[i],z=sl[j];let c,lit=solid,f;
  switch(K){
  case'terra':case'mars':{const h=hg[k];
   if(h<sea){const d=(sea-h)/deep;c=mx(C.shal,C.deepS,sm(0,K==='mars'?.5:.42,d));f=al/1.5708+(N3.fbm(x*3,y*3,z*3,3)-.5)*.16;c=mx(c,C.ice,sm(K==='mars'?.8:.86,K==='mars'?.86:.92,f)*.95);lit=false}
   else{const e=(h-sea)/land;at(u,v);f=1+(N3.fbm(x*11,y*11,z*11,4)-.5)*.5;c=[q[0]*f,q[1]*f,q[2]*f];
    if(K==='mars'){const m=N3.fbm(x*4,y*4,z*4,3);c=mx(c,[96,108,62],sm(.16,.02,e)*sm(1.0,.75,al)*sm(.38,.56,m)*.62);c=mx(c,C.snow,sm(1.33,1.42,al+(m-.5)*.22))}else if(e<.012)c=mx(C.beach,c,.35+.65*e/.012)}
   break}
  case'crust':{at(u,v);f=1+(N3.fbm(x*17,y*17,z*17,4)-.5)*2*R.g;c=[q[0]*f,q[1]*f,q[2]*f];if(R.ln){const a=N2.rdg(x*2.3+z,y*2.3,z*2.9,2),b=N3.rdg(x*3.4-y,y*3.1+z,z*3.4+4,2),r=Math.max(a,b);if(r>.94)c=mx(c,[138,96,72],sm(.94,.985,r)*.42)}break}
  case'gas':{const a=N.fbm(x*5,y*5,z*22,3)-.5,b=N2.fbm(x*9,y*9,z*34,3)-.5;at(u+a*.012+b*.004,v+b*.0045*cl[j]);f=1+(N3.fbm(x*5+a*2,y*5,z*64,4)-.5)*(P.tex==='Jupiter'?.32:.16)+b*.1;c=[q[0]*f,q[1]*f,q[2]*f];
   if(R.w)c=mx(c,[236,242,250],sm(.64,.8,N2.fbm(x*3.2+a,y*3.2,z*40+a*3,4))*sm(1.15,.8,al)*R.w);break}
  case'veil':{const s=1.35*Math.pow(al,1.25)+(N2.fbm(x*1.6,y*1.6,z*1.6,3)-.5)*1.1,a=co[i]*Math.cos(s)-so[i]*Math.sin(s),b=so[i]*Math.cos(s)+co[i]*Math.sin(s),w=N.fbm(cl[j]*a*1.5+7,cl[j]*b*1.5,z*5.5,5),d=N3.fbm(cl[j]*a*5,cl[j]*b*5,z*17,4);
   c=mx(mx(LC,[112,78,38],.42),mx(LC,[255,250,232],.62),c01((w-.5)*2.5+.5));c=mx(c,mx(LC,[255,248,226],.5),c01((d-.5)*2.6)*.5);c=mx(c,mx(LC,[120,84,44],.35),c01((.5-d)*2.4)*.35);c=mx(c,[250,240,214],sm(1.0,1.4,al)*.45);break}
  case'haze':{const b=N2.fbm(x*2,y*2,z*16,3)-.5,d=N3.fbm(x*7,y*7,z*40,3);c=mx([139,205,214],[196,236,238],c01(.5+.32*Math.sin(la*7+b*1.4)+b*.5));c=mx(c,[226,247,246],sm(-.55,-1.2,la)*.7+sm(.9,1.4,la)*.25);c=mx(c,[238,250,250],sm(.71,.84,d)*sm(.1,.4,la)*sm(1.1,.8,al)*.5);break}
  case'titan':{at(u,v);const g=(q[0]-128)/255,w=N.fbm(x*2,y*2,z*7,4)-.5;c=mx([214,150,58],[232,184,96],c01(.5+w*1.6+la*.12));c=mx(c,g>0?[244,208,136]:[128,78,26],Math.abs(g)*.5);c=mx(c,[120,104,110],sm(1.05,1.45,la)*.4);break}
  default:{const e=(hg[k]-lo)/Math.max(1e-6,hi-lo),m=N3.fbm(x*3,y*3,z*3,4);let b=LC;
   if(R.two){const d=cl[j]*(co[i]*0-so[i])+(m-.5)*.7-al*.35;b=mx(LC,[58,48,41],sm(.0,.28,d))} // Iapetus: one half dark as coal
   if(R.cap){b=mx(mx(LC,[176,186,170],.35),mx(LC,[250,232,226],.6),sm(.05,-.25,la+(m-.5)*.6));const s=N2.fbm(x*9+y*4,y*9,z*14,3);if(la<-.3)b=mx(b,[92,80,76],sm(.62,.74,s)*.6)} // Triton: a bright southern cap with dark streaks
   c=mx(mx(b,[0,0,0],.4),mx(b,[255,255,255],.12),sm(.2,.75,e));f=1+(N3.fbm(x*15,y*15,z*15,4)-.5)*2*(R.g||.26);c=[c[0]*f,c[1]*f,c[2]*f];
   if(R.wi){const r=N2.rdg(x*3,y*3+2,z*3,4);c=mx(c,[250,250,248],sm(.72,.86,r)*sm(-.2,.7,y)*.6*R.wi)}
   if(R.br)for(const b of R.br){const t=Math.acos(Math.min(1,Math.sin(b[0])*z+Math.cos(b[0])*(x*Math.cos(b[1])+y*Math.sin(b[1]))))/b[2];c=mx(c,[236,234,230],Math.exp(-(((t-.8)/.3)**2))*.8)}
   if(R.dk)for(const b of R.dk){const t=Math.acos(Math.min(1,Math.sin(b[0])*z+Math.cos(b[0])*(x*Math.cos(b[1])+y*Math.sin(b[1]))))/b[2];if(t<1.2)c=mx(c,[52,42,38],sm(1.2,.6,t)*.7)}}}
  if(R.t)c=[c[0]*R.t[0],c[1]*R.t[1],c[2]*R.t[2]];
  if(lit){const h=hg[k],gx=hg[j*W+(i+1)%W]-hg[j*W+(i-1+W)%W],gy=(j>0?hg[k-W]:h)-(j<H-1?hg[k+W]:h),s=Math.max(.5,Math.min(1.42,1+(gy*.8-gx*.6)*S));c=[c[0]*s,c[1]*s,c[2]*s]}
  if(K==='terra'||K==='mars'){const w=N3.fbm(x*1.5+5,y*1.5,z*1.5,2)-.5,cv=N2.fbm(x*2.6+w*2.2,y*2.6-w*1.6,z*5.2+w,5);c=mx(c,C.cloud,c01((cv-(K==='mars'?.6:.545))*3.4)*(K==='mars'?.5:.72))}
  const t=k*4;px[t]=c[0];px[t+1]=c[1];px[t+2]=c[2];px[t+3]=255}if(j%step===step-1)yield}
 out.w=W;out.h=H;out.d=px;out.kind='sol'}
// The layouts are small pictures in the page. Each is unpacked when its world is first looked at, and only the last few are kept.
// SOLLAY(name): what the painter needs; null while it is being unpacked; undefined if this device cannot read the picture (then the world is painted like any other of its type).
const SOLG={};
function SOLLAY(n){const R=SOLW[n];if(!R)return undefined;let g=SOLG[n];
 if(!g){const old=Object.keys(SOLG).filter(k=>!SOLG[k].wait);while(old.length>3)delete SOLG[old.shift()];g=SOLG[n]={wait:0,bad:0,G:{paint:SOLPAINT}};
  const load=(k,f)=>{g.wait++;const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);f(x.getImageData(0,0,im.width,im.height))}catch(e){g.bad=1}g.wait--};im.onerror=()=>{g.bad=1;g.wait--};im.src='data:image/webp;base64,'+SOLMAP[k]};
  if(R.m)load(n,d=>{g.G.c={w:d.width,h:d.height,d:d.data}});
  if(R.h)load(n+'_h',d=>{const w=d.width,h=d.height,z=new Float32Array(w*h),t=new Float32Array(w*h);for(let i=0;i<z.length;i++)z[i]=n==='Terra'?(d.data[i*4]-128)/127:Math.pow(d.data[i*4]/255,1/.55);
   for(let k=n==='Mars'?3:1;k;k--){for(let y=0;y<h;y++)for(let x=0;x<w;x++)t[y*w+x]=(z[y*w+(x?x-1:w-1)]+2*z[y*w+x]+z[y*w+(x+1<w?x+1:0)])/4;for(let y=0;y<h;y++){const a=(y?y-1:0)*w,b=y*w,c=(y+1<h?y+1:y)*w;for(let x=0;x<w;x++)z[b+x]=(t[a+x]+2*t[b+x]+t[c+x])/4}} // the packing would show in the light
   g.G.h={w,h,z}})}
 return g.wait?null:g.bad?undefined:g.G}
const SOLLO=(s,n)=>{if(s==='Sol')return SOLW[n]&&SOLW[n].lo||0;const q=MFND(s,n);return q&&q.od?q.od===1?1.25:.7:0}; // the longitude shown first: Terra's Old World, the Great Red Spot, Pluto's heart, the long side of an asteroid
/* ===== end of Sol's worlds ===== */
/* ===== lumps =====
   Asteroids and the smallest moons have too little gravity to be round. Sol's have their measured proportions, the others get theirs from
   their name; P.od tells which kind of asteroid a captured moon looks like: 1 long, 2 a chunk with flat sides, 3 round and full of pits. The shape is kept as a table of heights and one of slopes; every point of the picture looks for the ground along its line of sight. */
const LUMPS=new Map();
function LUMP(P,sys){if(!P||P.stn||P.belt)return null;const R=P.tex?SOLW[P.tex]:null,ty=String(P.ty||'').toLowerCase();if(R?!R.sh:!(/asteroid|planetoid|fragment|shattered|misshapen/.test(ty)&&!/habitable/.test(ty)&&!(parseFloat(P.g)>.06)))return null;
 const key=P.tex?'Sol/'+P.tex:sys+'/'+P.n;let L=LUMPS.get(key);if(L)return L;
 let q=PSURF.hsh('lump '+key)||1;const rnd=()=>{q^=q<<13;q^=q>>>17;q^=q<<5;return(q>>>0)/4294967296},od=R?0:P.od,sh=R?R.sh:od===1?[.44+rnd()*.16,.38+rnd()*.14,.1+rnd()*.03]:od===2?[.72+rnd()*.17,.62+rnd()*.18,.09+rnd()*.03]:od===3?[.82+rnd()*.13,.7+rnd()*.17,.075]:[.62+rnd()*.3,.5+rnd()*.3,.08+rnd()*.05],O=PSURF.noise(q),N=128,m=N-1,t=new Float32Array(N*N),nx=new Float32Array(N*N),ny=new Float32Array(N*N),nz=new Float32Array(N*N),
  cr=(R&&R.b||[]).map(b=>[b[0],b[1],b[2],b[3]*.13]),k0=sh[2]>.1?26:12;for(let i=0;i<k0;i++){const r=.12+.24*rnd()*rnd();cr.push([Math.asin(rnd()*2-1),(rnd()-.5)*6.283,r,r*(sh[2]>.1?.24:.13)])}
  if(od===2)for(let i=0;i<6;i++){const r=.55+.4*rnd();cr.push([Math.asin(rnd()*2-1),(rnd()-.5)*6.283,r,r*(.12+.1*rnd())])}
  if(od===3)for(let i=0;i<64;i++){const r=.07+.13*rnd()*rnd();cr.push([Math.asin(rnd()*2-1),(rnd()-.5)*6.283,r,r*(.26+.12*rnd())])}
  const C=cr.map(c=>[Math.cos(c[0])*Math.cos(c[1]),Math.cos(c[0])*Math.sin(c[1]),Math.sin(c[0]),c[2],c[3],Math.max(.05,Math.cos(Math.min(1.52,1.5*c[2])))]);
 // direction -> height. x points to longitude 0, y to 90 east, z to the north pole
 const F=(x,y,z)=>{const f=1/Math.sqrt(x*x+y*y/(sh[0]*sh[0])+z*z/(sh[1]*sh[1]));let h=f*(1+sh[2]*((O.fbm(x*1.5+3,y*1.5+5,z*1.5+7,2)-.5)*2.2+(O.fbm(x*4+1,y*4+2,z*4+9,3)-.5)*.9));for(const c of C){const d=x*c[0]+y*c[1]+z*c[2];if(d<c[5])continue;const a=Math.acos(Math.min(1,d))/c[3];if(a<1.5)h+=f*(a<1?-c[4]*(1-a*a)+c[4]*.22*a*a*a*a:c[4]*.22*Math.exp(-(((a-1)/.2)**2)))}return h},
  D=(i,j)=>{let u=i/m*2-1,v=j/m*2-1,w=1-Math.abs(u)-Math.abs(v);if(w<0){const a=u;u=(1-Math.abs(v))*(u>=0?1:-1);v=(1-Math.abs(a))*(v>=0?1:-1)}const l=Math.hypot(u,v,w);return[u/l,v/l,w/l]};
 let top=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const d=D(i,j),h=t[j*N+i]=F(d[0],d[1],d[2]);if(h>top)top=h}for(let i=0;i<t.length;i++)t[i]/=top;
 L={t,nx,ny,nz,N,key,ymax:0,rm:new Float32Array(128)};for(let j=0;j<N;j++)for(let i=0;i<N;i++){const d=D(i,j),k=j*N+i,h=t[k],e=.035,a=Math.abs(d[2])<.9?[0,0,1]:[1,0,0];let p=[d[1]*a[2]-d[2]*a[1],d[2]*a[0]-d[0]*a[2],d[0]*a[1]-d[1]*a[0]],l=Math.hypot(p[0],p[1],p[2]);p=p.map(x=>x/l);const o=[d[1]*p[2]-d[2]*p[1],d[2]*p[0]-d[0]*p[2],d[0]*p[1]-d[1]*p[0]],
   g=w=>(LUMPR(L,d[0]+w[0]*e,d[1]+w[1]*e,d[2]+w[2]*e)-LUMPR(L,d[0]-w[0]*e,d[1]-w[1]*e,d[2]-w[2]*e))/(2*e*h),A=g(p),B=g(o),x=d[0]-p[0]*A-o[0]*B,y=d[1]-p[1]*A-o[1]*B,z=d[2]-p[2]*A-o[2]*B,n=Math.hypot(x,y,z);nx[k]=x/n;ny[k]=y/n;nz[k]=z/n;L.ymax=Math.max(L.ymax,Math.abs(h*d[2]))}
 // how far it reaches out at each height, whichever way it is turned: nothing has to be looked for beyond that
 {const q=new Float32Array(128);for(let j=0;j<N*3;j++)for(let i=0;i<N*3;i++){const d=D(i/3,j/3),h=LUMPR(L,d[0],d[1],d[2]),b=Math.max(0,Math.min(127,((h*d[2]+1)*64)|0));q[b]=Math.max(q[b],h*Math.hypot(d[0],d[1]))}for(let b=0;b<128;b++){const a=Math.max(q[b],q[b-1]||0,q[b+1]||0);L.rm[b]=a?a+.012:0}}
 LUMPS.set(key,L);while(LUMPS.size>40)LUMPS.delete(LUMPS.keys().next().value);return L}
// the height in a direction (any length)
function LUMPR(L,x,y,z){const s=1/(Math.abs(x)+Math.abs(y)+Math.abs(z));let u=x*s,v=y*s;if(z<0){const a=u;u=(1-Math.abs(v))*(u>=0?1:-1);v=(1-Math.abs(a))*(v>=0?1:-1)}const N=L.N,m=N-1,t=L.t,a=(u*.5+.5)*m,b=(v*.5+.5)*m,i=a>=m?m-1:a|0,j=b>=m?m-1:b|0,f=a-i,g=b-j,k=j*N+i;return(t[k]*(1-f)+t[k+1]*f)*(1-g)+(t[k+N]*(1-f)+t[k+N+1]*f)*g}
// where the line of sight at X, Y (-1 to 1, Y up) meets the ground when the body is turned by rot: its depth Z, or null. from: start here (a neighbour's depth)
let LUMPD=0;
function LUMPZ(L,X,Y,cr,sr,from,rm){if(rm===undefined)rm=L.rm[Math.max(0,Math.min(127,((Y+1)*64)|0))];const q=X*X+Y*Y,b=rm*rm-X*X;LUMPD=9;if(b<=0)return null;let Z=Math.min(from,Math.sqrt(b)),o=Z,od=1,first=1;
 for(let n=0;n<48;n++){const p=Math.sqrt(q+Z*Z),d=p-LUMPR(L,Z*cr+X*sr,X*cr-Z*sr,Y);if(d<=0){if(first&&from<9)return LUMPZ(L,X,Y,cr,sr,9,rm);let a=Z,ad=d;for(let k=0;k<4;k++){const c=a+(o-a)*(-ad)/(od-ad),e=Math.sqrt(q+c*c)-LUMPR(L,c*cr+X*sr,X*cr-c*sr,Y);if(e<=0){a=c;ad=e}else{o=c;od=e}}return a+(o-a)*(-ad)/(od-ad||1)}
  if(d<LUMPD)LUMPD=d;first=0;o=Z;od=d;Z-=Math.max(.004,d*.88);if(Z<-.8)return null}return null}
// what is under a point of the globe view: latitude, longitude, height. undefined: this world is round
function LUMPHIT(X,Y){const L=LUMP(curP(),V.sys);if(!L)return undefined;const c=Math.cos(V.rot),s=Math.sin(V.rot),Z=LUMPZ(L,X,Y,c,s,9);if(Z===null)return null;const r=Math.hypot(X,Y,Z);return{la:Math.asin(Y/r),lo:Math.atan2(X*c-Z*s,Z*c+X*s),r}}
const LUMPQ=(la,lo)=>{const L=LUMP(curP(),V.sys),c=Math.cos(la);return L?LUMPR(L,c*Math.cos(lo),c*Math.sin(lo),Math.sin(la)):1};
// paints a lump into a square of D x D points: T its surface, rot its turn; the light is that of the round worlds. fast: while it moves
function LUMPIMG(L,T,rot,D,o,fast){const h=D/2,cr=Math.cos(rot),sr=Math.sin(rot),N=L.N,m=N-1,d=T.d,w=T.w,H=T.h,NX=L.nx,NY=L.ny,NZ=L.nz,RM=L.rm;o.fill(0);
 for(let j=0;j<D;j++){const Y=(h-j-.5)/h,rm=RM[Math.min(127,((Y+1)*64)|0)];if(!rm)continue;let from=9;const i0=Math.max(0,Math.floor(h-rm*h)-1),i1=Math.min(D,Math.ceil(h+rm*h)+1);
  for(let i=i0;i<i1;i++){const X=(i+.5-h)/h,Z=LUMPZ(L,X,Y,cr,sr,from,rm);let z=Z,al=1;
   if(Z===null){from=9;al=1-LUMPD*h;if(!(al>0))continue;z=0}else from=fast?Z+.12:9;
   const p=1/Math.sqrt(X*X+Y*Y+z*z),bx=(z*cr+X*sr)*p,by=(X*cr-z*sr)*p,bz=Y*p,s=1/((bx<0?-bx:bx)+(by<0?-by:by)+(bz<0?-bz:bz));let u=bx*s,v=by*s;if(bz<0){const a=u;u=(1-(v<0?-v:v))*(u>=0?1:-1);v=(1-(a<0?-a:a))*(v>=0?1:-1)}
   const a=(u*.5+.5)*m,b=(v*.5+.5)*m,ii=a>=m?m-1:a|0,jj=b>=m?m-1:b|0,f=a-ii,g=b-jj,k=jj*N+ii,A=(1-f)*(1-g),B=f*(1-g),C=(1-f)*g,F=f*g,nx=NX[k]*A+NX[k+1]*B+NX[k+N]*C+NX[k+N+1]*F,ny=NY[k]*A+NY[k+1]*B+NY[k+N]*C+NY[k+N+1]*F,nz=NZ[k]*A+NZ[k+1]*B+NZ[k+N]*C+NZ[k+N+1]*F,
    l=1/Math.sqrt(nx*nx+ny*ny+nz*nz),vx=(ny*cr+nx*sr)*l*.5+.15,vz=(nx*cr-ny*sr)*l,vy=.15-nz*l*.5,e=(Math.sqrt(vx*vx+vy*vy)/.85-.3)/.7,lit=(vz>0?.6+.4*vz:.6)*(1-.78*(e<0?0:e>1?1:e)),
    tu=(Math.atan2(by,bx)*.15915494+1.5)*w,tv=(.5-Math.asin(bz>1?1:bz<-1?-1:bz)*.31830989)*H,x=(j*D+i)*4;
   if(fast){const P=((tv>=H?H-1:tv|0)*w+(tu|0)%w)*4;o[x]=d[P]*lit;o[x+1]=d[P+1]*lit;o[x+2]=d[P+2]*lit}
   else{const s=tu-.5,t=tv<.5?0:tv>H-.51?H-1.01:tv-.5,u0=Math.floor(s),v0=t|0,fu=s-u0,fv=t-v0,c0=u0%w,c1=(u0+1)%w,P=(v0*w+c0)*4,Q=(v0*w+c1)*4,R=P+w*4,S=Q+w*4,q0=(1-fu)*(1-fv)*lit,q1=fu*(1-fv)*lit,q2=(1-fu)*fv*lit,q3=fu*fv*lit;for(let n=0;n<3;n++)o[x+n]=d[P+n]*q0+d[Q+n]*q1+d[R+n]*q2+d[S+n]*q3}
   o[x+3]=255*al}}}
// the globe view of a lump: coarser while it turns or is dragged, sharp as soon as it rests
let LGC=null,LGR='',LGT=0,LGMS=0;
function LUMPGL(L,T,ctx,W,H,cx,cy,R){const now=performance.now(),st=V.rot.toFixed(4)+'|'+R.toFixed(1)+'|'+cy.toFixed(1);if(st!==LGR){LGR=st;LGT=now}const rest=now-LGT>170,full=Math.min(900,Math.max(64,Math.round(2*R))),D=rest||LGMS*(full/400)**2<9?full:Math.min(full,LGMS>14?230:LGMS>7?300:400),key='L|'+T.id+'|'+(T.v||0)+'|'+st+'|'+D+'|'+W+'x'+H;if(key===GBK)return;GBK=key;
 if(!LGC||LGC.D!==D){const c=document.createElement('canvas');c.width=c.height=D;const x=c.getContext('2d');LGC={D,c,x,img:x.createImageData(D,D)}}
 const t0=performance.now();LUMPIMG(L,T,V.rot,D,LGC.img.data,D<full);const ms=(performance.now()-t0)*(400/D)**2;LGMS=LGMS?LGMS*.7+ms*.3:ms;LGC.x.putImageData(LGC.img,0,0);ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const C=LUMPCHS(curP(),V.sys),Q=C?C.map(c=>{const a=c.lo+V.rot,k=Math.cos(c.la)*c.d;return{c,z:k*Math.cos(a),x:cx+R*k*Math.sin(a),y:cy-R*c.d*Math.sin(c.la),r:R*c.s}}).sort((a,b)=>a.z-b.z):[],put=q=>{const n=D<full?Math.max(20,Math.round(2*q.r*D/full)):Math.max(40,Math.min(260,Math.round(4*q.r))),k=document.createElement('canvas');k.width=k.height=n;const x=k.getContext('2d'),i=x.createImageData(n,n);LUMPIMG(q.c.L,T,V.rot+q.c.t,n,i.data,D<full);x.putImageData(i,0,0);ctx.drawImage(k,q.x-q.r,q.y-q.r,2*q.r,2*q.r)};
 Q.filter(q=>q.z<0).forEach(put);ctx.drawImage(LGC.c,cx-R,cy-R,2*R,2*R);Q.filter(q=>q.z>=0).forEach(put)}
// a shattered moon: its larger pieces keep their places around the main one and turn with it
const LUMPCH=new Map();
function LUMPCHS(P,sys){if(!P||P.ty!=='Shattered moon')return null;let C=LUMPCH.get(P.n);if(!C){const r=rng('chunks'+P.n),S=[LUMP(P,sys),LUMP({n:P.n+' piece',ty:'shattered',od:2},sys)];C=Array.from({length:11},(_,i)=>({L:S[i%2],lo:i*.571+r()*.35,la:(r()-.5)*.42,d:1.22+r()*.5,s:i%4?.07+r()*.05:.15+r()*.07,t:r()*6}));LUMPCH.set(P.n,C)}return C}
// and the small ones, which circle it: [behind it, in front of it]
const LUMPB=new Map();
function LUMPBITS(P,cx,cy,R){let B=LUMPB.get(P.n);if(!B){const r=rng('bits'+P.n);B=Array.from({length:46},()=>{const n=7+(r()*4|0),big=r()<.2;return{a:r()*6.283,v:.05+r()*.05,d:1.16+r()*r()*.75,h:(r()-.5)*.13,s:big?.035+r()*.04:.008+r()*.02,w:(r()-.5)*.9,p:Array.from({length:n},(_,i)=>{const t=i/n*6.283,k=.62+r()*.42;return Math.round(Math.cos(t)*k*100)/100+' '+Math.round(Math.sin(t)*k*72)/100}).join('L')}});LUMPB.set(P.n,B)}
 const O=['',''];B.forEach(b=>{const a=b.a+V.t*b.v*.35,q=Math.sin(a),x=cx+R*b.d*Math.cos(a),y=cy+R*b.d*(.2*q+b.h);O[q<0?0:1]+=`<path d="M${b.p}Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((b.a+V.t*b.w)*57.3%360).toFixed(1)}) scale(${(R*b.s).toFixed(2)})" fill="#a59f95"/><path d="M${b.p}Z" transform="translate(${(x+R*b.s*.14).toFixed(1)} ${(y+R*b.s*.16).toFixed(1)}) rotate(${((b.a+V.t*b.w)*57.3%360).toFixed(1)}) scale(${(R*b.s*.8).toFixed(2)})" fill="#625d56"/>`});return O}
// the lines of latitude and longitude follow the ground, and only the near side shows
function LUMPGRID(){const L=LUMP(curP(),V.sys),c=Math.cos(V.rot),s=Math.sin(V.rot),q=Math.PI/180;let o='';
 const line=f=>{let p='';const end=()=>{if(p.includes(' '))o+=`<polyline points="${p}" fill="none" stroke="#d9fff2" stroke-opacity=".16"/>`;p=''};for(let i=0;i<=36;i++){const[la,lo]=f(i),g=proj(la,lo),x=(g.x-400)/PZ()/190,y=(290-(PY()+(g.y-290)/PZ()))/190,Z=LUMPZ(L,x,y,c,s,9),r=LUMPQ(la,lo),z=r*Math.cos(la)*Math.cos(lo+V.rot);if(Z===null?z>.05:z>Z-.06)p+=(p?' ':'')+g.x.toFixed(1)+','+g.y.toFixed(1);else end()}end()};
 for(let lo=0;lo<360;lo+=30)line(i=>[(i*5-90)*q,lo*q]);[-60,-30,0,30,60].forEach(la=>line(i=>[la*q,i*10*q]));return o}
/* ===== end of lumps ===== */
/* ===== small globes =====
   In the system view, beside its planet and in the sky of a moon, every world is shown as its own surface, painted small.
   One after the other, in short steps; until its turn has come a world is a plain disc. */
const PICS=new Map();let PICQ=[],PICT=0;
// what the surface of a world is laid out by: a map of Sol's, the drawn map of Melville III, or nothing. null = not ready yet
function SURFG(P){if(P.tex)return SOLLAY(P.tex);if(!P.map)return undefined;glInit(P);if(!GL.ready)return null;if(!GL.g||GL.g.src!==GL.d)GL.g=PSURF.guide(GL);return GL.g}
function PIC(sys,P,r){const S=r>45?288:Math.max(48,Math.min(192,Math.round(r*6))),k=sys+'/'+P.n,u=PICS.get(k+'|L')||PICS.get(k+(S>200?'|L':''));if(u)return u;
 const id=k+(S>200?'|L':'');if(!PICQ.some(q=>q.id===id)){PICQ.push({id,sys,P,S});if(!PICT)PICT=setTimeout(PICSTEP,30)}return''}
function PICSTEP(){PICT=0;if(V.l!=='sys'&&V.l!=='pl')PICQ=[];else PICQ=PICQ.filter(q=>q.sys===V.sys);const q=PICQ[0];if(!q)return;let wait=0;
 if(!q.g){const G=SURFG(q.P);if(G===null)wait=20;else{q.o={};const W=q.S>130?384:256;q.g=PSURF.build(q.P,q.sys+'/'+q.P.n,W,W/2,q.o,G)}}
 if(q.g){const t0=performance.now();let d;while(!(d=q.g.next().done)&&performance.now()-t0<9);if(d){PICQ.shift();const u=PICBALL(q.S,q.o,SOLLO(q.sys,q.P.n),LUMP(q.P,q.sys));PICS.set(q.id,u);while(PICS.size>200)PICS.delete(PICS.keys().next().value);
   if(V.l==='sys'&&M)M.querySelectorAll('image[data-pic]').forEach(e=>{if(e.dataset.pic===q.P.n)e.setAttribute('href',u)})}}
 if(PICQ.length)PICT=setTimeout(PICSTEP,wait)}
function PICBALL(S,T,lo0,L){const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),im=x.createImageData(S,S),o=im.data,R=S/2,d=T.d,w=T.w,h=T.h;if(L){LUMPIMG(L,T,-(lo0||.8),S,o);x.putImageData(im,0,0);return c.toDataURL()}
 for(let j=0;j<S;j++){const dy=(R-j-.5)/R;for(let i=0;i<S;i++){const dx=(i+.5-R)/R,r2=dx*dx+dy*dy,e=(1-Math.sqrt(r2))*R+.5;if(e<=0)continue;const z=Math.sqrt(Math.max(0,1-r2)),k=(.56+.44*z)*(1-.34*Math.max(0,Math.min(1,(dx-dy)*.62))),u=((Math.atan2(dx,z)+lo0)/6.2831853+.5)*w-.5,v=Math.max(0,Math.min(h-1.001,(.5-Math.asin(Math.max(-1,Math.min(1,dy)))/Math.PI)*h-.5)),u0=Math.floor(u),v0=v|0,fu=u-u0,fv=v-v0,a=((u0%w)+w)%w,b=(a+1)%w,p=(v0*w+a)*4,q=(v0*w+b)*4,s=p+w*4,t=q+w*4,g=(j*S+i)*4;
  for(let n=0;n<3;n++)o[g+n]=((d[p+n]*(1-fu)+d[q+n]*fu)*(1-fv)+(d[s+n]*(1-fu)+d[t+n]*fu)*fv)*k;o[g+3]=255*Math.min(1,e)}}
 x.putImageData(im,0,0);return c.toDataURL()}
const MR=(P,i)=>{const q=MB(V.sys,P)[i],m=q&&(P.mo||[]).length<5&&LUMP(q,V.sys)?4:P.mr?2.4:3;if(P.mr&&P.mr[i])return Math.max(m,P.mr[i]*190);const g=q&&/^under/i.test(q.g||'')?.003:parseFloat(q&&q.g);return g>0?Math.max(m,Math.min(11,12*Math.sqrt(g))):Math.max(m,5-i)}; // elsewhere a moon's size follows its gravity
const MOON=(P,m,i,x,y)=>{const r=MR(P,i),q=MB(V.sys,P)[i],u=q?PIC(V.sys,q,r):'';return u?`<image class="sat" href="${u}" x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}"/>`:`<circle class="sat" cx="${x}" cy="${y}" r="${r}"/>`};
/* ===== end of small globes ===== */

/* Draws the globe sharp at the screen's real resolution, with smooth sampling. */
let GB=null,GBK='',GBT=0,GBF=0;
function globeSrc(P){
 if(P.map&&P.earth)return Object.assign({id:'earth'},earthData());
 if(P.map&&P.tex)return Object.assign({id:'tex'+P.tex},bodyData(P.tex));
 if(P.map){if(!GL.ready)return null;if(!GL.g||GL.g.src!==GL.d)GL.g=PSURF.guide(GL);return PSURF.get(P,V.sys+'/'+P.n,GL.g)} // drawn map: its layout, rendered as a surface
 const e=PSURF.get(P,V.sys+'/'+P.n);return e&&e.d?e:null}
PSURF.onready=key=>{if(V.l==='pl'&&curP()&&V.sys+'/'+curP().n===key){GBK='';drawGlobe()}};
function drawGlobe(){
 const cv=$('#at-gc');if(!cv)return;const P=curP();if(!P)return;const bw=cv.clientWidth,bh=cv.clientHeight;if(!bw||!bh)return;
 const dpr=Math.min(2.5,window.devicePixelRatio||1),W=Math.round(bw*dpr),H=Math.round(bh*dpr),ctx=cv.getContext('2d');
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;GBK=''}
 const T=globeSrc(P),sc=W/800,R=190*sc,cx=400*sc,cy=290*H/600;
 if(!T){if(GBK!=='none'){ctx.clearRect(0,0,W,H);GBK='none'}return}
 const moving=V.spin&&!RM,D=Math.max(64,Math.min(Math.round(2*R),moving?600:1200)),key=T.id+'|'+(T.v||0)+'|'+T.w+'|'+V.rot.toFixed(4)+'|'+D+'|'+W+'x'+H;if(key===GBK)return;if(moving&&GBT>12&&(++GBF&1))return;GBK=key;const t0=performance.now(); // slow device: spin at half the frame rate
 if(!GB||GB.D!==D){const c=document.createElement('canvas');c.width=c.height=D;const x=c.getContext('2d'),img=x.createImageData(D,D),r=D/2,pos=[],lam=[],vv=[],kk=[];
  for(let j=0;j<D;j++){const dy=(r-j-.5)/r;for(let i=0;i<D;i++){const dx=(i+.5-r)/r,r2=dx*dx+dy*dy;if(r2>=1)continue;const z=Math.sqrt(1-r2);pos.push((j*D+i)*4);lam.push(Math.atan2(dx,z));vv.push(.5-Math.asin(dy)/Math.PI);kk.push(.6+.4*z)}}
  GB={D,c,x,img,pos:Int32Array.from(pos),lam:Float32Array.from(lam),vv:Float32Array.from(vv),kk:Float32Array.from(kk)}}
 const{img,pos,lam,vv,kk}=GB,o=img.data,d=T.d,tw=T.w,th=T.h,rot=V.rot,TAU=6.283185307;
 for(let n=0;n<pos.length;n++){let u=((lam[n]-rot)/TAU+.5)*tw-.5;u-=Math.floor(u/tw)*tw;let v=vv[n]*th-.5;if(v<0)v=0;else if(v>th-1)v=th-1;
  const u0=u|0,v0=v|0,fu=u-u0,fv=v-v0,u1=u0+1===tw?0:u0+1,v1=v0+1<th?v0+1:v0,a=(v0*tw+u0)*4,b=(v0*tw+u1)*4,c=(v1*tw+u0)*4,e=(v1*tw+u1)*4,
   w0=(1-fu)*(1-fv),w1=fu*(1-fv),w2=(1-fu)*fv,w3=fu*fv,k=kk[n],t=pos[n];
  o[t]=(d[a]*w0+d[b]*w1+d[c]*w2+d[e]*w3)*k;o[t+1]=(d[a+1]*w0+d[b+1]*w1+d[c+1]*w2+d[e+1]*w3)*k;o[t+2]=(d[a+2]*w0+d[b+2]*w1+d[c+2]*w2+d[e+2]*w3)*k;o[t+3]=255}
 GB.x.putImageData(img,0,0);ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(GB.c,cx-R,cy-R,2*R,2*R);GBT=GBT*.8+(performance.now()-t0)*.2}
/* ===== end of planet surfaces ===== */

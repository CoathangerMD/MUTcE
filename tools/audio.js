// Mission audio: one recording for the briefing and one for the debrief. The GM loads a file, everyone can play it at any time.
// The mission keeps a short description of it (name, length, 240 peaks). The sound itself is held by the table's server, or, on
// the single-user page, in this browser's own database. "Archive records" puts the recordings in the archive file.
const AU_MAX=25*1048576,AU_N=240,AU64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const auNet=()=>typeof TOKEN!=='undefined',auEdit=()=>!(typeof isPlayer==='function'&&isPlayer());
const auCalm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
// what a mission says about its recording, or nothing if it is not in order
const auRef=(m,k)=>{const r=m&&m.audio&&typeof m.audio==='object'?m.audio[k]:null;return r&&typeof r==='object'&&typeof r.id==='string'&&/^[a-z0-9]{8,32}$/.test(r.id)?r:null};
const auTime=t=>{t=Math.max(0,Math.floor(Number(t)||0));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
const auMB=n=>(n/1048576).toFixed(n<1e7?1:0)+' MB';
// the kind of file, from its first bytes: phones often give no type
function auKind(u){const s=(i,t)=>[...t].every((c,j)=>u[i+j]===c.charCodeAt(0));
  return s(0,'ID3')||u[0]===255&&(u[1]&0xe6)===0xe2?'audio/mpeg':s(4,'ftyp')?'audio/mp4':s(0,'OggS')?'audio/ogg':s(0,'RIFF')&&s(8,'WAVE')?'audio/wav':s(0,'fLaC')?'audio/flac':u[0]===255&&(u[1]&0xf6)===0xf0?'audio/aac':u[0]===0x1a&&u[1]===0x45&&u[2]===0xdf&&u[3]===0xa3?'audio/webm':''}
// ---- where the sound is kept ----
let auDbP=null;const AUMEM=new Map(),AUURL=new Map(); // AUMEM: recordings this browser would not store, for as long as the page is open
const auDb=()=>auDbP||(auDbP=new Promise((ok,no)=>{const q=indexedDB.open('mutceAudio',1);q.onupgradeneeded=()=>q.result.createObjectStore('a');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);q.onblocked=()=>no(new Error('blocked'))}).catch(e=>{auDbP=null;throw e}));
const auTx=(mode,fn)=>auDb().then(db=>new Promise((ok,no)=>{const t=db.transaction('a',mode),q=fn(t.objectStore('a'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||new Error('storage'))}));
async function auPut(id,buf,type,pct){
  if(!auNet()){try{await auTx('readwrite',s=>s.put({b:buf,t:type},id));AUMEM.delete(id);if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});return true}catch(e){AUMEM.set(id,{b:buf,t:type});return false}}
  await new Promise((ok,no)=>{const x=new XMLHttpRequest();x.open('POST','/api/audio?id='+id);x.setRequestHeader('x-token',TOKEN||'');x.setRequestHeader('x-table',lsGet('mutceTable')||'');x.setRequestHeader('Content-Type','application/octet-stream');
    x.upload.onprogress=e=>{if(pct&&e.lengthComputable)pct(e.loaded/e.total)};x.onerror=()=>no(new Error('The link to the table dropped. Try again.'));
    x.onload=()=>{let d=null;try{d=JSON.parse(x.responseText)}catch(e){}x.status===200?ok():no(new Error(x.status===404?'The table server is an older version without mission audio. Update it first.':d&&d.error||'The table did not take the file (error '+x.status+').'))};x.send(buf)});return true}
async function auGet(id,pct){
  if(!auNet()){const r=AUMEM.get(id)||await auTx('readonly',s=>s.get(id)).catch(()=>null);if(!r)throw new Error('This recording is not in this browser. Load the file again, or restore an archive that holds it.');return{b:r.b,t:r.t}}
  const r=await fetch('/api/audio/'+id,{headers:{'x-token':TOKEN||'','x-table':lsGet('mutceTable')||''}});
  if(!r.ok)throw new Error(r.status===404?'The recording is no longer on the table server.':'The recording did not come through. Try again.');
  const all=Number(r.headers.get('content-length'))||0,t=r.headers.get('content-type')||'audio/mpeg';
  if(!r.body||!r.body.getReader||!all)return{b:await r.arrayBuffer(),t};
  const rd=r.body.getReader(),out=new Uint8Array(all);let n=0;for(;;){const{done,value}=await rd.read();if(done)break;if(n+value.length>all)return Promise.reject(new Error('The recording did not come through. Try again.'));out.set(value,n);n+=value.length;if(pct)pct(n/all)}
  if(n!==all)throw new Error('The recording did not come through. Try again.');return{b:out.buffer,t}}
// ---- reading the sound ----
// A small copy (8,000 readings a second) is enough for the picture and light enough for a phone.
async function auDecode(buf){const C=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!C)throw new Error('no audio');let err;
  for(const rate of[8000,22050,44100]){let c;try{c=new C(1,1,rate)}catch(e){err=e;continue}return await new Promise((ok,no)=>{const p=c.decodeAudioData(buf.slice(0),ok,no);if(p&&p.then)p.then(ok,no)})}throw err}
function auScan(ab){const n=ab.length,pcm=new Int8Array(n),ch=[];for(let c=0;c<Math.min(2,ab.numberOfChannels);c++)ch.push(ab.getChannelData(c));let top=0;
  for(let i=0;i<n;i++){let v=0;for(const d of ch)v+=d[i];v/=ch.length;const a=Math.abs(v);if(a>top)top=a;pcm[i]=Math.max(-127,Math.min(127,Math.round(v*127)))}
  const k=[],hi=new Float32Array(AU_N);let mx=0;for(let b=0;b<AU_N;b++){const s=Math.floor(n*b/AU_N),e=Math.max(s+1,Math.floor(n*(b+1)/AU_N));let sum=0,pk=0;for(let i=s;i<e&&i<n;i++){const a=Math.abs(pcm[i]);sum+=a*a;if(a>pk)pk=a}hi[b]=Math.sqrt(sum/(e-s))*.75+pk*.25;if(hi[b]>mx)mx=hi[b]}
  for(let b=0;b<AU_N;b++)k.push(AU64[Math.round(63*(mx?Math.pow(hi[b]/mx,.8):0))]);return{pcm,rate:ab.sampleRate,gain:top?1/top:1,w:k.join(''),d:ab.duration}}
const auLen=(buf,type)=>new Promise((ok,no)=>{const a=new Audio(),u=URL.createObjectURL(new Blob([buf],{type})),end=(f,v)=>{clearTimeout(t);a.removeAttribute('src');URL.revokeObjectURL(u);f(v)},t=setTimeout(()=>end(ok,0),8000);a.preload='metadata';a.onloadedmetadata=()=>end(ok,isFinite(a.duration)?a.duration:0);a.onerror=()=>end(no,new Error('This browser cannot play that file. MP3 works everywhere.'));a.src=u});
// ---- playing ----
// One player for the page, so a recording goes on while you look at another tab. The sound comes from a plain audio element,
// not through the browser's mixer, because a phone's silent switch mutes the mixer.
const AU={el:null,id:'',ref:null,label:'',mid:'',st:'idle',pct:0,err:'',scan:null,run:0,raf:0,ready:false,try:false};
function auEl(){if(AU.el)return AU.el;const a=AU.el=new Audio();a.preload='auto';const s=v=>()=>{if(AU.st!=='load'){AU.st=v;auKick()}};
  a.onplaying=s('play');a.onpause=()=>{if(AU.st==='play')s(a.ended?'end':'pause')()};a.onended=s('end');a.onerror=()=>{if(AU.try||AU.st==='load'||!a.getAttribute('src'))return;AU.st='err';AU.err='This browser cannot play the recording.';auKick()};return a}
// a click unlocks the player on phones; the sound itself may need seconds to arrive
function auUnlock(a){if(AU.ready)return;AU.ready=true;const n=400,b=new Uint8Array(44+n).fill(128),v=new DataView(b.buffer),t=(o,x)=>[...x].forEach((c,i)=>{b[o+i]=c.charCodeAt(0)});t(0,'RIFF');v.setUint32(4,36+n,true);t(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);t(36,'data');v.setUint32(40,n,true);
  let s='';b.forEach(x=>{s+=String.fromCharCode(x)});a.src='data:audio/wav;base64,'+btoa(s);const p=a.play();if(p&&p.catch)p.catch(()=>{})}
async function auPlay(ref,label,mid,at){const a=auEl();
  if(AU.id===ref.id&&AU.st!=='err'&&AU.st!=='load'){if(at!=null)auSeek(at);if(a.paused){try{await a.play()}catch(e){AU.st='pause';auKick()}}else if(at==null)a.pause();return}
  if(AU.id===ref.id&&AU.st==='load')return;
  const run=++AU.run;AU.try=false;a.pause();AU.st='load';Object.assign(AU,{id:ref.id,ref,label,mid,pct:0,err:'',scan:null});auUnlock(a);auKick();
  try{const g=await auGet(ref.id,p=>{if(run===AU.run){AU.pct=p}});if(run!==AU.run)return;
    AUURL.forEach(u=>URL.revokeObjectURL(u));AUURL.clear();const u=URL.createObjectURL(new Blob([g.b],{type:g.t}));AUURL.set(ref.id,u);
    if((Number(ref.d)||0)<1800)auDecode(g.b).then(x=>{if(run===AU.run)AU.scan=auScan(x)}).catch(()=>{});
    if(at)a.addEventListener('loadedmetadata',()=>{if(run===AU.run)auSeek(at)},{once:true});
    // some browsers refuse a kind of file from one address and take it from the other
    for(const src of[()=>u,async()=>'data:'+g.t+';base64,'+await auB64(g.b)]){const x=await src();if(run!==AU.run)return;AU.st='pause';AU.try=true;a.src=x;let no=null;try{await a.play()}catch(e){no=e}
      if(run!==AU.run)return;AU.try=false;if(!no||no.name==='AbortError'){AU.err='';break}if(no.name==='NotAllowedError'){AU.st='pause';break}AU.st='err';AU.err='This browser cannot play the recording.'}auKick()
  }catch(e){if(run!==AU.run)return;AU.st='err';AU.err=e.message;auKick()}}
const auDur=r=>AU.id===r.id&&AU.el&&isFinite(AU.el.duration)&&AU.el.duration>.1&&AU.st!=='load'?AU.el.duration:Number(r.d)||0;
const auPos=r=>AU.id===r.id&&AU.el&&AU.st!=='load'&&AU.st!=='err'?AU.st==='end'?0:AU.el.currentTime:0;
function auSeek(f){const a=AU.el,d=a&&a.duration;if(!a||!isFinite(d))return;a.currentTime=Math.max(0,Math.min(d-.05,f*d));if(AU.st==='end')AU.st='pause';auKick()}
function auStop(){AU.run++;AU.try=false;if(AU.el){AU.st='idle';AU.el.pause();AU.el.removeAttribute('src')}AU.id='';AU.ref=null;AU.scan=null;AU.st='idle';auKick()}
// ---- drawing ----
function auCtx(c){const w=c.clientWidth,h=c.clientHeight,q=Math.min(2,window.devicePixelRatio||1);if(!w||!h)return null;if(c.width!==Math.round(w*q)||c.height!==Math.round(h*q)){c.width=Math.round(w*q);c.height=Math.round(h*q)}const x=c.getContext('2d');x.setTransform(q,0,0,q,0,0);return{x,w,h}}
function auBars(c,ref){const g=auCtx(c);if(!g)return;const{x,w,h}=g,n=Math.max(12,Math.floor(w/4)),me=AU.id===ref.id,d=auDur(ref),pos=d?auPos(ref)/d:0,ld=me&&AU.st==='load',W=typeof ref.w==='string'?ref.w:'';x.clearRect(0,0,w,h);
  for(let i=0;i<n;i++){let v=.04;if(W.length){const s=Math.floor(i*W.length/n),e=Math.max(s+1,Math.floor((i+1)*W.length/n));for(let j=s;j<e&&j<W.length;j++)v=Math.max(v,Math.max(0,AU64.indexOf(W[j]))/63)}
    const f=(i+.5)/n,b=Math.max(2,v*(h-6)),on=ld?f<AU.pct:f<pos;x.fillStyle=ld?(on?'#d4a62a':'#1d4a40'):on?'#8ff5dc':'#2f8d7a';if(on&&!ld){x.shadowColor='#35c9b0';x.shadowBlur=6}else x.shadowBlur=0;x.fillRect(i*w/n+.5,(h-b)/2,Math.max(1.5,w/n-1.6),b)}
  x.shadowBlur=0;if(me&&!ld&&pos>0){x.fillStyle='#ffd24a';x.fillRect(Math.min(w-2,pos*w-1),0,2,h)}}
function auScope(c,ref){const g=auCtx(c);if(!g)return;const{x,w,h}=g,me=AU.id===ref.id,play=me&&AU.st==='play',mid=h/2;
  x.fillStyle=play&&!auCalm?'rgba(3,16,13,.42)':'#03100d';x.fillRect(0,0,w,h);x.strokeStyle='rgba(53,201,176,.13)';x.lineWidth=1;x.beginPath();for(let i=0;i<=10;i++){const u=Math.round(i*w/10)+.5;x.moveTo(u,0);x.lineTo(u,h)}for(let i=1;i<4;i++){const v=Math.round(i*h/4)+.5;x.moveTo(0,v);x.lineTo(w,v)}x.stroke();
  const P=[],n=Math.min(360,Math.max(90,Math.round(w/2))),s=AU.scan,t=play?AU.el.currentTime:0;let amp=0;
  if(play&&s){const len=Math.round(s.rate*.045),o=Math.floor(t*s.rate);let k=o;for(let i=0;i<len/2;i++)if((s.pcm[o+i]||0)<=0&&(s.pcm[o+i+1]||0)>0){k=o+i;break} // starts on a rise, so the trace holds still
    for(let i=0;i<=n;i++)P.push((s.pcm[k+Math.round(i*len/n)]||0)/127*s.gain)}
  else if(play){const W=typeof ref.w==='string'?ref.w:'',d=auDur(ref);amp=W&&d?Math.max(0,AU64.indexOf(W[Math.min(W.length-1,Math.floor(t/d*W.length))]))/63:.3;for(let i=0;i<=n;i++){const u=i/n;P.push(amp*Math.sin(Math.PI*u)*(.6*Math.sin(u*31+t*23)+.4*Math.sin(u*67-t*41)))}}
  else for(let i=0;i<=n;i++)P.push(auCalm||!(me&&AU.st==='load')?0:(Math.random()-.5)*.35);
  const draw=(c2,lw)=>{x.strokeStyle=c2;x.lineWidth=lw;x.beginPath();P.forEach((v,i)=>{const X=i*w/n,Y=mid-v*(mid-5);i?x.lineTo(X,Y):x.moveTo(X,Y)});x.stroke()};const err=me&&AU.st==='err';draw(err?'rgba(224,96,90,.3)':'rgba(53,201,176,.28)',5);draw(err?'#e0605a':play?'#9ffbe4':'#3aa892',1.6)}
const AUSAY={idle:'STANDBY',load:'RECEIVING',play:'PLAYING',pause:'PAUSED',end:'END OF TRANSMISSION',err:'SIGNAL LOST'};
function auPaint(){const T=document.querySelectorAll('.aud[data-aid]');let seen=false;
  T.forEach(e=>{const ref=e._ref;if(!ref)return;const me=AU.id===ref.id,st=me?AU.st:'idle',r=e.getBoundingClientRect();if(me&&r.bottom>60&&r.top<innerHeight-70)seen=true;
    const say=AUSAY[st]+(st==='load'&&auNet()&&AU.pct?' '+Math.round(AU.pct*100)+'%':''),d=auDur(ref),p=auPos(ref),q=(s,v)=>{const n=e.querySelector(s);if(n&&n.textContent!==v)n.textContent=v;return n};
    q('.auds',say);q('.audt',auTime(p)+' / '+auTime(d));const b=e.querySelector('.audp'),go=st==='play';if(b){const l=(go?'Pause ':'Play ')+e.dataset.what;if(b.getAttribute('aria-label')!==l){b.setAttribute('aria-label',l);b.title=l;b.textContent=go?'❚❚':'▶'}b.classList.toggle('on',go)}
    const er=e.querySelector('.aude');if(er){er.hidden=st!=='err';if(st==='err')q('.aude',AU.err)}
    const w=e.querySelector('.audw');if(w){auBars(w,ref);w.setAttribute('aria-valuenow',Math.round(p));w.setAttribute('aria-valuemax',Math.round(d));w.setAttribute('aria-valuetext',auTime(p)+' of '+auTime(d))}const sc=e.querySelector('.audsc');if(sc)auScope(sc,ref)});
  auMini(!seen&&AU.ref&&['play','pause','load'].includes(AU.st))}
// a small strip while the mission is off screen, so the recording can always be stopped
function auMini(show){let m=document.getElementById('audmini');if(!show){if(m)m.remove();return}
  if(!m){m=h('div',{id:'audmini',role:'group','aria-label':'Recording'},h('button',{type:'button',class:'audp',on:{click:()=>AU.ref&&auPlay(AU.ref,AU.label,AU.mid)}}),h('button',{type:'button',class:'audgo',title:'Go to the mission',on:{click:()=>{if((S.missions||[]).some(x=>x.id===AU.mid)){S.msel=AU.mid;S.tab='missions';save();render();const e=document.querySelector('.aud[data-aid="'+AU.id+'"]');if(e)e.scrollIntoView({block:'center'})}}}},h('span',{}),h('canvas',{'aria-hidden':'true'})),h('button',{type:'button',class:'audx','aria-label':'Stop the recording',title:'Stop',textContent:'✕',on:{click:auStop}}));document.body.append(m)}
  const f=document.getElementById('feedbar'),b=(f&&!f.hidden?f.offsetHeight:0)+'px';if(m.style.bottom!==b)m.style.bottom=b;const p=m.querySelector('.audp'),go=AU.st==='play',l=go?'Pause':'Play';if(p.getAttribute('aria-label')!==l){p.setAttribute('aria-label',l);p.textContent=go?'❚❚':'▶'}const s=m.querySelector('span'),t=AU.label;if(s.textContent!==t)s.textContent=t;auBars(m.querySelector('canvas'),AU.ref)}
function auKick(){if(AU.raf)return;AU.raf=requestAnimationFrame(function f(){AU.raf=0;auPaint();if(AU.st==='play'||AU.st==='load')AU.raf=requestAnimationFrame(f)})}
addEventListener('resize',auKick);addEventListener('scroll',()=>{if(AU.ref)auKick()},{passive:true});
// ---- loading a file ----
let AUBUSY=null; // {mid,k,say,pct}
async function auLoad(m,k,file){if(!file||AUBUSY)return;const say=t=>{AUBUSY=Object.assign(AUBUSY||{mid:m.id,k},{say:t});const e=document.querySelector('.aud[data-slot="'+m.id+k+'"] .audm');if(e)e.textContent=t};
  const what=k==='b'?'briefing':'debrief';AUBUSY={mid:m.id,k,say:''};let bad='',warn='';
  try{say('READING FILE…');if(file.size>AU_MAX)throw new Error('That file is '+auMB(file.size)+'. The limit is '+auMB(AU_MAX)+'. Save it as MP3 to make it smaller.');if(!file.size)throw new Error('That file is empty.');
    const buf=await file.arrayBuffer(),type=auKind(new Uint8Array(buf,0,Math.min(16,buf.byteLength)));if(!type)throw new Error('That is not a sound file this page knows. Use MP3, M4A, WAV or OGG.');
    let d=await auLen(buf,type),w='';say('SCANNING SIGNAL…');if(d<1800)try{const s=auScan(await auDecode(buf));w=s.w;d=s.d||d}catch(e){}
    const id=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join('');
    say(auNet()?'TRANSMITTING…':'FILING…');const kept=await auPut(id,buf,type,p=>say('TRANSMITTING '+Math.round(p*100)+'%'));
    if(!kept)warn='This browser would not store the recording. It plays until you close the page. Use “Archive records” now to keep it.';
    const now=(S.missions||[]).find(x=>x.id===m.id);if(!now)throw new Error('The mission was removed meanwhile.');
    const old=auRef(now,k);if(old&&AU.id===old.id)auStop();
    now.audio=Object.assign({},now.audio&&typeof now.audio==='object'?now.audio:{},{[k]:{id,n:String(file.name||what).slice(0,120),d:Math.round(d*10)/10,s:buf.byteLength,t:type,w}});save();
  }catch(e){bad=e&&e.message||'The file could not be read.'}
  AUBUSY=null;auNote={mid:m.id,k,t:bad||warn,bad:!!bad};auRedraw(m.id,k)}
let auNote=null;
function auRemove(m,k){const r=auRef(m,k);if(r&&AU.id===r.id)auStop();const a=Object.assign({},m.audio);delete a[k];if(Object.keys(a).length)m.audio=a;else delete m.audio;save();auRedraw(m.id,k)}
function auRedraw(mid,k){const e=document.querySelector('.aud[data-slot="'+mid+k+'"]'),m=(S.missions||[]).find(x=>x.id===mid);if(e&&m)e.replaceWith(audioSlot(m,k));auKick()}
// the slot on a mission sheet
function audioSlot(m,k){const ref=auRef(m,k),what=k==='b'?'briefing audio':'debrief audio',T=k==='b'?'AUDIO LOG · BRIEFING':'AUDIO LOG · DEBRIEF',edit=auEdit();if(!ref&&!edit)return'';
  const busy=AUBUSY&&AUBUSY.mid===m.id&&AUBUSY.k===k,note=auNote&&auNote.mid===m.id&&auNote.k===k?auNote:null;
  const inp=edit?h('input',{type:'file',accept:'audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac',hidden:true,on:{change:e=>{const f=e.target.files[0];e.target.value='';start(f)}}}):'';
  const start=f=>{if(!f)return;auNote=null;auLoad(m,k,f);auRedraw(m.id,k)},pick=()=>inp.click();
  const e=h('div',{class:'aud'+(ref?'':' none'),'data-slot':m.id+k,role:'group','aria-label':ref?what[0].toUpperCase()+what.slice(1):'No '+what+' yet'});
  if(edit){e.addEventListener('dragover',v=>{if([...(v.dataTransfer&&v.dataTransfer.types||[])].includes('Files')){v.preventDefault();e.classList.add('drop')}});e.addEventListener('dragleave',()=>e.classList.remove('drop'));e.addEventListener('drop',v=>{const f=v.dataTransfer&&v.dataTransfer.files[0];if(!f)return;v.preventDefault();e.classList.remove('drop');start(f)})}
  e.append(h('div',{class:'audh'},h('span',{textContent:T}),h('span',{class:'auds',textContent:ref?'STANDBY':busy?'':'NO RECORDING'})));
  if(busy)e.append(h('p',{class:'audm',role:'status',textContent:AUBUSY.say||'READING FILE…'}));
  if(ref){e.dataset.aid=ref.id;e.dataset.what=what;e._ref=ref;const lab=(k==='b'?'Briefing':'Debrief')+' · '+(m.title||'Untitled');
    const bars=h('canvas',{class:'audw',tabIndex:0,role:'slider','aria-label':'Place in the '+what,'aria-valuemin':'0'});let drag=false;
    const at=v=>{const r=bars.getBoundingClientRect();return Math.max(0,Math.min(1,(v.clientX-r.left)/r.width))},mine=()=>AU.id===ref.id&&['play','pause','end'].includes(AU.st);
    bars.addEventListener('pointerdown',v=>{drag=true;try{bars.setPointerCapture(v.pointerId)}catch(x){}if(mine())auSeek(at(v));else auPlay(ref,lab,m.id,at(v))});bars.addEventListener('pointermove',v=>{if(drag&&mine())auSeek(at(v))});['pointerup','pointercancel'].forEach(n=>bars.addEventListener(n,()=>{drag=false}));
    bars.addEventListener('keydown',v=>{const d=auDur(ref)||1,s={ArrowRight:5,ArrowLeft:-5,PageUp:30,PageDown:-30}[v.key];if(v.key===' '||v.key==='Enter'){v.preventDefault();auPlay(ref,lab,m.id);return}if(!mine()||!s&&v.key!=='Home'&&v.key!=='End')return;v.preventDefault();auSeek(v.key==='Home'?0:v.key==='End'?.999:(auPos(ref)+s)/d)});
    const rm=h('button',{type:'button',textContent:'Remove',on:{click:()=>{if(rm._sure){auRemove(m,k);return}rm._sure=true;rm.textContent='Remove it?';rm.classList.add('danger');setTimeout(()=>{rm._sure=false;rm.textContent='Remove';rm.classList.remove('danger')},4000)}}});
    e.append(h('canvas',{class:'audsc','aria-hidden':'true'}),h('div',{class:'audr'},h('button',{type:'button',class:'audp','aria-label':'Play '+what,title:'Play '+what,textContent:'▶',on:{click:()=>auPlay(ref,lab,m.id)}}),bars),
      h('p',{class:'aude',role:'alert',hidden:true}),h('div',{class:'audf'},h('span',{class:'audt',textContent:'0:00 / '+auTime(ref.d)}),h('span',{class:'audn',textContent:typeof ref.n==='string'?ref.n:''}),edit&&!busy?h('span',{class:'audb'},h('button',{type:'button',textContent:'Replace',on:{click:pick}}),rm):''));requestAnimationFrame(auPaint)}
  else if(!busy)e.append(h('div',{class:'audf'},h('button',{type:'button',textContent:'+ Load '+what,on:{click:pick}}),h('span',{class:'hint',textContent:'MP3 works on every device. Up to '+auMB(AU_MAX)+'.'})));
  if(note&&note.t)e.append(h('p',{class:'aude'+(note.bad?'':' warn'),role:'alert',textContent:note.t}));if(edit)e.append(inp);return e}
// ---- archive and restore ----
const auIds=ms=>{const o=new Set();(ms||[]).forEach(m=>['b','d'].forEach(k=>{const r=auRef(m,k);if(r)o.add(r.id)}));return[...o]};
const auB64=b=>new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(String(f.result).split(',')[1]||'');f.onerror=()=>no(f.error);f.readAsDataURL(new Blob([b]))});
// the campaign as archive text, recordings included as far as they fit
async function auArchive(st){const o={},ids=auIds(st.missions);let sum=0,left=0;
  for(const[i,id]of ids.entries()){try{msg('Archiving recording '+(i+1)+' of '+ids.length+'…');const g=await auGet(id);if(sum+g.b.byteLength>150*1048576){left++;continue}sum+=g.b.byteLength;o[id]={t:g.t,b:await auB64(g.b)}}catch(e){left++}}
  AU.left=left;return JSON.stringify(ids.length?Object.assign({},st,{audioFiles:o}):st,null,1)}
const auLeft=()=>AU.left?' '+AU.left+' recording'+(AU.left===1?' is':'s are')+' not in the file.':'';
async function auRestore(files,ms){if(!files||typeof files!=='object')return;const ids=auIds(ms).filter(id=>files[id]&&typeof files[id].b==='string');let bad=0;if(!auEdit())return;
  for(const[i,id]of ids.entries()){msg('Restoring recording '+(i+1)+' of '+ids.length+'…');try{const s=atob(files[id].b),u=new Uint8Array(s.length);for(let j=0;j<s.length;j++)u[j]=s.charCodeAt(j);const t=auKind(u);if(!t||u.length>AU_MAX)throw 0;if(!await auPut(id,u.buffer,t))bad++}catch(e){bad++}}
  if(ids.length)msg(bad?bad+' of '+ids.length+' recordings could not be restored':'Records and '+ids.length+' recording'+(ids.length===1?'':'s')+' restored')}
// the single-user page clears recordings no mission has used for two weeks, and all of them with a purge
const auWipe=()=>{auStop();AUMEM.clear();if(!auNet())auTx('readwrite',s=>s.clear()).catch(()=>{})};
async function auSweep(){if(auNet()||!('indexedDB'in window))return;try{const live=new Set(auIds(S.missions)),keys=await auTx('readonly',s=>s.getAllKeys())||[];let g={};try{g=JSON.parse(localStorage.getItem('mercAudioOld')||'{}')||{}}catch(e){}const n={},now=Date.now();
  for(const k of keys)if(!live.has(k)){const t=Number(g[k])||now;if(now-t>12096e5)await auTx('readwrite',s=>s.delete(k));else n[k]=t}if(Object.keys(n).length||Object.keys(g).length)localStorage.setItem('mercAudioOld',JSON.stringify(n))}catch(e){}}
setTimeout(auSweep,15000);

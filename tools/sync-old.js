// The table pages' sync code as it was before apply-sync.js. Used to take that change out again.
//@ api
const r=await fetch(p,o);let d=null;try{d=await r.json()}catch(e){}
  if(!r.ok)
//@ fill
function fill(local,remote){Object.keys(local).forEach(k=>{if(!(k in remote))delete local[k]});Object.assign(local,remote)}
//@ kills
S.kills.splice(0,S.kills.length,...(st.kills||[]));
  if(!S.company
//@ adopt
ME=d.you;REV=d.rev;reconcile(d.state);
//@ flush
let flushT=null,flushing=false,again=false;

//@ flush2
async function flush(){
  if(!BASE||!TOKEN)return;if(flushing){again=true;return}
  const all=diff();if(!all.length)return;
  const ops=isPlayer()?all.filter(o=>o.t==='pset'&&o.id===ME.pilotId&&PFIELDS.includes(o.f)):all;
  if(!ops.length){all.forEach(baseApply);return}
  flushing=true;
  try{const r=await api('/api/patch',{json:{cid:CID,ops}});all.forEach(baseApply);if(PEND)unpend();setLink('live');if(r.resync)await fullSync()}
  catch(e){if(e.status===401)signedOut('You were signed out.');else{setLink('lost');stash();clearTimeout(flushT);flushT=setTimeout(flush,3000)}}
  finally{flushing=false;if(again){again=false;sched()}}}

//@ replay
function replay(ops){ops.forEach(op=>{
  if(op.t==='pset'){const p=S.pilots.find(x=>x.id===op.id);if(p){if('v' in op)p[op.f]=op.v;else delete p[op.f]}}

//@ replay2
  else if(op.t==='mset'){const m=S.missions.find(x=>x.id===op.id);if(m){if('v' in op)m[op.f]=op.v;else delete m[op.f]}}
  else if(op.t==='madd'){if(!S.missions.some(x=>x.id===op.m.id))S.missions.push(op.m)}
  else if(op.t==='mdel')S.missions=
//@ replay3
  else if(op.t==='kills')S.kills.splice(0,S.kills.length,...op.v);
  else if(op.t==='cset'){if(!S.company)S.company={};if('v' in op)S.company[op.f]=op.v;else delete S.company[op.f]}})}

//@ sync
async function fullSync(){
  const d=await api('/api/state');
  const pend=BASE?diff():[];adopt(d); // no await between these two, so nothing typed in between can be missed
  if(pend.length){replay(pend);normalize();sched();remoteRender(true)}}
function onPatch(d){
  if(d.rev<=REV)return;if(d.rev!==REV+1){fullSync().catch(()=>{});return}
  REV=d.rev;if(d.by===CID)return;
  d.ops.forEach(op=>{
    if(op.t==='pset'){const p=S.pilots.find(x=>x.id===op.id);if(p){if('v' in op)p[op.f]=op.v;else delete p[op.f]}}
    else if(op.t==='padd'){if(!S.pilots.some(x=>x.id===op.p.id))S.pilots.push(op.p)}
    else if(op.t==='pdel'){S.pilots=S.pilots.filter(x=>x.id!==op.id);if(S.sel===op.id)S.sel=null;if(S.payee===op.id)S.payee=null}
    else if(op.t==='mset'){const m=S.missions.find(x=>x.id===op.id);if(m){if('v' in op)m[op.f]=op.v;else delete m[op.f]}}
    else if(op.t==='madd'){if(!S.missions.some(x=>x.id===op.m.id))S.missions.push(op.m)}
    else if(op.t==='mdel'){S.missions=S.missions.filter(x=>x.id!==op.id);if(S.msel===op.id)S.msel=null}
    else if(op.t==='kills')S.kills.splice(0,S.kills.length,...op.v);
    else if(op.t==='cset'){if(!S.company)S.company={};if('v' in op)S.company[op.f]=op.v;else delete S.company[op.f]}});
  normalize();
  // Record only what this patch touched, so edits typed locally but not yet sent are not mistaken for saved.
  d.ops.forEach(op=>{
    if(op.t==='pset'){const p=S.pilots.find(x=>x.id===op.id);if(p&&BASE.p[op.id]){if(p[op.f]===undefined)delete BASE.p[op.id][op.f];else BASE.p[op.id][op.f]=js(p[op.f])}}
    else if(op.t==='padd'){const p=S.pilots.find(x=>x.id===op.p.id);if(p)BASE.p[p.id]=pmap(p)}
    else if(op.t==='pdel')delete BASE.p[op.id];
    else if(op.t==='mset'){const m=S.missions.find(x=>x.id===op.id);if(m&&BASE.m[op.id]){if(m[op.f]===undefined)delete BASE.m[op.id][op.f];else BASE.m[op.id][op.f]=js(m[op.f])}}
    else if(op.t==='madd'){const m=S.missions.find(x=>x.id===op.m.id);if(m)BASE.m[m.id]=pmap(m)}
    else if(op.t==='mdel')delete BASE.m[op.id];
    else if(op.t==='kills')BASE.k=js(S.kills);
    else if(op.t==='cset'){if(S.company[op.f]===undefined)delete BASE.c[op.f];else BASE.c[op.f]=js(S.company[op.f])}});
  remoteRender(d.ops.some(op=>op.t==='cset'&&op.f==='rules'))}
//@ redraw
let lastKey=0;document.addEventListener('input',()=>{lastKey=Date.now()},true);
const typingNow=()=>{const a=document.activeElement;return !!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&$('#app').contains(a)&&Date.now()-lastKey<3000};
function remoteRender(force){
  tablebar();
  if(typingNow()){pendingR=true;clearTimeout(remoteRender.t);remoteRender.t=setTimeout(()=>{if(pendingR){pendingR=false;remoteRender()}},1200);return}
  if(S.tab==='tools'&&!force)return;
  const y=window.scrollY;render();window.scrollTo(0,y)}
document.addEventListener('focusout',()=>{if(!pendingR)return;setTimeout(()=>{if(pendingR&&!typingNow()){pendingR=false;remoteRender()}},150)});


//@ link
es.addEventListener('patch',e=>onPatch(JSON.parse(e.data)));
//@ roll
es.addEventListener('roll',e=>{const r=JSON.parse(e.data);

//@ chsend
CHATDRAFT='';CHATERR='';
  try{await api('/api/chat',{json:{ch:CHATCH,text:t}})}catch(e){CHATDRAFT=t;CHATERR=e.message||'Message not sent'}

//@ feed1
  fb.hidden=false;fb.textContent='';

//@ feed2
fb.append(h('div',{class:'ftabs'},tb('Table rolls ('
//@ feed3
if(chs.length>1)fb.append(h('div',{class:'ftabs chips'}
//@ feed4
      fb.append(ul);
      const who=(chs.find(c=>c.id===CHATCH)||{}).label||'';
      fb.append(h('div',{id:'chatrow'},
//@ feed5
if(hadFocus){const i=$('#chatin');if(i){i.focus();
//@ head
</title>
//@ foot
</body>
</html>
//@ end

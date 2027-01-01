// Adds generated planet surfaces and one-tap orbit view to a MUTcE page (offline, LAN, public or private build).
// Usage: node apply-planets.js path/to/index.html   (keeps a backup next to it: index.html.before-planets)
const fs=require('fs'),path=require('path'),dir=__dirname;
const core=fs.readFileSync(path.join(dir,'planets-core.js'),'utf8'),rend=fs.readFileSync(path.join(dir,'planets-render.js'),'utf8');
function patch(s){
 if(s.includes('const PSURF=(()=>{')){ // already has planet surfaces: swap in the current version
  const a=s.indexOf('/* ===== PLANET SURFACES ====='),m='/* ===== end of planet surfaces ===== */',old='ctx.drawImage(GB.c,cx-R,cy-R,2*R,2*R);GBT=GBT*.8+(performance.now()-t0)*.2}';
  let b=s.indexOf(m,a);b=b>=0?b+m.length+1:s.indexOf(old,a)>=0?s.indexOf(old,a)+old.length+1:-1;
  if(a<0||b<0)throw new Error('Could not find the planet surface code in this page.');
  return s.slice(0,a)+core+'\n'+rend+s.slice(b)}
 const a=s.indexOf('function drawGlobe(){');if(a<0)throw new Error('Could not find the atlas globe code in this page.');
 const b=s.indexOf('\n',s.indexOf('ctx.putImageData(id,400-R,290-R)}',a))+1;s=s.slice(0,a)+core+'\n'+rend+s.slice(b);
 const one=(o,n)=>{if(s.split(o).length!==2)throw new Error('Could not find: '+o.slice(0,70));s=s.replace(o,()=>n)};
 one("$('#at-gc').style.display=P.map?'block':'none';if(P.map)glInit(P);","$('#at-gc').style.display='block';if(P.map)glInit(P);");
 one("if(P.map)drawGlobe();","drawGlobe();");
 one('<circle cx="${cx}" cy="${cy}" r="${R}" fill="${P.map?\'none\':P.L}"/>','');
 one("if(P.gas&&!P.map)V.bd.forEach((b,i)=>o+=`<rect x=\"${cx-R}\" y=\"${cy-R+i*R*.2}\" width=\"${2*R}\" height=\"${R*.2}\" fill=\"${b.d?'#000':'#fff'}\" opacity=\"${b.o}\"/>`);","");
 const i=s.indexOf("V.pt.forEach(p=>{const q=proj(p.la,p.lo);if(q.z>-.25)o+=`<ellipse");if(i<0)throw new Error('Could not find the old planet blobs.');s=s.slice(0,i)+s.slice(s.indexOf('});',i)+3);
 one("function draw(){if(V.l!=='pl')$('#at-gc').style.display='none';","function draw(){if(V.l!=='pl'){$('#at-gc').style.display='none';PSURF.stop()}");
 one("SCHEMATIC SURFACE · LANDMASS POSITIONS NOT SURVEYED","ROM SURFACE SURVEY");
 one("if(lt.n===n&&now-lt.t<400){enterP(n);return}lt={n,t:now};V.sel=n;M.innerHTML=sysSvg();sysTick();side()}","V.sel=n;enterP(n)}");
 return s}
module.exports={patch};
if(require.main===module){
const files=process.argv.slice(2);if(!files.length){console.log('Usage: node apply-planets.js index.html [more.html ...]');process.exit(1)}
for(const f of files){try{const s=fs.readFileSync(f,'utf8'),t=patch(s);if(t===s){console.log(f+' is already up to date.');continue}fs.writeFileSync(f+'.before-planets',s);fs.writeFileSync(f,t);console.log('Updated '+f+' (backup: '+f+'.before-planets)')}catch(e){console.log(f+': '+e.message+' Nothing was changed.')}}
}

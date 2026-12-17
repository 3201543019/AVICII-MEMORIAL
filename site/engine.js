import * as T from './vendor/three.module.min.js';
import {buildMuseum,buildVault,mesh} from './architecture.js';
import {materials,makeFloor} from './materials.js';
import {DOOR,FRONT,END,CASE,clamp} from './layout.js';

import {listeningEffects} from './listening-effects.js';
import {concertLights} from './concert-lights.js';
import {insideHall} from './show-cues.js';
const STILL=matchMedia('(prefers-reduced-motion: reduce)');
const dist=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
const tiers={low:{scale:.82,pixels:770000,mirror:0},medium:{scale:1.12,pixels:1650000,mirror:.34},high:{scale:1.55,pixels:3300000,mirror:.58}};
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
export function createEngine(canvas,albums,onLoss,onRestore){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:!touch,alpha:false,stencil:false});
 renderer.info.autoReset=false;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.035,76);
 scene.background=new T.Color(0x111318);scene.fog=new T.FogExp2(0x17181c,.025);
 const m=materials(),rooms=buildMuseum(scene,m,albums);
 const {works,buttons,leaves,actions}=rooms;
 const floor=makeFloor(m.marble);scene.add(floor);
 const effects=listeningEffects(scene,rooms.salon,m,floor);
 const concert=concertLights(rooms.salon,m);
 const sky=new T.HemisphereLight(0xffedd8,0x8290a9,1.79);scene.add(sky);
 const key=new T.DirectionalLight(0xf6e4ca,1.28);key.position.set(-4,6,3);scene.add(key);
 const rim=new T.DirectionalLight(0xa9b6dc,.67);rim.position.set(4,2,-6);scene.add(rim);
 const spot=new T.SpotLight(0xffecd1,0,6,.67,.86,2);scene.add(spot,spot.target);
 scene.environmentIntensity=.57;
 const ray=new T.Raycaster(),point=new T.Vector2(),targets=[...buttons,...works.flatMap(w=>w.faces)],hits=[];
 const cache=new Map(),queue=[],pending=new AbortController();
 let vault=null,stoneLow=null,stoneHigh=null,stoneLoading=0,cold=false,dead=false,lost=false,tier='',auto=true,scale=1,frame=0;
 let estimate=0,samples=0,first=0,last=0,good=0,bad=0,meanFPS=0,looked=null,loaderCount=0;
 const info={fps:0,calls:0,triangles:0,geometries:0,textures:0,stone:'not loaded',images:0};
 const onLost=e=>{e.preventDefault();lost=true;onLoss();releaseGPU()};
 const onRestored=()=>{lost=false;renderer.info.autoReset=false;last=first=estimate=samples=0;resize();onRestore()};
 canvas.addEventListener('webglcontextlost',onLost);
 canvas.addEventListener('webglcontextrestored',onRestored);
 function resize(){
  if(dead)return;
  const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight,q=tiers[tier];
  const ratio=Math.min(devicePixelRatio||1,q.scale,Math.sqrt(q.pixels/(w*h)),touch?1650/Math.max(w,h):2880/Math.max(w,h))*scale;
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.fov=clamp(63+(1.35-camera.aspect)*16,56,82);camera.updateProjectionMatrix();
  const mirror=q.mirror&&(renderer.capabilities.isWebGL2?1:0);
  const mw=mirror?Math.min(1100,Math.round(w*ratio*q.mirror)):1,mh=mirror?Math.min(750,Math.round(h*ratio*q.mirror)):1;
  floor.getRenderTarget().setSize(Math.max(mw,1),Math.max(mh,1));
  floor.material.uniforms.blur.value=1/Math.max(mh,1);floor.material.uniforms.mirrorOn.value=mirror;
  info.width=canvas.width;info.height=canvas.height;info.tier=tier;info.auto=auto;
 }
 function quality(name='auto'){
   auto=name==='auto';const next=auto?(touch?'medium':'high'):name;
   tier=tiers[next]?next:'medium';scale=1;estimate=samples=good=bad=0;last=first=0;
   if(touch&&tier==='high'&&auto)tier='medium';
   scene.environment=tier==='low'?null:m.env;
   resize();
 }
 function performanceWindow(now){
   if(last&&now>last&&now-last<5000){
    estimate+=now-last;samples++;
   }
   last=now;
   if(!first)first=now;
   if(now-first<1350||!samples)return;
   meanFPS=1000*samples/estimate;
   info.fps=Math.round(meanFPS*10)/10;
   if(auto){
    const slow=meanFPS<(touch?26:41),fast=meanFPS>(touch?47:57);
    bad=slow?bad+1:0;good=fast?good+1:0;
    if(bad>=2){
     if(scale>.79){scale=Math.max(.76,scale-.13)}
     else if(tier!=='low'){tier=tier==='high'?'medium':'low';scale=.9;scene.environment=tier==='low'?null:m.env}
     else scale=Math.max(.64,scale-.08);
     resize();bad=0;
    }else if(good>=4){
     if(scale<1){scale=Math.min(1,scale+.08);resize()}
     else if(tier==='low'||(tier==='medium'&&!touch)){tier=tier==='low'?'medium':'high';scale=.85;scene.environment=m.env;resize()}
     good=0;
    }
   }
   estimate=0;samples=0;first=now;
 }
 function loadTexture(w,priority){
  const key=albums[w.p.id].cover;
  if(cache.has(key)){
   const entry=cache.get(key);entry.used=frame;
   if(w.texture!==entry.tex){
    for(const f of w.faces)f.geometry.setAttribute('uv',f.userData.original);
    w.art.map=w.texture=entry.tex;w.art.color.set(0xffffff);w.art.needsUpdate=true;w.phase='ready';
   }return;
  }
  if(w.phase==='idle'){w.phase='queued';queue.push({w,priority})}
 }
 // Decode a bounded number at once. The GPU cache evicts only distant, unused art.
 function pump(){
  if(!queue.length||loaderCount>=2)return;
  queue.sort((a,b)=>a.priority-b.priority);
  const {w}=queue.shift();if(w.phase!=='queued')return;
  const key=albums[w.p.id].cover;
  if(cache.has(key)){loadTexture(w,0);return}
  loaderCount++;w.phase='loading';
  const img=new Image();img.decoding='async';
  img.onload=()=>{
   loaderCount--;if(dead)return;
   if(!cache.has(key)){
    let source=img;
    const max=touch?512:768;
    if(Math.max(img.width,img.height)>max){
     source=document.createElement('canvas');source.width=source.height=max;
     source.getContext('2d').drawImage(img,0,0,max,max);
    }
    const tex=new T.Texture(source);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=touch?2:4;tex.needsUpdate=true;
    cache.set(key,{tex,used:frame});
   }
   loadTexture(w,0);
  };
  img.onerror=()=>{loaderCount--;w.phase='error'};img.src=key;
 }
 function trimCache(){
  const limit=touch?12:21;
  if(cache.size<=limit)return;
  for(const [key,val] of cache){
   if(frame-val.used<12)continue;
   for(const w of works)if(w.texture===val.tex){w.texture=null;w.art.map=rooms.atlas;for(const f of w.faces)f.geometry.setAttribute('uv',f.userData.atlas);w.art.color.set(0xffffff);w.art.needsUpdate=true;w.phase='idle'}
   val.tex.dispose();cache.delete(key);if(cache.size<=limit)break;
  }
 }
 async function sculpture(heavy){
  if(stoneLoading||dead)return;
  stoneLoading=1;
  try{
   const response=await fetch(heavy?'./stone.bin':'./stone-lod.bin',{signal:pending.signal});
   if(!response.ok)throw Error('Stone mesh unavailable');
   const buf=await response.arrayBuffer();if(dead)return;
   const [nv,ni]=new Uint32Array(buf,0,2);
   if(!nv||nv>=65536||!ni||8+7*nv+ni*2!==buf.byteLength)throw Error('Malformed stone mesh');
   const coords=new Int16Array(buf,8,nv*3),idx=new Uint16Array(buf,8+6*nv,ni),baked=new Uint8Array(buf,8+6*nv+2*ni,nv);
   const ps=new Float32Array(nv*3),rgb=new Float32Array(nv*3);
   for(let i=0;i<nv;i++){
    const t=Math.pow(baked[i]/255,1.42)*.89+.025;
    ps[3*i]=coords[3*i]/12800;ps[3*i+1]=coords[3*i+1]/12800;ps[3*i+2]=coords[3*i+2]/12800;
    rgb[3*i]=t*.86;rgb[3*i+1]=t*.94;rgb[3*i+2]=t;
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(ps,3));geo.setAttribute('color',new T.BufferAttribute(rgb,3));
   geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals();geo.computeBoundingSphere();
   const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.045,side:T.DoubleSide});
   const obj=mesh(vault.stone,geo,mat);obj.visible=false;
   if(heavy)stoneHigh=obj;else stoneLow=obj;
  }catch(e){if(!dead){info.stone='error';console.warn(e.message);if(heavy)cold=true;else stoneLow=false}}
  finally{stoneLoading=0}
 }
 function updateVault(p,time){
  if((p.open||p.gap>.001||p.z<DOOR)&&!vault){vault=buildVault(scene,m);targets.push(vault.plaque,...effects.attachVault(vault.g));vault.g.updateWorldMatrix(true,true)}
  if(!vault)return;
  vault.g.visible=p.z<DOOR||((p.gap>.001||p.open)&&p.z<21);
  if(!vault.g.visible)return;
  const d=dist(p,0,CASE);
  if(stoneLow===null&&!stoneLoading)sculpture(false);
  const detail=d<6.7&&tier!=='low'&&!cold;
  if((detail||stoneLow===false)&&!stoneHigh&&!stoneLoading&&!cold)sculpture(true);
  const high=!!(stoneHigh&&(detail||!stoneLow));
  if(stoneLow)stoneLow.visible=!high;if(stoneHigh)stoneHigh.visible=high;
  if(stoneLow||stoneHigh)info.stone=high?'original':'distance';
  vault.stone.position.y=1.75+(STILL.matches?0:Math.sin(time*1.15)*.054);
 }
 function aim(nx=0,ny=0){
  point.set(nx,ny);ray.setFromCamera(point,camera);ray.far=12;hits.length=0;
  ray.intersectObjects(targets,false,hits);
  for(const h of hits){
   const data=h.object.userData,o=camera.position,d=ray.ray.direction;
   if(data.kind==='memory'){
    if(h.object.visible&&o.z<DOOR-.45&&h.distance<6.4)return {kind:'memory'};
    continue;
   }
   if(data.kind==='plaque'){
    if(o.z<DOOR-.45&&h.distance<6.4)return {kind:'plaque'};
    continue;
   }
   if(data.kind==='door'){
    if((o.z-DOOR)*data.side>0&&Math.hypot(h.uv.x-.5,h.uv.y-.5)<.56)return {kind:'door',mesh:h.object};
    continue;
   }
   if(h.distance>7.4||o.z<DOOR)continue;
   if((o.z-END)*(h.point.z-END)<0&&Math.abs(o.x+(END-o.z)*d.x/d.z)>2.9)continue;
   if((o.z-FRONT)*(h.point.z-FRONT)<0&&Math.abs(o.x+(FRONT-o.z)*d.x/d.z)>2.9)continue;
   // Hit-test in metres, never UVs: atlas coordinates change during image decode.
   const id=data.id,local=h.object.worldToLocal(h.point),dc=Math.hypot(local.x,local.y);
   return {kind:'art',id,button:dc<.18};
  }
  return null;
 }
 function render(p,time,active,playing,currentShow){
   if(dead||lost)return null;
   frame++;performanceWindow(time);
   const t=time*.001,still=STILL.matches;
   camera.position.set(p.x,1.65,p.z);camera.rotation.set(p.pitch,-p.yaw,0,'YXZ');camera.updateMatrixWorld();
   const v=-Math.cos(p.yaw);
   rooms.lobby.visible=p.z>FRONT-.5||v>-.82;
   rooms.salon.visible=p.z>DOOR-.6||v>-.82;
   rooms.doors.visible=true;
   for(const {part,lo,hi,far} of rooms.gallery){
     const seen=(p.z>=lo-.45||v>-.82)&&(p.z<=hi+.45||v<.82)&&(p.z>DOOR-.5||p.gap>.02||p.open);
     const detailed=dist(p,0,(lo+hi)*.5)<(tier==='high'?16:tier==='medium'?12:9.5);
     part.visible=seen&&detailed;far.visible=seen&&!detailed;
   }
   for(const {leaf,s} of leaves){leaf.position.x=s*(1.525+p.gap);leaf.visible=p.gap<3.049}
   updateVault(p,t);
   const houseDim=concert.draw(p,time,still,currentShow,tier);
   rooms.dimHouse(houseDim);floor.material.uniforms.uHouse.value=houseDim;
   effects.draw(p,time,still,currentShow?.show.key==='levels'&&insideHall(p));
   let nearest=5.6,lit=null;
   for(const w of works){
    const {p:a,g,shaft,glow}=w,d=dist(p,a.x,a.z);
    if(d<(touch?8.8:13))loadTexture(w,d);
    const k=clamp(((a.stand?5.2:3.98)-d)/(a.stand?2.3:1.6),0,1);
    w.weight=k*k*(3-2*k);
    if(d<nearest){nearest=d;lit=w}
    g.position.y=1.72+(still?0:Math.sin(t*1.36+2.31*a.id)*.042);
    const dim=a.stand?1-houseDim*.78:1;
    const angle=Math.atan2(p.x-shaft.position.x,p.z-shaft.position.z);
    shaft.rotation.y=angle;glow.rotation.y=angle;
    glow.visible=d<14;shaft.visible=d<9&&tier!=='low';
    glow.material.opacity=(.18+w.weight*.68)*dim;shaft.material.opacity=(.125+w.weight*.48)*dim;
    if(w.texture)w.art.color.setScalar(.81+w.weight*.19);
    g.updateWorldMatrix(true,true);
   }
   if(lit){
    spot.position.set(lit.shaft.position.x,lit.shaft.position.y*2+.04,lit.p.z+.05);
    spot.target.position.set(lit.p.x,1.38,lit.p.z);spot.intensity=(tier==='low'?2:7)*lit.weight*(lit.p.stand?1-houseDim*.74:1);
   }else spot.intensity=0;
   if(frame===1)rooms.doors.updateWorldMatrix(true,true);
   pump();trimCache();
   const target=aim();looked=target;
   for(const w of works){
    const focus=target?.id===w.p.id,selected=active===w.p.id;
    for(const a of w.play){
     a.visible=focus||selected||w.weight>.42;
     a.material=actions[(selected&&playing?'pause':'play')+(focus&&target.button?'1':'0')];
    }
   }
   if(vault)vault.plaque.material=vault.faces[target?.kind==='plaque'?1:0];
   for(const b of buttons)b.material=actions['door'+(target?.mesh===b?'1':'0')];
   renderer.info.reset();renderer.render(scene,camera);
   const {render,memory}=renderer.info;
   Object.assign(info,{calls:render.calls,triangles:render.triangles,geometries:memory.geometries,textures:memory.textures,images:cache.size,frames:frame});
   return target;
 }
 function dispose(){
  if(dead)return;dead=true;pending.abort();
  canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);
  releaseGPU();cache.clear();renderer.dispose();renderer.forceContextLoss();
 }
 // Remove GPU handles and listeners from the old context before Three rebuilds it.
 // JS arrays and decoded source images remain usable for the first restored frame.
 function releaseGPU(){
  const used=new Set();
  function release(o){if(!o||used.has(o))return;used.add(o);if(o.map)release(o.map);o.dispose?.()}
  scene.traverse(o=>{if(o.isInstancedMesh)release(o);release(o.material);release(o.geometry)});
  for(const obj of [...Object.values(m),...Object.values(actions)])if(typeof obj==='object')release(obj);
  for(const entry of cache.values())release(entry.tex);
  for(const face of vault?.faces??[])release(face);
  release(rooms.atlas);floor.dispose();
 }
 quality('auto');
 return {render,resize,dispose,quality,info,aim,heard:effects.set,levels:effects.pulse,get listening(){return effects.stats},get concert(){return concert.stats},resetClock(){last=first=estimate=samples=0}};
}

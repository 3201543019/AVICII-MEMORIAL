import * as T from './vendor/three.module.min.js';
import {exhibits} from './layout.js';
import {LEVEL_ROWS,levelRow} from './listen.js';
import {songPanels} from './song-panels.js';

const GOLD=[0xffc985,0xe4a970,0xffdc9c,0xdac58c,0xffab72,0xffe3aa,0xffd593,0xfeb899,0xffdbb0];
const count=64; // maximum over unique previews is smaller than this
export function listeningEffects(scene,salon,materials,floor){
 const temp=new T.Object3D(),tone=new T.Color(),rowFloats=floor.material.uniforms.uLevels.value;
 const paint=(resource,i,x,y,z,w,h,d,c)=>{
  temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.updateMatrix();
  resource.setMatrixAt(i,temp.matrix);resource.setColorAt(i,tone.set(c));
 };
 const traces=new T.InstancedMesh(new T.BoxGeometry(),
  materials.basic(0xffffff,{transparent:true,opacity:.72,depthWrite:false}),count*2);
 traces.count=0;scene.add(traces);
 // Lights sit just under the recessed ceiling and beside the outer wall coves.
 // A single floor shader handles the reflected wash in every quality setting.
 const rows=LEVEL_ROWS.map((z,i)=>{
  const material=materials.basic(0xffd392,{transparent:true,depthWrite:false,opacity:0});
  const node=new T.InstancedMesh(new T.BoxGeometry(),material,3);
  for(const [k,x,w,d] of [[0,0,5.86,.033],[1,-4.6,.022,1.68],[2,4.6,.022,1.68]]){
   temp.position.set(x,4.739,z);temp.scale.set(w,.016,d);temp.updateMatrix();node.setMatrixAt(k,temp.matrix);
  }
  node.computeBoundingSphere();node.visible=false;salon.add(node);
  const glow=new T.Mesh(new T.PlaneGeometry(7.4,1.12),
   materials.additive(materials.spot,0xffb452,0));
  glow.position.set(0,4.73,z);glow.rotation.x=Math.PI/2;glow.visible=false;salon.add(glow);
  rowFloats[i]=0;
  return {node,glow};
 });
 let entries=[],vaultWords=null,start=-Infinity,pulses=0,scope=0;
 const markBatch=(resource,n)=>{
  resource.count=n;
  if(n){resource.instanceMatrix.needsUpdate=true;resource.instanceColor.needsUpdate=true;resource.computeBoundingSphere()}
 };
 function markTrail(){
  let j=0;
  const order=new Map();
  for(const {id,album} of entries){
   const e=exhibits[album],index=order.get(album)||0;order.set(album,index+1);
   const z=e.stand?6.2+(album-20)*.73:e.z+(index-1)*.28;
   const side=e.stand?(album%2?1:-1):e.side;
   const x=side*(e.stand?2.27:2.25);
   const dz=e.stand?index*.155:0;
   paint(traces,j++,x,.008,z+dz,.031,.006,.19,GOLD[id%9]);
   paint(traces,j++,x-side*.059,.008,z+dz,.021,.006,.095,GOLD[(id+3)%9]);
  }
  markBatch(traces,j);
 }
 return {
  set(next){entries=next;markTrail();vaultWords?.draw(entries)},
  attachVault(parent){
   vaultWords=songPanels(parent,materials);vaultWords.draw(entries);return vaultWords.boards;
  },
  pulse(now){if(now-start>=3.8e3){start=now;pulses++}},
  draw(p,now,still,levelsPlaying){
   traces.visible=entries.length>0&&p.z>4.5;
   scope=0;
   for(const [i,{node,glow}] of rows.entries()){
    const value=levelsPlaying?levelRow((now-start)*.001,i,still):0;
    const visible=salon.visible&&value>.008;
    node.visible=glow.visible=visible;
    node.material.opacity=value*.9;glow.material.opacity=value*.44;
    rowFloats[i]=value;scope+=visible?1:0;
   }
   floor.material.uniforms.uLevelOn.value=scope?1:0;
  },
  get stats(){return {traces:entries.length,titles:vaultWords?entries.map(e=>e.title):[],rows:Array.from(rowFloats),scope,pulses}}
 };
}

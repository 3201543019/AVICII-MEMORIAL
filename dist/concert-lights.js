import * as T from './vendor/three.module.min.js';
import {SLOTS,beam,insideHall} from './show-cues.js';

const shader=(column)=>new T.ShaderMaterial({
 uniforms:{fade:{value:0}},
 side:column?T.FrontSide:T.DoubleSide,
 depthWrite:false,transparent:true,blending:T.AdditiveBlending,
 vertexShader:`
 varying vec3 vTone,vNorm,vEye;varying vec2 vUv;varying float vNear;
 attribute float strength;
 varying float level;
 void main(){
   mat4 transform=modelViewMatrix*instanceMatrix;
   vec4 p=transform*vec4(position,1.);
   vTone=instanceColor.rgb;vUv=uv;vNorm=normalize(mat3(transform)*normal);
   vEye=-p.xyz;vNear=length(p.xyz);
   level=strength;
   gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`
 uniform float fade;varying vec3 vTone,vNorm,vEye;varying vec2 vUv;varying float vNear,level;
 void main(){
  float intensity;
  ${column?`
   float chord=pow(abs(dot(normalize(vNorm),normalize(vEye))),.77);
   float height=smoothstep(.018,.19,vUv.y)*(1.-smoothstep(.94,1.,vUv.y));
   float edge=smoothstep(.28,1.0,vNear);
   intensity=height*chord*edge*(.57+.23*vUv.y);
  `:`
   float r=length(vUv-.5)*2.;float d2=r*r;
   intensity=(exp(-d2*5.35)+exp(-pow((r-.45)*10.,2.))*.12)*(1.-smoothstep(.6,1.,r))*.67;
  `}
  gl_FragColor=vec4(vTone,level*fade*intensity);
  #include <colorspace_fragment>
 }`
});
export function concertLights(salon,materials){
 const n=SLOTS.length,lightGeo=new T.CylinderGeometry(1,1,1,14,1,true),poolGeo=new T.PlaneGeometry(1,1);
 const op=new T.InstancedBufferAttribute(new Float32Array(n),1);
 lightGeo.setAttribute('strength',op);poolGeo.setAttribute('strength',op);
 const beams=new T.InstancedMesh(lightGeo,shader(true),n);
 const pools=new T.InstancedMesh(poolGeo,shader(false),n);
 const apertureGeo=new T.CircleGeometry(1,18),apertureMat=materials.basic(0xffffff,{transparent:true,depthWrite:false,opacity:0});
 const emitters=new T.InstancedMesh(apertureGeo,apertureMat,n);
 const temp=new T.Object3D(),a=new T.Color(),b=new T.Color(),up=new T.Vector3(0,1,0),vec=new T.Vector3(),axis=new T.Vector3();
 for(const obj of [beams,pools,emitters]){
  salon.add(obj);obj.visible=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Animated bounds stay inside the already-culled salon.
  obj.frustumCulled=false;
 }
 beams.renderOrder=4;pools.renderOrder=1;emitters.renderOrder=3;
 let last=0,dim=0,visibleFade=0,current=null,t=0,active=null,positions=[];
 return {
  draw(p,now,still,input,quality){
   const dt=last?Math.max(0,Math.min(.2,(now-last)*.001)):.04;last=now;
   active=insideHall(p)?input?.show??null:null;
   const fade=(from,to,d)=>from+(to-from)*(1-Math.exp(-dt*d));
   dim=fade(dim,active?1:0,active?6:10);
   if(!active&&dim<.004)dim=0;
   if(active){
    if(current!==active){current=active;visibleFade=0}
    visibleFade=fade(visibleFade,1,5.7);t=input.seconds;
   }else{
    visibleFade=insideHall(p)?fade(visibleFade,0,10):0;
    if(visibleFade<.006){visibleFade=0;current=null}
   }
   const visible=!!current&&visibleFade>.006;
   for(const obj of [beams,pools,emitters])obj.visible=visible;
   if(!visible)return dim;
   beams.material.uniforms.fade.value=visibleFade;
   pools.material.uniforms.fade.value=visibleFade;
   apertureMat.opacity=visibleFade*.88;
   const cull=quality==='low'?[0,2,4,6,7,9,10,11]:SLOTS.map((_,i)=>i);
   beams.count=pools.count=emitters.count=cull.length;
   positions.length=0;
   for(const [j,i] of cull.entries()){
    const q=beam(current,i,t,still),top=4.69,floor=.032,h=top-floor;
    const {x,z,dx,dz,width,bright,color,next,blend}=q;
    op.setX(j,bright);
    a.setHex(current.colors[color]);b.setHex(current.colors[next]);a.lerp(b,blend);
    vec.set(-dx,h,-dz);temp.quaternion.setFromUnitVectors(up,axis.copy(vec).normalize());
    temp.position.set(x+dx*.5,floor+h*.5,z+dz*.5);temp.scale.set(width,vec.length(),width);temp.updateMatrix();
    beams.setMatrixAt(j,temp.matrix);beams.setColorAt(j,a);
    temp.rotation.set(-Math.PI/2,0,0);temp.position.set(x+dx,.023,z+dz);temp.scale.set(1.39+width,1.39+width,1.39+width);temp.updateMatrix();
    pools.setMatrixAt(j,temp.matrix);pools.setColorAt(j,a);
    temp.rotation.set(Math.PI/2,0,0);temp.position.set(x,top+.012,z);temp.scale.set(.092,.092,.092);temp.updateMatrix();
    emitters.setMatrixAt(j,temp.matrix);emitters.setColorAt(j,a);
    positions.push([dx,dz,color]);
   }
   op.needsUpdate=true;
   for(const obj of [beams,pools,emitters]){obj.instanceMatrix.needsUpdate=true;obj.instanceColor.needsUpdate=true}
   return dim;
  },
  get stats(){return {id:active?.key??null,palette:active?.colors??[],dim,columns:beams.visible?beams.count:0,positions:beams.visible?positions:[]}}
 };
}

import * as T from './vendor/three.module.min.js';
import {LEVEL_ROWS} from './listen.js';
import {GALLERY_LIGHT} from './show-cues.js';
import {Reflector} from './vendor/Reflector.js';

export function texture(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 paint(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;
 t.anisotropy=2;return t;
}
function radial(c,x,y,rx,ry,stops){
 c.save();c.translate(x,y);c.scale(rx,ry);
 const gr=c.createRadialGradient(0,0,0,0,0,1);
 stops.forEach(([n,col])=>gr.addColorStop(n,col));
 c.fillStyle=gr;c.fillRect(-1,-1,2,2);c.restore();
}
function linear(c,w,h,stops,vertical=true){
 const g=c.createLinearGradient(0,0,vertical?0:w,vertical?h:0);
 stops.forEach(([n,col])=>g.addColorStop(n,col));c.fillStyle=g;c.fillRect(0,0,w,h);
}
let seed=11045;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function grain(c,w,h,scale=8,brush=0){
 const im=c.getImageData(0,0,w,h),data=im.data;
 for(let y=0;y<h;y++){
  const row=(rnd()-.5)*brush;
  for(let x=0;x<w;x++){
   const j=(x+y*w)*4,t=(rnd()+rnd()-1)*scale+row;
   data[j]+=t;data[j+1]+=t;data[j+2]+=t;
  }
 }
 c.putImageData(im,0,0);
}
// Store a tileable procedural stone field. The channels carry diffuse variation,
// polished veins and micro-roughness independently; shared by the entire floor.
function marble(){
 const n=512, b=new Uint8Array(n*n*4), noise=Float32Array.from({length:256*256},rnd);
 const smooth=t=>t*t*(3-2*t);
 function sample(x,y,f){
  x*=f;y*=f;const u=Math.floor(x),v=Math.floor(y),a=smooth(x-u),d=smooth(y-v);
  const i=(u+256)%f,j=(v+256)%f,l=(i+1)%f,k=(j+1)%f;
  return (noise[i+j*256]*(1-a)+noise[l+j*256]*a)*(1-d)+(noise[i+k*256]*(1-a)+noise[l+k*256]*a)*d;
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x/n,v=y/n,p=(x+y*n)*4;
   const a=sample(u,v,4),z=sample(u,v,16),r=sample(u,v,64);
   const s=u*2+v*3+.82*a+.21*sample(u,v,8)+.087*z+.031*sample(u,v,32)+.014*r;
   const d=Math.abs(Math.sin(s*Math.PI)), f=rnd();
   b[p]=Math.min(255,45+a*86+z*34+r*15+22*f);
   b[p+1]=Math.min(255,180*Math.exp(-d*52)+62*Math.exp(-d*10));
   b[p+2]=128+(r-.5)*80+(f-.5)*80;b[p+3]=255;
 }
 const t=new T.DataTexture(b,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t;
}
export function materials(){
 const pbr=(c,r=.5,m=.15,map=null)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,map});
 const basic=(color,extras={})=>new T.MeshBasicMaterial({color,toneMapped:false,...extras});
 // Baked falloff, ambient occlusion and contact shadows in the local panel UVs.
 const panel=(cool=false,plain=false)=>texture(384,512,(c,w,h)=>{
  linear(c,w,h,cool?[[0,'#071727'],[.28,'#28607a'],[.75,'#183c55'],[1,'#060e1b']]:
   [[0,'#08090d'],[.17,'#2b2c2e'],[.64,'#232426'],[1,'#08090b']]);
  if(!plain)radial(c,w/2,63,w*.46,h*.82,[[0,cool?'#98f7ffaf':'#ffe4b1bc'],[.26,cool?'#8eecff5a':'#f5d2a53a'],[1,'#00000000']]);
  radial(c,w*.5,h*.88,w*.52,h*.25,[[0,cool?'#40ceff29':'#ffd39a16'],[1,'#00000000']]);
  linear(c,w,h,[[0,'#000000cb'],[.05,'#00000022'],[.26,'#00000000'],[.8,'#00000000'],[.96,'#00000035'],[1,'#000000d4']],false);
  grain(c,w,h,10,cool?6:1);
 });
 const bronze=texture(128,128,(c,w,h)=>{c.fillStyle='#e4bd80';c.fillRect(0,0,w,h);grain(c,w,h,15,26)});
 const rock=texture(256,256,(c,w,h)=>{linear(c,w,h,[[0,'#565553'],[.35,'#272828'],[1,'#131416']]);grain(c,w,h,16);});
 const spot=texture(256,256,c=>radial(c,128,128,128,128,[[0,'#ffffff'],[.19,'#ffffffcc'],[.58,'#ffffff43'],[1,'#ffffff00']]));
 const shadow=texture(128,128,c=>radial(c,64,64,64,64,[[0,'#000000ff'],[.45,'#000000db'],[.78,'#00000041'],[1,'#00000000']]));
 const bloom=texture(128,128,c=>radial(c,64,64,64,64,[[0,'#ffffffff'],[.04,'#ffffffce'],[.2,'#ffffff45'],[.65,'#ffffff08'],[1,'#ffffff00']]));
 const cone=texture(256,256,(c,w,h)=>{
  const im=c.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,d=y/h,x0=Math.abs(2*x/w-1)/(.04+.94*d);
   im.data[i]=im.data[i+1]=im.data[i+2]=255;
   im.data[i+3]=255*Math.exp(-x0*x0*3.7)*Math.pow(1-d,2.7);
  }c.putImageData(im,0,0);
 });
 const additive=(map,color,opacity)=>basic(color,{map,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const env=texture(512,256,(c,w,h)=>{
  linear(c,w,h,[[0,'#463c2d'],[.3,'#242329'],[.48,'#625947'],[.52,'#2d3134'],[1,'#0a0b0d']]);
  for(let i=0;i<8;i++){c.fillStyle=i%3?'#ffeaca':'#cde2f1';c.fillRect(i*64+15,24,6,99)}
  for(const y of [52,59,112]){c.fillStyle='#fff0ce';c.fillRect(0,y,w,3)}
 });
 env.mapping=T.EquirectangularReflectionMapping;
 const kit={
  env, marble:marble(),spot,cone,bloom,shadow,
  wall:pbr(0xffffff,.83,.08,panel()),slab:pbr(0xe0dacd,.73,.22,panel(false,true)),blue:pbr(0xbdeaff,.48,.38,panel(true)),
  bronze:pbr(0xfff2cb,.3,.72,bronze),plinth:pbr(0xdbdfed,.38,.19,rock),
  iron:pbr(0x50525a,.32,.69),coal:pbr(0x22232a,.66,.25),black:pbr(0x090b0e,.84,.09),steel:pbr(0x305372,.31,.72),
  light:basic(GALLERY_LIGHT),gilt:basic(0xcfac71),white:basic(0xfffcf1),ice:basic(0xa5e9ff),
  skylight:basic(0xffffff,{map:texture(256,192,(c,w,h)=>{
   c.fillStyle='#45708e';c.fillRect(0,0,w,h);
   radial(c,128,96,178,139,[[0,'#edffff'],[.55,'#bdeefe'],[1,'#5a91b5']]);
   grain(c,w,h,3);
  })}),
  glass:new T.MeshStandardMaterial({color:0x80e4f7,roughness:.09,metalness:.15,transparent:true,opacity:.095,depthWrite:false,side:T.DoubleSide}),
  ao:basic(0x000000,{map:shadow,transparent:true,depthWrite:false,opacity:.85}),
  warm:additive(spot,0xffba69,.15),cool:additive(spot,0x65dfff,.28),
  glow:additive(bloom,0xffcf8e,.48),frost:additive(bloom,0x8fe8ff,.42),
  shaft:additive(cone,0xffda9d,.3), basic, pbr, additive,
 };
 return kit;
}
export function makeFloor(tex){
 const shader={
  uniforms:{...Reflector.ReflectorShader.uniforms,tStone:{value:null},mirrorOn:{value:1},blur:{value:1/480},uLevels:{value:new Float32Array(7)},uLevelRowZ:{value:new Float32Array(LEVEL_ROWS)},uLevelOn:{value:0},uHouse:{value:0}},
  vertexShader:`uniform mat4 textureMatrix;
  varying vec4 vUv;varying vec3 wp;
  void main(){
   vUv=textureMatrix*vec4(position,1.);
   wp=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
   varying vec4 vUv;varying vec3 wp;
   uniform sampler2D tDiffuse,tStone;
   uniform float mirrorOn,blur;uniform float uLevels[7],uLevelRowZ[7],uLevelOn,uHouse;
   void main(){
    vec2 p=wp.xz; float cool=1.-smoothstep(-9.45,-8.8,p.y);
    vec3 stone=texture2D(tStone,p*vec2(.195,.162)).rgb;
    vec2 tile=p/1.72;vec2 edge=abs(fract(tile+.5)-.5)/max(fwidth(tile),vec2(.0001));
    float seam=1.-smoothstep(0.,1.15,min(edge.x,edge.y));
    float viewCos=normalize(cameraPosition-wp).y;
    float depth=length(cameraPosition-wp);
    vec3 tint=mix(vec3(.075,.071,.066),vec3(.047,.134,.21),cool);
    float bay=abs(fract((p.y-6.)/3.44)-.5);
    float room=abs(p.x)-(p.y>40.4?4.76:p.y>6.?2.92:p.y> -9.?5.86:4.52);
    float wall=exp(-abs(room+.36)*1.9);
    vec3 tone=mix(vec3(1.,.68,.37),vec3(.21,.76,1.),cool);
    vec3 base=tint*(.18+stone.r*.39+stone.g*.32)+tone*(wall*(.042+.11*exp(-bay*6.)));
    base+=tone*(.027*exp(-abs(room+.42)*53.)+.016*exp(-abs(room+1.)*6.));
    vec3 reflection=vec3(0.);
    if(mirrorOn>.5){
      vec2 uv=vUv.xy/vUv.w;float rough=blur*(1.25+stone.r*2.);
      uv+=vec2(1.,-1.)*(stone.b-.5)*.004;
      reflection=texture2D(tDiffuse,uv).rgb*.35;
      reflection+=texture2D(tDiffuse,uv+vec2(0.,rough)).rgb*.22;
      reflection+=texture2D(tDiffuse,uv-vec2(0.,rough)).rgb*.22;
      reflection+=texture2D(tDiffuse,uv+vec2(rough*.68,rough*2.)).rgb*.105;
      reflection+=texture2D(tDiffuse,uv-vec2(rough*.68,rough*2.)).rgb*.105;
    }else{
      reflection=tone*.15*(exp(-abs(room+.61)*10.)+exp(-abs(room+1.2)*2.))*exp(-bay*2.);
    }
    if(p.y>-9.&&p.y<6.)base*=1.-.43*uHouse;
    // Floor reflection of the light ripple, including on Low without the planar pass.
    float wash=0.;
    if(uLevelOn>.5&&p.y>-8.88&&p.y<6.&&abs(p.x)<5.75){
     for(int j=0;j<7;j++){
      float dz=p.y-uLevelRowZ[j];
      wash+=uLevels[j]*exp(-dz*dz*2.5);
     }
    }
    base+=vec3(1.,.64,.30)*wash*(.053+.047*stone.g)*exp(-p.x*p.x*.044);
    vec3 outColor=base+reflection*(.115+.3*pow(1.-viewCos,2.))*(1.-.35*stone.g);
    outColor*=1.-.35*seam*(1.-smoothstep(8.,27.,depth));
    outColor=mix(outColor,vec3(.008),smoothstep(20.,58.,depth)*.65);
    gl_FragColor=vec4(outColor,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`};
 const floor=new Reflector(new T.PlaneGeometry(12,70),{shader,textureWidth:360,textureHeight:220,multisample:0,clipBias:.001});
 floor.rotation.x=-Math.PI/2;floor.position.z=14.8;
 floor.material.uniforms.tStone.value=tex;
 const mirror=floor.onBeforeRender;
 floor.onBeforeRender=function(...args){if(this.material.uniforms.mirrorOn.value)mirror.apply(this,args)};
 return floor;
}

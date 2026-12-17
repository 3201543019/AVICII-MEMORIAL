import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {texture} from './materials.js';
import {FRONT,BACK,END,DOOR,CASE,PI,pads,exhibits,PLINTH_WIDTH_EXTRA,PLINTH_DEPTH_EXTRA} from './layout.js';
const sides=[-1,1];
const face = new T.PlaneGeometry(1,1), cube=new T.BoxGeometry(), round=new RoundedBoxGeometry(1,1,1,1,.045);
function place(o,x,y,z,a=0,b=0){o.position.set(x,y,z);o.rotation.set(b,a,0,'YXZ');return o}
export function group(parent,x=0,y=0,z=0,a=0){
 const g=new T.Group();parent.add(g);return place(g,x,y,z,a);
}
export function mesh(parent,geo,mat,x=0,y=0,z=0,a=0,b=0){
 const o=new T.Mesh(geo,mat);parent.add(o);return place(o,x,y,z,a,b);
}
export function card(parent,m,w,h,x,y,z,a=0,b=0){
 const o=mesh(parent,face,m,x,y,z,a,b);o.scale.set(w,h,1);return o;
}
// Static details use one draw per material/geometry in each room or corridor section.
function batch(parent){
 const map=new Map();
 function add(geo,m,x,y,z,w,h,d,a=0,b=0){
   if(!map.has(m))map.set(m,new Map());
   const groups=map.get(m);if(!groups.has(geo))groups.set(geo,[]);
   const tmp=place(new T.Object3D(),x,y,z,a,b);tmp.scale.set(w,h,d);tmp.updateMatrix();groups.get(geo).push(tmp.matrix);
 }
 function box(m,x,y,z,w,h,d,a=0){add(cube,m,x,y,z,w,h,d,a)}
 function plate(m,x,y,z,w,h,a=0,b=0){add(face,m,x,y,z,w,h,1,a,b)}
 function finish(){
   for(const [mat,geos] of map)for(const [geo,mats] of geos){
    const bulk=new T.InstancedMesh(geo,mat,mats.length);
    mats.forEach((value,i)=>bulk.setMatrixAt(i,value));
    bulk.computeBoundingSphere();bulk.matrixAutoUpdate=false;parent.add(bulk);
   }
   map.clear();
 }
 return {box,plate,finish,add};
}
function ring(g,r,y,z,tube,m){
 const torus=mesh(g,new T.TorusGeometry(r,tube,6,96),m,0,y,z,0,PI/2);
 return torus;
}
function emblem(c,x,y,w){
 const u=w/216;c.save();c.translate(x-w/2,y-50*u);c.scale(u,u);
 c.beginPath();c.moveTo(0,100);c.lineTo(100,0);c.lineTo(100,100);c.closePath();
 c.moveTo(116,0);c.lineTo(216,0);c.lineTo(116,100);c.closePath();c.fill();c.restore();
}
function word(c,x,y,w){
 c.save();c.translate(x-w/2,y-w*59/474);c.scale(w/237,w/237);c.strokeStyle=c.fillStyle;c.lineWidth=8;c.lineJoin='round';
 c.stroke(new Path2D('M3 55 53 5v51M67 3v50l50-50M128 3v53M194 21a25 25 0 1 0 0 17M207 3v53M228 3v53'));c.restore();
}
function tribute(c,w,h){
 const g=c.createRadialGradient(w*.5,h*.45,5,w*.5,h*.5,w*.6);
 g.addColorStop(0,'#42362b');g.addColorStop(.5,'#211e1b');g.addColorStop(1,'#090b0e');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle='#fff4da';c.shadowColor='#ffca83';c.shadowBlur=22;emblem(c,w/2,h*.365,w*.335);c.shadowBlur=0;
 word(c,w/2,h*.595,w*.22);
 c.fillStyle='#e0c7a0';c.font='500 21px Arial';c.letterSpacing='5px';c.textAlign='center';c.fillText('IN MEMORY OF TIM BERGLING',w/2,h*.733);
}
function actionTexture(icon,selected=false){
 return texture(128,128,(c,w,h)=>{
   c.beginPath();c.arc(64,64,59,0,PI*2);c.fillStyle=selected?'#ffebc5':'#080c10bd';c.fill();
   c.lineWidth=3;c.strokeStyle=selected?'#ffffff':'#faf5e8';c.stroke();c.fillStyle=selected?'#101217':'#ffffff';
   if(icon==='pause'){c.fillRect(44,40,14,48);c.fillRect(70,40,14,48)}
   else if(icon==='door'){c.strokeStyle=c.fillStyle;c.strokeRect(36,34,56,60);c.fillRect(44,42,16,44);c.fillRect(68,42,16,44)}
   else{c.beginPath();c.moveTo(50,37);c.lineTo(91,64);c.lineTo(50,91);c.closePath();c.fill()}
 });
}
function plaque(m,a,w){
 const tex=texture(512,128,c=>{
  c.textAlign='center';c.fillStyle='#fff5df';c.font='500 36px Arial';c.fillText(a.title,256,55,498);
  c.letterSpacing='6px';c.fillStyle='#e9c28a';c.font='500 23px Arial';c.fillText(a.year,256,103);
 });
 return m.basic(0xffffff,{map:tex,transparent:true,depthWrite:false});
}
export function buildMuseum(scene,m,albums){
 const lobby=group(scene),gallery=[],salon=group(scene),doors=group(scene),buttons=[],works=[];
 const lettering=m.basic(0xffffff,{map:texture(1024,832,tribute)});
 const wordmark=m.basic(0xffeacc,{map:texture(512,128,(c,w,h)=>{c.fillStyle='#ffffff';word(c,w/2,h/2,486)}),transparent:true});
 const medallion=m.basic(0xe0b874,{map:texture(512,250,(c,w,h)=>{c.fillStyle='#ffffff';emblem(c,w/2,h/2,495)}),transparent:true,opacity:.8});
 const atlas=new T.TextureLoader().load('./gallery-atlas.jpg');atlas.colorSpace=T.SRGBColorSpace;
 const atlasMat=m.basic(0xffffff,{map:atlas,vertexColors:true,side:T.DoubleSide});
 atlasMat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
    'if(vMapUv.x>.011 || vMapUv.y>.011) diffuseColor*=texture2D(map,vMapUv);');
 };
 const actions={};for(const icon of ['play','pause','door'])for(const active of [0,1]){
  actions[icon+active]=m.basic(0xffffff,{map:actionTexture(icon,active),transparent:true,depthWrite:false});
 }
 const geoCylinder=new T.CylinderGeometry(.5,.5,1,18);
 function shell(b,hw,lo,hi,h,n,blue=false){
   const {box,plate}=b,mid=(lo+hi)/2,len=hi-lo,d=len/n;
   box(m.black,0,h+.075,mid,hw*2+.1,.15,len+.01);
   for(const s of sides){
    const a=-s*PI/2;
    box(blue?m.steel:m.black,s*(hw+.08),h/2,mid,.16,h+.04,len+.01);
    for(let i=0;i<n;i++){
     const z=lo+(i+.5)*d;
     plate(blue?m.blue:m.wall,s*(hw-.006),h*.5,z,d-.035,h-.02,a);
     box(blue?m.steel:m.iron,s*(hw-.04),h*.5,z-d*.5,.085,h,.052);
     if(hw!==2.92){
      for(let j=-3;j<=3;j++)box(blue?m.steel:m.iron,s*(hw-.055),h*.5,z+.048*j,.09,h-.17,.018);
      box(blue?m.ice:m.light,s*(hw-.108),h*.55,z,.016,h*.74,.022);
      plate(blue?m.frost:m.glow,s*(hw-.128),h*.55,z,1.3,h*1.55,a);
      plate(blue?m.cool:m.warm,s*(hw-.26),.009,z,1.04,d*.96,0,-PI/2);
     }
    }
    box(m.iron,s*(hw-.06),.087,mid,.15,.17,len);
    for(const y of [.16,h-.15]){
     box(blue?m.steel:m.bronze,s*(hw-.105),y,mid,.124,.063,len);
     box(blue?m.ice:m.light,s*(hw-.173),y,mid,.013,.018,len);
    }
    box(blue?m.ice:m.gilt,s*(hw-.48),.004,mid,.017,.006,len);
    box(blue?m.steel:m.bronze,s*(hw-.54),.004,mid,.044,.006,len);
    box(blue?m.steel:m.iron,s*(hw-.48),h-.068,mid,.345,.13,len);
    box(blue?m.ice:m.light,s*(hw-.45),h-.137,mid,.055,.008,len);
    box(blue?m.ice:m.light,s*(hw-.59),h-.137,mid,.017,.008,len);
   }
 }
 function arch(b,z,hw,a){
  const {box,plate}=b;
  for(const s of sides){
   box(m.coal,s*(hw+2.92)/2,2.475,z,hw-2.92,4.95,.24);
   for(let j=0;j<14;j++)box(m.iron,s*(3.1+(hw-3.14)*j/14),2.37,z+a*.14,.037,4.74,.07);
   box(m.bronze,s*3.01,2,z,.2,4,.45);
   box(m.light,s*2.947,2,z+a*.24,.036,4,.025);
   box(m.light,s*3.14,2,z+a*.19,.02,4,.023);
   plate(m.warm,s*2.96,.012,z+a*.36,1.36,2.38,0,-PI/2);
  }
  box(m.coal,0,4.475,z,6.2,.96,.42);
  box(m.light,0,3.98,z+a*.215,5.94,.03,.024);
  box(m.bronze,0,.006,z,5.94,.012,.12);
  plate(wordmark,0,4.45,z+a*.226,1.52,.38,a>0?0:PI);
 }
 function rotunda(g,b,z,r){
  const {box,plate}=b;
  ring(g,r,4.74,z,.105,m.iron);ring(g,r,4.632,z,.032,m.light);
  ring(g,r-.155,4.65,z,.014,m.gilt);ring(g,r+.19,4.75,z,.029,m.bronze);
  ring(g,r+.12,.008,z,.008,m.gilt);ring(g,r+.18,.008,z,.008,m.bronze);
  for(let j=0;j<40;j++){
    const a=j*PI/20;box(m.iron,Math.sin(a)*(r-.34),4.87,z+Math.cos(a)*(r-.34),.065,.16,.57,a);
  }
  plate(m.warm,0,.008,z,r*2.6,r*2.6,0,-PI/2);
 }
 {
  const b=batch(lobby);shell(b,4.76,FRONT,BACK,4.95,3);arch(b,FRONT,4.76,1);
  const z=44.47;rotunda(lobby,b,z,2.71);
  b.box(m.black,0,2.475,BACK+.08,9.57,4.95,.16);
  b.plate(lettering,0,2.475,BACK-.015,6.1,4.95,PI);
  for(const s of sides){
   for(let i=0;i<20;i++)b.box(m.iron,s*(3.12+.081*i),2.475,BACK-.046,.043,4.95,.095);
   b.box(m.light,s*3.1,2.475,BACK-.115,.029,4.94,.025);
  }
  b.plate(medallion,0,.013,z,2.3,1.1,0,-PI/2);
  b.finish();
 }
 function display(parent,b,p){
  const {x,z,a,size,id,stand,w,d,side}=p, hero=id===22;
  const g=group(parent,x,1.72,z,a),art=m.basic(0x393737),play=[],faces=[],label=plaque(m,albums[id]);
  const thick=stand?.088:.078;
  mesh(g,cube,m.bronze).scale.set(size+.044,size+.044,thick);
  const yTop=hero?.83:.91;
  for(const k of stand?sides:[1]){
   const orientation=k<0?PI:0;
   const gArt=new T.PlaneGeometry(size,size),uv=gArt.attributes.uv;
   const atlasUV=uv.clone();
   for(let j=0;j<uv.count;j++)atlasUV.setXY(j,(id%5+.01+uv.getX(j)*.98)/5,(4-Math.floor(id/5)+.01+uv.getY(j)*.98)/5);
   gArt.setAttribute('uv',atlasUV);art.map=atlas;art.color.set(0xffffff);
   const f=mesh(g,gArt,art,0,0,k*(thick/2+.002),orientation);f.userData.original=uv;f.userData.atlas=atlasUV;Object.assign(f.userData,{kind:'art',id});faces.push(f);
   const action=card(g,actions.play0,.35,.35,0,0,k*(thick/2+.009),orientation);
   action.visible=false;play.push(action);
   const distance=stand?k*(d/2+.009):-.069;
   const scale=stand?w*.93:2.13;
   b.plate(label,x+distance*p.s,stand?yTop*.5:.52,z+distance*p.c,scale,scale/4,a+orientation);
  }
  if(stand){
   const layers=[[.064,.12,w+PLINTH_WIDTH_EXTRA,d+PLINTH_DEPTH_EXTRA,m.iron],[.137,.027,w+.047,d+.044,m.light],[yTop*.5+.055,yTop-.157,w,d,m.plinth],[yTop-.044,.068,w+.04,d+.04,m.bronze],[yTop-.008,.047,w+.069,d+.069,m.iron]];
   for(const [y,h,sx,sz,mat] of layers)b.add(round,mat,x,y,z,sx,h,sz,a);
   b.box(m.light,x,yTop+.023,z,size*.89,.016,.048,a);
   b.plate(m.ao,x,.019,z,w*1.79,d*2.5,a,-PI/2);
  }else{
   b.box(m.coal,side*2.857,1.77,z,.075,1.88,1.88);
   b.plate(m.ao,side*2.812,1.65,z,2.4,2.4,a);
   for(const s of sides){
    b.box(m.bronze,side*2.836,1.76,z+s*.98,.093,2.45,.012);
    b.box(m.gilt,side*2.785,1.75,z+s*.98,.012,.28,.012);
   }
  }
  const lx=stand?x:side*2.19,ly=stand?4.42:3.785;
  b.add(geoCylinder,m.iron,lx,ly+.095,z,.316,.21,.316);
  b.add(geoCylinder,m.light,lx,ly-.016,z,.23,.018,.23);
  b.plate(m.warm,lx,.015,z,stand?2.38:1.92,stand?2.38:2.42,0,-PI/2);
  const shaft=card(parent,m.shaft.clone(),stand?2.3:2.45,ly-.1,lx,ly*.5,z);
  const glow=card(parent,m.glow.clone(),1.42,.93,lx,ly-.045,z);
  works.push({p,g,faces,play,art,shaft,glow,texture:null,phase:'idle',weight:0});
 }
 for(let i=0;i<5;i++){
  const part=group(scene),b=batch(part),hi=FRONT-i*6.88,lo=hi-6.88;const far=farGallery(scene,exhibits.slice(4*i,4*i+4),atlasMat,lo,hi);gallery.push({part,far,hi,lo});
  shell(b,2.92,lo,hi,4,2);
  for(let j=-13;j<=13;j++)b.box(m.coal,j*.142,3.946,(lo+hi)/2,.085,.106,6.88);
  for(let k=0;k<2;k++){
    const z=hi-(k+.5)*3.44;
    b.box(m.iron,0,3.87,z,1.84,.1,.235);b.box(m.light,0,3.812,z,1.73,.021,.134);
    for(const s of sides){
     b.box(m.bronze,s*1.36,3.872,z,.044,.12,3.43);
     b.box(m.iron,s*2.73,2,z-1.71,.26,4,.16);
     b.box(m.light,s*2.589,2.025,z-1.71,.03,3.52,.028);
     b.plate(m.glow,s*2.567,2.05,z-1.71,.64,4.85,-s*PI/2);
    }
  }
  for(let id=4*i;id<4*i+4;id++)display(part,b,exhibits[id]);
  b.finish();
 }
 {
  const b=batch(salon);shell(b,5.86,DOOR,END,4.95,5);arch(b,END,5.86,-1);
  rotunda(salon,b,-1.88,3.94);
  for(const p of exhibits.slice(20))display(salon,b,p);
  b.finish();
 }
 // Clone only the salon's own house lights. The edge of the exit and the blue room are never dimmed.
 const house=new Map(),replaceable=new Set([m.light,m.gilt,m.warm,m.glow,m.wall,m.slab]);
 salon.traverse(o=>{
  if(!o.material||!replaceable.has(o.material))return;
  if(!house.has(o.material)){
   const clone=o.material.clone();house.set(o.material,clone);
  }
  o.material=house.get(o.material);
 });
 function dimHouse(amount){
  for(const [original,copy] of house){
   copy.color.copy(original.color).multiplyScalar(1-amount*(original.isMeshStandardMaterial ? .36 : .71));
   if(original.transparent)copy.opacity=original.opacity*(1-.42*amount);
  }
 }
 const leaves=[];
 {
  const b=batch(doors);
  for(const s of sides){
   b.box(m.coal,s*4.46,2.475,DOOR,2.82,4.95,.31);
   for(let i=0;i<31;i++)b.box(m.iron,s*(3.13+.086*i),2.45,DOOR+.165,.04,4.9,.14);
   for(const x of [3.08,3.28,5.48]){
    b.box(m.bronze,s*x,2.475,DOOR+.21,.085,4.95,.087);
    b.box(m.light,s*x,2.475,DOOR+.264,.024,4.93,.02);
   }
   b.box(m.ice,s*3.09,1.84,DOOR-.18,.035,3.67,.03);
   const leaf=group(doors,s*1.525,0,DOOR);
   mesh(leaf,cube,m.steel,0,2.475,0).scale.set(3.05,4.95,.125);
   const geo=new T.PlaneGeometry(3.05,4.95),uv=geo.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setX(j,(uv.getX(j)+(s===1?1:0))*.5);
   mesh(leaf,geo,lettering,0,2.475,.064);
   mesh(leaf,cube,m.bronze,-s*1.521,2.475,.069).scale.set(.008,4.95,.022);
   leaves.push({leaf,s});
  }
  b.box(m.black,0,4.35,DOOR-.11,6.12,1.29,.18);
  b.box(m.ice,0,3.72,DOOR-.216,6.13,.018,.03);
  b.box(m.iron,0,.008,DOOR,6.08,.015,.25);
  for(const pad of pads){
    const {x,z,side}=pad;
    b.add(round,m.bronze,x,1.65,z-.059*side,.67,.91,.09);
    b.add(round,m.black,x,1.65,z-.009*side,.62,.86,.018);
    const button=card(doors,actions.door0,.52,.52,x,1.65,z+.013*side,side>0?0:PI);
    button.userData={kind:'door',side};buttons.push(button);
  }
  b.finish();
 }
 return {lobby,gallery,salon,doors,buttons,works,leaves,actions,atlas,dimHouse};
}

// Engraved front plaque, with a neutral face and a focused face.
function plaqueFace(m,focused){
 return m.basic(0xffffff,{map:texture(768,114,(c,w,h)=>{
  c.fillStyle=focused?'#263c50':'#1a2532';c.fillRect(0,0,w,h);
  c.lineWidth=3;c.strokeStyle=focused?'#b9e7fb':'#667e92';c.strokeRect(7,7,w-14,h-14);
  c.strokeStyle=focused?'#759fb4':'#344a5f';c.strokeRect(14,14,w-28,h-28);
  c.fillStyle=focused?'#e2f7ff':'#c1d3e0';
  c.beginPath();c.moveTo(70,40);c.lineTo(84,57);c.lineTo(70,74);c.lineTo(56,57);c.closePath();c.fill();
  c.textAlign='center';c.textBaseline='middle';c.font='500 31px system-ui, sans-serif';
  c.fillText('IN MEMORY OF TIM BERGLING',w*.536,h/2,595);
 })});
}
export function buildVault(scene,m){
 const g=group(scene),b=batch(g),z=CASE;
 const hw=4.52,h=3.72,mid=-14.4;
 b.box(m.black,0,h+.09,mid,hw*2,.18,10.8);
 for(const s of sides){
  b.box(m.steel,s*(hw+.09),h/2,mid,.18,h,10.8);
  for(let j=0;j<6;j++){
   const cz=DOOR-.9-j*1.8;
   b.plate(m.blue,s*(hw-.012),h/2,cz,1.79,h,-s*PI/2);
   b.box(m.steel,s*(hw-.052),h/2,cz-.89,.104,h,.05);
   b.box(m.ice,s*(hw-.11),2,cz-.89,.019,2.91,.014);
  }
  for(const y of [.1,h-.16]){
   b.box(m.iron,s*4.415,y,mid,.214,.18,10.8);
   b.box(m.ice,s*4.285,y,mid,.045,.028,10.8);
  }
  b.box(m.ice,s*3.78,.006,mid,.02,.01,10.8);
  b.box(m.steel,s*4.14,h-.09,mid,.21,.19,10.8);
 }
 b.box(m.steel,0,h/2,-19.89,9.05,h,.18);
 for(let j=-2;j<=2;j++){
  b.plate(m.blue,j*1.808,h/2,-19.787,1.794,h);
  b.box(m.steel,j*1.808-.902,h/2,-19.738,.044,h,.1);
 }
 for(let j=-1;j<=1;j++)for(let i=0;i<5;i++)b.plate(m.skylight,j*2.66,h-.129,DOOR-1.09-i*2.13,2.612,2.067,0,PI/2);
 b.plate(m.ao,0,.015,z,5.45,4.73,0,-PI/2);b.plate(m.cool,0,.019,z,5.91,5.67,0,-PI/2);
 b.add(round,m.steel,0,.25,z,2.72,.44,2.04);b.add(round,m.iron,0,.051,z,2.79,.099,2.12);
 b.box(m.ice,0,.435,z,2.741,.024,2.059);b.box(m.black,0,.48,z,2.78,.059,2.09);
 b.box(m.steel,0,3.06,z,2.8,.13,2.1);b.box(m.skylight,0,2.988,z,2.55,.02,1.86);
 for(const s of sides){
  b.plate(m.glass,0,1.742,z+s*.99,2.66,2.49,s===1?0:PI);
  b.plate(m.glass,s*1.33,1.742,z,1.98,2.49,s*PI/2);
  for(const y of [.55,2.93]){
   b.box(m.iron,0,y,z+s*.99,2.74,.052,.058);b.box(m.iron,s*1.33,y,z,.058,.052,1.98);
  }
  for(const k of sides){
   b.box(m.iron,s*1.33,1.78,z+k*.99,.054,2.63,.054);
   b.box(m.ice,s*1.287,1.75,z+k*.957,.018,2.29,.018);
   b.plate(m.frost,s*1.284,1.72,z+k*.937,.64,3.2);
  }
 }
 b.finish();
 const lamp=new T.PointLight(0x87dfff,14,6,2);lamp.position.set(-1.7,2.7,z+1.8);g.add(lamp);
 const stone=group(g,0,1.74,z);
 const faces=[plaqueFace(m,false),plaqueFace(m,true)];
 const backing=mesh(g,round,m.steel,0,.266,z+1.056);backing.scale.set(1.84,.259,.052);
 const plaque=card(g,faces[0],1.82,.246,0,.266,z+1.086);
 plaque.userData.kind='plaque';
 return {g,stone,lamp,plaque,faces};
}

// Distant bays share one compact UV atlas. Each segment is a single static
// geometry; no glow layers, expensive metallic shaders or labels at that range.
function farGallery(parent,items,atlasMat,lo,hi){
 const g=group(parent),positions=[],uv=[],color=[],indices=[];
 function quad(points,hex,id=-1){
  const start=positions.length/3,col=new T.Color(hex);
  for(const v of points){positions.push(...v);color.push(col.r,col.g,col.b)}
  if(id<0){for(let j=0;j<4;j++)uv.push(.01,.01)}
  else{
   const u=(id%5)/5,v=1-Math.floor(id/5)/5;
   uv.push(u+.002,v-.198,u+.198,v-.198,u+.198,v-.002,u+.002,v-.002);
  }
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 function wall(s,x,y0,y1,z0,z1,c,id=-1){
  const u=s>0?z0:z1,v=s>0?z1:z0;
  quad([[x*s,y0,u],[x*s,y0,v],[x*s,y1,v],[x*s,y1,u]],c,id);
 }
 function light(x0,x1,z0,z1,y,c){
  quad([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],c);
 }
 light(-2.92,2.92,lo,hi,4,0x141414);
 for(const s of sides){
   wall(s,2.917,0,4,lo,hi,0x29272a);wall(s,2.74,.135,.172,lo,hi,0xffd294);
   light(s*2.43,s*2.5,lo,hi,3.85,0xffe4ca);light(s*2.39,s*2.44,lo,hi,.01,0xccaa77);
 }
 for(const a of items){
   wall(a.side,2.69,.95,2.49,a.z-.77,a.z+.77,0xffffff,a.id);
   wall(a.side,2.595,.25,3.78,a.z-1.72,a.z-1.68,0xffe2b8);
   if(a.side<0)light(-.86,.86,a.z-.06,a.z+.06,3.81,0xffe2b8);
 }
 const bg=new T.BufferGeometry();bg.setIndex(indices);
 bg.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 bg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 bg.setAttribute('color',new T.Float32BufferAttribute(color,3));
 const far=mesh(g,bg,atlasMat);far.frustumCulled=true;
 return g;
}

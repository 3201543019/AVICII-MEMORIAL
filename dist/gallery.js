// Position along the main aisle decreases as the visitor walks toward the blue room.
const galleryStart=600, bayDepth=344, hallHalf=292, salonHalf=586
const foyerEdge=galleryStart+10*bayDepth,foyerEnd=foyerEdge+904,foyerHalf=476
const startZ=foyerEdge+730
const standLayout=[
 // Release number, position, angle toward the aisle, cover width.
 [20,-409,-242,22,105],[21,-212,-166,13,112],
 [22,0,-90,0,128],
 [23,212,-166,-13,112],[24,409,-242,-22,105]
]
const stands=[],flights=[]
const preferStill=matchMedia('(prefers-reduced-motion:reduce)')
const tribute='<img src="mark.svg" alt=""><img class="name" src="name.svg" alt="Avicii"><span>In memory of Tim Bergling</span>'

function floatingSet(i){
 const parts=[]
 flights.push({parts,offset:i*2.357,rate:.00117+.000023*(i%7),amp:i>=20?5.6:5})
 return (node,sign=1)=>{
   parts.push({node,sign})
   return node
 }
}
function floatArt(time){
 const t=preferStill.matches?0:time
 for(const f of flights){
   const v=t*f.rate+f.offset
   const h=preferStill.matches?0:Math.sin(v)*f.amp+Math.sin(v*2+.8)*.56
   for(const {node,sign} of f.parts){
     if(node.style.display==='none'||gallery.hidden)continue
     const delta=sign*h
     if(node.surface)node.surface.y=node.surface.rest+delta
     if(mobile)continue
     if(node.lift!==undefined&&Math.abs(delta-node.lift)<.06)continue
     node.lift=delta
     node.style.translate='0px '+delta.toFixed(2)+'px'
   }
 }
}
function sleeve(i,w,x,y,z,angle,carry){
 const a=albums[i],img='<img draggable="false" alt="'+a.title+'" src="'+a.cover+'">'
 const piece=carry(mobile?mobile.playButton(i):plane('sleeve',w,w,x,y,z,angle,0,img+'<span class="action">'+icon('play')+'</span>'))
 piece.surface={x,y,z,w,rest:y,s:Math.sin(angle*Math.PI/180),c:Math.cos(angle*Math.PI/180)}
 piece.dataset.id=i
 panels.push(piece)
 if(mobile)return
 const reflection=carry(plane('mirror',w,w,x,330-y,z,angle,0,img),-1)
 reflection.setAttribute('aria-hidden','true')
}
function shell(hw,start,end,ceiling,kind){
 const h=end-start,mid=(start+end)/2
 plane('floor speckle '+kind,hw*2+2,h+1,0,165,mid,0,90)
 plane('lid '+kind,hw*2+2,h+1,0,ceiling,mid,0,-90)
 for(const sign of [-1,1]){
   plane('line',3.6,h-6,sign*(hw-46),ceiling+6,mid,0,-90)
   plane('line',1.3,h-6,sign*(hw-61),ceiling+6,mid,0,-90)
   plane('line',2,h-4,sign*(hw-56),162,mid,0,90)
   plane('line',1.3,h-4,sign*(hw-65),162,mid,0,90).style.opacity=.36
 }
}
function portal(z,hw,ceiling,front){
 const height=165-ceiling,mid=(165+ceiling)/2,sideWidth=hw-hallHalf
 const angle=front?0:180,sign=front?1:-1
 for(const s of [-1,1]){
   plane('lines portal-wing',sideWidth+2,height+1,(hallHalf+sideWidth/2)*s,mid,z,angle)
   plane('portal-rim',22,402,s*(hallHalf+11),-36,z+sign*3,angle)
   plane('line',3,395,s*(hallHalf+3),-34,z+sign*5,angle)
   plane('line',1,390,s*(hallHalf+18),-34,z+sign*5,angle)
   plane('line',2,height,s*(hw-39),mid,z+sign*5,angle)
   plane('line',.9,height,s*(hw-51),mid,z+sign*5,angle)
   plane('portal-foot',110,336,s*(hallHalf+6),161,z+sign*110,0,90)
 }
 plane('portal-crown speckle',hallHalf*2+44,-234-ceiling,(0),(-234+ceiling)/2,z+sign*3,angle,0,
   front?'<img src="name.svg" alt="Avicii">':'<img src="mark.svg" alt="">')
 plane('line',hallHalf*2+7,3,0,-233,z+sign*5,angle)
 plane('line',hallHalf*2+42,1.2,0,-247,z+sign*5,angle)
 plane('seam',hallHalf*2,18,0,163,z,0,90)
}
function foyer(){
 shell(foyerHalf,foyerEdge,foyerEnd,-330,'lobby')
 portal(foyerEdge,foyerHalf,-330,true)
 // The dedication faces the visitor looking back from the hall.
 plane('backdrop speckle',foyerHalf*2+1,497,0,-82,foyerEnd,180)
 for(const s of [-1,1]){
   plane('lines',144,496,s*404,-82,foyerEnd-3,180)
   for(const v of [323,348,455])plane('line',v===323?4:1,490,s*v,-82,foyerEnd-9,180)
   const mid=(foyerEnd+foyerEdge)/2
   plane('foyer-side speckle',906,497,s*foyerHalf,-82,mid,-90)
   for(let j=0;j<3;j++){
     const center=foyerEdge+148+j*305
     plane('arch-panel',257,496,s*(foyerHalf-4),-82,center,-90)
     for(const d of [-1,1])plane('line',2.2,473,s*(foyerHalf-6),-78,center+d*130,-s*90)
     plane('wash',205,300,s*(foyerHalf-30),162,center,0,90)
   }
 }
 plane('tribute',640,470,0,-55,foyerEnd-9,180,0,tribute)
 plane('mirror',250,116,0,437,foyerEnd-8,180,0,'<img alt="" src="mark.svg">')
 plane('halo',532,532,0,-318,foyerEdge+396,0,-90)
 plane('wash',708,660,0,161,foyerEdge+397,0,90)
 plane('medallion',312,312,0,160,foyerEdge+226,0,90,'<img src="mark.svg" alt="">')
}
function corridor(){
 // Five shorter sections avoid one very long perspective texture.
 if(!mobile)for(let j=0;j<5;j++){
   const p=galleryStart+2*j*bayDepth
   shell(hallHalf,p,p+bayDepth*2,-235,'aisle')
   for(const s of [-1,1])plane('wall-base',bayDepth*2+1,404,s*(hallHalf+3),-35,p+bayDepth,-90)
 }
 for(let j=0;j<10;j++){
   const z=foyerEdge-(j+.5)*bayDepth
   if(!mobile)plane('ceiling-slot',188,20,0,-232,z,0,-90)
   for(const s of [-1,1]){
     const i=2*j+(s>0?1:0),a=albums[i],r=-s*90
     locations[i]={x:-s*24,z,yaw:s*Math.PI/2}
     const carry=floatingSet(i)
     if(!mobile){
       plane('wall gallery-bay speckle',bayDepth+.55,401,s*hallHalf,-35,z,-90,0,
         '<div class="bay"><div class="sconce"></div></div>').id='bay-'+i
       plane('wash',206,274,s*(hallHalf-22),163,z,0,90)
       carry(plane('shadow',150,150,s*(hallHalf-6),-6,z,r))
     }
     beam(i,s*(hallHalf-51),z,true)
     sleeve(i,154,s*(hallHalf-17),-8,z,r,carry)
     if(!mobile)plane('plaque',295,59,s*(hallHalf-8),114,z,r,0,a.title+'<small>'+a.year+'</small>')
   }
 }
}
function stand(i,cx,cz,angle,size){
 const hero=i===22,album=albums[i]
 const a=angle*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a)
 const w=size+23,d=hero?88:79,top=hero?82:74
 const project=(u,v)=>[cx+u*cs+v*sn,cz+v*cs-u*sn]
 function part(cls,W,H,u,y,v,rotate=0,tilt=0,html=''){
   const [x,z]=project(u,v)
   return plane(cls,W,H,x,y,z,angle+rotate,tilt,html)
 }
 stands.push({i,cx,cz,cs,sn,w,d})
 const [x,z]=project(0,hero?289:248)
 locations[i]={x,z,yaw:-a}
 const carry=floatingSet(i)
 beam(i,cx,cz,false)
 if(mobile){
   for(const side of [1,-1]){
     const [fx,fz]=project(0,side*4.2)
     sleeve(i,size,fx,-7,fz,angle+(side>0?0:180),carry)
   }
   return
 }
 part('foot',w*2,205,0,163,0,0,90)
 part('marble speckle',w,d,0,top,0,0,90)
 part('plinth-light',size*.89,6,0,top-1,0,0,90)
 for(const side of [-1,1]){
   const sideAngle=side>0?0:180
   part('pillar stand-title speckle'+(hero?' hero':''),w,165-top,0,(165+top)/2,side*d/2,sideAngle,0,
     album.title+'<small>'+album.year+'</small>')
   part('pillar speckle',d,165-top,side*w/2,(165+top)/2,0,side*90)
   part('mirror',w,165-top,0,165+(165-top)/2,side*d/2,sideAngle).style.background='linear-gradient(#ffe1a252,#111 12%,#09090a)'
   const [fx,fz]=project(0,side*4.2)
   sleeve(i,size,fx,-7,fz,angle+sideAngle,carry)
   carry(part('marble',8.4,size,side*size/2,-7,0,side*90))
   carry(part('marble',size,8.4,0,-7+side*size/2,0,0,-90*side))
 }
}
function salon(){
 if(mobile){standLayout.forEach(v=>stand(...v));return}
 shell(salonHalf,threshold,galleryStart,-330,'salon')
 portal(galleryStart,salonHalf,-330,false)
 for(const s of [-1,1]){
   plane('wall-base',1503,500,s*(salonHalf+4),-82,-150,-90)
   for(let j=0;j<5;j++){
     const z=450-j*300
     plane('arch-panel salon-panel speckle',301,497,s*salonHalf,-82,z,-90)
     if(j!==4)plane('line',1.4,483,s*(salonHalf-2),-80,z-150,-90*s)
     plane('wash',190,270,s*(salonHalf-30),161,z,0,90)
   }
 }
 plane('halo',794,790,0,-314,-187,0,-90)
 plane('floor-inlay',940,790,0,160,-188,0,90)
 standLayout.forEach(v=>stand(...v))
}
function room(){
 buildDoors()
 if(!mobile)foyer()
 corridor()
 salon()
}

function allowed(X,Z){
 const u=Math.abs(X)
 if(Z>foyerEnd-43||Z<-1948)return false
 if(Z>foyerEdge+31)return u<foyerHalf-43
 if(Z>galleryStart-31)return u<hallHalf-52
 if(Z>threshold+52){
   if(u>salonHalf-44)return false
   for(const s of stands){
     const dx=X-s.cx,dz=Z-s.cz
     const a=Math.max(0,Math.abs(dx*s.cs-dz*s.sn)-s.w/2)
     const b=Math.max(0,Math.abs(dx*s.sn+dz*s.cs)-s.d/2)
     if(a*a+b*b<19*19)return false
   }
   return true
 }
 if(Z>threshold-54)return u<openWidth-31
 return u<410&&!(u<178&&Math.abs(Z-caseZ)<140)
}

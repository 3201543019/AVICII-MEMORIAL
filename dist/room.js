const caseZ=-1778,threshold=-900,doorHalfWidth=305
const doors=[],switches=[],lightGroups=[]
let animateStone,openWidth=0,second=false,opening=false,doorTravel=0,lastSlide=0,doorFocus=null
function switchPanel(x,z,side){
 const node=mobile?mobile.doorButton():plane('door-pad '+(side>0?'gold-pad':'blue-pad'),79,112,x,0,z,side>0?0:180,0,
  '<button type="button" tabindex="-1" aria-label="Open sliding wall"><span class="door-icon"><i></i><i></i></span></button><span class="free-prompt">Click</span>')
 const button=mobile?node:node.querySelector('button')
 switches.push({x,z,side,node,button})
 button.onclick=e=>{if(e.detail===0&&here)toggleDoor()}
}
function buildDoors(){
 switchPanel(-401,-866,1)
 switchPanel(377,-927,-1)
 if(mobile)return
 const graphic='<div class="tribute">'+tribute+'</div>'
 for(const side of [-1,1]){
   const offset=side*doorHalfWidth/2,leaf=side<0?'left':'right'
   const panel=plane('door speckle '+leaf,doorHalfWidth+.3,496,offset,-82,threshold)
   panel.innerHTML=graphic
   const back=plane('door reverse '+leaf,doorHalfWidth+.3,378,offset,-20,threshold-3,180)
   const reflection=plane('door-glow '+leaf,128,116,side*64,453,threshold,0,0,'<img src="mark.svg" alt="">')
   doors.push({panel,back,reflection,side})
   plane('lines portal-wing',284,496,side*446,-82,-883,180)
   plane('lines backing',284,496,side*446,-82,-895)
   plane('lines reveal',151,382,side*379,-20,-902)
   plane('brass-jamb',32,496,side*323,-82,-877)
   for(const k of [306,334,510,558])plane('line',k===306?4:1.4,491,side*k,-82,-874)
   plane('door-edge',43,373,side*305,-20,-897,-90*side)
   plane('exit-wall',150,380,side*379,-20,-915,180)
   plane('light-blue',3,367,side*307,-18,-919,180)
 }
 plane('lintel',612,127,0,-267,-913)
 plane('sill',613,36,0,163,-897,0,90)
 plane('sill',613,25,0,-201,-928,0,-90)
}
function moveLeaves(width){
 const changed=(openWidth===0)!==(width===0)
 openWidth=width
 for(const {panel,back,reflection,side} of doors){
   const center=side*(width+doorHalfWidth/2)
   panel.style.transform='translate3d('+center+'px,-82px,-900px) translate(-50%,-50%)'
   back.style.transform='translate3d('+center+'px,-20px,-903px) rotateY(180deg) translate(-50%,-50%)'
   reflection.style.transform='translate3d('+side*(width+64)+'px,453px,-900px) translate(-50%,-50%)'
   panel.hidden=back.hidden=reflection.hidden=width>=doorHalfWidth
 }
 if(changed)updateVisibility()
}
function setDoorState(on){
 opening=on;lastSlide=performance.now()
 for(const pad of switches){
   pad.node.classList.toggle('lit',on)
   pad.button.setAttribute('aria-label',(on?'Close':'Open')+' sliding wall')
   pad.button.setAttribute('aria-expanded',String(on))
 }
}
function toggleDoor(){
 setDoorState(!opening)
 updateVisibility()
}
function resetDoors(){
 setDoorState(false);doorTravel=0;moveLeaves(0)
}
function updateChamber(time){
 const step=clamp((time-lastSlide)/1750,0,.45)
 lastSlide=time
 const next=clamp(doorTravel+(opening?step:-step),0,1)
 if(next!==doorTravel){
   const gap=doorHalfWidth*next*next*(3-2*next)
   // Closing pauses before the leaves touch the visitor, then resumes once clear.
   if(opening||Math.abs(z-threshold)>57||gap>Math.abs(x)+32){
     doorTravel=next;moveLeaves(gap)
   }
 }
 if(!mobile&&!annex.hidden)animateStone(time)
 const inside=z<threshold-8
 if(second!==inside){
   second=inside;document.body.classList.toggle('chamber',inside)
 }
}
function aimDoor(target){
 if(doorFocus===target)return
 if(doorFocus)doorFocus.node.classList.remove('direct')
 doorFocus=target
 $('doorCue').hidden=!target
 $('reticle').classList.toggle('switching',!!target)
 if(target){
   target.node.classList.add('direct')
   $('doorCue').lastElementChild.textContent=mode==='touch'?'Tap':'Click'
 }
}
function findDoor(){
 const dx=Math.sin(yaw),dz=-Math.cos(yaw)
 if(Math.abs(dz)<.0001)return null
 for(const pad of switches){
   if(dz*pad.side>=0)continue
   const t=(pad.z-z)/dz
   if(t<=0||t>1500)continue
   if(Math.hypot(x+dx*t-pad.x,t*Math.tan(pitch))<=36)return pad
 }
 return null
}
function buildChamber(){
 const blue=plane
 const z=caseZ, far=-1980
 // A dropped glass ceiling, cool metal rooms and the main light box.
 blue('blue-floor speckle',908,1086,0,165,-1440,0,90,'<img class="leads" src="cables.svg" alt="">')
 blue('blue-roof',910,1084,0,-207,-1440,0,-90)
 for(const a of [0,180])blue('sky',807,893,0,a?-201:-201.55,-1415,a,-90)
 blue('blue-wall rear speckle',908,374,0,-20,far)
 blue('cornice',912,21,0,-192,far+6)
 blue('rear-pipe',890,5,0,-159,far+8)
 blue('switchbox',42,25,325,57,far+5,0,0,'<b></b><b></b><b></b>')
 for(const s of [-1,1]){
   for(let k=0;k<4;k++){
     blue('blue-wall side speckle',271.5,375,s*452,-20,-1039-k*271,-90)
   }
   blue('corner',19,370,s*439,-20,far+9)
   blue('corner',18,371,s*446,-20,-1962,-90*s)
   blue('rear-pipe side-pipe',1080,5,s*447,-159,-1440,-90)
   blue('cornice',1084,25,s*448,-193,-1440,-90*s)
   blue('streak',58,477,s*101,159,-1449,0,90)
 }
 // Loosely suspended wire at the far side of the light box.
 for(let j=0;j<2;j++){
  const svg='<svg viewBox="0 0 860 80" preserveAspectRatio="none"><path d="M0 8 Q310 '+(j?66:47)+' 860 3"/></svg>'
  blue('sag',860,58,0,-170,-1720-j*145,0,0,svg)
 }
 // Cabinet floor, lower rim, black chrome base and contact shadows.
 blue('pool',561,452,0,162,z,0,90)
 blue('pedestal-top',268,202,0,119,z,0,90)
 blue('glass-top',265,198,0,-134,z,0,-90)
 for(let s of [-1,1]){
   const ry=s>0?0:180
   blue('podium speckle',270,46,0,142,z+s*101,ry)
   blue('podium side speckle',202,46,s*135,142,z,90*s)
   blue('bloom-blue',263,15,0,161,z+s*110,0,90)
   blue('glass face',266,254,0,-7,z+s*99,ry)
   blue('glass inside',266,254,0,-7,z+s*98,ry+180)
   blue('glass flank',198,254,s*133,-7,z,90*s)
   blue('glass inside',198,254,s*132,-7,z,-90*s)
   // Black top braces and fine bright strips inside the frame.
   for(let [y,h] of [[-188,4],[-141,9],[-133,3],[118,3]]){
     for(let direction of [0,180]){
       blue(y===-133?'glass-edge':'rail',270,h,0,y,z+s*100,ry+direction)
       blue(y===-133?'glass-edge':'rail',203,h,s*133,y,z,90*s+direction)
     }
   }
   for(let t of [-1,1]){
     let px=s*133,pz=z+t*99
     for(const a of [0,90,180,-90]){
       blue('strut',3.6,310,px,-35,pz,a)
       blue('emit',1.9,247,s*124,-5,z+t*92,a)
     }
     blue('hardware',9,7,s*132,-138,z+t*101,t>0?0:180)
   }
 }
 animateStone=sculpture(caseZ)
}
function beam(id,cx,cz,atWall){
 if(mobile){lightGroups.push({id,cx,cz,atWall,level:-1});return}
 const elements=[],tone=albums[id].tone
 const r=atWall?-Math.sign(cx)*90:0
 function light(cls,...args){
   const node=plane(cls,...args)
   node.style.setProperty('--tone',tone)
   elements.push(node)
   return node
 }
 const ceiling=atWall?-225:-306
 light('luminaire',49,49,cx,ceiling,cz,0,-90)
 light('lamp-glow',168,168,cx,ceiling+2,cz,0,-90)
 const span=atWall?239:186
 const cone=light('light-fan',span,-ceiling,cx,ceiling/2,cz,r)
 light('light-wash',span*1.36,300,cx,157,cz,0,90)
 lightGroups.push({id,cx,cz,cone,ceiling,tone,wall:document.getElementById("bay-"+id),atWall,elements,level:-1,bearing:null})
}
function updateLights(){
 for(const l of lightGroups){
   const d=Math.hypot(x-l.cx,z-l.cz)
   const weight=l.atWall?clamp((370-d)/180,0,1):clamp((546-d)/242,0,1)
   if(!mobile&&weight>0){
     const a=Math.atan2(x-l.cx,z-l.cz)
     if(l.bearing!==a){
       l.bearing=a
       l.cone.style.transform='translate3d('+l.cx+'px,'+l.ceiling/2+'px,'+l.cz+'px) rotateY('+a+'rad) translate(-50%,-50%)'
     }
   }
   const level=Math.round(weight*weight*(3-2*weight)*32)/32
   if(level===l.level)continue
   l.level=level
   if(mobile)continue
   for(const n of l.elements){
     n.hidden=level===0
     if(level)n.style.setProperty('--strength',level)
   }
   for(const p of panels)if(+p.dataset.id===l.id){
     p.style.setProperty('--tone',l.tone)
     p.style.setProperty('--strength',level)
     p.classList.toggle('close',level>.1)
   }
   if(l.wall){
     l.wall.style.setProperty('--tone',l.tone)
     l.wall.style.setProperty('--strength',level)
   }
 }
}

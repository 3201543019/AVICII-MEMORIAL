'use strict'
const $=id=>document.getElementById(id)
const icon=name=>'<svg><use href="#'+name+'"/></svg>'
const music=$('music'), dialog=$('dialog'), view=$('view'), world=$('world')
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
let here=false, x=0,z=startZ,yaw=0,pitch=0,focal=850,look=null,stickX=0,stickY=0
const gallery=document.createElement('div'),annex=document.createElement('div')
world.append(gallery,annex)
let mobile=null,built=false
let surfaceGroup=gallery
const surfaces=[]
// Remove offscreen layers before the browser splits and sorts the transformed planes.
// The extra border keeps luminous edges visible just outside the camera.
function clipSurfaces(){
 const sin=Math.sin(yaw),cos=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch)
 const fw=[sin*cp,-sp,-cos*cp],right=[cos,0,sin],down=[sin*sp,cp,-cos*sp]
 const side=(axis,scale,sign)=>fw.map((v,i)=>scale*v+sign*axis[i])
 const w=innerWidth/(2*focal),h=innerHeight/(2*focal)
 const edges=[fw,side(right,w,1),side(right,w,-1),side(down,h,1),side(down,h,-1)]
 for(const o of surfaces){
   if(o.parent.hidden)continue
   const X=o.x-x,Z=o.z-z
   let outside=false
   for(const [a,b,c] of edges){
     if(a*X+b*o.y+c*Z+Math.abs(a)*o.dx+Math.abs(b)*o.dy+Math.abs(c)*o.dz<0){
       outside=true;break
     }
   }
   if(outside!==o.outside){
     o.node.style.display=outside?'none':''
     o.outside=outside
   }
 }
}
// Skip a room entirely when the doorway is closed or outside the field of view.
function updateVisibility(){
 if(mobile)return
 const wide=Math.hypot(innerWidth,innerHeight)*.5/focal
 const toward=Math.cos(yaw)*Math.cos(pitch)
 const limit=wide/Math.hypot(1,wide)
 annex.hidden=(z>threshold&&openWidth===0&&!opening)||(z>threshold+36&&toward < -limit)
 gallery.hidden=z<threshold-44&&toward > limit
 clipSurfaces()
}
const keys=new Set(),locations=[],panels=[]
// World coordinates are centimetres, measured from eye height at the centre.
function plane(cls,w,h,x,y,z,ry=0,rx=0,html=''){
 const div=document.createElement('div')
 div.className='plane '+cls
 if(!/^(door |door-glow|light-fan|sculpture)/.test(cls)){
   const pad=/line|light|halo|glow|sleeve|shadow/.test(cls)?60:18
   const a=ry*Math.PI/180,s=Math.abs(Math.sin(a)),c=Math.abs(Math.cos(a))
   const d=rx?h/2:0
   surfaces.push({node:div,parent:surfaceGroup,x,y,z,outside:false,
     dx:c*w/2+s*d+pad,dy:(rx?0:h/2)+pad,dz:s*w/2+c*d+pad})
 }
 const k=cls==='sleeve'?3:1
 w*=k;h*=k
 div.style.cssText='width:'+w+'px;height:'+h+'px;transform:translate3d('+x+'px,'+y+'px,'+z+'px) rotateY('+ry+'deg) rotateX('+rx+'deg) scale('+(1/k)+') translate(-50%,-50%)'
 div.innerHTML=html
 surfaceGroup.append(div)
 return div
}
// Input events can arrive faster than the display. Commit only the latest pose per frame.
let poseChanged=false,lightsChanged=true,lastFloat=-Infinity
function draw(){
 poseChanged=false
 if(mobile){mobile.dirty=true;return}
 updateVisibility()
 $('camera').style.transform='translateZ('+focal+'px) rotateX('+pitch+'rad) rotateY('+yaw+'rad) translate3d('+(-x)+'px,0,'+(-z)+'px)'
}
function resize(){
 stopInput()
 focal=Math.min(innerWidth*.79,Math.max(innerHeight*.91,innerWidth*.54))
 if(mobile){if(here)mobile.resize()}
 else view.style.perspective=focal+'px'
 draw()
}
function reset(){
 stopInput();resetDoors();clearAim();walked=0;second=false;lightsChanged=true
 $('swipe').hidden=false
 document.body.classList.remove("chamber","travelling")
 x=0;z=startZ;yaw=0;pitch=0;draw()
}
function visit(i){
 const l=locations[i]
 x=l.x;z=l.z;yaw=l.yaw;pitch=0
 stopInput();dialog.close();draw();clearAim();lightsChanged=true
 if(mode!=="touch")capture()
 $('swipe').hidden=true
}
let mode='touch',ignoreEscape=0,aim=null,focused=null,walked=0
let last=0,loop
function setMode(next){
 mode=next
 document.body.classList.toggle('touch',mode==='touch')
 if(mode!=='touch')stopTouch()
 document.body.classList.toggle('free',mode==='free')
 $('hint-look').textContent=mode==='free'?'Click to look':'Mouse to look'
 $('hint-esc').hidden=mode==='free'
 $('hint-aim').textContent=mode==='free'?'Click play':'Aim and click'
 if(mode==='free')document.body.classList.remove('travelling')
 if(mode!=='locked')clearAim()
}
function capture(){
 if(!here||dialog.open||mode==='locked')return
 document.activeElement?.blur()
 if(!view.requestPointerLock){setMode('relative');return}
 setMode('relative')
 try{
   const pending=view.requestPointerLock()
   if(pending)pending.catch(()=>{if(here&&mode==='relative')setMode('relative')})
 }catch{setMode('relative')}
}
function unlock(){
 stopInput()
 if(document.pointerLockElement===view)document.exitPointerLock()
 clearAim()
 if(mode!=='touch')setMode('free')
 keys.clear()
}
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===view){
   if(!here||dialog.open){document.exitPointerLock();return}
   setMode('locked')
 }else if(here&&mode!=='touch'){
   ignoreEscape=performance.now()+480
   setMode('free');keys.clear()
 }
})
document.addEventListener('mousemove',e=>{
 if(!here||dialog.open||mode==='touch'||mode==='free')return
 if(mode!=='locked'&&!view.contains(e.target))return
 if(!e.movementX&&!e.movementY)return
 const k=.0018
 yaw+=e.movementX*k;pitch=clamp(pitch-e.movementY*k,-1.12,1.12)
 poseChanged=true
})
function clearAim(){
 aimDoor(null)
 if(aim)aim.classList.remove('aim')
 if(focused)focused.classList.remove('focused')
 aim=focused=null
 $('reticle').classList.remove('over')
 $('playCue').hidden=true
}
// Intersect the camera's central ray with the actual plane of each sleeve.
// Test the frontmost hit in local artwork coordinates so that even from the
// side, looking past a nearer stand cannot activate a hidden work.
function findCover(){
 const dx=Math.sin(yaw),dz=-Math.cos(yaw)
 let nearest=740,cover=null,button=false
 for(const p of panels){
   const r=p.surface
   const denom=dx*r.s+dz*r.c
   if(denom>=-.00001)continue
   const t=((r.x-x)*r.s+(r.z-z)*r.c)/denom
   if(t<=0||t>=nearest)continue
   if(z<galleryStart&&r.z>galleryStart&&Math.abs(x+(galleryStart-z)*dx/dz)>hallHalf)continue
   if(z>galleryStart&&r.z<galleryStart&&Math.abs(x+(galleryStart-z)*dx/dz)>hallHalf)continue
   const u=(x+t*dx-r.x)*r.c-(z+t*dz-r.z)*r.s
   const v=-t*Math.tan(pitch)-r.y
   if(Math.abs(u)>r.w/2||Math.abs(v)>r.w/2)continue
   nearest=t;cover=p;button=Math.hypot(u,v)<=17.5
 }
 return {cover,button}
}
function updateCue(){
 const cue=$('playCue')
 cue.hidden=!aim
 if(!aim)return
 const selected=+aim.dataset.id===active
 const playing=selected&&!music.paused&&!music.ended&&!failed
 const label=playing?'Pause':'Play'
 cue.innerHTML=icon(playing?'pause':'play')+'<span>'+label+'</span>'
 cue.setAttribute('aria-label',label+' '+albums[+aim.dataset.id].title)
}
// Sight changes the highlight only. Sound always starts from an explicit input.
function aimUpdate(){
 if(mode==='free'||dialog.open||document.hidden||(mode!=='touch'&&!document.hasFocus())){
   if(doorFocus||aim||focused)clearAim()
   return
 }
 const {cover,button}=z>threshold?findCover():{cover:null,button:false}
 aimDoor(cover?null:findDoor())
 if(cover!==focused){
   if(focused)focused.classList.remove('focused')
   focused=cover
   if(cover)cover.classList.add('focused')
 }
 const target=button?cover:null
 if(aim!==target){
   if(aim)aim.classList.remove('aim')
   aim=target
   if(aim)aim.classList.add('aim')
   $('reticle').classList.toggle('over',!!aim)
   updateCue()
 }
}
function useAim(){
 const hit=z>threshold?findCover():null
 if(hit?.button)selectArt(+hit.cover.dataset.id)
 else if(!hit?.cover&&findDoor())toggleDoor()
}
$('doorCue').onclick=()=>{
 if(here&&!dialog.open&&doorFocus&&findDoor()===doorFocus)toggleDoor()
}
$('playCue').onclick=()=>{
 if(!here||dialog.open||!aim)return
 const hit=findCover()
 if(hit.button&&hit.cover===aim)selectArt(+aim.dataset.id)
}
// Integrate on key transitions as well as display frames so a short tap
// between slow frames still moves the correct distance.
function motion(){
 const now=performance.now(),dt=Math.min(.55,(now-last)/1000)
 last=now
 if(here&&!dialog.open&&dt>0){
   const pressed=code=>Number(keys.has(code))
   const forward=pressed('KeyW')-pressed('KeyS')+pressed('ArrowUp')-pressed('ArrowDown')-stickY
   const across=pressed('KeyD')-pressed('KeyA')+stickX
   const spin=pressed('ArrowRight')-pressed('ArrowLeft')
   if(spin||forward||across){
     yaw+=spin*dt*1.52
     const rate=dt*(pressed('ShiftLeft')||pressed('ShiftRight')?710:420)/Math.max(1,Math.hypot(forward,across))
     const dx=rate*(Math.sin(yaw)*forward+Math.cos(yaw)*across)
     const dz=rate*(-Math.cos(yaw)*forward+Math.sin(yaw)*across)
     const n=Math.ceil(rate/10)||1
     for(let j=0;j<n;j++){
       if(allowed(x+dx/n,z))x+=dx/n
       if(allowed(x,z+dz/n))z+=dz/n
     }
     walked+=Math.hypot(dx,dz)
     if(walked>360&&mode!=='free')document.body.classList.add('travelling')
     poseChanged=true
     if(forward||across)lightsChanged=true
   }
 }
}
function frame(){
 if(!here)return
 loop=requestAnimationFrame(frame)
 if(document.hidden||dialog.open)return
 const time=performance.now()
 if(mobile&&time-mobile.last<31)return
 motion()
 if(poseChanged)draw()
 if(lightsChanged){updateLights();lightsChanged=false}
 if(!mobile||time-lastFloat>=32){
   floatArt(time);lastFloat=time
 }
 aimUpdate()
 updateChamber(time)
 if(mobile)mobile.paint(time)
}
// Independent pointer IDs let the visitor steer and turn at the same time.
const joy=$('joystick')
let steering=null
function useTouch(){
 if(mode==='touch')return
 if(document.pointerLockElement===view)document.exitPointerLock()
 setMode('touch')
}
function directArt(target){
 return target.closest('.pocket-play')||target.closest('.action')?.closest('.sleeve')||null
}
view.onpointerdown=e=>{
 if(!here||dialog.open||e.button!==0)return
 document.activeElement?.blur()
 if(e.pointerType==='mouse'){
   if(mode==='free'||mode==='touch'){
     const p=directArt(e.target)
     if(e.target.closest('.door-pad'))toggleDoor()
     else if(p)selectArt(+p.dataset.id)
     else capture()
   }else useAim()
   return
 }
 if(look)return
 useTouch()
 const nearCenter=Math.hypot(e.clientX-innerWidth/2,e.clientY-innerHeight/2)<=26
 const art=directArt(e.target),pad=e.target.closest('.door-pad')
 // The left half is reserved for movement and direct taps on visible controls.
 if(e.clientX<innerWidth/2&&!art&&!pad&&!nearCenter)return
 look={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,art,pad,nearCenter,
       canLook:e.clientX>=innerWidth/2,moved:false}
 view.setPointerCapture(e.pointerId)
}
view.onpointermove=e=>{
 if(!look||look.id!==e.pointerId)return
 const dx=e.clientX-look.x,dy=e.clientY-look.y
 if(Math.hypot(dx,dy)>7)look.moved=true
 if(look.moved&&look.canLook){
   const rate=2.12/Math.min(1100,innerWidth)
   yaw=look.yaw+dx*rate
   pitch=clamp(look.pitch-dy*rate,-1.1,1.1)
   poseChanged=true
   $('swipe').hidden=true
 }
}
view.onpointerup=e=>{
 if(!look||look.id!==e.pointerId)return
 const tap=look
 look=null
 if(tap.moved||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>7||!here||dialog.open)return
 if(tap.pad)toggleDoor()
 else if(tap.art)selectArt(+tap.art.dataset.id)
 else if(tap.nearCenter)useAim()
}
view.onpointercancel=view.onlostpointercapture=e=>{
 if(look?.id===e.pointerId)look=null
}
$('capture').onclick=capture
const directionButtons=[$('moveUp'),$('moveRight'),$('moveDown'),$('moveLeft')]
function setDirection(u,v){
 if(stickX===u&&stickY===v)return
 stickX=u;stickY=v
 const on=[v<0,u>0,v>0,u<0]
 directionButtons.forEach((button,i)=>button.classList.toggle('pressed',on[i]))
}
function steer(e){
 const {left,top,width,height}=steering.bounds
 const dx=(e.clientX-left)/width-.5,dy=(e.clientY-top)/height-.5
 if(Math.hypot(dx,dy)<.105){setDirection(0,0);return}
 // Wide cardinal zones and narrower diagonal zones for a thumb sliding around the rim.
 const u=Math.abs(dx)>.58*Math.abs(dy)?Math.sign(dx):0
 const v=Math.abs(dy)>.58*Math.abs(dx)?Math.sign(dy):0
 setDirection(u,v)
}
joy.onpointerdown=e=>{
 if(steering||!here||dialog.open||e.button!==0)return
 e.preventDefault()
 useTouch();motion()
 steering={id:e.pointerId,bounds:joy.getBoundingClientRect()}
 joy.setPointerCapture(e.pointerId)
 steer(e)
}
joy.onpointermove=e=>{if(steering?.id===e.pointerId)steer(e)}
joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{
 if(steering?.id!==e.pointerId)return
 if(e.type==='pointerup')motion()
 steering=null;setDirection(0,0)
}
function stopTouch(){
 steering=null;look=null;setDirection(0,0)
}
function stopInput(){
 keys.clear();stopTouch();last=performance.now()
}
window.onkeydown=e=>{
 if(dialog.open||e.ctrlKey||e.metaKey||e.altKey)return
 if(!here){
 if(e.code==='Enter'&&e.target===document.body)enter()
 return
 }
 if(e.code==='Escape'){
   if(e.repeat||performance.now()<ignoreEscape)return
   if(mode==='locked'||mode==='relative'){unlock();return}
   if(!$('player').hidden)stopMusic();else leave()
   return
 }
 if(e.code==='KeyE'&&!e.repeat&&doorFocus){toggleDoor();return}
 if(e.code==='KeyC'&&!e.repeat){$('collection').click();return}
 if(e.code==='KeyM'&&!e.repeat){$('sound').click();return}
 if(e.code==='KeyP'&&!e.repeat&&active!==null){tracklist();return}
 if(e.code==='KeyF'&&!e.repeat){$('full').click();return}
 if(e.code==='Space'&&active!==null&&(mode==='locked'||e.target===document.body)){e.preventDefault();toggle();return}
 if(e.target===$('seek')&&e.code.startsWith('Arrow'))return
 if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code)){
  e.preventDefault();if(!keys.has(e.code)){motion();keys.add(e.code)}
 }
}
window.onkeyup=e=>{if(keys.has(e.code)){motion();keys.delete(e.code)}}
window.onblur=stopInput
window.addEventListener('pagehide',stopInput)
document.addEventListener('visibilitychange',stopInput)
window.addEventListener('resize',resize)
let fade
function enter(e){
 if(here)return
 const touch=e?.pointerType==='touch'||e?.pointerType==='pen'||pocketDevice||
   (e?.pointerType!=='mouse'&&window.navigator?.maxTouchPoints>0)
 if(!built){
   if(touch){
     window.entranceArt?.(false)
     mobile=createPocket()
   }
   room()
   if(!mobile){surfaceGroup=annex;buildChamber()}
   built=true
 }
 here=true
 if(mobile)window.entranceArt?.(false)
 $('hall').hidden=false;document.body.classList.add('visiting')
 resize();reset()
 if(touch)setMode('touch')
 else capture()
 $('home').classList.add('away');$('home').inert=true
 if(mobile)$('home').hidden=true
 else fade=setTimeout(()=>{$('home').hidden=true;window.entranceArt?.(false)},700)
 last=performance.now()
 loop=requestAnimationFrame(frame)
}
function leave(){
 unlock();clearAim();document.body.classList.remove("chamber","travelling","free")
 clearTimeout(fade);cancelAnimationFrame(loop);here=false;keys.clear();stopMusic()
 $('hall').hidden=true;$('home').hidden=false;$('home').inert=false
 document.body.classList.remove('visiting')
 $('home').classList.remove('away')
 mobile?.release()
 window.entranceArt?.(true)
}
$('leave').onclick=leave;$('enter').onclick=enter
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}
}
document.onfullscreenchange=()=>{
 $('full').innerHTML=icon(document.fullscreenElement?'contract':'expand')
 $('full').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen')
}
let sound=false,context,volume,active=null,track=0,failed=false
// Slow, quiet harmonics for the entrance. The bed fades before a preview starts.
function ambience(on){
 if(on&&!context&&window.AudioContext){
 context=new AudioContext()
 volume=context.createGain();volume.gain.value=0;volume.connect(context.destination)
 ;[110,164.81,220.3,277.18,329.63,493.88].forEach((hz,i)=>{
 const osc=context.createOscillator(),g=context.createGain(),mod=context.createOscillator(),depth=context.createGain()
 osc.frequency.value=hz;mod.frequency.value=.053+i*.014;depth.gain.value=.018
 mod.connect(depth).connect(g.gain);g.gain.value=.03;osc.connect(g).connect(volume)
 mod.start();osc.start()
 })
 }
 if(volume){
 if(on)context.resume()
 volume.gain.setTargetAtTime(on?.58:0,context.currentTime,on?.7:.085)
 }
}
function setSound(enabled){
 sound=enabled;music.muted=!sound
 $('sound').classList.toggle('on',sound)
 $('soundtext').textContent=sound?'Sound on':'Sound off'
 $('sound').setAttribute('aria-label',sound?'Turn sound off':'Turn sound on')
 ambience(sound&&active===null)
}
$('sound').onclick=()=>setSound(!sound)
function song(){return albums[active].songs[track]}
function refresh(){
 updateCue()
 const running=!music.paused&&!music.ended&&!failed
 $('toggle').setAttribute('aria-label',running?'Pause':'Play')
 $('toggle').innerHTML=icon(running?'pause':'play')
 panels.forEach(el=>{
 const selected=active!==null&&+el.dataset.id===active
 el.classList.toggle('current',selected)
 if(mobile)el.setAttribute('aria-label',(selected&&running?'Pause ':'Play ')+albums[+el.dataset.id].title)
 el.lastElementChild.innerHTML=icon(selected&&running?'pause':'play')
 })
 if(active===null)return
 $('now').querySelector('small').textContent=failed?'Unavailable · View details':albums[active].title+' · Preview'
}
function resume(){
 setSound(true)
 failed=false
 music.play().catch(err=>{
 if(err.name!=='AbortError'&&active!==null){failed=true;refresh()}
 })
}
function toggle(){
 if(active===null)return
 if(music.paused||music.ended||failed)resume()
 else music.pause()
}
function selectArt(i){
 if(active===i)toggle()
 else play(i,0)
}
function play(i,j){
 active=i;track=j
 $('player').hidden=false;$('guide').hidden=true;$('swipe').hidden=true
 document.body.classList.add('listening')
 $('now').querySelector('strong').textContent=song().title
 $('now').querySelector('img').src=albums[i].cover
 music.src=song().url
 progress();resume();refresh()
}
function advance(delta){
 let i=active,j=track+delta
 if(j<0){i=(i+albums.length-1)%albums.length;j=albums[i].songs.length-1}
 if(j>=albums[i].songs.length){i=(i+1)%albums.length;j=0}
 play(i,j)
}
function stopMusic(){
 active=null;music.pause();music.removeAttribute('src');music.load()
 $('player').hidden=true;$('guide').hidden=false;$('swipe').hidden=false
 document.body.classList.remove('listening');refresh();setSound(false)
}
function progress(){
 const n=music.duration?music.currentTime/music.duration*1000:0
 $('seek').value=n;$('seek').style.setProperty('--progress',n/10+'%')
}
music.onplaying=music.onpause=music.onended=refresh
music.ontimeupdate=progress
$('seek').oninput=()=>{if(music.duration)music.currentTime=music.duration*$('seek').value/1000;progress()}
$('toggle').onclick=toggle
$('previous').onclick=()=>advance(-1)
$('skip').onclick=()=>advance(1)
$('stop').onclick=stopMusic
function show(content){
 unlock()
 keys.clear();$('panel').innerHTML=content
 dialog.showModal();dialog.scrollTop=0
}
$('collection').onclick=()=>{
 const list=albums.map((a,i)=>{
   const section=i===0?'<h3>Gallery hallway</h3>':i===20?'<h3>Featured stands</h3>':''
   const where=i<20?(i%2?'Right':'Left')+' wall':i===22?'Center stand':'Exhibition stand'
   return section+'<div class="row"><button data-visit="'+i+'"><img alt="" loading="lazy" decoding="async" src="'+a.cover+'"><span>'+a.title+'<small>'+a.year+' · '+where+'</small></span></button><button aria-label="Play '+a.title+'" data-album="'+i+'">'+icon('play')+'</button></div>'
 }).join('')
 show('<h2>Collection</h2><p class="collection-copy">Choose a cover to visit its display or press play to listen here.</p>'+list)
}
function tracklist(){
 const a=albums[active]
 show('<img src="'+a.cover+'" alt=""><h2>'+a.title+'</h2><p>'+a.kind+' · '+a.year+' · Featured previews</p><p class="note">'+a.note+'</p>'+a.songs.map((t,j)=>'<div class="row"><button data-song="'+j+'">'+icon(track===j&&!music.paused?'pause':'play')+'<span>'+t.title+'</span></button></div>').join('')+'<a href="'+song().link+'" target="_blank" rel="noopener">Listen to '+song().title+' on Apple Music</a>')
}
$('now').onclick=$('songs').onclick=tracklist
$('dismiss').onclick=()=>dialog.close()
dialog.onclose=()=>{
 if(!dialog.open)$('panel').innerHTML=''
 stopInput()
 if(mobile)mobile.dirty=true
}
dialog.onclick=e=>{
 const b=e.target.closest('button')
 if(!b){
 if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
 return
 }
 const d=b.dataset
 if(d.visit!==undefined)visit(+d.visit)
 if(d.album!==undefined){dialog.close();play(+d.album,0)}
 if(d.song!==undefined){dialog.close();if(+d.song===track)toggle();else play(active,+d.song)}
}

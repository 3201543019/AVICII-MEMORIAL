import {newPose,exhibits,pads,move,slide,clamp,DOOR} from './layout.js';
import {listenHistory} from './listen.js';
import {article} from './dedication.js';
import {showByPreview,insideHall} from './show-cues.js';
const $=id=>document.getElementById(id), music=$('music'), dialog=$('dialog'), view=$('view'),joy=$('joystick');
const icon=name=>'<svg><use href="#'+name+'"/></svg>';
let engine,pose=newPose(),here=false,mode='free',busy=false,lost=false,animation,last=0,walked=0;
const keys=new Set();
let turn=null,steer=null,ax=0,ay=0,focus=null,sliding=false,ignoreEsc=0;
let dx=0,dy=0,stamp=0;
const query=new URLSearchParams(location.search);
const readSetting=(name,base)=>{try{return localStorage.getItem('museum:'+name)||base}catch{return base}};
const save=(name,value)=>{try{localStorage.setItem('museum:'+name,value)}catch{}};
let sensitivity=clamp(Number(readSetting('look',1))||1,.3,2),quality=readSetting('quality','auto');
const diagnostics=query.has('stats');
const history=listenHistory(albums,(()=>{try{return sessionStorage}catch{return null}})());
const cueFor=showByPreview(albums);
let pendingPreview=null,confirmedPreview=null,previewRunning=false;
if(diagnostics)$('metrics').hidden=false;
function setMode(next){
 mode=next;document.body.classList.toggle('touch',next==='touch');document.body.classList.toggle('free',next==='free');
 $('hint-look').textContent=mode==='locked'?'Mouse to look':'Drag to look';
 $('hint-esc').hidden=mode!=='locked';
 $('hint-aim').textContent=mode==='locked'?'Aim and click':'Click play';
}
function stopInput(){
 keys.clear();turn=steer=null;dx=dy=ax=ay=0;last=performance.now();
 for(const b of joy.querySelectorAll('button'))b.classList.remove('pressed');
}
function unlock(){
 stopInput();if(document.pointerLockElement===view)document.exitPointerLock();
 if(mode!=='touch')setMode('free');
}
function capture(){
 if(!here||dialog.open||busy||lost||mode==='locked')return;
 try{view.requestPointerLock?.()?.catch(()=>setMode('free'))}catch{setMode('free')}
}
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===view){
  if(!here||dialog.open)document.exitPointerLock();else setMode('locked');
 }else if(here&&mode!=='touch'){setMode('free');stopInput();ignoreEsc=performance.now()+400}
});
function adjusted(x,y,rate){dx+=x*rate*sensitivity;dy+=y*rate*sensitivity}
document.addEventListener('mousemove',e=>{
 if(here&&mode==='locked'&&!dialog.open)adjusted(e.movementX,e.movementY,.00165);
});
function applyHit(hit){
 if(!here||busy||lost||dialog.open)return;
 if(hit?.kind==='door')pose.open=!pose.open;
 if(hit?.kind==='plaque')readDedication('scene');
 if(hit?.kind==='memory')readMemory();
 if(hit?.kind==='art'&&hit.button)selectArt(hit.id);
}
const lookAt=(x,y)=>engine?.aim(2*x/innerWidth-1,1-2*y/innerHeight);
view.addEventListener('pointerdown',e=>{
 if(!here||dialog.open||busy||e.button!==0||lost||turn)return;
 if(e.pointerType==='mouse'&&mode==='locked'){applyHit(engine.aim());return}
 if(e.pointerType!=='mouse')setMode('touch');
 turn={id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,moved:false,mouse:e.pointerType==='mouse'};
 try{view.setPointerCapture(e.pointerId)}catch{/* A simultaneous mouse-lock transition may release this pointer. */}
});
view.addEventListener('pointermove',e=>{
 if(turn?.id!==e.pointerId||mode==='locked')return;
 const x=e.clientX,y=e.clientY;
 if(Math.hypot(x-turn.x,y-turn.y)>6)turn.moved=true;
 if(turn.moved&&(turn.mouse||turn.x>=innerWidth*.45)){
  adjusted(x-turn.px,y-turn.py,turn.mouse?.003:2.22/Math.min(1080,innerWidth));$('swipe').hidden=true;
 }
 turn.px=x;turn.py=y;
});
view.addEventListener('pointerup',e=>{
 if(e.pointerId!==turn?.id)return;
 const tap=turn;turn=null;if(tap.moved||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)return;
 const hit=lookAt(e.clientX,e.clientY);
 if(hit?.button||hit?.kind==='door'||hit?.kind==='plaque'||hit?.kind==='memory')applyHit(hit);
 else if(tap.mouse)capture();
});
view.onpointercancel=view.onlostpointercapture=e=>{if(e.pointerId===turn?.id)turn=null};
function thumb(e){
 const b=steer.bounds,u=2*(e.clientX-b.left)/b.width-1,v=2*(e.clientY-b.top)/b.height-1,len=Math.hypot(u,v);
 ax=len<.16?0:u/Math.max(.7,len);ay=len<.16?0:v/Math.max(.7,len);
 const state=[ay<-.25,ax<-.25,ax>.25,ay>.25];
 joy.querySelectorAll('button').forEach((btn,i)=>btn.classList.toggle('pressed',state[i]));
}
joy.onpointerdown=e=>{
 if(steer||!here||dialog.open||busy||lost)return;e.preventDefault();
 setMode('touch');steer={id:e.pointerId,bounds:joy.getBoundingClientRect()};try{joy.setPointerCapture(e.pointerId)}catch{}thumb(e);
};
joy.onpointermove=e=>{if(steer?.id===e.pointerId)thumb(e)};
joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{
 if(steer?.id!==e.pointerId)return;steer=null;ax=ay=0;
 joy.querySelectorAll('button').forEach(b=>b.classList.remove('pressed'));
};
$('readCue').onclick=()=>{if(focus?.kind==='plaque'||focus?.kind==='memory')applyHit(focus)};
$('playCue').onclick=$('doorCue').onclick=()=>applyHit(engine?.aim());
$('capture').onclick=capture;
function visit(i){
 Object.assign(pose,exhibits[i].visit);
 stopInput();dialog.close();$('swipe').hidden=true;document.body.classList.add('travelling');
 if(mode!=='touch')capture();
}
function updateCue(){
 const target=focus?.kind==='art'&&focus.button?focus:null;
 $('playCue').hidden=!target;
 $('doorCue').hidden=focus?.kind!=='door';
 const reading=focus?.kind==='plaque'||focus?.kind==='memory';
 $('readCue').hidden=!reading;
 $('readCue').textContent=focus?.kind==='memory'?'Read song titles':'Read dedication';
 $('reticle').classList.toggle('reading',reading);
 $('reticle').classList.toggle('over',!!target);$('reticle').classList.toggle('switching',focus?.kind==='door');
 if(target){
  const playing=active===target.id&&!music.paused&&!music.ended&&!failed;
  const label=playing?'Pause':'Play';
  $('playCue').innerHTML=icon(playing?'pause':'play')+'<span>'+label+'</span>';
  $('playCue').setAttribute('aria-label',label+' '+albums[target.id].title);
 }
 if(focus?.kind==='door')$('doorCue').lastElementChild.textContent=pose.open?'Close wall':'Open wall';
}
function tick(now){
 if(!here)return;
 animation=requestAnimationFrame(tick);
 if(document.hidden||dialog.open||lost||busy||!engine)return;
 const dt=clamp((now-last)/1000,0,.165);last=now;
 const pressed=k=>Number(keys.has(k));
 const side=pressed('KeyD')-pressed('KeyA')+ax,forward=pressed('KeyW')-pressed('KeyS')+pressed('ArrowUp')-pressed('ArrowDown')-ay;
 const smooth=1-Math.exp(-dt*34);
 pose.yaw+=dx*smooth+(pressed('ArrowRight')-pressed('ArrowLeft'))*dt*1.65;
 pose.pitch=clamp(pose.pitch-dy*smooth,-1.23,1.23);dx*=1-smooth;dy*=1-smooth;
 const rate=dt*((keys.has('ShiftLeft')||keys.has('ShiftRight'))?6.9:3.95)/Math.max(1,Math.hypot(side,forward));
 const s=Math.sin(pose.yaw),c=Math.cos(pose.yaw);
 if(side||forward){
  move(pose,rate*(s*forward+c*side),rate*(-c*forward+s*side),pose.gap);
  walked+=rate;if(walked>2.25)document.body.classList.add('travelling');
 }
 slide(pose,dt);
 const old=focus;
 const playing=previewRunning&&!music.paused&&!music.ended&&!failed&&music.currentSrc===confirmedPreview?.url;
 const show=playing?confirmedPreview.show:null;
 try{focus=engine.render(pose,now,active,playing,show?{show,seconds:music.currentTime}:null)}catch(err){fail(err);return}
 if(old?.id!==focus?.id||old?.kind!==focus?.kind||old?.button!==focus?.button||sliding!==pose.open){sliding=pose.open;updateCue()}
 if(diagnostics&&now-stamp>450){
  stamp=now;const {tier,width,height,fps,calls,triangles,textures}=engine.info;
  $('metrics').textContent=tier+' · '+width+'×'+height+' · '+fps+' fps · '+calls+' draws · '+triangles+' tris · '+textures+' textures';
 }
}
function notice(text,action=false){
 $('notice').hidden=!text;$('noticeText').textContent=text;$('lite').hidden=!action;
}
function fail(err){
 console.warn('Museum renderer unavailable:',err);busy=false;lost=true;unlock();
 notice('3D graphics are unavailable. You can still explore in compatibility mode.',true);
}
async function enter(e){
 if(here||busy)return;
 here=busy=true;lost=false;pose=newPose();walked=0;focus=null;
 const touch=e.pointerType==='touch'||e.pointerType==='pen'||pocketDevice;
 setMode(touch?'touch':'free');$('hall').hidden=false;
 document.body.classList.add('visiting');$('home').hidden=true;window.entranceArt(false);
 notice('Preparing the gallery…');
 try{
  const {createEngine}=await import('./engine.js');if(!here)return;
  engine=createEngine($('render'),albums,()=>{lost=true;unlock();notice('Graphics paused. Waiting for recovery…',true)},()=>{lost=false;last=performance.now();notice('')});
  engine.heard(history.entries());
  engine.quality(quality);engine.render(pose,performance.now(),null,false);
  busy=false;notice('');stopInput();updateCue();animation=requestAnimationFrame(tick);
  if(!touch&&navigator.userActivation?.isActive)capture();
 }catch(err){fail(err)}
}
function leave(){
 here=false;busy=lost=false;cancelAnimationFrame(animation);
 unlock();stopMusic();notice('');document.body.classList.remove('visiting','travelling','touch','free');
 $('hall').hidden=true;$('home').hidden=false;
 if(engine){
  engine.dispose();engine=null;
  const old=$('render');old.replaceWith(old.cloneNode(false));
 }
 window.entranceArt(true);
}
$('leave').onclick=leave;$('enter').onclick=enter;
window.addEventListener('resize',()=>{stopInput();engine?.resize()});
window.addEventListener('blur',stopInput);
document.addEventListener('visibilitychange',()=>{stopInput();engine?.resetClock()});
window.addEventListener('pagehide',e=>{stopInput();if(!e.persisted)engine?.dispose()});
window.addEventListener('keydown',e=>{
 if(!here||dialog.open||busy||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Escape'){if(performance.now()<ignoreEsc||e.repeat)return;if(mode==='locked')unlock();else if(active!==null)stopMusic();else leave();return}
 if(e.code==='KeyC'&&!e.repeat)$('collection').click();
 if(e.code==='KeyG'&&!e.repeat)$('settings').click();
 if(e.code==='KeyE'&&!e.repeat&&(focus?.kind==='door'||focus?.kind==='plaque'||focus?.kind==='memory'))applyHit(focus);
 if(e.code==='KeyM'&&!e.repeat)$('sound').click();
 if(e.code==='KeyF'&&!e.repeat)$('full').click();
 if(e.code==='KeyP'&&!e.repeat&&active!==null)tracklist();
 if(e.code==='Space'&&!e.repeat&&active!==null&&e.target===document.body){e.preventDefault();toggle()}
 if(e.target===$('seek')&&e.code.startsWith('Arrow'))return;
 if(/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)){keys.add(e.code);e.preventDefault()}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
$('settings').onclick=()=>{
 show('<h2>Settings</h2><label class="setting">Graphics<select id="quality">'+['auto','low','medium','high'].map(q=>'<option value="'+q+'">'+q[0].toUpperCase()+q.slice(1)+'</option>').join('')+'</select></label><label class="setting">Look sensitivity <output id="gain"></output><input type="range" id="sensitivity" min="0.3" max="2" step="0.05"></label><p>Auto adjusts resolution and reflections to your device. Use Low on older phones.</p><p>Move with WASD or the directional pad. Drag to look, or click the scene to capture the mouse. Esc releases it. Aim and click or tap a play symbol to listen.</p><a href="./fallback.html?mobile=1">Open compatibility version</a>');
 $('quality').value=quality;$('sensitivity').value=sensitivity;$('gain').textContent=sensitivity.toFixed(2)+'×';
 $('quality').onchange=e=>{quality=e.target.value;save('quality',quality);engine?.quality(quality)};
 $('sensitivity').oninput=e=>{sensitivity=Number(e.target.value);save('look',sensitivity);$('gain').textContent=sensitivity.toFixed(2)+'×'};
};
if(query.has('test'))Object.defineProperty(window,'museumTest',{value:{
 get pose(){return pose},get stats(){return engine?.info},get focus(){return focus?.kind==='door'?{kind:'door'}:focus},get listening(){return engine?.listening},get concert(){return engine?.concert},get heard(){return history.entries()},get active(){return active},get mode(){return mode},get lost(){return lost},
 go(at){Object.assign(pose,at);stopInput()},visit,collection:albums
}});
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
 if(active===null)return
 $('now').querySelector('small').textContent=failed?'Unavailable · View details':albums[active].title+' · Preview'
}
function resume(){
 if(active!==null&&!pendingPreview&&!confirmedPreview){
  const url=song().url;pendingPreview={i:active,j:track,url,show:cueFor(url)};
 }
 setSound(true)
 failed=false
 const request=pendingPreview;
 music.play().catch(err=>{
 if(err.name!=='AbortError'&&active!==null&&pendingPreview===request){pendingPreview=null;failed=true;refresh()}
 })
}
function toggle(){
 if(active===null)return
 if(music.paused||music.ended||failed)resume()
 else music.pause()
}
function selectArt(i){
 if(active===i&&!music.ended&&!failed)toggle()
 else play(i,0)
}
function play(i,j){
 previewRunning=false;confirmedPreview=null;
 active=i;track=j
 $('player').hidden=false;$('guide').hidden=true;$('swipe').hidden=true
 document.body.classList.add('listening')
 $('now').querySelector('strong').textContent=song().title
 $('now').querySelector('img').src=albums[i].cover
 pendingPreview={i,j,url:song().url,show:cueFor(song().url)};
 music.src=pendingPreview.url
 progress();resume();refresh()
}
function advance(delta){
 let i=active,j=track+delta
 if(j<0){i=(i+albums.length-1)%albums.length;j=albums[i].songs.length-1}
 if(j>=albums[i].songs.length){i=(i+1)%albums.length;j=0}
 play(i,j)
}
function stopMusic(){
 pendingPreview=confirmedPreview=null;previewRunning=false;active=null;music.pause();music.removeAttribute('src');music.load()
 $('player').hidden=true;$('guide').hidden=false;$('swipe').hidden=false
 document.body.classList.remove('listening');refresh();setSound(false)
}
function progress(){
 const n=music.duration?music.currentTime/music.duration*1000:0
 $('seek').value=n;$('seek').style.setProperty('--progress',n/10+'%')
}
music.onerror=()=>{if(active!==null&&music.getAttribute('src')){pendingPreview=null;failed=true;refresh()}};
music.addEventListener('playing',()=>{
 const confirmed=pendingPreview||confirmedPreview;
 if(!confirmed||music.paused||music.ended||music.readyState<2||music.currentSrc!==confirmed.url)return;
 const first=!!pendingPreview;
 pendingPreview=null;confirmedPreview=confirmed;previewRunning=true;
 if(first&&history.record(confirmed.i,confirmed.j))engine?.heard(history.entries());
 if(first&&confirmed.show?.key==='levels'&&insideHall(pose))engine?.levels(performance.now());
});
for(const event of ['pause','ended','waiting','emptied']){
 music.addEventListener(event,()=>{previewRunning=false;refresh()});
}
music.onplaying=refresh
music.ontimeupdate=progress
$('seek').oninput=()=>{if(music.duration)music.currentTime=music.duration*$('seek').value/1000;progress()}
$('toggle').onclick=toggle
$('previous').onclick=()=>advance(-1)
$('skip').onclick=()=>advance(1)
$('stop').onclick=stopMusic
let dedicationFrom=null;
function show(content,section=''){
 unlock()
 keys.clear();$('panel').innerHTML=content
 dialog.dataset.view=section;dialog.removeAttribute('aria-labelledby');
 if(section==='dedication'){dialog.setAttribute('aria-labelledby','dedication-title');dialog.removeAttribute('aria-label')}
 else dialog.setAttribute('aria-label',$('panel').querySelector('h2')?.textContent||'Museum');
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0
}
function readMemory(){
 dedicationFrom='scene';
 show('<article class="memorial-note"><p class="eyebrow">BLUE ROOM</p><h2 id="dedication-title" tabindex="-1">Your listening memory</h2><ol class="memory-list"></ol></article>','dedication');
 for(const {title} of history.entries()){
  const li=document.createElement('li');li.textContent=title;dialog.querySelector('ol').append(li);
 }
 $('dedication-title').focus({preventScroll:true});
}
function readDedication(from){
 dedicationFrom=from;
 show(article(),'dedication');
 // Touch activation can hand focus back to the dialog after the pointer task.
 const title=$('dedication-title');
 title.focus({preventScroll:true});
 requestAnimationFrame(()=>{if(dialog.open&&title.isConnected&&document.activeElement===dialog)title.focus({preventScroll:true})});
}
$('collection').onclick=()=>{
 const list=albums.map((a,i)=>{
   const section=i===0?'<h3>Gallery hallway</h3>':i===20?'<h3>Featured stands</h3>':''
   const where=i<20?(i%2?'Right':'Left')+' wall':i===22?'Center stand':'Exhibition stand'
   return section+'<div class="row"><button data-visit="'+i+'"><img alt="" loading="lazy" decoding="async" src="'+a.cover+'"><span>'+a.title+'<small>'+a.year+' · '+where+'</small></span></button><button aria-label="Play '+a.title+'" data-album="'+i+'">'+icon('play')+'</button></div>'
 }).join('')
 show('<h2>Collection</h2><p class="collection-copy">Choose a cover to visit its display or press play to listen here.</p><button class="dedication-entry" data-dedication>Read the dedication</button>'+list)
}
function tracklist(){
 const a=albums[active]
 show('<img src="'+a.cover+'" alt=""><h2>'+a.title+'</h2><p>'+a.kind+' · '+a.year+' · Featured previews</p><p class="note">'+a.note+'</p>'+a.songs.map((t,j)=>'<div class="row"><button data-song="'+j+'">'+icon(track===j&&!music.paused?'pause':'play')+'<span>'+t.title+'</span></button></div>').join('')+'<a href="'+song().link+'" target="_blank" rel="noopener">Listen to '+song().title+' on Apple Music</a>')
}
$('now').onclick=$('songs').onclick=tracklist
$('dismiss').onclick=()=>dialog.close()
dialog.onclose=()=>{
 if(!dialog.open){
  $('panel').innerHTML='';
  if(dedicationFrom){
   const back=dedicationFrom==='scene'&&!$('readCue').hidden?$('readCue'):$('collection');
   back.focus({preventScroll:true});
  }
  dedicationFrom=null;
 }
 stopInput()
 engine?.resetClock()
}
dialog.onclick=e=>{
 const b=e.target.closest('button')
 if(!b){
 if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
 return
 }
 const d=b.dataset
 if(d.dedication!==undefined){readDedication('collection');return}
 if(d.visit!==undefined){if(engine&&!lost)visit(+d.visit);else{dialog.close();notice('Use compatibility mode to visit this display, or choose Play in Collection.',true)}}
 if(d.album!==undefined){dialog.close();play(+d.album,0)}
 if(d.song!==undefined){dialog.close();if(+d.song===track)toggle();else play(active,+d.song)}
}

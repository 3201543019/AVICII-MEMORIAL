// Shared by the 3D gallery and the classic compatibility renderer.
// The preference is on by default, but Web Audio is only unlocked by an action.
window.createMuseumAudio = function createMuseumAudio(music,button,label){
 const key='museum:sound';
 let enabled=true,inside=false,preview=false,context=null,gain=null,sleep;
 try{enabled=window.localStorage.getItem(key)!=='off'}catch{}
 function paint(){
  music.muted=!enabled;
  button.classList.toggle('on',enabled);
  button.setAttribute('aria-pressed',String(enabled));
  button.setAttribute('aria-label',enabled?'Turn sound off':'Turn sound on');
  label.textContent=enabled?'Sound on':'Sound off';
 }
 function makeBed(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  context=new Audio();
  gain=context.createGain();gain.gain.value=0;gain.connect(context.destination);
  for(const [i,hz] of [110,164.81,220.3,277.18,329.63,493.88].entries()){
   const osc=context.createOscillator(),g=context.createGain(),mod=context.createOscillator(),depth=context.createGain();
   osc.frequency.value=hz;mod.frequency.value=.053+i*.014;depth.gain.value=.018;
   mod.connect(depth).connect(g.gain);g.gain.value=.03;osc.connect(g).connect(gain);
   mod.start();osc.start();
  }
 }
 function ambientWanted(){return enabled&&inside&&!preview}
 function settle(){
  clearTimeout(sleep);
  const on=ambientWanted();
  try{
   if(on&&!context)makeBed();
   if(!context||!gain)return;
   if(on&&context.state!=='running')Promise.resolve(context.resume?.()).catch(()=>{});
   gain.gain.setTargetAtTime(on ? .58 : 0,context.currentTime,on ? .7 : .085);
   if(!on&&context.state!=='suspended'){
    sleep=setTimeout(()=>{
     if(!ambientWanted())Promise.resolve(context.suspend?.()).catch(()=>{});
    },440);
   }
  }catch{/* A blocked or unavailable audio context should never block entry. */}
 }
 button.addEventListener('click',()=>{
  enabled=!enabled;
  try{window.localStorage.setItem(key,enabled?'on':'off')}catch{}
  paint();settle();
 });
 paint(); // No Web Audio and no Apple Music fetch just from loading the page.
 return {
  inside(value){inside=value;settle()},
  preview(value){preview=value;settle()}
 };
};

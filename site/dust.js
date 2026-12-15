// A dense field of individual particles follows overlapping, tapering wave fronts.
(()=>{
const el=document.querySelector('#ribbons'), moving=document.querySelector('#spark')
let ctx,w,h,d,seed,stars=[],paused=false,frame=0
const animate=!pocketDevice && !matchMedia('(prefers-reduced-motion: reduce)').matches
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const normal=()=> (rand()+rand()+rand()+rand()-2)*1.73
function wave(x,v,b){
 let u=x*2-1, t=Math.abs(u),r=u>0?1:-1
 let y=.711-.155*t+.075*Math.sin(t*5.45+1.3*r+.3)*t+.03*u
 if(b===1)y=.74-.23*t-.103*Math.sin(t*5.05+1.65*r+.45)*t
 if(b===2)y=.68-.04*t+.12*Math.sin(6*t+1.2*r-.5)*t
 return y+v*(.035+.122*t)*Math.sin(6*t-.94*r+v*1.2+.55*b)
}
function paint(){
 if(paused)return
 seed=35493;w=innerWidth;h=innerHeight;d=pocketDevice?screenScale(w,h,1.2):Math.min(devicePixelRatio||1,2)
 for (let c of animate?[el,moving]:[el]){
   c.width=Math.floor(w*d);c.height=Math.floor(h*d)
   const surface=c.getContext('2d')
   if(!surface)return
   surface.setTransform(d,0,0,d,0,0)
 }
 ctx=el.getContext('2d');stars=[]
 ctx.globalCompositeOperation='lighter'
 function bloom(x,y,size,a,rgb='255,170,76'){
 const glow=ctx.createRadialGradient(x,y,0,x,y,size)
 glow.addColorStop(0,'rgba('+rgb+','+a+')');glow.addColorStop(.18,'rgba('+rgb+','+a*.46+')');glow.addColorStop(1,'rgba('+rgb+',0)')
 ctx.fillStyle=glow;ctx.fillRect(x-size,y-size,size*2,size*2)
 }
 let scale=Math.min(1.5,Math.max(.75,w/1440)),density=pocketDevice?.28:w<700?.6:1
 let field=ctx.createRadialGradient(w*.5,h*.425,0,w*.5,h*.425,Math.min(h*.56,w*.48))
 field.addColorStop(0,'#100e0a');field.addColorStop(1,'#00000000');ctx.fillStyle=field;ctx.fillRect(0,0,w,h)
 const ink=['#ffe6b5','#da9750','#ffbf63','#ffd696','#fffae6']
 function dot(x,y,s,a,p){
 ctx.globalAlpha=Math.min(1,a);ctx.fillStyle=ink[p];ctx.fillRect(x,y,s,s)
 }
 for(let i=0;i<2200*density;i++){
 let x=rand()*w,y=rand()*h,s=.35+Math.pow(rand(),6)*1.4
 dot(x,y,s,rand()*.45,rand()>.55?0:1)
 }
 for(let j=0;j<3;j++){
 for(let i=0;i<210;i++){
 let x=rand(),t=Math.abs(2*x-1)
 if(t<.28)continue
 ctx.globalAlpha=1
 bloom(x*w,wave(x,normal()*.24,j)*h,h*(.04+rand()*.16),.012*t)
 }
 for(let i=0;i<Math.round([83500,49000,31500][j]*density);i++){
 let x=rand(),t=Math.abs(x*2-1),a=Math.pow(t,.88),v=normal()*.44
 if(rand()>a*1.5)continue
 let wide=rand(),deviation=(wide**6*.155+.002+rand()**4*.025)*(t+.1)
 let y=wave(x,v,j)+normal()*deviation
 if(w<700)y+=.07*t
 let s=(.35+rand()**3*1.3)*scale, bright=(.08+rand()**3*.83)*a*(j==0?1:.69)
 if(rand()<.009){s*=2;bright*=1.7;ctx.globalAlpha=1;bloom(x*w,y*h,s*5,bright*.39)}
 dot(x*w,y*h,s,bright,Math.floor(rand()*5))
 if(i%72===0)stars.push([x*w,y*h,s*1.25,rand()*6.28,rand()*2+1])
 }
 }
 for(let i=0;i<90*density;i++){
 let x=rand()*w,y=rand()*h
 if(Math.abs(x/w-.5)<.21)continue
 ctx.globalAlpha=1;bloom(x,y,rand()**3*10+2,rand()*.36)
 stars.push([x,y,.6+rand()*1.5,rand()*6,1.8])
 }
}
let last=0
function float(time){
 frame=requestAnimationFrame(float)
 if(document.body.classList.contains('visiting')||document.hidden||time-last<40)return
 last=time
 const c=moving.getContext('2d')
 c.clearRect(0,0,w,h);c.fillStyle='#ffdfa3'
 for(let [x,y,s,p,k] of stars){
 let angle=p+time*.00043*k
 c.globalAlpha=(.5+.5*Math.sin(angle))*Math.abs(2*x/w-1)
 c.fillRect(x+8*Math.sin(angle*.53),y+15*Math.cos(angle*.5),s,s)
 }
}
let tid;addEventListener('resize',()=>{clearTimeout(tid);tid=setTimeout(paint,140)})
window.entranceArt=active=>{
 if(active===!paused&&w)return
 paused=!active
 clearTimeout(tid);cancelAnimationFrame(frame)
 if(!active){
   el.width=el.height=moving.width=moving.height=1
   ctx=null;stars=[]
   return
 }
 paint()
 if(animate)frame=requestAnimationFrame(float)
}
window.entranceArt(true)
})()

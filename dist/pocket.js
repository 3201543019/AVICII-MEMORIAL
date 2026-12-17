// A small, bounded framebuffer instead of hundreds of composited CSS planes.
// The layout, floating heights, light trigger distances and ray tests are shared.
const pocketDevice=matchMedia('(pointer: coarse)').matches ||
 (window.navigator?.maxTouchPoints>0 && /Mac|iP(hone|ad|od)|Android/.test(window.navigator.userAgent)) ||
 /[?&]mobile=1(?:&|$)/.test(window.location?.search||'')
function screenScale(w,h,limit=1.5){
 return Math.min(limit,window.devicePixelRatio||1,Math.sqrt(850000/Math.max(1,w*h)),1600/Math.max(1,w,h))
}
function createPocket(){
 const screen=document.createElement('canvas')
 screen.id='pocket'
 screen.setAttribute('aria-label','Memorial gallery')
 view.append(screen)
 const g=screen.getContext('2d',{alpha:false})
 const api={paint,resize,release,playButton,doorButton,dirty:true,last:-Infinity}
 const floor=165, sides=[-1,1], tau=2*Math.PI
 const lights=['#ffe5ae0a','#ffd88919','#ffdb9470','#fff4d5']
 let W,H,K,cy,sy,cp,sp,stone,spin,lastPaint=-Infinity
 const covers=new Map(),buttons=[],wanted=new Set()
 const nameplate=new Image(237,59)
 nameplate.onload=()=>api.dirty=true
 nameplate.src='name.svg'
 function button(cls,html,label){
   const b=document.createElement('button')
   b.className=cls
   b.innerHTML=html
   b.hidden=true
   b.setAttribute('aria-label',label)
   buttons.push(b);view.append(b)
   return b
 }
 function playButton(i){
   const b=button('pocket-play','<span>'+icon('play')+'</span>','Play '+albums[i].title)
   // Sighted visitors use pointerup on the view. This also supports keyboard/VoiceOver.
   b.onclick=e=>{if(e.detail===0&&here&&!dialog.open&&!b.hidden)selectArt(i)}
   return b
 }
 function doorButton(){
   return button('door-pad pocket-switch','<span class="door-icon"><i></i><i></i></span>','Open sliding wall')
 }
 function place(b,p,size){
   if(!visible(p)||p[2]<18)return
   b.shown=true
   b.hidden=false
   const style=b.style,px=Math.round(size)+'px'
   if(style.width!==px)style.width=style.height=px
   style.left=Math.round(p[0]-size/2)+'px'
   style.top=Math.round(p[1]-size/2)+'px'
 }
 function resize(){
   W=Math.max(1,innerWidth);H=Math.max(1,innerHeight)
   const scale=screenScale(W,H)
   const w=Math.max(1,Math.floor(W*scale)),h=Math.max(1,Math.floor(H*scale))
   if(screen.width!==w||screen.height!==h){
     // Avoid allocating a tall portrait buffer at the new landscape width.
     screen.width=1;screen.height=h;screen.width=w
   }
   g?.setTransform(w/W,0,0,h/H,0,0)
   api.dirty=true;api.last=-Infinity
 }
 screen.addEventListener('contextrestored',resize)
 function release(){
   screen.width=screen.height=1
   for(const entry of covers.values())entry.removeAttribute('src')
   covers.clear()
   for(const b of buttons)b.hidden=true
   if(stone){stone.width=stone.height=1;stone=spin=null}
 }
 // Keep only the closest visible covers. The original files remain untouched.
 function prepareArt(){
   const near=[]
   for(const p of panels){
     const r=p.surface
     if((x-r.x)*r.s+(z-r.z)*r.c<0)continue
     const d=Math.hypot(x-r.x,z-r.z)
     if(d>1700 || z<threshold&&openWidth===0)continue
     const q=point(r.x,r.y,r.z)
     if(d>350&&!visible(q,K*105/Math.max(1,q[2])))continue
     near.push({url:albums[p.dataset.id].cover,d})
   }
   near.sort((a,b)=>a.d-b.d)
   wanted.clear()
   for(const item of near){if(wanted.size===8)break;wanted.add(item.url)}
   for(const [url,img] of covers)if(!wanted.has(url)){
     img.removeAttribute('src');covers.delete(url)
   }
   for(const url of wanted)if(!covers.has(url)){
     const img=new Image()
     img.decoding='async';img.onload=()=>api.dirty=true
     covers.set(url,img);img.src=url
   }
 }
 // Project in CSS pixels so the white dot and physical tap targets coincide.
 function point(X,Y,Z){
   const u=X-x,v=Z-z,depth=sy*u-cy*v
   const d=depth*cp-Y*sp,k=K/Math.max(4,d)
   return [W/2+(u*cy+v*sy)*k,H/2+(Y*cp+depth*sp)*k,d]
 }
 function visible(p,pad=0){
   return p[2]>4&&p[0]>=-pad&&p[0]<=W+pad&&p[1]>=-pad&&p[1]<=H+pad
 }
 // Clip against the near plane before submitting geometry to the 2D canvas.
 function path(q){
   let a=q[q.length-1],used=false
   g.beginPath()
   for(const b of q){
     if((a[2]<4)!==(b[2]<4)){
       const t=(4-a[2])/(b[2]-a[2])
       const cut=(j,o)=>o+((a[j]-o)*Math.max(4,a[2])*(1-t)+(b[j]-o)*Math.max(4,b[2])*t)/4
       g.lineTo(cut(0,W/2),cut(1,H/2));used=true
     }
     if(b[2]>=4){g.lineTo(b[0],b[1]);used=true}
     a=b
   }
   g.closePath()
   return used
 }
 function fill(q,color){
   if(!path(q))return
   g.fillStyle=color;g.fill()
 }
 const flat=(a,b,y,l,r)=>[point(a,y,l),point(b,y,l),point(b,y,r),point(a,y,r)]
 const wall=(a,b,t,r,l,h)=>[point(a,l,b),point(t,l,r),point(t,h,r),point(a,h,b)]
 function line(a,b,width,color){
   if(a[2]<4&&b[2]<4)return
   if(a[2]<4||b[2]<4){
     if(a[2]>b[2])[a,b]=[b,a]
     const t=(4-a[2])/(b[2]-a[2])
     a=[W/2+(a[0]-W/2)*(1-t)+(b[0]-W/2)*b[2]*t/4,H/2+(a[1]-H/2)*(1-t)+(b[1]-H/2)*b[2]*t/4,4]
   }
   g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1])
   g.lineWidth=width;g.strokeStyle=color;g.stroke()
 }
 function grad(a,b,...colors){
   const f=g.createLinearGradient(a[0],a[1],b[0],b[1])
   colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
   return f
 }
 function glow(p,size,color,intensity=1,ratio=1){
   if(p[2]<12)return
   const r=Math.min(W*1.6,size*K/p[2])
   if(r<1||!visible(p,r))return
   g.save();g.translate(p[0],p[1]);g.scale(1,ratio)
   const f=g.createRadialGradient(0,0,0,0,0,r)
   f.addColorStop(0,'rgba('+color+','+intensity+')')
   f.addColorStop(.42,'rgba('+color+','+intensity*.32+')')
   f.addColorStop(1,'rgba('+color+',0)')
   g.fillStyle=f;g.fillRect(-r,-r,2*r,2*r);g.restore()
 }
 function word(text,p,size,max,color='#fff5e4',bold=false){
   if(!visible(p,80))return
   const font=K*size/p[2]
   if(font<4||font>210)return
   g.fillStyle=color
   g.font=(bold?'600 ':'')+font+'px Arial, sans-serif'
   g.textAlign='center';g.textBaseline='middle'
   g.fillText(text,p[0],p[1],Math.max(1,K*max/p[2]))
 }
 // Split a tilted image into small affine triangles; subdivide only where depth changes.
 function picture(img,q){
   if(!img||!img.width||!img.height||img.complete===false||img.naturalWidth===0)return
   const w=img===nameplate?237:img.naturalWidth||img.width,h=img===nameplate?59:img.naturalHeight||img.height
   const mid=(a,b)=>{
     const d=(a[2]+b[2])*.5
     const coord=(j,o)=>o+((a[j]-o)*Math.max(a[2],4)+(b[j]-o)*Math.max(b[2],4))/(2*Math.max(4,d))
     return [coord(0,W/2),coord(1,H/2),d]
   }
   function triangle(a,b,c,u,v,du,dv){
     if(Math.min(a[2],b[2],c[2])<4)return
     const xx=(b[0]-a[0])/du,xy=(b[1]-a[1])/du,yx=(c[0]-a[0])/dv,yy=(c[1]-a[1])/dv
     if(Math.abs(xx*yy-yx*xy)<.000001)return
     g.save()
     // Expand the inner edges by a fraction of a pixel to avoid hairline seams.
     const mx=(a[0]+b[0]+c[0])/3,my=(a[1]+b[1]+c[1])/3
     g.beginPath()
     for(const p of [a,b,c]){
       const f=.85/Math.max(1,Math.hypot(p[0]-mx,p[1]-my))
       g.lineTo(p[0]+(p[0]-mx)*f,p[1]+(p[1]-my)*f)
     }
     g.closePath();g.clip()
     g.transform(xx,xy,yx,yy,a[0]-u*xx-v*yx,a[1]-u*xy-v*yy)
     const sx=Math.max(0,Math.min(u,u+du)-2),sy=Math.max(0,Math.min(v,v+dv)-2)
     const sw=Math.min(w-sx,Math.abs(du)+4),sh=Math.min(h-sy,Math.abs(dv)+4)
     if(img===nameplate)g.drawImage(img,0,0,w,h)
     else g.drawImage(img,sx,sy,sw,sh,sx,sy,sw,sh)
     g.restore()
   }
   function tile(a,b,c,d,u,v,du,dv,n){
     const min=Math.min(a[2],b[2],c[2],d[2]),max=Math.max(a[2],b[2],c[2],d[2])
     if(max<4)return
     if(min>=4&&([a,b,c,d].every(p=>p[0]<0)||[a,b,c,d].every(p=>p[0]>W)||[a,b,c,d].every(p=>p[1]<0)||[a,b,c,d].every(p=>p[1]>H)))return
     const err=(p,q)=>Math.abs(p[2]-q[2])*Math.hypot(p[0]-q[0],p[1]-q[1])/Math.max(1,p[2]+q[2])
     const ax=err(a,b)+err(d,c),ay=err(a,d)+err(b,c)
     if(n<6&&(min<4||Math.max(ax,ay)>10)){
       if(ax>ay){
         const e=mid(a,b),f=mid(d,c)
         tile(a,e,f,d,u,v,du/2,dv,n+1);tile(e,b,c,f,u+du/2,v,du/2,dv,n+1)
       }else{
         const e=mid(a,d),f=mid(b,c)
         tile(a,b,f,e,u,v,du,dv/2,n+1);tile(e,f,c,d,u,v+dv/2,du,dv/2,n+1)
       }
     }else{
       triangle(a,b,d,u,v,du,dv);triangle(c,d,b,u+du,v+dv,-du,-dv)
     }
   }
   g.save();path(q);g.clip()
   tile(...q,0,0,w,h,0)
   g.restore()
 }
 function mark(p,width,color='#fff8eb'){
   if(!visible(p,200))return
   const w=width*K/p[2],h=w*100/216
   g.fillStyle=color;g.beginPath()
   for(const sign of sides){
     const edge=p[0]+sign*w/27
     g.moveTo(edge,p[1]-h/2);g.lineTo(edge,p[1]+h/2)
     g.lineTo(p[0]+sign*w/2,p[1]-sign*h/2);g.closePath()
   }
   g.fill()
 }
 function brand(cx,cz,scale,dir){
   const y=-57
   mark(point(cx,y-27*scale,cz),173*scale)
   picture(nameplate,wall(cx-dir*56*scale,cz,cx+dir*56*scale,cz,y+30*scale,y+58*scale))
   word('I N  M E M O R Y  O F  T I M  B E R G L I N G',point(cx,y+88*scale,cz),11.5*scale,298*scale,'#e5d5bb')
 }
 function ribbon(a,b,c,d,col=lights){
   // Endpoints of a light strip and its width vector, in world space.
   for(let i=0;i<4;i++){
     const r=[9,4,1.15,.48][i]
     const edge=(p,s)=>point(p[0]+s*r*c,p[1],p[2]+s*r*d)
     fill([edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)],col[i])
   }
 }
 function ring(Y,Z,radius,thick){
   const q=[]
   for(let i=0;i<=64;i++)q.push(point(Math.cos(i*tau/64)*radius,Y,Z+Math.sin(i*tau/64)*radius))
   for(let i=64;i>=0;i--)q.push(point(Math.cos(i*tau/64)*(radius-thick),Y,Z+Math.sin(i*tau/64)*(radius-thick)))
   fill(q,'#ffe3ad')
 }
 function shell(hw,a,b,top,blue=false){
   const horizon=H/2+Math.tan(pitch)*K
   const mid=[0,horizon]
   const deck=flat(-hw,hw,floor,a,b),roof=flat(-hw,hw,top,a,b)
   fill(deck,grad(mid,[0,horizon+K*.85],...(blue?['#21506a','#0a1c32','#040e20']:['#48423a','#242426','#101115'])))
   fill(roof,blue?'#c3eae8':grad(mid,[0,horizon-K*.76],'#1f2023','#101114','#08090a'))
   const tile=blue?190:165
   for(let X=-hw+tile;X<hw;X+=tile){
     line(point(X,floor,a),point(X,floor,b),.9,'#0006')
     line(point(X+1,floor,a),point(X+1,floor,b),.65,'#fffeee17')
   }
   for(let Z=a;Z<b;Z+=tile){
     line(point(-hw,floor,Z),point(hw,floor,Z),1,'#05070b88')
     line(point(-hw,floor,Z+1),point(hw,floor,Z+1),.6,'#eedcbb26')
   }
   if(blue){
     for(let X=-405;X<=405;X+=270)fill(flat(X-3,X+3,top,a,b),'#0c2239')
     for(let Z=a;Z<b;Z+=216)fill(flat(-hw,hw,top,Z,Z+5),'#0d2337')
     return
   }
   for(const s of sides){
     for(const h of [floor-1,top+1]){
       const X=(hw-48)*s
       ribbon([X,h,a],[X,h,b],h===top+1?3:2,0)
       fill(flat(X-15*s,X-16*s,h,a,b),'#f5dba9b8')
     }
   }
   if(hw!==hallHalf){
     const center=hw===salonHalf?-187:foyerEdge+396
     ring(top+2,center,hw===salonHalf?388:264,8)
     ring(top+2,center,hw===salonHalf?366:242,1.5)
     ring(floor-1,center,hw===salonHalf?412:166,1.2)
   }
 }
 function portal(Z,hw,front){
   for(const s of sides){
     const X=s*hallHalf
     fill(wall(X,Z,hw*s,Z,-330,floor),'#171619')
     for(let off=23;off<hw-hallHalf;off+=14)fill(wall(X+off*s,Z,X+(off+3)*s,Z,-330,floor),'#08080a')
     fill(wall(X,Z,X+s*18,Z,-235,floor),'#44382b')
     for(const off of [3,16,hw-hallHalf-29]){
       const A=X+s*off
       line(point(A,-235,Z),point(A,164,Z),off===3?2:1,'#efd3a0')
     }
   }
   const header=wall(-hw,Z,hw,Z,-330,-235)
   fill(header,grad(header[0],header[3],'#0b0b0c','#302b25','#0b0b0c'))
   line(header[2],header[3],1.7,'#ffe9bd')
   if(front)picture(nameplate,wall(-74,Z,74,Z,-302,-265))
   else mark(point(0,-283,Z),84)
 }
 function sidesOfRoom(hw,a,b,count,blue=false){
   for(const s of sides){
     const X=s*hw
     for(let i=0;i<count;i++){
       const l=a+(b-a)*i/count,r=a+(b-a)*(i+1)/count
       const q=wall(X,l,X,r,blue?-207:-330,floor)
       fill(q,grad(q[0],q[3],...(blue?['#061629','#115674','#11263d']:['#151518','#2a2724','#141416'])))
       if(!path(q))continue
       g.save();g.clip()
       glow(point(X,-145,(l+r)/2),180,blue?'90,210,240':'255,203,121',.12,1.8)
       if(!blue){
         for(let j=l+5;j<r;j+=14)fill(wall(X,j,X,j+3,-330,floor),'#0606087a')
         for(let j of [l+7,r-7])line(point(X,-306,j),point(X,155,j),1.6,'#ffdfaa')
       }
       fill(wall(X,l,X,r,154,157),blue?'#79aab8':'#ffdfaa')
       g.restore()
     }
   }
 }
 function entrance(){
   shell(foyerHalf,foyerEdge,foyerEnd,-330)
   sidesOfRoom(foyerHalf,foyerEdge,foyerEnd,3)
   const q=wall(-foyerHalf,foyerEnd,foyerHalf,foyerEnd,-330,floor)
   fill(q,'#171719')
   if(path(q)){
     g.save();g.clip()
     glow(point(0,-60,foyerEnd),400,'203,153,82',.24)
     brand(0,foyerEnd,1.42,-1)
     for(const s of sides)for(const X of [323,348,455])line(point(s*X,-330,foyerEnd),point(s*X,floor,foyerEnd),1.4,'#ffeabc')
     g.restore()
   }
   if(z>foyerEdge)portal(foyerEdge,foyerHalf,true)
 }
 function art(p){
   const r=p.surface,i=+p.dataset.id,album=albums[i],tone=album.tone.replaceAll(' ',','),weight=lightGroups[i].level
   const distance=Math.hypot(x-r.x,z-r.z),center=point(r.x,r.y,r.z)
   if(center[2]<-r.w||distance>250&&!visible(center,100*K/Math.max(1,center[2])))return
   const face=(size)=>{
     const a=size/2
     return wall(r.x-r.c*a,r.z+r.s*a,r.x+r.c*a,r.z-r.s*a,r.y-a,r.y+a)
   }
   const q=face(r.w-4)
   const lamp=lightGroups[i]
   if(weight>0)glow(center,165,tone,.45*weight)
   fill(face(r.w+2),active===i?'#ffbd50':'#ead5af')
   fill(face(r.w),'#18191c')
   const img=covers.get(album.cover)
   if(img?.naturalWidth)picture(img,q)
   else fill(q,grad(q[0],q[2],'#323235','rgba('+tone+',.28)','#1c1c20'))
   if(weight>0){
     const source=point(lamp.cx,lamp.atWall?-225:-306,lamp.cz)
     if(source[2]>12&&center[2]>12){
       const w=K/source[2]*17,a=K/center[2]*123
       const beam=grad(source,center,'rgba('+tone+','+weight*.68+')','rgba('+tone+','+weight*.16+')','rgba('+tone+',0)')
       fill([[source[0]-w,source[1],10],[source[0]+w,source[1],10],[center[0]+a,center[1],10],[center[0]-a,center[1],10]],beam)
       glow(source,102,tone,weight*.8)
       glow(source,27,'255,253,228',weight,.48)
       glow(point(lamp.cx,floor,lamp.cz),150,tone,weight*.48,.41)
     }
   }
   if(weight>.1||p===focused||p===aim||active===i&&distance<680){
     place(p,center,clamp(35*K/Math.max(1,center[2]),40,85))
   }
 }
 function aisle(){
   shell(hallHalf,galleryStart,foyerEdge,-235)
   const rows=[]
   for(let j=0;j<10;j++)rows.push(2*j)
   rows.sort((i,j)=>Math.abs(z-locations[j].z)-Math.abs(z-locations[i].z))
   for(const i of rows){
     const Z=locations[i].z,l=Z-bayDepth/2,r=Z+bayDepth/2
     fill(flat(-94,94,-234,Z-6,Z+6),'#ffe3ad')
     glow(point(0,-233,Z),168,'255,190,110',.18,.18)
     for(const s of sides){
       const X=s*hallHalf,n=i+(s>0?1:0)
       const q=wall(X,l-1,X,r+1,-235,floor)
       if(!path(q))continue
       g.save();g.clip()
       g.fillStyle=grad(q[0],q[3],'#101012','#413d38','#262529','#0e0f12')
       g.fill()
       glow(point(X,-96,Z),162,'255,224,162',.36,1.42)
       fill(wall(X,Z-20,X,Z+20,-227,-211),'#211e19')
       fill(wall(X,Z-18,X,Z+18,-211,-207),'#ffeed0')
       fill([point(X,-210,Z-19),point(X,-210,Z+19),point(X,96,Z+132),point(X,96,Z-132)],'#fff6d710')
       fill(wall(X,l,X,r,155,158),'#f9ddb6')
       fill(wall(X,l,X,l+2,-235,floor),'#0a0a0b')
       g.restore()
       if((x-X)*s>=0)continue
       art(panels[n])
       const angle=Math.abs(X-x)/Math.hypot(X-x,Z-z)
       if(angle>.35){
         word(albums[n].title,point(s*282,105,Z),14.8,258*angle,'#fff',true)
         word(albums[n].year,point(s*282,126,Z),11,78*angle,'#f7cf88')
       }
     }
   }
 }
 function plinth(o){
   const {cx,cz,w,d,cs,sn,i}=o,top=i===22?82:74
   const front=sn*(x-cx)+cs*(z-cz)>=0?1:-1
   const side=cs*(x-cx)-sn*(z-cz)>0?1:-1
   const pos=(u,v,y)=>point(cx+u*cs+v*sn,y,cz-u*sn+v*cs)
   const a=w/2,b=d/2*front
   const face=(t,h)=>[pos(-a,b,t),pos(a,b,t),pos(a,b,h),pos(-a,b,h)]
   glow(pos(0,0,floor),w*1.25,'0,0,0',.9,.38)
   fill([pos(side*a,b,top),pos(side*a,-b,top),pos(side*a,-b,floor),pos(side*a,b,floor)],'#131315')
   const base=face(top,floor)
   fill(base,grad(base[0],base[2],'#333336','#141417','#28282b'))
   fill(face(floor-7,floor-5),'#f9d69f')
   fill([pos(-a,-b,top),pos(a,-b,top),pos(a,b,top),pos(-a,b,top)],'#665f50')
   line(pos(-a,b,top),pos(a,b,top),1.5,'#ffebbc')
   glow(pos(0,0,top),a,'255,196,102',.7,.12)
   word(albums[i].title,pos(0,b,top+31),i===22?17:12,w-10,'#fff6e4',true)
   word(albums[i].year,pos(0,b,top+50),10,w-12,'#edd3a2')
   art(panels[20+(i-20)*2+(front>0?0:1)])
 }
 function wallDoor(back){
   const t=back?-207:-330,hw=back?452:salonHalf
   const color=back?'#14344e':'#19191a'
   for(const s of sides){
     const X=doorHalfWidth*s
     fill(wall(X,threshold,hw*s,threshold,t,floor),color)
     if(!back)for(let k=332;k<hw;k+=13)fill(wall(k*s,threshold,(k+3)*s,threshold,t,floor),'#0b0b0c')
     for(const k of [309,328,549])if(k<hw)line(point(k*s,t,threshold),point(k*s,164,threshold),2,back?'#9cecff':'#ffd999')
     if(openWidth>=doorHalfWidth)continue
     const leaf=wall(s*openWidth,threshold,X,threshold,t,floor)
     if(!path(leaf))continue
     g.save();g.clip()
     g.fillStyle=grad(leaf[0],leaf[2],color,back?'#1b5363':'#292724',color);g.fill()
     if(!back){
       glow(point(s*openWidth,-72,threshold),263,'243,196,120',.11)
       brand(s*openWidth,threshold,1,1)
     }
     line(leaf[0],leaf[3],1,'#0009')
     g.restore()
   }
   if(!back)fill(wall(-305,threshold,305,threshold,-330,-208),'#111114')
   const pad=switches[back?1:0]
   if((z-pad.z)*pad.side>0){
     const p=point(pad.x,0,pad.z)
     glow(p,90,back?'95,212,255':'255,190,79',.38)
     if(p[2]<1500){
       fill(wall(pad.x-35,pad.z,pad.x+35,pad.z,-35,35),back?'#bbecff':'#ffd486')
       fill(wall(pad.x-30,pad.z,pad.x+30,pad.z,-30,30),'#191617')
       if(p[2]<850||pad===doorFocus)place(pad.node,p,clamp(63*K/Math.max(p[2],1),39,92))
     }
   }
 }
 function salonRoom(){
   shell(salonHalf,threshold,galleryStart,-330)
   sidesOfRoom(salonHalf,threshold,galleryStart,5)
   if(z>=threshold)wallDoor(false)
   const distance=s=>(s.cx-x)**2+(s.cz-z)**2
   for(const s of [...stands].sort((a,b)=>distance(b)-distance(a)))plinth(s)
   if(z<galleryStart)portal(galleryStart,salonHalf,false)
 }
 function blueRoom(time){
   const far=-1980
   shell(452,far,threshold,-207,true)
   sidesOfRoom(452,far,threshold,4,true)
   const rear=wall(-452,far,452,far,-207,165)
   fill(rear,grad(rear[0],rear[3],'#051727','#266275','#388299','#0b2d45'))
   if(path(rear)){
     g.save();g.clip()
     for(const s of sides)glow(point(221*s,0,far),208,'133,220,231',.55)
     line(point(-452,-161,far),point(452,-161,far),3,'#092539')
     g.restore()
   }
   if(z<threshold)wallDoor(true)
   const Z=caseZ,front=z>Z?1:-1
   const box=(s,v)=>point(133*s,v,Z+99*front)
   const center=point(0,0,Z)
   if(center[2]<-169)return
   glow(point(0,floor,Z),260,'0,6,19',1,.37)
   for(const s of sides){
     glow(point(112*s,159,Z+131),48,'167,214,255',.52,2)
     const X=133*s
     fill(wall(X,Z-99,X,Z+99,119,165),'#081629')
     fill(wall(X,Z-99,X,Z+99,-134,119),'#c1e6ff12')
     line(point(X,-186,Z-front*99),point(X,118,Z-front*99),1.3,'#b2cdd7')
   }
   fill(flat(-133,133,119,Z-99,Z+99),'#8ab9cc')
   fill(wall(-133,Z+front*99,133,Z+front*99,119,165),'#0b1e3b')
   if(!spin&&visible(center,400)){
     stone=document.createElement('canvas')
     spin=sculpture(Z,stone)
   }
   const dist=Math.hypot(x,z-Z)
   const u=(z-Z)*192/dist,v=-x*192/dist
   const dy=5+(preferStill.matches?0:5.5*Math.sin(time*.00123))
   if(spin?.(time))picture(stone,wall(-u,Z-v,u,Z+v,dy-192,dy+192))
   else mark(point(0,dy,Z),158,'#a7b5c6')
   const glass=[box(-1,-134),box(1,-134),box(1,119),box(-1,119)]
   fill(glass,grad(glass[0],glass[2],'#c8f8ff33','#b6deeb04','#dff6ff12'))
   for(const s of sides){
     line(box(s,-186),box(s,120),2,'#add0df')
     line(box(s*.94,-128),box(s*.94,118),1,'#e4f7ff')
     for(const j of [-134,119])line(box(s,j),point(s*133,j,Z-front*99),1,'#d7f6ff')
   }
   for(const h of [-185,-141,-134,118])line(box(-1,h),box(1,h),h===-134?1.3:2,h===-134?'#d6ffff':'#091c2e')
 }
 // Draw rooms back-to-front, clipped through the actual portal in front of each.
 function through(Z,half,top,draw){
   if(half<=0)return
   if(Math.abs(z-Z)<5){draw();return}
   const q=wall(-half,Z,half,Z,top,165)
   if(!path(q))return
   g.save();g.clip();draw();g.restore()
 }
 function paint(time){
   api.last=time
   if(!g||(!api.dirty&&time-lastPaint<48))return
   if(!api.dirty&&z>foyerEdge+450&&time-lastPaint<120)return
   W=Math.max(innerWidth,1);H=Math.max(innerHeight,1);K=focal
   cy=Math.cos(yaw);sy=Math.sin(yaw);cp=Math.cos(pitch);sp=Math.sin(pitch)
   if(api.dirty)prepareArt()
   api.dirty=false;lastPaint=time
   for(const b of buttons)b.shown=false
   g.fillStyle=z<threshold?'#082039':'#171719';g.fillRect(0,0,W,H)
   function lookingNorth(){
     if(z>=threshold)through(threshold,openWidth,-207,()=>blueRoom(time))
     salonRoom()
   }
   function lookingSouth(){
     through(foyerEdge,hallHalf,-235,entrance)
     aisle()
   }
   if(z>=foyerEdge){
     through(foyerEdge,hallHalf,-235,()=>{
       through(galleryStart,hallHalf,-235,lookingNorth)
       aisle()
     })
     entrance()
   }else if(z>galleryStart){
     through(galleryStart,hallHalf,-235,lookingNorth)
     lookingSouth()
   }else if(z>=threshold){
     through(galleryStart,hallHalf,-235,lookingSouth)
     lookingNorth()
   }else{
     through(threshold,openWidth,-207,()=>{
       through(galleryStart,hallHalf,-235,lookingSouth)
       salonRoom()
     })
     blueRoom(time)
   }
   for(const b of buttons)if(!b.shown&&!b.hidden)b.hidden=true
 }
 return api
}

// The same carved mesh is used on the GPU and on browsers with WebGL disabled.
// Project onto the vertical plane through the centre of the case. Its transform
// then puts that plane in the museum camera, with the glass in front of the stone.
function sculpture(zCenter,bitmap=null) {
 const stage=bitmap?null:plane('sculpture',384,384,0,0,zCenter,0,0,'<canvas aria-label="Floating stone Avicii emblem"></canvas>')
 const canvas=bitmap||stage.firstChild
 const dim=bitmap?320:1024
 canvas.width=canvas.height=dim
 let renderer,oldTheta,oldDistance,prevHeight,lastPaint=0,mesh
 const orient=theta=>'translate3d(0,0,'+zCenter+'px) rotateY('+theta+'rad) translate(-50%,-50%)'
 fetch('stone.bin').then(resp=>resp.arrayBuffer()).then(buf=>{
   const [count,n]=new Uint32Array(buf,0,2)
   if(!count||count>=65536||!n||8+7*count+2*n!==buf.byteLength)throw new Error('Invalid sculpture mesh')
   const points=new Int16Array(buf,8,count*3)
   const triangles=new Uint16Array(buf,8+count*6,n)
   const light=new Uint8Array(buf,8+count*6+n*2,count)
   mesh={points,triangles,light,count}
   init()
 }).catch(()=>{renderer=null})
 function init(){
   const gl=!bitmap&&canvas.getContext('webgl2',{alpha:true,preserveDrawingBuffer:true,antialias:true})
   renderer=gl?gpu(gl,mesh):software(canvas.getContext('2d'),mesh)
   oldTheta=null
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null})
 canvas.addEventListener('webglcontextrestored',init)
 function gpu(gl,{points,triangles,light}){
   const program=gl.createProgram()
   const compile=(type,src)=>{
     const shader=gl.createShader(type)
     gl.shaderSource(shader,src)
     gl.compileShader(shader)
     if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader))
     gl.attachShader(program,shader)
   }
   compile(gl.VERTEX_SHADER,`#version 300 es
   layout(location=0) in vec3 pos;
   layout(location=1) in float value;
   uniform vec4 frame;
   out float lum;
   void main() {
     vec3 p=pos/128.;
     float u=p.x*frame.x-p.z*frame.y;
     float h=p.z*frame.x+p.x*frame.y;
     float w=1.-h/frame.z;
     gl_Position=vec4(u/192.,(p.y-frame.w)/192.,-h/460.,w);
     lum=value;
   }`)
   compile(gl.FRAGMENT_SHADER,`#version 300 es
   precision highp float;
   in float lum;
   out vec4 outColor;
   void main(){
     vec2 q=gl_FragCoord.xy;
     float grain=fract(52.982*fract(dot(q,vec2(.06711,.005837))))-.5;
     vec3 tint=vec3(.95,1.,1.015)*lum + vec3(-.017,.005,.051);
     outColor=vec4(tint+grain*.13,1.);
   }`)
   gl.linkProgram(program)
   gl.useProgram(program)
   function bind(data,where,type,items,norm){
     gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
     gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
     gl.enableVertexAttribArray(where)
     gl.vertexAttribPointer(where,items,type,norm,0,0)
   }
   bind(points,0,gl.SHORT,3,false)
   bind(light,1,gl.UNSIGNED_BYTE,1,true)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,triangles,gl.STATIC_DRAW)
   gl.enable(gl.DEPTH_TEST)
   const frame=gl.getUniformLocation(program,'frame')
   return (cs,sn,d,y)=>{
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform4f(frame,cs,sn,d,y)
    gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0)
   }
 }
 function software(ctx,{points,triangles,light,count}){
   const w=bitmap?dim:768,px=new Float32Array(count),py=new Float32Array(count),depth=new Float32Array(count)
   canvas.width=canvas.height=w
   const image=ctx.createImageData(w,w),buf=image.data,zbuf=new Float32Array(w*w)
   return (cs,sn,dist,y)=>{
     zbuf.fill(-1e5);buf.fill(0)
     for(let j=0;j<count;j++){
       const u=points[3*j]/128,v=points[3*j+2]/128
       const z=cs*v+sn*u,k=(w/384)*dist/(dist-z)
       px[j]=w*.5+k*(cs*u-sn*v)
       py[j]=w*.5+k*(y-points[3*j+1]/128)
       depth[j]=k*z
     }
     for(let t=0;t<triangles.length;t+=3){
       const a=triangles[t],b=triangles[t+1],c=triangles[t+2]
       const ax=px[a],ay=py[a],bx=px[b],by=py[b],cx=px[c],cy=py[c]
       const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
       if(Math.abs(area)<.001)continue
       let left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(w-1,Math.max(ax,bx,cx))
       let top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(w-1,Math.max(ay,by,cy))
       for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
         const B=((i-ax)*(cy-ay)-(j-ay)*(cx-ax))/area
         if(B<0||B>1)continue
         const C=((j-ay)*(bx-ax)-(i-ax)*(by-ay))/area,A=1-B-C
         if(C<0||A<0)continue
         const id=i+j*w,Z=depth[a]*A+depth[b]*B+depth[c]*C
         if(Z<=zbuf[id])continue
         zbuf[id]=Z
         const L=A*light[a]+B*light[b]+C*light[c]+((id*137371)%23)-11
         buf[id*4]=L*.95-4;buf[id*4+1]=L+1;buf[id*4+2]=L+13;buf[id*4+3]=255
       }
     }
     ctx.putImageData(image,0,0)
   }
 }
 return function update(time){
   if(!renderer)return false
   const d=Math.hypot(x,z-zCenter)
   const theta=Math.atan2(x,z-zCenter)
   // The phone moves the cached projection, not every triangle, when bobbing.
   if(bitmap&&oldTheta!=null&&(time-lastPaint<95||
     (Math.abs(theta-oldTheta)<.008&&Math.abs(d-oldDistance)<14)))return true
   const v=bitmap?0:5+Math.sin(time*.00123)*5.5+Math.sin(time*.00246+.9)*.61
   const changed=oldTheta!==theta||d!==oldDistance
   if(!changed&&Math.abs(v-prevHeight)<.09)return
   if(!changed&&time-lastPaint<38)return
   lastPaint=time
   if(changed&&stage)stage.style.transform=orient(theta)
   renderer(Math.cos(theta),Math.sin(theta),d,v)
   oldDistance=d;oldTheta=theta;prevHeight=v
   return true
 }
}

// World units: metres; +Y up, -Z down the aisle. The gallery and vault retain their original dimensions.
export const FRONT = 40.4, BACK = 49.44, START = 47.7, END = 6, DOOR = -9, CASE = -17.78;
export const PI = Math.PI, clamp = (x,a,b) => Math.max(a,Math.min(b,x));
export const PLAYER_RADIUS=.24;
export const PLINTH_WIDTH_EXTRA=.11,PLINTH_DEPTH_EXTRA=.105;
export const LEVELS_EXHIBIT=22;
// The five stands form a wider chevron, open towards the approach.
// Hero stays on the central axis, half a metre closer to the entrance.
const feature = [[-4.15,-3.17,29,1.05],[-2.54,-1.91,18,1.12],[0,-.40,0,1.28],[2.54,-1.91,-18,1.12],[4.15,-3.17,-29,1.05]];
export const exhibits = Array.from({length:25}, (_,id) => {
 const stand=id>=20, side=id%2?1:-1;
 const [x,z,deg,size] = stand?feature[id-20]:[side*2.71,FRONT-(Math.floor(id/2)+.5)*3.44,-90*side,1.54];
 const a=deg*PI/180, s=Math.sin(a),c=Math.cos(a);
 const distance=stand?(id===LEVELS_EXHIBIT?2.85:2.48):2.94;
 return {id,x,z,a,s,c,side,stand,size,w:size+.23,d:id===LEVELS_EXHIBIT ? .88 : .79,
   visit:{x:x+s*distance,z:z+c*distance,yaw:-a,pitch:0}};
});
// The safe fixed-X bypass band around the centre stand uses the full rendered
// footprint and the same player radius as walking collision.
export function bypassBand(stops=exhibits.slice(20)){
 const span=p=>((p.w+PLINTH_WIDTH_EXTRA)*Math.abs(p.c)+(p.d+PLINTH_DEPTH_EXTRA)*Math.abs(p.s))/2+PLAYER_RADIUS;
 const middle=stops.find(p=>p.id===LEVELS_EXHIBIT),inner=Math.abs(middle.x)+span(middle);
 const outer=Math.min(...stops.filter(p=>p!==middle).map(p=>Math.abs(p.x)-span(p)));
 return {inner,outer,width:Math.max(0,outer-inner)};
}
export const pads = [{x:-4.01,z:-8.66,side:1},{x:3.77,z:-9.27,side:-1}];
export function allowed(x,z,gap=0){
 const u=Math.abs(x);
 if(z>BACK-.34 || z< -19.46)return false;
 if(z>FRONT+.34)return u<4.39;
 if(z>END-.34)return u<2.39;
 if(z>DOOR+.53){
   if(u>5.46)return false;
   for(let i=20;i<25;i++){
     const p=exhibits[i],dx=x-p.x,dz=z-p.z;
     const a=Math.max(0,Math.abs(dx*p.c-dz*p.s)-(p.w+PLINTH_WIDTH_EXTRA)/2);
     const b=Math.max(0,Math.abs(dx*p.s+dz*p.c)-(p.d+PLINTH_DEPTH_EXTRA)/2);
     if(a*a+b*b<PLAYER_RADIUS*PLAYER_RADIUS)return false;
   }
   return true;
 }
 if(z>DOOR-.52)return u<gap-.31;
 return u<4.1 && !(u<1.67 && Math.abs(z-CASE)<1.35);
}
export function move(p,dx,dz,gap){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));
 for(let i=0;i<n;i++){
   if(allowed(p.x+dx/n,p.z,gap)) p.x+=dx/n;
   if(allowed(p.x,p.z+dz/n,gap)) p.z+=dz/n;
 }
}
export function slide(p,dt){
 const next=clamp(p.travel+(p.open?1:-1)*dt/1.75,0,1),gap=3.05*next*next*(3-2*next);
 if(p.open || Math.abs(p.z-DOOR)>.56 || gap>Math.abs(p.x)+.34){p.travel=next;p.gap=gap}
}
export function newPose(){return {x:0,z:START,yaw:0,pitch:0,open:false,gap:0,travel:0}}

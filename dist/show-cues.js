import {DOOR,END} from './layout.js';
// These accents are chosen to match the five actual featured previews, not album-name text.
export const GALLERY_LIGHT=0xffedc8;
export const SHOWS=[
 {key:'dear-boy',song:'Dear Boy',colors:[0x727fff,0xb08bff,0x876aff]},
 // Picked from the coloured lettering and rim of covers/waiting.png.
 {key:'waiting-for-love',song:'Waiting For Love',colors:[0xf45464,0xffa656,0xa95ccf,0x4aabda,0x67cbb1]},
 {key:'levels',song:'Levels',colors:[GALLERY_LIGHT]},
 {key:'without-you',song:'Without You',colors:[0x3ac1bb,0x76ffcf,0x54dfea]},
 {key:'sky-full-of-stars',song:'A Sky Full of Stars',colors:[0xffffff]}
];
export const insideHall=p=>p.z>DOOR+.16&&p.z<END-.19&&Math.abs(p.x)<5.72;
export function showByPreview(albums){
 const lookup=new Map();
 for(const [i,show] of SHOWS.entries()){
  // Featured exhibits contain a single original preview (other displays may use the same URL).
  const song=albums[20+i]?.songs?.[0];
  if(song?.url)lookup.set(song.url,show);
 }
 return preview=>lookup.get(preview)??null;
}
export const SLOTS=[
 [-4.5,2.05],[-2.9,2.64],[2.9,2.64],[4.5,2.05],
 [-4.75,-3.45],[-2.86,-4.85],[2.86,-4.85],[4.75,-3.45],
 [-3.92,-6.63],[-1.3,-6.84],[1.3,-6.84],[3.92,-6.63]
];
// Continuous slow movement. No discontinuous cuts, quick modulation or strobes.
export function beam(show,i,t,still=false){
 const [x,z]=SLOTS[i],s=Math.sign(x),phase=i*.87,total=show.colors.length;
 let dx=0,dz=0,width=.21,bright=.68,color=i%total,next=color,blend=0;
 const time=still?0:t;
 switch(show.key){
  case 'dear-boy': {
   const a=time*.66+Math.abs(x)*.28-z*.22;
   dx=s*(.18+.58*Math.sin(a));dz=.46*Math.cos(a);
   width=.22+.042*Math.cos(a);bright=.64+.21*Math.sin(a*.63);
   break;
  }
  case 'waiting-for-love': {
   const a=time*.65+phase, c=((time*.66+i*.82)%total+total)%total;
   color=Math.floor(c);next=(color+1)%total;blend=c-color;blend=blend*blend*(3-2*blend);
   dx=.57*Math.sin(a);dz=.51*Math.cos(a*.78);
   width=.227+.048*Math.cos(a);bright=.69+.145*Math.sin(a);
   break;
  }
  case 'levels':{
   // Vertical warm-gold light, using the existing fixture colour. Its slow
   // symmetric fans run independently of the original one-shot ceiling ripple.
   const a=time*.69-Math.abs(x)*.22+z*.48;
   dx=s*.58*Math.sin(a);dz=.42*Math.cos(a);
   width=.224+.044*Math.cos(a);bright=.68+.18*Math.sin(a*.85);
   break;
  }
  case 'without-you':{
   const a=time*.74+z*.64;
   dx=.76*Math.sin(a);dz=.49*Math.sin(a-.7);
   width=.24+.046*Math.cos(a);bright=.67+.21*Math.cos(a-phase*.24);
   break;
  }
  case 'sky-full-of-stars':{
   const a=time*.83-i*.49;
   dx=.29*Math.cos(a);dz=.38*Math.sin(a*.79);
   width=.175+.059*(.5+.5*Math.cos(a));bright=.66+.26*Math.sin(a);
   break;
  }
 }
 return {x,z,dx,dz,width,bright,color,next,blend};
}

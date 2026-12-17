import * as T from './vendor/three.module.min.js';
import {CASE} from './layout.js';
import {texture} from './materials.js';

const two=8,per=4;
const place=[[-2.91,.15],[2.91,-.15]];
const trackText=(c,text,w)=>{
 c.font='500 35px system-ui,sans-serif';
 if(c.measureText(text).width<=w)return [text];
 let lines=[],part='';
 for(const word of text.split(' ')){
  const candidate=part?part+' '+word:word;
  if(c.measureText(candidate).width>w&&part){lines.push(part);part=word}
  else part=candidate;
 }
 if(part)lines.push(part);
 if(lines.length>2)lines=[lines[0],lines.slice(1).join(' ')];
 if(lines[1]&&c.measureText(lines[1]).width>w){
  while(lines[1].length>1&&c.measureText(lines[1]+'…').width>w)lines[1]=lines[1].slice(0,-1);
  lines[1]+='…';
 }
 return lines;
};
export function songPanels(parent,materials){
 const pages=place.map(([x,yaw],i)=>{
  let context;
  const map=texture(704,768,c=>{context=c});
  const mat=materials.basic(0xffffff,{map,transparent:true,depthWrite:false});
  const board=new T.Mesh(new T.PlaneGeometry(2.03,2.21),mat);
  board.position.set(x,2.06,CASE+.62);board.rotation.y=yaw;board.visible=false;
  board.userData={kind:'memory'};
  parent.add(board);
  return {c:context,map,board,i};
 });
 function draw(entries){
  for(const {c,map,board,i} of pages){
   const list=entries.slice(i*per,(i+1)*per),{width:w,height:h}=c.canvas;
   board.visible=list.length>0;
   if(!board.visible)continue;
   c.clearRect(0,0,w,h);
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(12,35,52,.93)');g.addColorStop(1,'rgba(12,28,47,.82)');
   c.fillStyle=g;c.fillRect(12,12,w-24,h-24);
   c.strokeStyle='rgba(145,218,255,.64)';c.lineWidth=2;c.strokeRect(12,12,w-24,h-24);
   c.fillStyle='#91c6e4';c.textBaseline='top';c.font='500 24px system-ui,sans-serif';
   c.fillText(i?'LISTENING MEMORY · CONTINUED':'YOUR LISTENING MEMORY',49,37);
   c.fillStyle='rgba(125,192,228,.43)';c.fillRect(50,82,w-100,2);
   for(const [j,row] of list.entries()){
    const top=125+130*j;
    c.fillStyle='#8cc8e9';c.font='500 25px system-ui,sans-serif';c.fillText(String(i*per+j+1).padStart(2,'0'),49,top+6);
    const lines=trackText(c,row.title,w-154);
    c.fillStyle='#edfaff';c.shadowBlur=10;c.shadowColor='#71c8ff99';
    for(const [k,line] of lines.entries())c.fillText(line,113,top+39*k,w-154);
    c.shadowBlur=0;
    c.fillStyle='rgba(143,193,228,.28)';c.fillRect(49,top+100,w-98,1);
   }
   c.fillStyle='#accfe4';c.font='500 24px system-ui,sans-serif';
   const label=i&&entries.length>two?'Read all songs · +'+(entries.length-two)+' more':'Read all song titles';
   c.fillText(label,50,h-70,w-100);map.needsUpdate=true;
  }
 }
 return {draw,boards:pages.map(p=>p.board)};
}

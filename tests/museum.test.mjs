import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {DOOR,CASE,exhibits,allowed,move,newPose,slide,START,FRONT,bypassBand} from '../site/layout.js';
import {LEVEL_ROWS,MEMORY_KEY,levelRow,listenHistory} from '../site/listen.js';
import {TITLE,QUOTES,article} from '../site/dedication.js';
import {GALLERY_LIGHT,SHOWS,beam,showByPreview,insideHall} from '../site/show-cues.js';
const site=new URL('../site/',import.meta.url),read=p=>readFileSync(new URL(p,site),'utf8');
const s=read('catalog.js'),albums=JSON.parse(s.slice(s.indexOf('[')));
test('Retain all 25 exhibits, 50 tracks, 47 distinct Apple links and original artwork',()=>{
 assert.equal(createHash('sha256').update(s.replaceAll('\r\n','\n')).digest('hex'),'42a9d51435c0bb71c3c842951009c836fb33b393fa72ae0e65b83214ee772b21');
 assert.equal(albums.length,25);const tracks=albums.flatMap(a=>a.songs);
 assert.equal(tracks.length,50);assert.equal(new Set(tracks.map(t=>t.url)).size,47);
 for(const a of albums){
  assert.ok(existsSync(new URL(a.cover,site)));
  for(const t of a.songs){
   assert.equal(new URL(t.url).hostname,'audio-ssl.itunes.apple.com');
   assert.equal(new URL(t.link).hostname,'music.apple.com');
  }
 }
 assert.deepEqual(albums.slice(20).map(a=>a.title),['Dear Boy','Waiting For Love','Levels','Without You','A Sky Full of Stars']);
});
test('Main entry and compatibility build resolve under any repository subpath',()=>{
 for(const p of ['index.html','fallback.html','dedication.html','dedication.css','style.css','extension.css','gallery.css','exhibit.css']){
  for(const [,raw] of read(p).matchAll(/(?:\b(?:src|href)="|url\(["']?)([^"'#)\s]+)/g)){
   const path=raw.split('?')[0];assert.ok(!path.startsWith('/')&&!path.includes('://'),path);
   assert.ok(existsSync(new URL(path,site)),path);
  }
 }
 for(const p of ['vendor/three.core.min.js','vendor/three.module.min.js','vendor/Reflector.js','vendor/RoundedBoxGeometry.js','gallery-atlas.jpg','stone.bin','stone-lod.bin','vendor/THREE-LICENSE.txt'])assert.ok(existsSync(new URL(p,site)));
 assert.doesNotMatch(read('index.html'),/pocket\.js|museum\.js|room\.js|gallery\.js/);
 for(const name of readdirSync(site).filter(f=>f.endsWith('.js')))execFileSync(process.execPath,['--check',fileURLToPath(new URL(name,site))]);
});
test('Both original and simplified stone geometries are valid indexed meshes',()=>{
 for(const name of ['stone.bin','stone-lod.bin']){
  const b=readFileSync(new URL(name,site)),n=b.readUInt32LE(0),k=b.readUInt32LE(4);
  assert.equal(n,name==='stone.bin'?57062:5946);
  assert.ok(k%3===0&&k>0);assert.equal(b.length,8+n*7+k*2);
  for(let i=0;i<k;i++)assert.ok(b.readUInt16LE(8+n*6+i*2)<n);
 }
});
test('Collection poses are reachable, face their own covers and place Levels centrally',()=>{
 assert.equal(exhibits.filter(e=>!e.stand&&e.x<0).length,10);
 assert.equal(exhibits.filter(e=>!e.stand&&e.x>0).length,10);
 assert.equal(exhibits[22].x,0);
 for(const a of exhibits){
  const p=a.visit;assert.ok(allowed(p.x,p.z),String(a.id));
  const dot=(a.x-p.x)*Math.sin(p.yaw)-(a.z-p.z)*Math.cos(p.yaw);
  assert.ok(Math.abs(dot-Math.hypot(a.x-p.x,a.z-p.z))<1e-5);
  if(a.stand)assert.ok(!allowed(a.x,a.z));
 }
});
test('Foyer connects to corridor, blocks sideways tunnelling and respects all plinths',()=>{
 const p=newPose();assert.equal(p.z,START);move(p,0,-10,0);assert.ok(p.z<FRONT);
 move(p,12,0,0);assert.ok(p.x<2.4);move(p,-12,0,0);assert.ok(p.x> -2.4);
 Object.assign(p,{x:0,z:2});move(p,0,-10,0);assert.ok(p.z>-.26);
});
test('Both sides of the sliding wall, closing safety interlock and cabinet',()=>{
 const p=newPose();Object.assign(p,{x:0,z:-6});move(p,0,-8,0);assert.ok(p.z>DOOR);
 p.open=true;for(let i=0;i<120;i++)slide(p,1/60);assert.equal(p.gap,3.05);
 move(p,0,DOOR-p.z,p.gap);p.open=false;for(let i=0;i<120;i++)slide(p,1/60);assert.ok(p.gap>=.34);
 move(p,0,-1,p.gap);slide(p,2);assert.equal(p.gap,0);
 move(p,0,-12,0);assert.ok(p.z>CASE+1.34);assert.ok(!allowed(0,CASE,3.05));assert.ok(allowed(2,CASE,0));
});
test('Travel and easing are stable at 30, 60 and 120 updates per second',()=>{
 for(const hz of [30,60,120]){
  const p=newPose();p.open=true;
  for(let i=0;i<hz;i++){move(p,0,-3.95/hz,0);slide(p,1/hz)}
  assert.ok(Math.abs(p.z-(START-3.95))<1e-6);
  const q=newPose();q.open=true;slide(q,1);assert.ok(Math.abs(p.gap-q.gap)<1e-6);
 }
});

test('Listening session deduplicates preview aliases, restores ids and ignores invalid or blocked storage',()=>{
 let value;
 const store={getItem:k=>{assert.equal(k,MEMORY_KEY);return value},setItem:(k,v)=>{assert.equal(k,MEMORY_KEY);value=v}};
 const memory=listenHistory(albums,store);
 assert.equal(memory.record(0,90),false);assert.equal(memory.record(900,0),false);
 assert.equal(memory.record(0,0),true);assert.equal(memory.record(22,0),true);
 assert.equal(memory.record(22,0),false);assert.equal(memory.entries().length,2);
 assert.match(value,/^\[\[\d+,0\],\[\d+,22\]\]$/);
 assert.deepEqual(listenHistory(albums,store).entries(),memory.entries());
 const aliases=albums.flatMap((a,i)=>a.songs.map((s,j)=>({i,j,url:s.url})));
 const duplicate=aliases.find((s,i)=>aliases.slice(i+1).some(t=>t.url===s.url));
 const twins=aliases.filter(s=>s.url===duplicate.url);
 const alt=listenHistory(albums,{getItem:()=>{throw Error('blocked')},setItem:()=>{throw Error('blocked')}});
 assert.equal(alt.record(twins[0].i,twins[0].j),true);
 assert.equal(alt.record(twins[1].i,twins[1].j),false);
 assert.equal(alt.entries().length,1);
 assert.deepEqual(listenHistory(albums,{getItem:()=>JSON.stringify([[500,0],[0,22],[0,0],[0,0],null])}).entries(),[{id:0,album:0,title:'Even'}]);
});
test('Levels lighting sweeps from the center only once and is stationary under reduced motion',()=>{
 const mask=(t,still=false)=>LEVEL_ROWS.map((_,i)=>levelRow(t,i,still));
 assert.ok(mask(-.1).every(x=>x===0));assert.deepEqual(mask(0),Array(7).fill(0));
 const first=mask(.5);assert.ok(first[3]>.8&&first[0]===0);
 assert.ok(mask(1.46)[0]>.8);assert.ok(mask(3.8).every(x=>x===0));
 const staticMask=mask(.56,true);assert.ok(staticMask.every(x=>x===staticMask[0]&&x>.4));
});
test('Each concert cue uses a distinct palette and continuous restrained movement',()=>{
 const get=showByPreview(albums);
 assert.deepEqual(SHOWS.map((x,i)=>get(albums[20+i].songs[0].url)?.key),SHOWS.map(x=>x.key));
 const same=albums.flatMap(x=>x.songs).find(x=>x.url===albums[21].songs[0].url);
 assert.equal(get(same.url).key,'waiting-for-love');assert.equal(get('https://example.com/Levels'),null);
 assert.equal(new Set(SHOWS.map(s=>s.colors.join(','))).size,5);
 assert.deepEqual(SHOWS[4].colors,[0xffffff]);
 assert.deepEqual(SHOWS[2].colors,[GALLERY_LIGHT]);
 assert.ok(insideHall({x:0,z:0}));assert.ok(!insideHall({x:0,z:7}));assert.ok(!insideHall({x:0,z:-10}));
 for(const show of SHOWS){
  assert.deepEqual(beam(show,4,.5,true),beam(show,4,9,true));
  assert.notDeepEqual(beam(show,4,.5,false),beam(show,4,9,false));
  for(let n=0;n<100;n++){
   const a=beam(show,4,n*.03),b=beam(show,4,(n+1)*.03);
   assert.ok(Math.abs(a.bright-b.bright)<.02&&Math.abs(a.dx-b.dx)<.04&&a.width>.12);
  }
 }
});
test('All seven memorial quotations and attributions are exact, ordered and mirrored in fallback',()=>{
 assert.equal(TITLE,'In Memory of Tim Bergling');
 assert.deepEqual(QUOTES.map(([,person])=>person),[
  'Martin Garrix','David Guetta','Zedd','Hardwell','The Chainsmokers','Alesso','Skrillex'
 ]);
 const modal=article(),page=read('dedication.html');
 let previous=0;
 for(const [words,person] of QUOTES){
  const q=modal.indexOf('<blockquote><p>“'+words+'”</p></blockquote>');
  const by=modal.indexOf('— </span>'+person+'</figcaption>');
  assert.ok(q>previous&&by>q);previous=by;
 }
 assert.match(modal,/id="dedication-title" tabindex="-1"/);
 assert.ok(page.includes(article('h1')));
 assert.match(modal,/The music lives on[.]/u);
 assert.doesNotMatch(modal+page,/I grew up|the same magic/u);
});

test('The central walkways open on both sides of the Levels stand without a wall squeeze',()=>{
 const oldLayout=[[-4.09,22],[-2.12,13],[0,0],[2.12,-13],[4.09,-22]];
 const old=exhibits.slice(20).map((a,i)=>{const [x,d]=oldLayout[i],r=d*Math.PI/180;return {...a,x,c:Math.cos(r),s:Math.sin(r)}});
 const before=bypassBand(old),after=bypassBand();
 assert.ok(before.width<.04&&after.width>.40&&after.width-before.width>.35);
 for(const s of [-1,1]){
  const x=s*(after.inner+after.outer)/2,p={x,z:4.85};
  move(p,0,-10.5,0);
  assert.ok(p.z<-5.6);
  move(p,-x,0,0);
  assert.ok(Math.abs(p.x)<1e-6);
  move(p,0,-8,0);
  assert.ok(p.z>DOOR,'a closed door is still a collision');
  assert.ok(allowed(s*5.36,-3.17));
 }
 const central={x:0,z:5};move(central,0,-12,0);
 assert.ok(central.z>.32&&central.z<.43,'The central pedestal is still tangible');
 assert.ok(Math.abs(LEVEL_ROWS[3]-(exhibits[22].z-.34))<1e-8,'Gold sweep stays aligned with the revised centre display');
});

test('Sound defaults on, stores only deliberate mute changes and never requests music on its own',async()=>{
 const {runInNewContext}=await import('node:vm');
 const btn={classList:{toggle(){}},setAttribute(){},addEventListener(type,fn){assert.equal(type,'click');this.toggle=fn}};
 let value,created=0;
 class FakeNative {
  constructor(){created++;this.state='running';this.destination={};this.currentTime=0}
  createGain(){return {gain:{value:0,setTargetAtTime(){}},connect(){return this}}}
  createOscillator(){return {frequency:{value:0},connect(){return this},start(){}}}
 }
 const window={AudioContext:FakeNative,localStorage:{getItem:key=>{assert.equal(key,'museum:sound');return value},setItem:(k,v)=>{assert.equal(k,'museum:sound');value=v}}};
 runInNewContext(read('sound.js'),{window,setTimeout:()=>0,clearTimeout:()=>{}});
 const media={muted:false,play(){throw Error('A setting must not start a preview')}},label={};
 const audio=window.createMuseumAudio(media,btn,label);
 assert.equal(label.textContent,'Sound on');assert.equal(media.muted,false);assert.equal(created,0);
 audio.inside(true);assert.equal(created,1);assert.equal(value,undefined);
 btn.toggle();assert.equal(media.muted,true);assert.equal(value,'off');
 audio.preview(true);audio.preview(false);audio.inside(false);assert.equal(media.muted,true);assert.equal(value,'off');
 const other=window.createMuseumAudio(media,btn,label);other.inside(true);
 assert.equal(created,1);assert.equal(label.textContent,'Sound off');
});

import test from 'node:test';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
const site = new URL('../site/', import.meta.url);
const read = name => readFileSync(new URL(name,site),'utf8');
const catalog = vm.runInNewContext(read('catalog.js')+'\nalbums;');
test('All original exhibit artwork, tracks and relative entrypoint assets are present', () => {
  assert.equal(catalog.length,25);
  assert.equal(new Set(catalog.slice(0,20).map(a=>a.cover)).size,20);
  assert.deepEqual(Array.from(catalog.slice(20), a=>a.title), ['Dear Boy','Waiting For Love','Levels','Without You','A Sky Full of Stars']);
  assert.equal(new Set(catalog.flatMap(a=>a.songs.map(s=>s.url))).size,47);
  for(const a of catalog) {
    assert.ok(existsSync(new URL(a.cover,site)));
    for(const song of a.songs) {
      assert.equal(new URL(song.url).hostname,'audio-ssl.itunes.apple.com');
      assert.equal(new URL(song.link).hostname,'music.apple.com');
    }
  }
  const refs = [
    ...Array.from(read('index.html').matchAll(/\b(?:src|href)="([^"#]+)"/g),m=>m[1]),
    ...['style.css','gallery.css','extension.css'].flatMap(f=>Array.from(read(f).matchAll(/url\(["']?([^)'"]+)["']?\)/g),m=>m[1])),
  ];
  for(const ref of refs) {
    assert.ok(!ref.startsWith('/')&&!ref.includes('://'),ref);
    assert.ok(existsSync(new URL(ref,site)),ref);
  }
});
test('Every JavaScript file passes syntax checks and mesh data is complete',()=>{
  for(const name of readdirSync(site).filter(f=>f.endsWith('.js'))) {
    execFileSync(process.execPath,['--check',fileURLToPath(new URL(name,site))]);
  }
  const mesh=readFileSync(new URL('stone.bin',site));
  const count=mesh.readUInt32LE(0), indices=mesh.readUInt32LE(4);
  assert.ok(count>0 && count<65536 && indices>0 && indices%3===0);
  assert.equal(mesh.length,8+7*count+2*indices);
  for(let i=0;i<indices;i++) assert.ok(mesh.readUInt16LE(8+count*6+2*i)<count);
});
// Run the original rendering and interaction functions against a minimal DOM
// fixture. Browser rendering and media decoding are separate manual checks.
function fixture(touch=false){
  // Validate every draw call, including extreme tilt, room changes and rotation.
  const gradient={addColorStop(){}};
  const fakeCanvas=new Proxy({},{get:(_,key)=>key==='createLinearGradient'||key==='createRadialGradient'?
    ()=>gradient:(...args)=>{for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg),String(key));}});
  class Image {
    static covers=new Set();
    constructor(){this.width=this.naturalWidth=this.height=this.naturalHeight=512;this.complete=true;}
    set src(url){if(url.startsWith('covers/'))Image.covers.add(this);}
    removeAttribute(name){if(name==='src')Image.covers.delete(this);}
  }
  
  const nodes=new Map();
  class Element {
    constructor(){this.children=[];this.hidden=false;this.dataset={};this.attributes={};this.style={setProperty:(k,v)=>{this.style[k]=v}};this.classes=new Set();this.classList={add:(...a)=>a.forEach(v=>this.classes.add(v)),remove:(...a)=>a.forEach(v=>this.classes.delete(v)),contains:v=>this.classes.has(v),toggle:(v,on)=>{on??=!this.classes.has(v);if(on)this.classes.add(v);else this.classes.delete(v);return on;}};this.parts=new Map();this.paused=true;}
    append(...a){this.children.push(...a);}
    get firstChild(){return this.children[0]??this.querySelector('first');}
    get lastElementChild(){return this.querySelector('last');}
    querySelector(k){if(!this.parts.has(k))this.parts.set(k,new Element());return this.parts.get(k);}
    setAttribute(k,v){this.attributes[k]=String(v);}
    removeAttribute(k){delete this.attributes[k];delete this[k];}
    addEventListener(){}
    getContext(){return fakeCanvas;}
    setPointerCapture(){}
    getBoundingClientRect(){return {left:10,top:400,width:150,height:150};}
    closest(){return null;}
    play(){this.paused=false;return Promise.resolve();}
    pause(){this.paused=true;}
    load(){}
    blur(){}
    showModal(){this.open=true;}
    close(){this.open=false;}
  }
  const get=k=>{if(!nodes.has(k))nodes.set(k,new Element());return nodes.get(k);};
  const doc={getElementById:get,createElement:()=>new Element(),body:new Element(),activeElement:new Element(),addEventListener(){},hasFocus:()=>true,querySelector:()=>null};
  const context=vm.createContext({Image,document:doc,window:{addEventListener(){}},innerWidth:1366,innerHeight:768,matchMedia:()=>({matches:false}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:()=>1,clearTimeout(){},performance:{now:()=>1000},sculpture:()=>()=>{}});
  for(const name of ['pocket.js','catalog.js','room.js','gallery.js','museum.js']) vm.runInContext(read(name),context,{filename:name});
  const run=code=>vm.runInContext(code,context);
  run(touch?"enter({pointerType:'touch'})":"enter({pointerType:'mouse'}); setMode('relative')");
  return run;
}
test('Museum builds the 20 corridor exhibits, five stands and individual lights',()=>{
  const run=fixture();
  assert.equal(run('locations.length'),25);
  assert.equal(run('stands.length'),5);
  assert.equal(run('stands.find(s=>s.i===22).cx'),0);
  assert.equal(run('lightGroups.length'),25);
  assert.ok(run("panels.filter(p=>+p.dataset.id<20).length===20"));
  assert.ok(run('allowed(0,startZ-100)'));
  assert.equal(run('allowed(foyerHalf+1,startZ)'),false);
  assert.equal(run('allowed(0,threshold)'),false);
});
test('Artwork floats, reacts to proximity and ray targeting selects its audio',()=>{
  const run=fixture();
  run('x=locations[4].x;z=locations[4].z;yaw=locations[4].yaw;pitch=0;draw();updateLights();floatArt(1000)');
  assert.ok(run('lightGroups[4].level>0'));
  assert.equal(run('lightGroups[19].level'),0);
  const before=run('panels[4].surface.y');
  run('floatArt(2600)');
  assert.notEqual(run('panels[4].surface.y'),before);
  assert.equal(run('Number(findCover().cover.dataset.id)'),4);
  run('aimUpdate(2000);aimUpdate(2300);aimUpdate(15000)');
  assert.equal(run('active'),null);
  assert.equal(run("$('playCue').hidden"),false);
  run("view.onpointerdown({button:0,pointerType:'mouse',target:view})");
  assert.equal(run('active'),4);
  assert.equal(run('music.src'),catalog[4].songs[0].url);
  assert.equal(run('music.paused'),false);
  run("view.onpointerdown({button:0,pointerType:'mouse',target:view});aimUpdate(26000)");
  assert.equal(run('music.paused'),true);
  run('advance(1)');
  assert.equal(run('active'),5);
  run('stopMusic()');
  assert.equal(run('active'),null);
});
test('Both sliding-wall switches target correctly, door closes and opens, threshold collision works',()=>{
  const run=fixture();
  run('x=-110;z=-270;yaw=-.451;pitch=.005;draw()');
  assert.equal(run('findDoor().side'),1);
  run('aimUpdate(3000)');
  assert.equal(run("$('doorCue').hidden"),false);
  run('toggleDoor();for(let i=0;i<4;i++)updateChamber(1800+i*800)');
  assert.equal(run('openWidth'),305);
  assert.equal(run('allowed(0,threshold)'),true);
  run('x=100;z=-1230;yaw=Math.PI-Math.atan(277/303);pitch=0;draw()');
  assert.equal(run('findDoor().side'),-1);
  run('toggleDoor();for(let i=0;i<4;i++)updateChamber(1800+i*800)');
  assert.equal(run('openWidth'),0);
  assert.equal(run('allowed(0,threshold)'),false);
});
test('Visiting Levels, lingering or clicking the sleeve edge does not start playback',()=>{
  const r=fixture();
  r("visit(22);aimUpdate(0);aimUpdate(20000)");
  assert.equal(r("aim.dataset.id"),22);
  assert.equal(r('active'),null);
  r('yaw=.13;aimUpdate()');
  assert.equal(r('findCover().button'),false);
  assert.ok(r('findCover().cover'));
  r("view.onpointerdown({pointerType:'mouse',button:0,target:view})");
  assert.equal(r('active'),null);
});
test('Finger taps, drags and cancellation are distinct inputs',()=>{
  const r=fixture(true);
  r(`setMode('touch');visit(22);aimUpdate();
    const touch=(id,x,y)=>({button:0,pointerType:'touch',pointerId:id,clientX:x,clientY:y,target:view,preventDefault(){}});
    view.onpointerdown(touch(7,683,384));view.onpointermove(touch(7,800,379));view.onpointerup(touch(7,683,384))`);
  assert.equal(r('active'),null);
  assert.ok(r('yaw>0&&pitch>0'));
  r('visit(22);aimUpdate();view.onpointerdown(touch(8,683,384));view.onpointercancel(touch(8,683,384));view.onpointerup(touch(8,683,384))');
  assert.equal(r('active'),null);
  r('view.onpointerdown(touch(9,683,384));view.onpointerup(touch(9,684,384))');
  assert.equal(r('active'),22);
  assert.equal(r('music.paused'),false);
  r("$('playCue').onclick();aimUpdate(30000)");
  assert.equal(r('music.paused'),true);
});
test('Two thumbs work independently at phone and tablet sizes',()=>{
  for(const [w,h] of [[390,844],[844,390],[820,1180],[1180,820]]){
    const r=fixture(true);
    r(`innerWidth=${w};innerHeight=${h};resize();setMode('touch');
    const tp=(id,x,y)=>({pointerId:id,button:0,pointerType:'touch',clientX:x,clientY:y,target:view,preventDefault(){}});
    joy.onpointerdown(tp(3,85,420));
    view.onpointerdown(tp(4,innerWidth*.7,innerHeight*.5));
    view.onpointermove(tp(4,innerWidth*.8,innerHeight*.5-10));
    last=900;motion();`);
    assert.ok(r('stickY===-1&&stickX===0&&z<startZ&&yaw>0&&pitch>0'));
    assert.ok(r('Math.abs(yaw-.1*innerWidth*2.12/Math.min(1100,innerWidth))<1e-6'));
    r('view.onpointerup(tp(4,innerWidth*.8,innerHeight*.5-10))');
    assert.equal(r('stickY'),-1);
    for(const [x,y,dx,dy] of [[28,475,-1,0],[145,475,1,0],[85,533,0,1],[136,426,1,-1],[85,475,0,0]]){
      r(`joy.onpointermove(tp(3,${x},${y}))`);
      assert.equal(r('stickX'),dx);assert.equal(r('stickY'),dy);
    }
    r('joy.onpointermove(tp(3,85,420));joy.onpointercancel(tp(3,85,420))');
    assert.ok(r('stickX===0&&stickY===0&&steering===null'));
    r('joy.onpointerdown(tp(5,145,475));window.onblur()');
    assert.equal(r('stickX'),0);
  }
});
test('A mouse click or touch on the wall switch still opens the passage',()=>{
 const r=fixture();
 r("x=-110;z=-270;yaw=-.451;pitch=.005;draw();aimUpdate();view.onpointerdown({button:0,pointerType:'mouse',target:view})");
 assert.equal(r('opening'),true);
 r("setMode('touch');aimUpdate();const t={pointerType:'touch',pointerId:2,clientX:683,clientY:384,button:0,target:view};view.onpointerdown(t);view.onpointerup(t)");
 assert.equal(r('opening'),false);
 r("aimUpdate();$('doorCue').onclick()");
 assert.equal(r('opening'),true);
});
test('A direct tap on a visible play button is not swallowed by the center tap zone',()=>{
  const r=fixture(true);
  r(`setMode('touch');visit(22);yaw=.085;aimUpdate();
    const action={closest:(selector)=>selector==='.sleeve'?findCover().cover:null};
    const t={button:0,pointerType:'touch',pointerId:8,clientX:661,clientY:384,
      target:{closest:(selector)=>selector==='.action'?action:null}};
    view.onpointerdown(t)`);
  assert.ok(r('look.nearCenter && look.art && !aim'));
  assert.equal(r('active'),null);
  r('view.onpointerup(t)');
  assert.equal(r('active'),22);
  assert.equal(r('music.paused'),false);
});

test('Mobile path avoids the desktop plane tree, bounds the canvas and handles every exhibit',()=>{
  const r=fixture(true);
  assert.equal(r('surfaces.length+gallery.children.length+annex.children.length'),0);
  assert.equal(r('panels.length'),30);
  assert.equal(r('switches.length'),2);
  assert.equal(r('stands.length'),5);
  assert.equal(r('!!animateStone'),false);
  for(const [w,h] of [[390,844],[844,390],[1024,1366],[1366,1024]]){
    r(`innerWidth=${w};innerHeight=${h};window.devicePixelRatio=3;resize();frame()`);
    assert.ok(r("view.children[0].width*view.children[0].height<=850000"));
    for(let i=0;i<25;i++){
      r(`visit(${i});updateLights();floatArt(800);aimUpdate();mobile.paint(1000)`);
      assert.equal(Number(r("aim.dataset.id")),i);
      assert.equal(r('aim.hidden'),false);
      assert.equal(r('active'),null);
    }
  }
  r("leave()");
  assert.equal(r("view.children[0].width"),1);
  r("enter({pointerType:'touch'});frame()");
  assert.equal(r('panels.length'),30);
  assert.equal(r("view.children.length"),33);
});
test('Mobile chamber, door switches, and turning through narrow passages',()=>{
  const r=fixture(true);
  r("innerWidth=390;innerHeight=844;resize();x=-110;z=-270;yaw=-.451;pitch=.005;draw();updateLights();aimUpdate();mobile.paint(1000)");
  assert.ok(r('doorFocus && !doorFocus.node.hidden'));
  r("$('doorCue').onclick();for(let i=0;i<4;i++)updateChamber(1800+i*800)");
  assert.equal(r('openWidth'),305);
  r(`x=0;for(z of [4770,4041,4035,2336,598,250,-620,-902,-1000,-1470]){
    for(yaw of [0,1.2,3.14,-2.3])for(pitch of [-1.1,0,1.1]){
      draw();updateLights();floatArt(7000);aimUpdate();mobile.paint(7000)
    }
  }`);
  r("x=100;z=-1230;yaw=Math.PI-Math.atan(277/303);pitch=0;draw();aimUpdate();mobile.paint(8000)");
  assert.equal(r('doorFocus.side'),-1);
  r("$('doorCue').onclick()");
  assert.equal(r('opening'),false);
});

test('Mobile artwork cache stays bounded across a full tour and repeated exits',()=>{
  const r=fixture(true);
  for(let pass=0;pass<3;pass++){
    r("enter({pointerType:'touch'});resize();frame()");
    for(let i=0;i<25;i++){
      r(`visit(${i});mobile.paint(1000+100*${i})`);
      assert.ok(r("Image.covers.size>0&&Image.covers.size<=8"));
      assert.equal(r('view.children.length'),33);
      assert.equal(r('active'),null);
    }
    r('leave()');
    assert.equal(r("Image.covers.size"),0);
    assert.equal(r('view.children[0].width*view.children[0].height'),1);
  }
});

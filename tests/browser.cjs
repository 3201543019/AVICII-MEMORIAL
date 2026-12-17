// Optional Playwright smoke suite, run from project root after npm run build.
// Takes "mobile" to exercise two-finger control; "desktop" otherwise.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const mobile=process.argv[2]==='mobile',port=mobile?4456:4455;
const url='http://127.0.0.1:'+port+'/AVICII-MEMORIAL/';
function silentFixture(){
 const wav=Buffer.alloc(80000+44,128);wav.fill(0,0,44);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);
 wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(80000,40);
 return wav;
}
(async()=>{
 const server=spawn(process.execPath,['scripts/serve.mjs','dist','--port',String(port),'--host','127.0.0.1','--base','/AVICII-MEMORIAL'],{stdio:'inherit'});
 let browser;
 try{
 const opts={headless:true,args:['--enable-unsafe-swiftshader']};
 if(process.env.SERVERLESS_CHROME){
  const pkg=(await import('@sparticuz/chromium')).default;
  opts.executablePath=await pkg.executablePath();opts.args.push(...pkg.args,'--use-angle=swiftshader','--disable-dev-shm-usage');
 }
 browser=await chromium.launch(opts);
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:600,height:384},hasTouch:mobile,isMobile:mobile});
 const errors=[];
 const metrics=await page.context().newCDPSession(page);
 const heap=async label=>console.log(label,await metrics.send('Runtime.getHeapUsage'));
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,170))});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 let requests=0;
 await page.route('https://audio-ssl.itunes.apple.com/**',r=>{requests++;return r.fulfill({status:200,contentType:'audio/wav',body:silentFixture()})});
 await page.addInitScript(()=>localStorage.setItem('museum:quality','low'));
 await page.goto(url+'?test');await page.locator('#enter')[mobile?'tap':'click']();
 await page.waitForFunction(()=>window.museumTest?.stats?.frames>3);
 const read=()=>page.evaluate(()=>({...museumTest.pose,focus:museumTest.focus,active:museumTest.active,mode:museumTest.mode}));
 const go=async p=>{await page.evaluate(v=>museumTest.go(v),p);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
 console.log('entry',await read());await heap('entry heap');
 if(mobile){
  const b=await page.locator('#moveUp').boundingBox(),cdp=await page.context().newCDPSession(page);
  const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{id:1,x:b.x+b.width/2,y:b.y+b.height/2},{id:2,x,y:410}]:[]});
  await touch('touchStart',269);await touch('touchMove',319);await page.waitForTimeout(900);await touch('touchEnd');
  assert.ok((await read()).yaw>.03);assert.equal((await read()).mode,'touch');
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>museumTest.stats.width>museumTest.stats.height);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>museumTest.stats.width<museumTest.stats.height);
 }else{
  await page.keyboard.down('w');await page.waitForTimeout(850);await page.keyboard.up('w');
 }
 const moved=await read();console.log('movement',moved);assert.ok(moved.z<47.5);
 if(!mobile){
  await page.evaluate(async()=>{
   for(let i=0;i<25;i++){
    museumTest.visit(i);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const f=museumTest.focus;
    if(!f?.button||f.id!==i)throw Error('Missed '+i+': '+JSON.stringify(f));
   }
  });console.log('All 25 targets verified');
 }
 await page.evaluate(()=>document.getElementById('collection').click());
 await page.locator('[data-visit="22"]')[mobile?'tap':'click']();
 await page.waitForFunction(()=>museumTest.focus?.id===22&&museumTest.focus?.button);
 assert.equal(requests,0);assert.equal((await read()).active,null);
 if(mobile)await page.touchscreen.tap(195,422);else await page.mouse.click(300,192);
 await page.waitForFunction(()=>museumTest.active===22&&!document.getElementById('music').paused);
 await page.evaluate(()=>document.getElementById('toggle').click());
 assert.equal(await page.evaluate(()=>document.getElementById('music').paused),true);
 await page.evaluate(()=>document.getElementById('skip').click());
 await page.waitForFunction(()=>!document.getElementById('music').paused);
 await page.evaluate(()=>document.getElementById('stop').click());
 assert.equal((await read()).active,null);console.log('playback passed');
 await go({x:0,z:27,yaw:0});
 console.log('sample',await page.evaluate(async()=>{
  const start=performance.now(),n=20;
  for(let i=0;i<n;i++)await new Promise(r=>requestAnimationFrame(r));
  return {...museumTest.stats,mean:1000*n/(performance.now()-start),};
 }));
 await heap('corridor heap');
 await go({x:-4.01,z:-6.5,yaw:0,pitch:0});
 assert.equal((await read()).focus?.kind,'door');
 if(mobile)await page.touchscreen.tap(195,422);else await page.keyboard.press('e');
 await page.waitForFunction(()=>museumTest.pose.gap>3);
 await go({x:0,z:-12.9});
 await page.waitForFunction(()=>museumTest.stats.stone==='distance');console.log('vault',await page.evaluate(()=>museumTest.stats));
 if(!mobile){
  await page.evaluate(()=>document.getElementById('settings').click());
  await page.selectOption('#quality','high');await page.click('#dismiss');
  await page.waitForFunction(()=>museumTest.stats.stone==='original');
  console.log('full mesh',await page.evaluate(()=>museumTest.stats));
  await page.evaluate(()=>{window.lose=document.getElementById('render').getContext('webgl2').getExtension('WEBGL_lose_context');lose.loseContext()});
  await page.waitForFunction(()=>museumTest.lost);await page.waitForTimeout(500);
  await page.evaluate(()=>lose.restoreContext());await page.waitForFunction(()=>!museumTest.lost);
  await go({z:20});console.log('WebGL restoration passed');
 }
 await heap('vault / recovery heap');
 if(!mobile){
  const passed=await page.evaluate(async()=>{
   const el=id=>document.getElementById(id),audio=el('music');
   let count=0;
   for(let i=0;i<museumTest.collection.length;i++){
    const album=museumTest.collection[i];
    for(let j=0;j<album.songs.length;j++){
     const wait=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Media timeout: '+i+' / '+j)),5000);
      audio.addEventListener('playing',()=>{clearTimeout(timer);resolve()},{once:true});
     });
     if(j===0){el('collection').click();document.querySelector('[data-album="'+i+'"]').click()}
     else{el('songs').click();document.querySelector('[data-song="'+j+'"]').click()}
     await wait;
     if(audio.src!==album.songs[j].url||el('now').querySelector('strong').textContent!==album.songs[j].title)throw Error('Playback metadata mismatch');
     count++;
    }
   }
   el('stop').click();return count;
  });
  assert.equal(passed,50);console.log('All 50 audio fixture selections passed');
  await page.evaluate(()=>document.getElementById('leave').click());
  await page.waitForSelector('#home');
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:original.call(this,type,...args)};
  });
  await page.reload();await page.click('#enter');await page.waitForSelector('#lite',{state:'visible'});
  await page.click('#lite');await page.waitForURL(/fallback\.html/);await page.click('#enter');
  await page.waitForSelector('#pocket',{state:'visible'});console.log('WebGL-disabled fallback passed');
 }
 assert.deepEqual(errors,[]);console.log('PASS',mobile?'mobile':'desktop');
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

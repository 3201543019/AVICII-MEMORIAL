// Optional Playwright smoke suite, run from project root after npm run build.
// Takes "mobile" to exercise two-finger control; "desktop" otherwise.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const mobile=process.argv[2]==='mobile',port=mobile?4506:4505;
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
 page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,900));if(/Shader Error|VALIDATE_STATUS|INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});


 const ids=['dear-boy','waiting-for-love','levels','without-you','sky-full-of-stars'];
 const viewport=page.viewportSize();
 await page.route('https://audio-ssl.itunes.apple.com/**',r=>r.fulfill({status:200,contentType:'audio/wav',body:silentFixture()}));
 await page.addInitScript(()=>localStorage.setItem('museum:quality','low'));
 await page.goto(url+'?test');await page.locator('#enter')[mobile?'tap':'click']();
 await page.waitForFunction(()=>museumTest.stats?.frames>2);
 const act=id=>page.evaluate(i=>document.getElementById(i).click(),id);
 const wait=async f=>page.waitForFunction(f,{}, {timeout:13000});
 const visit=async i=>{
  await act('collection');
  await page.locator('[data-visit="'+i+'"]')[mobile?'tap':'click']();
  if(!mobile)await page.evaluate(()=>document.exitPointerLock?.());
  await page.waitForFunction(id=>museumTest.focus?.id===id&&museumTest.focus.button,i);
 };
 const look=async p=>{await page.evaluate(v=>museumTest.go(v),p);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
 const click=async()=>{
  const {width,height}=page.viewportSize();
  if(mobile)await page.touchscreen.tap(width/2,height/2);else await page.mouse.click(width/2,height/2);
 };
 const get=()=>page.evaluate(()=>museumTest.concert);
 const screenshot=async id=>{if(process.env.SCREENSHOTS&&!mobile)await page.screenshot({path:process.env.SCREENSHOTS+'/'+id+'.jpg',quality:85})};
 const palettes=[];
 for(const [j,id] of ids.entries()){
  await visit(j+20);assert.equal((await get()).id,null);
  await click();await page.waitForFunction(id=>museumTest.concert?.id===id&&museumTest.concert?.dim>.46,id);
  const state=await get();palettes.push(state.palette);
  assert.deepEqual(state.palette.length,j===2||j===4?1:j===1?5:3);
  assert.equal(state.columns,8);
  if(j===2){
   await wait(()=>museumTest.concert.columns===8&&museumTest.listening.rows[3]>.3&&museumTest.listening.scope>0);
   assert.equal(await page.evaluate(()=>museumTest.listening.pulses),1);
   assert.deepEqual(state.palette,[0xffedc8]);
  }
  await page.waitForFunction(old=>JSON.stringify(museumTest.concert.positions)!==old,JSON.stringify(state.positions));
  if(!mobile&&(j===0||j===1||j===2||j===4)){
   await look({x:0,z:5.3,yaw:0,pitch:.03});await screenshot(id);
  }
  await act('toggle');await wait(()=>museumTest.concert.id===null&&museumTest.concert.columns===0&&museumTest.concert.dim<.04);
  if(j===2){
   await act('toggle');await wait(()=>museumTest.concert.id==='levels');
   assert.equal(await page.evaluate(()=>museumTest.listening.pulses),1);
   await page.emulateMedia({reducedMotion:'reduce'});
   const fixed=await page.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    return JSON.stringify(museumTest.concert.positions);
   });
   await page.waitForTimeout(350);assert.equal(JSON.stringify((await get()).positions),fixed);
   await page.emulateMedia({reducedMotion:'no-preference'});
  }
  await act('stop');await wait(()=>museumTest.concert.id===null&&museumTest.concert.dim<.04);
  console.log(id,'play/pause/restore',state.palette);
 }
 assert.equal(new Set(palettes.map(x=>x.join(','))).size,5);assert.deepEqual(palettes.at(-1),[0xffffff]);
 // From the hallway: track playback is allowed, but the ceiling and house dimmer stay off.
 await look({x:0,z:22,yaw:0,pitch:0});await act('collection');
 await page.locator('[data-album="21"]')[mobile?'tap':'click']();
 await wait(()=>!document.querySelector('#music').paused);
 assert.equal((await get()).id,null);
 await look({x:0,z:4.85,yaw:0,pitch:0});await wait(()=>museumTest.concert.id==='waiting-for-love');
 await look({x:0,z:-12.4,open:true,travel:1,gap:3.05});await wait(()=>museumTest.concert.id===null&&museumTest.concert.dim<.04);
 const titles=await page.evaluate(()=>museumTest.listening.titles);
 assert.deepEqual(titles,[
  'Dear Boy','Waiting For Love','Levels','Without You (feat. Sandro Cavazza)','A Sky Full of Stars'
 ]);
 await look({x:0,z:-11.45,yaw:0,pitch:0});await screenshot('blue-room-song-titles');
 await look({x:-2.05,z:-13.1,yaw:Math.atan2(-.86,4.06),pitch:Math.atan2(.41,4.15)});
 await wait(()=>museumTest.focus?.kind==='memory');await click();
 await wait(()=>document.querySelector('#dialog').open);
 assert.deepEqual(await page.locator('.memory-list li').allTextContents(),titles);
 await page.locator('#dismiss')[mobile?'tap':'click']();
 await look({x:0,z:-14.2,yaw:0,pitch:Math.atan2(.266-1.65,2.494)});
 await wait(()=>museumTest.focus?.kind==='plaque');await click();
 await wait(()=>document.querySelector('#dedication-title')?.textContent==='In Memory of Tim Bergling');
 await page.locator('#dismiss')[mobile?'tap':'click']();
 assert.equal(await page.evaluate(()=>museumTest.active),21);
 if(mobile){
  await page.setViewportSize({width:844,height:390});
  await wait(()=>museumTest.stats.width>museumTest.stats.height);
 }
 await page.goto(url+'fallback.html?mobile=1');
 await wait(()=>!!document.querySelector('a.dedication-link'));
 assert.deepEqual(errors,[]);
 console.log('CONCERT PASS',mobile?'mobile':'desktop');
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

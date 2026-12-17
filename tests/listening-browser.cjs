// Optional Playwright smoke suite, run from project root after npm run build.
// Takes "mobile" to exercise two-finger control; "desktop" otherwise.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const mobile=process.argv[2]==='mobile',port=mobile?4476:4475;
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
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,170))});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});

 const fs=require('node:fs');
 const raw=fs.readFileSync('site/catalog.js','utf8'),catalog=JSON.parse(raw.slice(raw.indexOf('[')));
 const levels=catalog[22].songs[0].url, willFail=catalog[1].songs[0].url;
 let unblock;const gate=new Promise(resolve=>{unblock=resolve});
 let requestedLevels=0;
 await page.route('https://audio-ssl.itunes.apple.com/**',async r=>{
  const u=r.request().url();
  if(u===willFail)return r.abort('failed');
  if(u===levels){requestedLevels++;await gate}
  return r.fulfill({status:200,contentType:'audio/wav',body:silentFixture()});
 });
 await page.addInitScript(()=>localStorage.setItem('museum:quality','low'));
 const entry=async()=>{
  await page.locator('#enter')[mobile?'tap':'click']();
  await page.waitForFunction(()=>window.museumTest?.stats?.frames>2);
 };
 await page.goto(url+'?test');await entry();
 const cue=()=>page.evaluate(()=>museumTest.listening);
 const actual=()=>page.evaluate(()=>({playing:!document.querySelector('#music').paused,n:museumTest.heard.length}));
 const go=async p=>{await page.evaluate(v=>museumTest.go(v),p);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
 const aimClick=async()=>{
  const {width,height}=page.viewportSize();
  if(mobile)await page.touchscreen.tap(width/2,height/2);else await page.mouse.click(width/2,height/2);
 };
 const visit=async id=>{
  await page.evaluate(()=>document.getElementById('collection').click());
  await page.locator('[data-visit="'+id+'"]')[mobile?'tap':'click']();
  if(!mobile)await page.evaluate(()=>document.exitPointerLock?.());
  await page.waitForFunction(i=>museumTest.focus?.id===i&&museumTest.focus?.button,id);
 };
 const stop=()=>page.evaluate(()=>document.getElementById('stop').click());
 const open=async()=>{
  await go({x:-4.01,z:-6.5,yaw:0,pitch:0});
  assert.equal(await page.evaluate(()=>museumTest.focus?.kind),'door');
  if(mobile)await aimClick();else await page.keyboard.press('e');
  await page.waitForFunction(()=>museumTest.pose.gap>3);
 };
 await open();
 await go({x:0,z:-14.2,yaw:0});
 const empty=await cue();assert.equal(empty.traces,0);assert.equal(empty.titles.length,0);assert.equal(empty.pulses,0);
 console.log('blue room opens even when no song has played');
 await visit(1);await aimClick();await page.waitForFunction(()=>document.querySelector('#now small')?.textContent.includes('Unavailable'));
 assert.equal((await cue()).titles.length,0);assert.equal((await actual()).n,0);await stop();
 console.log('failed preview leaves no listening record');
 await visit(22);
 assert.deepEqual(await actual(),{playing:false,n:0});assert.equal((await cue()).pulses,0);
 if(!mobile&&process.env.SCREENSHOTS)await page.screenshot({path:process.env.SCREENSHOTS+'/levels-unlit.jpg'});
 await aimClick();await page.waitForFunction(()=>museumTest.active===22);
 assert.equal((await actual()).n,0);assert.equal((await cue()).pulses,0);
 unblock();
 await page.waitForFunction(()=>museumTest.listening?.traces===1&&museumTest.listening.pulses===1);
 await page.waitForFunction(()=>{const r=museumTest.listening.rows;return r[3]>.42&&r[3]>r[0]+.25});
 assert.equal((await actual()).playing,true);
 if(!mobile&&process.env.SCREENSHOTS)await page.screenshot({path:process.env.SCREENSHOTS+'/levels-lit.jpg'});
 console.log('confirmed stand play triggers an ordered golden ripple in Low');
 const transport=id=>page.evaluate(i=>document.getElementById(i).click(),id);
 await transport('toggle');
 await transport('toggle');
 await page.waitForFunction(()=>!document.getElementById('music').paused);
 assert.equal((await cue()).pulses,1);assert.equal((await actual()).n,1);
 await page.waitForFunction(()=>museumTest.listening.rows.every(x=>x===0),{},{timeout:12000});
 await stop();
 await page.evaluate(()=>document.getElementById('collection').click());
 await page.locator('[data-album="22"]')[mobile?'tap':'click']();
 await page.waitForFunction(()=>!document.getElementById('music').paused);
 await page.waitForFunction(()=>museumTest.listening.pulses===2);assert.equal((await actual()).n,1);
 console.log('resume does not repeat the pulse; a fresh Collection play does once, with no duplicate title');
 await stop();
 await visit(0);await aimClick();
 await page.waitForFunction(()=>museumTest.heard.length===2);
 await go({x:0,z:-14.2,yaw:0});
 const lit=await cue();assert.equal(lit.traces,2);assert.deepEqual(lit.titles,['Levels','Even']);
 if(!mobile&&process.env.SCREENSHOTS)await page.screenshot({path:process.env.SCREENSHOTS+'/song-memory.jpg'});
 if(!mobile)await page.evaluate(()=>document.exitPointerLock?.());
 await go({x:0,z:-14.2,yaw:0,pitch:Math.atan2(.266-1.65,2.494)});
 await page.waitForFunction(()=>museumTest.focus?.kind==='plaque');
 const initial=await page.evaluate(()=>({p:{...museumTest.pose},src:document.querySelector('#music').currentSrc}));
 await aimClick();
 await page.locator('#dialog[data-view="tribute"]').waitFor({state:'visible'});
 await page.waitForFunction(touch=>{
  const a=document.activeElement,d=document.getElementById('dialog');
  return a.id==='dedication-title'||(touch&&d.open&&d.contains(a)&&d.getAttribute('aria-labelledby')==='dedication-title');
 },mobile);
 assert.equal(await page.locator('#dedication-title').textContent(),'In Memory of Tim Bergling');
 assert.ok((await page.locator('.tribute-note').textContent()).includes('Thank you for inspiring me and millions others.'));
 assert.ok((await page.locator('.tribute-note').textContent()).includes('Maybe that’s the closest thing we have to immortality.'));
 // The page stays focused even if the visitor tries to continue moving beneath it.
 await page.keyboard.down('w');await page.waitForTimeout(300);await page.keyboard.up('w');
 assert.deepEqual(await page.evaluate(()=>({...museumTest.pose})),initial.p);
 assert.equal(await page.evaluate(()=>document.querySelector('#music').currentSrc),initial.src);
 if(!mobile&&process.env.SCREENSHOTS)await page.screenshot({path:process.env.SCREENSHOTS+'/dedication-open.jpg'});
 if(mobile)await page.locator('#dismiss').tap();else await page.keyboard.press('Escape');
 await page.locator('#dialog').waitFor({state:'hidden'});
 await page.waitForFunction(()=>document.activeElement.id==='readCue');
 await page.evaluate(()=>document.getElementById('collection').click());
 await page.locator('[data-dedication]')[mobile?'tap':'click']();
 await page.locator('#dedication-title').waitFor();
 await page.locator('#dismiss')[mobile?'tap':'click']();
 await page.waitForFunction(()=>document.activeElement.id==='collection');
 console.log('plaque aim and read, focus, close, Collection access and unchanged music all passed');

 await page.reload();await entry();
 assert.equal((await actual()).n,2);assert.equal((await cue()).pulses,0);
 if(!mobile){
  await page.emulateMedia({reducedMotion:'reduce'});
  await visit(22);await page.locator('#playCue').click();
  await page.waitForFunction(()=>museumTest.listening.pulses===1&&museumTest.listening.rows[3]>.30);
  const r=(await cue()).rows;
  assert.equal(r.length,7);assert.ok(r.every(x=>x===r[0]),'no sweep when motion is reduced');
  console.log('reduced motion uses a stationary wash');
 }
 await page.goto(url+'fallback.html?mobile=1');
 await page.locator('a.dedication-link')[mobile?'tap':'click']();
 await page.waitForURL(/dedication\.html/);
 assert.equal(await page.locator('h1').textContent(),'In Memory of Tim Bergling');
 assert.ok(requestedLevels>0);assert.deepEqual(errors,[]);
 console.log('LISTENING PASS',mobile?'mobile':'desktop');
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

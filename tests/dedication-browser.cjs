// Optional Playwright smoke suite, run from project root after npm run build.
// Takes "mobile" to exercise two-finger control; "desktop" otherwise.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const mobile=process.argv[2]==='mobile',port=mobile?4536:4535;
const url='http://127.0.0.1:'+port+'/AVICII-MEMORIAL/';
function silentFixture(){
 const wav=Buffer.alloc(480000+44,128);wav.fill(0,0,44);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);
 wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(480000,40);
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
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:980,height:760},hasTouch:mobile,isMobile:mobile});
 const errors=[];
 const metrics=await page.context().newCDPSession(page);
 const heap=async label=>console.log(label,await metrics.send('Runtime.getHeapUsage'));
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,900));if(/Shader Error|VALIDATE_STATUS|INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});




 const expectQuotes=[
  [
    "Thank you for inspiring me and millions others.",
    "Martin Garrix"
  ],
  [
    "Thank you for your beautiful melodies.",
    "David Guetta"
  ],
  [
    "He was so kind, humble, talented and inspiring. Gone far too soon.",
    "Zedd"
  ],
  [
    "Thank you for changing the world with your amazing music.",
    "Hardwell"
  ],
  [
    "There will never ever be another like him.",
    "The Chainsmokers"
  ],
  [
    "Millions of people will remember you forever.",
    "Alesso"
  ],
  [
    "Maybe that’s the closest thing we have to immortality.",
    "Skrillex"
  ]
];
 const source=()=>page.evaluate(()=>({src:document.getElementById('music').currentSrc,paused:document.getElementById('music').paused,track:museumTest.active}));
 const action=id=>page.evaluate(i=>document.getElementById(i).click(),id);
 const tap=async()=>{const v=page.viewportSize();if(mobile)await page.touchscreen.tap(v.width/2,v.height/2);else await page.mouse.click(v.width/2,v.height/2)};
 const go=async p=>{await page.evaluate(pose=>museumTest.go(pose),p)};
 const focus=kind=>page.waitForFunction(k=>museumTest.focus?.kind===k,kind);
 await page.route('https://audio-ssl.itunes.apple.com/**',r=>r.fulfill({status:200,contentType:'audio/wav',body:silentFixture()}));
 await page.addInitScript(()=>localStorage.setItem('museum:quality','low'));
 await page.goto(url+'?test');await page.locator('#enter')[mobile?'tap':'click']();
 await page.waitForFunction(()=>museumTest.stats?.frames>2);
 // Start background music through a deliberate playback control, not by mutating the media element.
 await action('collection');
 await page.locator('[data-album="0"]')[mobile?'tap':'click']();
 await page.waitForFunction(()=>!document.getElementById('music').paused&&museumTest.heard.length===1);
 const original=await source();assert.equal(original.track,0);assert.equal(original.paused,false);
 if(!mobile)await page.evaluate(()=>document.exitPointerLock?.());
 await go({x:-4.01,z:-6.5,yaw:0,pitch:0});await focus('door');
 if(mobile)await tap();else await page.keyboard.press('e');
 await page.waitForFunction(()=>museumTest.pose.gap>3);
 await go({x:0,z:-14.2,yaw:0,pitch:Math.atan2(.266-1.65,2.494)});
 await focus('plaque');
 await tap();
 const overlay=page.locator('#dialog[data-view=tribute]');
 await overlay.waitFor({state:'visible'});
 const innerMobileLimit=Math.floor(page.viewportSize().height*.86)+2;
 async function checkDedication(canvas,plain=false){
  const note=page.locator('.tribute-note');
  await note.waitFor({state:'visible'});
  assert.deepEqual(await note.locator('blockquote p').allTextContents(),expectQuotes.map(([words])=>'“'+words+'”'));
  assert.deepEqual(await note.locator('figcaption').allTextContents(),expectQuotes.map(([,credit])=>'— '+credit));
  assert.doesNotMatch(await note.textContent(),/I grew up|the same magic/u);
  assert.equal(await note.locator('#dedication-title').textContent(),'In Memory of Tim Bergling');
  assert.equal(await note.locator('.tribute-artist').textContent(),'Avicii');
  assert.equal(await note.locator('.tribute-years').textContent(),'1989 — 2018');
  assert.equal(await note.locator('.tribute-footer p').textContent(),'The music lives on.');
  await page.waitForFunction(()=>document.querySelector('.tribute-footer img')?.naturalWidth>0);
  const metric=await canvas.evaluate(p=>({bg:getComputedStyle(p).backgroundColor,align:getComputedStyle(p.querySelector('.tribute-note')).textAlign, width:p.offsetWidth,height:p.offsetHeight,footer:p.querySelector('.tribute-footer').getBoundingClientRect().bottom, dialog:document.querySelector('#panel')?.clientHeight, full:document.querySelector('#panel')?.scrollHeight}));
  assert.equal(metric.bg,'rgb(17, 17, 17)');assert.equal(metric.align,'center');
  if(!plain&&mobile){
   assert.ok(metric.height<=innerMobileLimit&&metric.full>metric.dialog,'portrait modal scrolls within the viewport');
  }
 }
 await checkDedication(overlay);
 await page.waitForFunction(touch=>{
  const active=document.activeElement,modal=document.getElementById('dialog');
  return active.id==='dedication-title'||(touch&&modal.open&&modal.contains(active)&&modal.getAttribute('aria-labelledby')==='dedication-title');
 },mobile);
 if(process.env.SCREENSHOTS)await page.screenshot({path:process.env.SCREENSHOTS+'/tribute-224-'+(mobile?'phone':'desktop')+'.png'});
 const resting=await page.evaluate(()=>({...museumTest.pose}));
 await page.keyboard.press('w',{delay:175});
 assert.deepEqual(await page.evaluate(()=>({...museumTest.pose})),resting);
 assert.deepEqual(await source(),original);
 const panel=page.locator('#panel');
 assert.equal(await panel.getAttribute('aria-label'),'Memorial tributes');
 assert.equal(await panel.getAttribute('tabindex'),'0');
 const atEnd=()=>panel.evaluate(p=>p.scrollTop+p.clientHeight>=p.scrollHeight-4);
 assert.equal(await atEnd(),false);
 if(mobile){
  const cdp=await page.context().newCDPSession(page),r=await panel.boundingBox();
  const x=r.x+r.width/2,top=r.y+r.height*.22,bottom=r.y+r.height*.8;
  for(let pass=0;pass<4&&!await atEnd();pass++){
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:bottom}]});
   for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:bottom-(bottom-top)*i/12}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.waitForTimeout(300);
  }
 }else{
  await panel.focus();await page.keyboard.press('End');
 }
 await page.waitForFunction(()=>{const p=document.querySelector('#panel');return p.scrollTop+p.clientHeight>=p.scrollHeight-4});
 assert.equal(await atEnd(),true);
 const rect=await overlay.boundingBox(),footer=await overlay.locator('.tribute-footer').boundingBox(),close=await page.locator('#dismiss').boundingBox();
 assert.ok(footer&&rect&&footer.y+footer.height<=rect.y+rect.height+1,'last quotation and footer can be reached');
 assert.ok(close&&close.y>=0&&close.y+close.height<page.viewportSize().height,'close stays visible at the bottom');
 if(process.env.SCREENSHOTS)await page.screenshot({path:process.env.SCREENSHOTS+'/tribute-224-bottom-'+(mobile?'phone':'desktop')+'.png'});
 if(mobile)await page.locator('#dismiss').tap();else await page.keyboard.press('Escape');
 await overlay.waitFor({state:'hidden'});
 await page.waitForFunction(()=>document.activeElement.id==='readCue');
 assert.deepEqual(await source(),original);
 await page.locator('#readCue')[mobile?'tap':'click']();
 await overlay.waitFor({state:'visible'});
 assert.equal(await panel.evaluate(p=>p.scrollTop),0);
 if(mobile){
  await page.setViewportSize({width:844,height:350});await page.waitForFunction(()=>innerHeight<400);
  assert.ok(await panel.evaluate(p=>p.scrollHeight>p.clientHeight));
  await page.locator('#dismiss').tap();await page.setViewportSize({width:390,height:844});
 }else await page.keyboard.press('Escape');
 await page.goto(url+'fallback.html?mobile=1');
 await page.locator('a.dedication-link')[mobile?'tap':'click']();
 await page.waitForURL(/dedication\.html/);
 await checkDedication(page.locator('.dedication-page main'),true);
 if(process.env.SCREENSHOTS&&mobile)await page.screenshot({path:process.env.SCREENSHOTS+'/tribute-224-fallback.png'});
 const fallbackTarget=page.locator('.dedication-page a');
 await fallbackTarget[mobile?'tap':'click']();
 await page.waitForURL(/fallback\.html/);
 assert.deepEqual(errors,[]);
 console.log('DEDICATION PASS',mobile?'mobile':'desktop');
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

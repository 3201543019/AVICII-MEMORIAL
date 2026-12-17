// Optional Playwright smoke suite, run from project root after npm run build.
// Takes "mobile" to exercise two-finger control; "desktop" otherwise.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const mode=process.argv[2]||'desktop',mobile=mode!=='desktop',fallback=mode==='fallback',port=mode==='desktop'?4555:fallback?4557:4556;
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





 const click=mobile?'tap':'click';
 let requests=0;
 await page.route('https://audio-ssl.itunes.apple.com/**',r=>{requests++;return r.fulfill({status:200,contentType:'audio/wav',body:silentFixture()})});
 await page.addInitScript(()=>{
  localStorage.setItem('museum:quality','low');
  const Native=window.AudioContext||window.webkitAudioContext;
  window.audioCheck={beds:[],activations:[],envelopes:[]};
  window.AudioContext=class ProbeBed extends Native{
   constructor(...args){super(...args);audioCheck.beds.push(this);audioCheck.activations.push(navigator.userActivation.isActive)}
  };
  const set=AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.setTargetAtTime=function(target,...args){audioCheck.envelopes.push(target);return set.call(this,target,...args)};
 });
 const mute=()=>page.evaluate(()=>document.getElementById('music').muted);
 const sound=()=>page.locator('#sound').getAttribute('aria-pressed');
 const actual=()=>page.evaluate(()=>({beds:audioCheck.beds.length,running:audioCheck.beds.some(c=>c.state==='running'),
  activations:audioCheck.activations,envelopes:audioCheck.envelopes,music:document.getElementById('music').getAttribute('src')}));
 const onReady=()=>page.waitForFunction(()=>!document.getElementById('hall').hidden);
 const enter=async()=>{await page.locator('#enter')[click]();await onReady()};
 const turn=async()=>{
  if(mobile)await page.locator('#sound').tap();
  else {await page.evaluate(()=>document.exitPointerLock?.());await page.locator('#sound').click()}
 };
 const start=path=>page.goto(url+path);
 await start(fallback?'fallback.html?mobile=1':'?test');
 assert.equal(await sound(),'true');
 assert.equal(await mute(),false);
 assert.deepEqual(await actual(),{beds:0,running:false,activations:[],envelopes:[],music:null});
 await enter();
 await page.waitForFunction(()=>audioCheck.beds.length===1&&audioCheck.beds[0].state==='running'&&audioCheck.envelopes.includes(.58));
 let state=await actual();
 assert.deepEqual(state.activations,[true],'the bed was created during the Enter action');
 assert.equal(state.music,null);assert.equal(requests,0);
 if(!fallback)await page.waitForFunction(()=>museumTest?.stats?.frames>2);
 await turn();assert.equal(await sound(),'false');assert.equal(await mute(),true);
 await page.waitForFunction(()=>audioCheck.beds[0].state==='suspended');
 assert.equal(await page.evaluate(()=>localStorage.getItem('museum:sound')),'off');
 // No preview on entry or Collection navigation; only its actual play control makes a request.
 await page.evaluate(()=>document.getElementById('collection').click());
 await page.locator('[data-visit="22"]')[click]();
 if(!fallback)await page.waitForFunction(()=>museumTest.focus?.id===22&&museumTest.focus?.button);
 assert.equal(requests,0);assert.equal((await actual()).music,null);
 await page.evaluate(()=>document.getElementById('collection').click());
 await page.locator('[data-album="22"]')[click]();
 await page.waitForFunction(()=>{const m=document.getElementById('music');return !m.paused&&m.readyState>=2&&m.currentTime>.05});
 assert.equal(await mute(),true);assert.equal(await sound(),'false');assert.equal(requests,1);
 await turn();assert.equal(await mute(),false);assert.equal(await sound(),'true');
 assert.equal((await actual()).running,false,'the background bed stays off during the preview');
 await page.locator('#stop')[click]();
 await page.waitForFunction(()=>audioCheck.beds[0].state==='running'&&audioCheck.envelopes.at(-1)===.58);
 assert.equal(await sound(),'true');
 await page.locator('#leave')[click]();
 await page.waitForFunction(()=>audioCheck.beds[0].state==='suspended');
 assert.equal(await sound(),'true');assert.equal((await actual()).music,null);
 await enter();await page.waitForFunction(()=>audioCheck.beds[0].state==='running');
 await turn();assert.equal(await sound(),'false');
 // The preference follows the visitor between the regular and compatibility entry routes.
 await start(fallback?'?test':'fallback.html?mobile=1');
 assert.equal(await sound(),'false');assert.equal(await mute(),true);
 await enter();
 assert.equal((await actual()).beds,0);assert.equal((await actual()).music,null);assert.equal(requests,1);
 assert.deepEqual(errors,[]);
 console.log('SOUND PASS',mode);
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

// Optional Playwright smoke suite, run from project root after npm run build.
// Takes "mobile" to exercise two-finger control; "desktop" otherwise.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const mobile=process.argv[2]==='mobile',port=mobile?4526:4525;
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



 const {bypassBand}=await import('../site/layout.js');
 const band=bypassBand();
 await page.addInitScript(()=>localStorage.setItem('museum:quality','low'));
 await page.goto(url+'?test');await page.locator('#enter')[mobile?'tap':'click']();
 await page.waitForFunction(()=>museumTest.stats?.frames>2);
 const cdp=mobile?await page.context().newCDPSession(page):null;
 const pose=()=>page.evaluate(()=>({...museumTest.pose}));
 const move=async(dir,work)=>{
  const keys={up:'w',left:'a',right:'d'};
  if(!mobile)await page.keyboard.down(keys[dir]);
  else{
   const b=await page.locator('#move'+dir[0].toUpperCase()+dir.slice(1)).boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]});
  }
  try{await work()}finally{
   if(!mobile)await page.keyboard.up(keys[dir]);else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
 };
 const wait=(f,p)=>page.waitForFunction(f,p,{timeout:15000});
 for(const side of [-1,1]){
  await page.evaluate(()=>museumTest.go({x:0,z:4.75,yaw:0,pitch:0}));
  await move('up',async()=>{await wait(()=>museumTest.pose.z<.64);await page.waitForTimeout(520)});
  const stop=await pose();
  assert.ok(stop.z>.325&&stop.z<.53,'hero blocks a straight path without letting the player clip into the base');
  let steer=stop;
  for(let attempt=0;attempt<24;attempt++){
   steer=await pose();
   const u=side*steer.x;
   if(u>band.inner+.06&&u<band.outer-.057)break;
   const target=side*(band.inner+band.outer)*.5;
   const delay=Math.min(110,Math.max(44,Math.abs(steer.x-target)*130));
   await move(steer.x<target?'right':'left',()=>page.waitForTimeout(delay));
   await page.waitForTimeout(52);
  }
  steer=await pose();
  assert.ok(side*steer.x>band.inner+.03&&side*steer.x<band.outer-.03,'steered into padded lane: '+JSON.stringify(steer));
  await move('up',()=>wait(()=>museumTest.pose.z< -5.55));
  const exit=await pose();
  assert.ok(Math.abs(steer.x-exit.x)<.08&&exit.z< -5.55,'forward walking passed all plinths');
  console.log(mobile?'touch':'WASD',side<0?'left':'right',{hit:stop.z,side:steer.x,past:exit.z});
 }
 for(let i=20;i<25;i++){
  await page.evaluate(n=>museumTest.visit(n),i);
  await wait(n=>museumTest.focus?.id===n&&museumTest.focus?.button,i);
 }
 assert.deepEqual(errors,[]);
 console.log('WALK PASS',mobile?'mobile':'desktop',band);
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

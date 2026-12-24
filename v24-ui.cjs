'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),{pathToFileURL}=require('node:url');
const root=__dirname+'/public/';
const policy=fs.readFileSync(root+'_headers','utf8').match(/Content-Security-Policy: (.+)/)[1].trim();
async function fixture(){
 const files=new Set(fs.readdirSync(root).filter(f=>f!=='_headers'));
 const mime={js:'application/javascript',html:'text/html',css:'text/css',jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml'};
 const server=http.createServer((req,res)=>{
  const name=req.url.slice(1)||'index.html';
  if(!files.has(name)){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Security-Policy':policy,'Content-Type':mime[name.split('.').at(-1)]});
  res.end(fs.readFileSync(root+name));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return server;
}
async function run(browser,url,width){
 const p=await browser.newPage({viewport:{width,height:844}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.setDefaultTimeout(9000);
 p.setDefaultNavigationTimeout(40000);
 const r=await p.goto(url);
 if(!url.startsWith('file:'))assert.equal(r.headers()['content-security-policy'],policy);
 const btn=id=>p.locator('[data-action="'+id+'"]').first();
 const click=id=>btn(id).click();
 const check=async label=>{
  assert.deepEqual(errors,[],label);
  const overflow=await p.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);
  assert(overflow<=0,label+' overflow '+overflow+' at '+width);
  assert(!/undefined|NaN/.test(await p.locator('body').innerText()),label);
 };
 assert((await p.locator('.intro').innerText()).includes('V2.4.2'));
 await click('page10');await check('coach');
 await click('modeldemo');await click('modelsize200');await click('modelgo');
 if(!url.startsWith('file:'))assert(await p.evaluate(()=>simulationWorker!==null||comparisonRun.data?.n===200));
 await p.waitForFunction(()=>!comparisonRun.running,null,{timeout:45000});
 assert(await p.evaluate(()=>comparisonRun.data?.n===200&&comparisonRun.data.rows.length===3));
 await check('worker');await click('modelback');await click('page0');
 await click('azdemo');await click('azmode1');
 for(let k=0;k<4;k++)await click('azadd6');
 assert((await p.locator('.az-result h3').first().innerText()).includes('仅保叫'));
 assert((await p.locator('.route-goal').innerText()).includes('1.47%'));
 await click('modelaz');await click('modelgo');await click('modelstop');await click('modelback');
 await click('azclear');await click('azmode2');await click('azadd10');await click('azmode0');
 await p.fill('#azText','123456789万 2条');await click('azparse');
 assert((await p.locator('.az-result').innerText()).includes('虚听'));
 await check('virtual wait');
 if(url.startsWith('file:')){await p.close();console.log('V2.4 offline simulation OK',width);return}
 await click('page4');await click('jump29');await check('path');
 async function solve(){
  const reading=await p.evaluate(()=>isReading24(q.mode));
  const picks=await p.evaluate(()=>(isReading24(q.mode)?read24Best(q):advBest(q)).split(','));
  for(const n of picks){
   if(reading)while(await btn('rdstep').count())await click('rdstep');
   await click((reading?'rdpick':'advpick')+n);
   await click(reading?'rdgo':'advgo');
  }
  assert(await p.evaluate(()=>result.ok&&validEntry(result)&&independent(result)));
 }
 for(let i=29;i<42;i++){
  await click('stage'+i);
  await check('stage '+(i+1));await solve();
  await check('feedback '+(i+1));
  await click('page4');
 }
 await p.reload();
 assert(await p.evaluate(()=>saved&&logs.length===13&&stages.slice(29).every((s,i)=>stageStats(i+29).hits===1)));
 await click('page3');
 const day=await p.evaluate(()=>{let d=dayNumber();while((d+3)%18!==17)d--;return d});
 await p.evaluate(d=>launchDay(d),day);
 await click('extra'+day);await solve();await check('daily case');await click('again');await solve();
 assert(await p.evaluate(()=>result.retry&&q.extension&&logs[1].id===logs[0].id));
 await click('next');await click('page0');await click('simstart');
 await click('simmode2');await click('simspeed3');
 const picks=await p.evaluate(()=>{const h=sim.players[0].hand.slice();return aiPickExchange(h).map(t=>{const i=h.indexOf(t);h[i]=-1;return i})});
 for(const t of picks)await click('simswap'+t);
 await click('simexok');await click('simmiss'+await p.evaluate(()=>rankMissingSuits(sim.players[0].hand)[0].s));
 let step=0;
 for(;step<250;step++){
  const phase=await p.evaluate(()=>sim.phase);
  if(phase==='done')break;
  if(phase==='watch'){await click('simstep');continue}
  if(phase==='quiz'){await check('quiz');await click('simanswer0');await click('simresume');await click('simspeed0');continue}
  if(phase==='claim'){await click('simpass');continue}
  await p.locator('[data-action^="simpick"]:enabled').first().click();await click('simplay');
 }
 assert(step<250);
 await p.reload();await click('page10');await check('report');
 assert(await p.evaluate(()=>saved&&replays.length===1&&simLogs.length===1&&simLogs[0].mode===2&&validReplays(replays)));
 await click('rephome');await click('repopen0');
 const i=await p.evaluate(()=>replays[0].frames.findIndex(f=>f.kind==='play'&&repPlayOptions(f).filter(t=>t<27).length>1&&!repPlayOptions(f).includes(27)));
 if(i>=0){
  await click('repview'+i);
  await click('reppick'+await p.evaluate(()=>replays[0].frames[repSession.index].choice));
  await click('repconfirm');await click('modelframe');await click('modelsize200');await click('modelgo');
  await p.waitForFunction(()=>!comparisonRun.running,null,{timeout:45000});
  assert(await p.evaluate(()=>comparisonRun.data?.n===200&&comparisonRun.input.left===comparisonRun.data.left));
  await check('replay simulation');await click('modelback');
 }
 await click('page2');await check('history');
 assert(await p.evaluate(()=>parseBackup(JSON.stringify({v:3,logs,simLogs,growth,replays,progressData,reads})).logs.length>=15));
 console.log('V2.4 UI OK',width,'13 stages, coach, daily extra, exam sandbox, reload, backup, model and CSP');
 await p.close();
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 let server;
 try{
  if(!process.argv[2])server=await fixture();
  const url=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/';
  for(const width of [1360,390])await run(browser,url,width);
  if(server)await run(browser,pathToFileURL(root+'index.html').href,390);
 }finally{await browser.close();if(server)server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

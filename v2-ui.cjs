'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

const target=process.argv[2]||pathToFileURL(__dirname+'/public/index.html').href;
async function exercise(browser,width){
 const context=await browser.newContext({viewport:{width,height:900},acceptDownloads:true});
 try{
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.setDefaultTimeout(6000);
  p.setDefaultNavigationTimeout(45000);
  const response=await p.goto(target);
  if(target.startsWith('https:')){
   assert(response.ok(),'HTTPS status '+response.status());
   const csp=response.headers()['content-security-policy']||'';
   for(const rule of ["default-src 'none'","script-src 'self'","style-src 'self'","frame-ancestors 'none'"])assert(csp.split(';').map(s=>s.trim()).includes(rule),'CSP: '+rule);
  }
  const action=name=>p.locator('[data-action="'+name+'"]').first();
  const click=name=>action(name).click();
  const check=async name=>{
   assert.deepEqual(errors,[],width+' '+name+' '+errors.join('\n'));
   const overflow=await p.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)-innerWidth);
   assert(overflow<=0,width+' '+name+' horizontal overflow '+overflow+'px');
  };
  const info=()=>p.locator('#lab .labinfo').innerText();
  await check('home');
  await action('pick13').dblclick();
  assert(await p.evaluate(()=>result?.choice===q.hand[13]&&logs.length===1),'Double click should submit once');
  await check('feedback');
  await click('azdemo');
  const select=(slot,t)=>p.locator('select[data-route="'+slot+'"]').selectOption(String(t));
  // 两张牌选重时，另一条路线自动交换，随后恢复为 A 打 6 筒、B 打 9 万。
  await select(0,23);
  await select(1,8);
  await select(1,23);
  assert.deepEqual(await p.evaluate(()=>comparePicks),[8,23]);
  await select(0,23);
  assert.deepEqual(await p.locator('.routecard strong').allInnerTexts(),['8.37%','2.17%']);
  assert.match(await p.locator('#routeBox').innerText(),/34 张进听/);
  await p.locator('#routeBox .branches summary').last().click();
  await check('comparison');
  await click('azout8');
  assert.match(await info(),/1 向听/);
  await click('azdraw23');
  await click('azdrop7');
  assert.match(await info(),/2万×2.*6筒×2/);
  await click('azundo');
  await click('azundo');
  await click('azdraw24');
  await check('draw');
  await click('azdrop7');
  assert.match(await info(),/2万×2.*5筒×4.*8筒×1/);
  await check('wait');
  await click('azswitch0');
  assert.match(await info(),/7万×4/);
  await click('azdraw6');
  assert.match(await info(),/已胡/);
  await check('win');
  await click('azswitch1');
  assert.match(await info(),/2万×2.*5筒×4.*8筒×1/);
  await click('azreset');
  assert(await action('azundo').isDisabled());
  await click('azswitch0');
  assert.match(await info(),/已胡/);
  await click('azedit');
  // 由分析台录入 13 张牌。杠亮出的 4 张不能再摸，摸到定缺必须先打。
  await click('azclear');
  await click('azmode3');
  await click('azadd8');
  await p.fill('#azText','12345678万 11条');
  await p.press('#azText','Enter');
  await click('azlab');
  assert(await action('azdraw8').isDisabled());
  await click('azdraw18');
  assert(await action('azdrop0').isDisabled());
  await click('azdrop18');
  await click('azdraw5');
  assert.match(await info(),/已胡/);
  await check('open hand');
  await click('page0');
  await click('stage23');
  await check('retreat');
  await click('pick'+await p.evaluate(()=>q.answer));
  await click('submit');
  assert(await p.evaluate(()=>q.mode===9&&result.ok&&stageStats(23).hits===1));
  assert.equal(await p.locator('.feedback .routecard').count(),2);
  await check('retreat review');
  await click('azpractice');
  assert(await p.evaluate(()=>az.hand.join()===q.hand.join()&&az.river.join()===q.river.join()&&comparePicks.join()===q.routes.join()));
  await click('azout'+await p.evaluate(()=>q.routes[q.answer]));
  await check('retreat replay');
  await click('azedit');
  await click('azreturn');
  assert(await p.evaluate(()=>q.mode===9&&result.ok&&logs.length===2));
  // 导出后多答一题，再分别验证错误文件、取消覆盖和确认恢复。
  await click('page2');
  const [download]=await Promise.all([p.waitForEvent('download'),click('export')]);
  const chunks=[];
  for await(const chunk of await download.createReadStream())chunks.push(chunk);
  const file=Buffer.concat(chunks);
  assert.equal(JSON.parse(file).logs.length,2);
  await click('page0');
  await click('mode1');await click('level2');await click('watch');
  await click('page2');await click('page0');
  await action('pick0').waitFor({timeout:8500});
  assert.equal(await p.locator('.back').count(),14);
  await click('pick1');await click('submit');await click('page2');
  const restore=async(buffer,accept,type)=>{
   const pending=p.waitForEvent('dialog');
   const upload=p.setInputFiles('#importFile',{name:'backup.json',mimeType:'application/json',buffer});
   const d=await pending;
   if(accept)await d.accept();else await d.dismiss();
   await upload;
   assert.equal(d.type(),type,d.message());
  };
  const damaged=JSON.parse(file);
  damaged.logs[0].q.hand[0]=27;
  await restore(Buffer.from(JSON.stringify(damaged)),false,'alert');
  assert(await p.evaluate(()=>logs.length===3));
  await restore(file,false,'confirm');
  assert(await p.evaluate(()=>logs.length===3));
  await restore(file,true,'confirm');
  await p.waitForFunction(()=>logs.length===2);
  await p.reload();
  assert(await p.evaluate(()=>logs.length===2&&stageStats(23).hits===1&&saved));
  await check('backup');
  console.log('V2 UI OK',width,'route comparison, free play, retreat, double-click, timer, backup');
 }finally{await context.close()}
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{for(const width of [1360,390])await exercise(browser,width)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

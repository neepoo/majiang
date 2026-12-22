const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
 for(const width of [1360,390]){
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:0.75});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{
  if(m.type()!=='error')return;
  if(m.text().includes('https://static.cloudflareinsights.com/beacon.min.js')&&m.text().includes('blocked'))console.log('Analytics blocked by CSP');
  else errors.push(m.text()+' '+m.location().url);
 });
 await page.goto(process.argv[2]||'file:///'+__dirname.replaceAll('\\','/')+'/public/index.html');
 page.setDefaultTimeout(3000);
 await page.screenshot({path:width+'.png',fullPage:true});
 async function click(a){await page.locator('[data-action="'+a+'"]').first().click()}
 for(const a of ['pick0','submit','next','page1','redo0','pick13','submit','next','page0','mode1','watch','hide','pick1','submit','next','mode2','level2','pick4','submit','page2'])await click(a);
 await page.reload();
 if(await page.evaluate(()=>logs.length!==4||document.body.scrollWidth>innerWidth))throw Error('history or width');
 await click('mode1');await click('level2');await click('watch');
 await page.waitForSelector('[data-action="pick0"]',{timeout:8000});
 if(await page.locator('.back').count()!==14)throw Error('memory countdown');
 console.log(width,errors);
 if(errors.length)throw Error('browser errors');
 }
 }finally{await browser.close()}
})();


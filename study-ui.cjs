const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const width of [1360,390]){
   const p=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:.75});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{
    if(m.type()==='error'&&!m.text().includes('cloudflareinsights'))errors.push(m.text());
   });
   p.setDefaultTimeout(5000);p.setDefaultNavigationTimeout(45000);
   await p.goto(process.argv[2]||'file:///'+__dirname.replaceAll('\\','/')+'/public/index.html');
   const click=a=>p.locator('[data-action="'+a+'"]').first().click();
   async function solve(){
    if(await p.evaluate(()=>q.mode===1)){await click('watch');await click('hide')}
    const picks=await p.evaluate(()=>{
     if(!q.mode)return [q.hand.indexOf(rows[0].tile)];
     if(q.mode===3&&q.exchange){
      const pool=q.recSwap.slice(), out=[];
      q.hand.forEach((t,idx)=>{const k=pool.indexOf(t);if(k>=0){pool.splice(k,1);out.push(idx)}});
      return out;
     }
     if(q.mode===4)return q.outs.map(w=>w.t);
     return [q.answer];
    });
    for(const i of picks)await click('pick'+i);
    await click('submit');
    assert(await p.evaluate(()=>result.ok&&(q.mode>=6||document.querySelectorAll('.lesson li').length===3)&&document.body.scrollWidth<=innerWidth));
   }
   // 1. 牌理课堂全部 36 节
   await click('page5');
   for(let i=0;i<36;i++){
    if(i)await p.locator('.paper .toolbar button').last().click();
    await click('quiz'+await p.evaluate(()=>chapters[lessonNo][5]));
    assert(await p.evaluate(()=>reads[lessonNo]&&!!document.querySelector('.explain')&&document.body.scrollWidth<=innerWidth));
    if(i===26)await p.screenshot({path:'reader'+width+'.png',fullPage:true});
   }
   // 2. 每日一题 7 天回看 + 重做返回验证
   await click('page3');
   const day=await p.evaluate(()=>dayNumber());
   for(let i=0;i<7;i++){
    await click('day'+(day-i));await solve();
    if(i===0)await p.screenshot({path:'daily'+width+'.png',fullPage:true});
   }
   await p.reload();await click('page3');
   assert(await p.evaluate(()=>result.ok&&logs.length===7));
   await click('again');await solve();
   assert(await p.evaluate(()=>document.body.textContent.includes('返回每日一题')));
   // 3. 24 关学习路线 + 两步换牌定缺
   await click('page4');
   for(let i=0;i<24;i++){
    await click('stage'+i);await solve();
    if(i===17)await p.screenshot({path:'strategy'+width+'.png',fullPage:true});
    if(i===3){await click('chain');await solve();}
    await click('page4');
   }
   for(let i=0;i<4;i++){await click('stage0');await solve();await click('page4')}
   await p.reload();
   assert(await p.evaluate(()=>stageStats(0).pass));
   await click('page4');
   await p.screenshot({path:'path'+width+'.png',fullPage:true});
   // 4. 限时快打切换、清一色、防守/壁/推拉
   await click('page0');
   await click('pace');
   assert(await p.evaluate(()=>pace===8&&!!document.querySelector('#paceBar')));
   await click('pace');await click('pace');
   assert(await p.evaluate(()=>pace===0));
   await click('flush');await solve();
   await click('mode8');await solve();await click('kind3');await solve();
   // 5. 4 人血战沙盘完整流程（换三张 → 定缺 → 摸打/响应 → 结算入库）
   await click('simstart');await click('simspeed0');
   const exIdx=await p.evaluate(()=>{
    const h=sim.players[0].hand;
    for(const s of [0,1,2]){
     const ids=h.reduce((a,t,i)=>{if(Math.floor(t/9)===s)a.push(i);return a},[]);
     if(ids.length>=3)return ids.slice(0,3);
    }
    return [0,1,2];
   });
   for(const id of exIdx)await click('simswap'+id);
   await click('simexok');
   await click('simmiss0');
   await p.screenshot({path:'sim'+width+'.png',fullPage:true});
   for(let step=0;step<40;step++){
    const ph=await p.evaluate(()=>sim.phase);
    if(ph==='done')break;
    if(ph==='claim'){
     const canW=await p.evaluate(()=>!!sim.pendingDiscard?.win);
     await click(canW?'simwin':'simpass');
     continue;
    }
    const canSelf=await p.evaluate(()=>sim.players[0].drawn!=null&&canSelfWin(sim.players[0],sim.players[0].drawn));
    if(canSelf){await click('simselfwin');continue;}
    await p.locator('[data-action^="simpick"]:enabled').first().click();await click('simplay');
   }
   assert(await p.evaluate(()=>sim.phase==='done'&&simLogs.length>=1&&document.body.scrollWidth<=innerWidth));
   // 6. 复盘分析台（快捷粘贴 14 张 + 副露预设 + 13 张三门定缺 + 溢出检查）
   await click('page0');
   await click('page7');
   await p.fill('#azText','34689万 11247788条 1万');
   await click('azparse');
   await p.screenshot({path:'az'+width+'.png',fullPage:true});
   assert(await p.evaluate(()=>az.hand.length===14&&document.body.textContent.includes('推荐打')&&document.body.textContent.includes('独有进张对比')&&document.body.scrollWidth<=innerWidth));
   await click('azpreset2');
   assert(await p.evaluate(()=>az.melds.length===1&&document.body.textContent.includes('副露分析')&&document.body.scrollWidth<=innerWidth));
   await click('azclear');
   await p.fill('#azText','456万 1379条 234567筒');
   await click('azparse');
   assert(await p.evaluate(()=>document.body.textContent.includes('开局 13 张三门定缺评估')&&document.body.textContent.includes('推荐缺【条】')&&document.body.scrollWidth<=innerWidth));
   // 7. 错题本筛选 + 训练记录（含沙盘战绩卡 + 薄弱模块诊断）
   await click('page1');
   assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
   await click('page2');
   assert(await p.evaluate(()=>document.body.textContent.includes('4 人血战沙盘战绩')&&document.body.textContent.includes('薄弱模块诊断')&&document.body.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   console.log('ALL OK (36 lessons, 24 stages, 4p sandbox, analyzer, timed, diagnostics)',width);
  }
 }finally{await browser.close()}
})();

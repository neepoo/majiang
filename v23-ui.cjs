'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const target=process.argv[2]||pathToFileURL(__dirname+'/public/index.html').href;

async function verify(browser,width){
 const ctx=await browser.newContext({viewport:{width,height:890},acceptDownloads:true});
 try{
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(8500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const response=await p.goto(target,{timeout:45000});
  if(target.startsWith('https:')){
   assert.equal(response.status(),200);
   assert(response.headers()['content-security-policy'].includes("script-src 'self'"));
  }
  const btn=id=>p.locator('[data-action="'+id+'"]').first();
  const click=id=>btn(id).click();
  const check=async label=>{
   assert.deepEqual(errors,[],width+' '+label+' '+errors.join('\n'));
   const overflow=await p.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)-innerWidth);
   assert(overflow<=0,width+' '+label+' overflow '+overflow);
  };
  const answer=async()=>{
   await click('pick'+await p.evaluate(()=>q.hand.indexOf(rows[0].tile)));
   await click('submit');
  };
  await check('start');
  await click('page9');
  assert.equal(await p.locator('.skill').count(),8);
  await check('plan');
  await click('page4');await click('stage0');await click('pace');
  await p.waitForFunction(()=>paceTimedOut,null,{timeout:11500});
  await answer();
  assert(await p.evaluate(()=>result.timedOut&&result.ok&&!stageStats(0).hits&&mistakes().length===1));
  await click('pace');await click('pace');
  await click('page1');await click('redo0');await click('hint');await answer();
  assert(await p.evaluate(()=>result.assisted&&result.review.step===0&&mistakes().length===1));
  await click('next');await click('redo0');await answer();
  assert(await p.evaluate(()=>result.review.step===0&&mistakes().length===1));
  await check('early review');
  // Use an isolated browser clock to revisit the same card on four Beijing dates.
  const now=await p.evaluate(()=>Date.now());
  for(const day of [1,3,7,14]){
   await p.clock.setFixedTime(new Date(now+day*86400000));
   await click('page9');await click('due');await answer();
   assert(await p.evaluate(()=>independent(result)));
  }
  assert(await p.evaluate(()=>mistakes().length===0));
  await p.clock.setFixedTime(new Date(now+15*86400000));
  await click('page0');
  for(const stage of [24,25,26,27,28]){
   await click('stage'+stage);
   await check('stage '+stage);
   if(stage<=26){
    if(stage===24){await click('seqlevel4');await click('seqlevel0')}
    const picks=await p.evaluate(()=>sequenceBestChoice(q).split(','));
    for(const n of picks){
     await click('seqpick'+n);await click('seqgo');
     await check('answer '+stage);
    }
   }else{
    await click('level2');
    if(stage===27){
     await click('tblmanual');
     for(let round=0;round<3;round++){
      for(let n=0;n<3;n++)await click('tblstep');
      await check('dynamic '+round);
      await click('tbldrop13');await click('tblplay');
     }
    }
    await click('tblpick'+await p.evaluate(()=>q.answer));await click('tblsubmit');
   }
   assert(await p.evaluate(()=>result.ok&&stageStats(q.stage).hits===1&&validEntry(result)),'stage '+stage);
   await check('result '+stage);
   if(stage===26){
    await click('seqexplore1');await check('analysis');
    await click('azreturn');assert(await p.evaluate(()=>result.ok&&q.stage===26));
   }
   await click('page0');
  }
  await p.reload();
  assert(await p.evaluate(()=>saved&&[24,25,26,27,28].every(i=>stageStats(i).hits===1)&&logs.length===12));
  await click('simstart');await click('simspeed0');
  const swap=await p.evaluate(()=>{
   const h=sim.players[0].hand.slice();
   return aiPickExchange(h).map(t=>{const i=h.indexOf(t);h[i]=-1;return i});
  });
  for(const i of swap)await click('simswap'+i);
  await click('simexok');
  await click('simmiss'+await p.evaluate(()=>rankMissingSuits(sim.players[0].hand)[0].s));
  assert(await p.evaluate(()=>!sim.coach));
  // Use actual game actions to play through the entire hand without looking at hidden tiles.
  await p.evaluate(()=>{
   for(let turn=0;turn<80&&sim.phase!=='done';turn++){
    if(sim.phase==='claim'){simAction(sim.pendingDiscard.win?'simwin':'simpass');continue}
    const u=sim.players[0];
    if(u.drawn!=null&&canSelfWin(u,u.drawn)){simAction('simselfwin');continue}
    const hand=u.drawn==null?u.hand.slice():u.hand.concat(u.drawn);
    let i=hand.findIndex(t=>Math.floor(t/9)===u.missing);
    if(i<0)i=hand.indexOf(analyze(hand,u.missing,allVisibleTiles(),u.melds.length)[0].tile);
    simAction('simpick',i);simAction('simplay');
   }
  });
  assert(await p.evaluate(()=>sim.phase==='done'&&simLogs[0].version===23&&validReplays(replays)&&replays.length===1));
  await check('settlement');
  await p.reload();await click('rephome');await click('repopen0');
  assert.equal(await p.locator('.rep-home .az-result').count(),0);
  await click('repbegin');
  const total=await p.evaluate(()=>replays[0].keys.length);
  for(let i=0;i<total;i++){
   assert.equal(await p.locator('.rep-feedback').count(),0);
   const picks=await p.evaluate(()=>[].concat(replays[0].frames[repSession.index].choice));
   for(const n of picks)await click('reppick'+n);
   await click('repconfirm');await check('replay '+i);
   if(await btn('repaz').count()){
    await click('repaz');await click('azreturn');
    assert(await p.evaluate(()=>page===8&&repSession.answered));
   }
   await click('repnext');
  }
  await click('repreveal');await check('timeline');
  await click('page2');await check('records');
  const [dl]=await Promise.all([p.waitForEvent('download'),click('export')]);
  const chunks=[];
  for await(const c of await dl.createReadStream())chunks.push(c);
  const file=Buffer.concat(chunks);
  const d=JSON.parse(file);
  assert.equal(d.v,3);assert.equal(d.replays[0].attempts.length,total);
  const restore=async data=>{
   const waiting=p.waitForEvent('dialog');
   const done=p.setInputFiles('#importFile',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   const dialog=await waiting;await dialog.accept();await done;
   assert.equal(dialog.type(),'confirm',dialog.message());
  };
  await restore({...d,replays:[],logs:[]});
  await p.waitForFunction(()=>!logs.length&&!replays.length);
  await restore(d);await p.waitForFunction(()=>logs.length>0&&replays.length===1);
  await p.reload();await click('rephome');
  assert.equal(await p.evaluate(()=>replays[0].attempts.length),total);
  await check('restore');
  console.log('V2.3 UI OK',width,'timed, review schedule, stages 25–29, profile, full match,',total,'blind retries, history and backup');
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{for(const width of [1360,390])await verify(browser,width)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

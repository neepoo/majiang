const fs=require('node:fs'),assert=require('node:assert/strict');
const api=new Function(['engine','lessons','art','course','reader','strategy','real','analyzer','routes','sequence','table','replay','growth','backup'].map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n')+';let q;return {strategyTask,defenseTask,analyze,tally,structure,chapters,stages,set(t){q=t},followDraws,evalStep2,parseTileInput,suitKeepValue,rankMissingSuits}')();

// 1. 验证 36 节课堂与 42 关无重复
assert.equal(api.chapters.length,36);
assert.equal(api.stages.length,42);
for(const [name,shape,idea,ask,opts,right,why,stage] of api.chapters){
 assert(opts[right]&&stage>=0&&stage<api.stages.length,`Bad chapter ${name} -> stage ${stage}`);
 assert(shape.split(' ').every(s=>/^[1-9]+$/.test(s)));
}
// 确认第 13 关与第 21 关不再重复
assert.notDeepEqual(api.stages[12].slice(0,2),api.stages[20].slice(0,2));

// 2. 验证四张同牌“虚听”拆牌修复与复合形全覆盖（含 1122 / 8899 / 689 / 7788）
const quadMsg=api.structure([0,0,0,0,3,4,5,6,7,8,10,11,12],1);
assert(quadMsg.includes('虚听')&&quadMsg.includes('234条（顺）'),quadMsg);
const compMsg=api.structure([2,3,5,7,8,9,9,10,12,15,15,16,16],3);
assert(compMsg.includes('89万（边搭）')&&compMsg.includes('6万（浮牌）'),compMsg);
assert(compMsg.includes('78条（两面）')&&compMsg.includes('24条（多余搭）'),compMsg);
assert(compMsg.includes('7788条')&&compMsg.includes('689万'),compMsg);
const edge1122=api.structure([0,0,1,1,4,5,6,11,12,13,15,15,16],1);
assert(edge1122.includes('1122万'),edge1122);
const edge8899=api.structure([7,7,8,8,1,2,3,11,12,13,15,15,16],1);
assert(edge8899.includes('8899万'),edge8899);

// 3. 验证 180 道牌理题（含第 20 关真实倍率与手牌一致性）
for(let i=14;i<20;i++)for(let k=0;k<30;k++){
 const q=api.strategyTask(i);
 if(i===19){
  const ev=a=>a.win*a.gain-a.penalty*a.loss;
  assert.equal(q.hand.length,14);
  if(q.fastName.includes('1倍'))assert.equal(q.fast.gain,1);
  assert.equal(q.answer,ev(q.fast)===ev(q.big)?2:Number(ev(q.big)>ev(q.fast)));
  continue;
 }
 if(i===14){
  assert(q.answer>=0&&q.answer<=4);
  assert.equal(q.hand.length,13);
  continue;
 }
 const top=api.analyze(q.hand,q.missing,q.river)[0];
 assert.equal(top.sh,18-i);
 assert(top.total>0);
 if(i===17){
  api.set(q);
  const st=api.evalStep2(top);
  assert(st.avgOuts>0&&st.goodRate>=0&&st.goodRate<=100);
  for(const plan of st.plans){
   const h=q.hand.slice();h.splice(h.indexOf(top.tile),1);h.push(plan.t);
   const best=api.analyze(h,q.missing,q.river.concat(top.tile))[0];
   assert.equal(best.sh,0);
   assert.equal(plan.wins.reduce((v,w)=>v+w.n,0),best.total);
  }
 }
}

// 4. 压测 500 道防守/壁/推拉/查叫题：0 张数超限(>4)、0 点杠冒充碰、0 题干剧透
const subsSeen=new Set();
for(let k=0;k<500;k++){
 const d=api.defenseTask();
 assert.equal(d.mode,8);
 assert(d.options[d.answer]&&d.reason.length===3);
 subsSeen.add(d.kind+':'+d.sub);
 if(d.kind==='avoid'){
  const all=[...d.oppMelds.flat(),...d.oppRiver,...d.hand];
  assert(Math.max(...api.tally(all))<=4,`>4 tile bug in avoid sub=${d.sub}: ${JSON.stringify(d)}`);
  if(d.sub===2){
   const suits='万条筒';
   const safeName=(d.hand[d.answer]%9+1)+suits[Math.floor(d.hand[d.answer]/9)];
   assert(!d.prompt.includes(safeName),`sub=2 leaked safe tile ${safeName}`);
  }
 }
 if(d.kind==='endgame'&&d.sub===2){
  assert.equal(api.tally(d.hand)[d.t],2,'endgame sub=2 must hold exactly 2 copies for pong');
 }
}
assert(subsSeen.has('avoid:3')&&subsSeen.has('pushpull:4')&&subsSeen.has('endgame:3'),`Missing new defense subs: ${[...subsSeen]}`);

// 5. 验证复盘分析台快捷解析 + AI 换三张在最短门 >=5 张时仍严格换出 3 张
assert.deepEqual(api.parseTileInput('34689万 11247788条'),[2,3,5,7,8,9,9,10,12,15,15,16,16]);
assert.deepEqual(api.parseTileInput('123m456s789p'),[0,1,2,12,13,14,24,25,26]);
const aiExCheck=new Function(['engine','lessons','art','course','reader','strategy','real'].map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n')+';return {aiPickExchange}')();
assert.equal(aiExCheck.aiPickExchange([0,1,4,7,8, 9,10,11,12,13,14,15,16]).length,3); // 5-8 最短门
assert.equal(aiExCheck.aiPickExchange([0,2,4,6,8, 9,10,11,12,13, 18,19,20]).length,3); // 3-5-5 最短门
assert.equal(aiExCheck.aiPickExchange([0,1,2,3,4,5, 9,10,11,12,13,14,15]).length,3); // 0-6-7 最短门
// 6. 验证副露分析（1副碰 + 11张出牌 / 10张听口）
const azApi=new Function(['engine','lessons','art','course','reader','strategy','real','analyzer'].map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n')+';return {analyzeOpenHand}')();
const openRes=azApi.analyzeOpenHand([0,1,2,10,11,12,13,14,15,15,16],[{type:'pong',tiles:[8,8,8]}],2,[7,16]);
assert.equal(openRes.kind,'discard');
assert.equal(openRes.ranked[0].sh,0);
assert(openRes.ranked[0].total>0);
const openWait=azApi.analyzeOpenHand([0,1,2,10,11,12,13,14,15,15],[{type:'pong',tiles:[8,8,8]}],2,[7,16]);
assert.equal(openWait.kind,'wait');
assert.equal(openWait.sh,0);

console.log('36 lessons, 42 stages, composite fix, 180 EV/strategy, 500 defense/wall/pushpull & parser OK');

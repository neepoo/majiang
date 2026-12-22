const assert=require('node:assert/strict');
const fs=require('node:fs');
const {daily,special,seeded,analyze,tally,distance,weekday,evalExchangePick,chainMissingTask,rankMissingSuits}=new Function(['engine','lessons','art','course','reader','strategy','real'].map(name=>fs.readFileSync('public/'+name+'.js','utf8')).join('\n')+';return {daily,special,seeded,analyze,tally,distance,weekday,evalExchangePick,chainMissingTask,rankMissingSuits}')();
function verify(hand,visible,missing,list){
 const counts=tally(visible),suits=[0,1,2].filter(s=>s!==missing);
 const expected=[];
 for(let t=0;t<27;t++){
  if(counts[t]>=4||!suits.includes(Math.floor(t/9)))continue;
  const c=tally([...hand,t]);
  if(hand.length===13?distance(c,suits)===-1:openWin(c,suits))expected.push([t,4-counts[t]]);
 }
 assert.deepEqual(list.map(w=>[w.t,w.n]),expected);
}
const score=new Function(fs.readFileSync('public/engine.js','utf8')+';return suitScore')();
function openWin(c,suits){
 const [a,b]=suits.map(s=>score(c.slice(s*9,s*9+9)));
 return a.slice(0,8).some((v,i)=>v+b[7-i]===11);
}
// 校验定缺评分公式修复：456万/111万 成型面子必须优于 1379条 四张散牌
const g=(s,d)=>[...d].map(x=>9*s+(Number(x)-1));
assert.equal(rankMissingSuits([...g(0,'456'),...g(1,'1379'),...g(2,'234567')])[0].s,1);
assert.equal(rankMissingSuits([...g(0,'111'),...g(1,'1379'),...g(2,'234567')])[0].s,1);
assert.equal(rankMissingSuits([...g(0,'159'),...g(1,'234'),...g(2,'1235578')])[0].s,0);

// 每日一题：需包含模式 8 防守查叫与清一色
let seenDefense=0, seenFlush=0;
for(let d=20800;d<21165;d++){
 const q=daily(d);
 assert.deepEqual(q,daily(d));
 assert.equal(q.day,d);
 if(q.mode===8){seenDefense++;continue;}
 assert(Math.max(...tally([...(q.hand||[]),...q.river]))<=4);
 if(weekday(d)!==6)assert.equal(q.mode,[0,1,2,4,3,5][weekday(d)]);
 if(q.mode===0)assert(analyze(q.hand,q.missing,q.river)[0].total>0);
 if(q.mode===1)assert.equal(q.river.filter(t=>t===q.target).length,q.answer);
 if(q.mode===2)assert.equal(8-[...q.river,...q.hand].filter(t=>q.targets.includes(t)).length,q.answer);
 if(q.flush)seenFlush++;
}
assert(seenDefense>=15&&seenFlush>=25,`Expected defense (${seenDefense}) & flush (${seenFlush}) in daily rotation`);

const roll=seeded(183);
const flushPatterns=new Set();
let flush7p=0, sevenKongTraps=0, midPongs=0, missingAgree=0, missingTotal=0;
for(let i=0;i<300;i++){
 const q=special(4,i%3,roll);
 verify(q.hand,q.hand,q.missing,q.outs);
 if(i%3===2){
  assert(q.flush);
  assert.equal(new Set(q.hand.map(t=>Math.floor(t/9))).size,1);
  flushPatterns.add(q.hand.map(t=>t%9+1).join(''));
  if(q.sevenFlush)flush7p++;
  else assert(q.outs.length>=3);
 }
 const s=special(5,0,roll),v=s.hand.concat(s.t);
 assert.equal(s.hand.length,13);
 assert(Math.max(...tally(v))<=4);
 if(s.sevenKongTrap){sevenKongTraps++;assert.equal(s.answer,0);}
 else if(s.midPong){midPongs++;assert.equal(s.beforeSh,1);}
 else{
  verify(s.hand,v,s.missing,s.before);
  const rest=s.hand.filter(t=>t!==s.t);
  if(!s.kong)rest.splice(rest.indexOf(s.after.discard),1);
  verify(rest,v,s.missing,s.after.outs);
 }
 const x=special(3,0,roll);
 assert.equal(x.hand.length,13);
 if(!x.exchange){
  missingTotal++;
  if(rankMissingSuits(x.hand)[0].s===x.answer)missingAgree++;
 }else{
  const recIdx=[], pool=x.recSwap.slice();
  x.hand.forEach((t,idx)=>{const k=pool.indexOf(t);if(k>=0){pool.splice(k,1);recIdx.push(idx);}});
  assert.equal(recIdx.length,3);
  assert(evalExchangePick(x,recIdx).ok);
  const chained=chainMissingTask(x,recIdx,roll);
  assert.equal(chained.hand.length,13);
  assert(Math.max(...tally(chained.hand))<=4);
  assert(chained.bestSuits.includes(chained.answer));
 }
}
assert(flushPatterns.size>=40,`Procedural flush should yield >=40 patterns, got ${flushPatterns.size}`);
assert(flush7p>=5,`Expected seven-pairs flush hands, got ${flush7p}`);
assert(sevenKongTraps>=10,`Expected seven-pairs kong traps, got ${sevenKongTraps}`);
assert(midPongs>=15,`Expected mid-game 1-shanten pong drills, got ${midPongs}`);
assert.equal(missingAgree,missingTotal,`rankMissingSuits must agree 100% with special(3,missing) (${missingAgree}/${missingTotal})`);
console.log(`365 daily (def:${seenDefense},flush:${seenFlush}), 900 specialist (${flushPatterns.size} flush shapes, ${flush7p} 7p-flush, ${sevenKongTraps} kong-traps, ${midPongs} mid-pongs, missing ${missingAgree}/${missingTotal}) OK`);

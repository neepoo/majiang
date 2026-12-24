'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const scripts=[...fs.readFileSync('public/index.html','utf8').matchAll(/<script defer src="([^"]+\.js)"/g)]
 .map(m=>m[1]).filter(f=>f!=='app.js');
const {
 routeExample,routeStats,rankState,drawState,discardState,knownTiles,retreatTask,analyzeOpenHand,
 parseTileInput,seeded,question,special,daily,strategyTask,defenseTask,chainMissingTask,
 evalExchangePick,rankMissingSuits,splitWin,waits,tally,analyze,parseBackup,commitBackup,validEntry
}=new Function(scripts.map(f=>fs.readFileSync('public/'+f,'utf8')).join('\n')+
 '\nreturn {routeExample,routeStats,rankState,drawState,discardState,knownTiles,retreatTask,analyzeOpenHand,'+
 'parseTileInput,seeded,question,special,daily,strategyTask,defenseTask,chainMissingTask,'+
 'evalExchangePick,rankMissingSuits,splitWin,waits,tally,analyze,parseBackup,commitBackup,validEntry}')();

const roll=seeded(20261222);
const assertSupply=tiles=>assert(Math.max(...tally(tiles))<=4,'同种牌超过 4 张 '+tiles);
const outs=ws=>ws.map(w=>[w.t,w.n]);
const row=(s,t)=>rankState(s).find(r=>r.tile===t);
const demo=routeExample();
assert.deepEqual(demo.hand,parseTileInput('2234455689万 6888筒'));
assert.equal(demo.missing,1);
const keep=row(demo,23),back=row(demo,8);
assert.deepEqual(keep.draws,[[6,4]]);
assert.deepEqual([keep.sh,back.sh,back.total],[0,1,34]);
const a=routeStats(demo,keep),b=routeStats(demo,back);
assert.deepEqual([a.direct,a.second,a.ways,a.total],[4,360,732,8742]);
assert.deepEqual([b.direct,b.second,b.ways,b.total],[0,190,190,8742]);
for(const [draw,expected] of [[23,[[1,2],[23,2]]],[24,[[1,2],[22,4],[25,1]]]]){
 const p=b.plans.find(plan=>plan.t===draw);
 assert.equal(p.discard,7);
 assert.deepEqual(outs(p.wins),expected);
 const next=discardState(drawState(discardState(demo,8),draw),7);
 assert.deepEqual(next.river,[8,7]);
 assert.deepEqual(outs(waits(next.hand,knownTiles(next),next.missing)),expected);
}
assert.deepEqual(demo,routeExample(),'推演不应改动原手牌');
const blocked={...demo,river:[6,6,6,6]};
assert.deepEqual([23,8].map(t=>routeStats(blocked,row(blocked,t)).ways),[30,118]);
assert.equal(drawState(discardState(blocked,23),6),null,'四张已见不得再摸');
const missing=drawState(discardState(demo,23),9);
assert.equal(discardState(missing,8),null);
assert.deepEqual(discardState(missing,9).river,[23,9]);
assert(splitWin(drawState(discardState(demo,23),6).hand));

for(const n of [3,4]){
 const st={hand:parseTileInput('12345689万 116条'),missing:2,river:[],
  melds:[{type:n===3?'pong':'gang',tiles:Array(n).fill(6)}]};
 const r=row(st,14);
 // 碰 7 万仍有第四张。杠完不能等第五张，此时需再进一张才能听牌。
 assert.equal(r.sh,n===3?0:1);
 assert.deepEqual(r.draws,n===3?[[6,1]]:[[7,3],[8,3],[9,2]]);
 const stats=routeStats(st,r);
 assert.equal(stats.N,108-11-n,'明杠比碰多用一张实体牌');
 assert.equal(stats.direct,4-n);
 const waiting=discardState(st,14);
 const w=analyzeOpenHand(waiting.hand,st.melds,st.missing,waiting.river);
 assert.equal(w.sh,r.sh);
 assert.deepEqual(outs(w.ws),n===3?r.draws:[]);
 const win=drawState(waiting,6);
 if(n===4)assert.equal(win,null);
 else assert.equal(analyzeOpenHand(win.hand,win.melds,win.missing,win.river).kind,'win');
}

// 每种题型都经过真实的导出字段校验，含课程、每日题和错题重试。
const entries=[];
function sample(q,choice=q.answer){
 const id=100000+entries.length;
 const l={q,choice,id,time:id,ok:true,retry:false,assisted:false};
 assert(validEntry(l),'自产记录无法导入 '+JSON.stringify(l));
 if(entries.length<350)entries.push(l);
}
for(let m=0;m<3;m++)for(let level=0;level<=2;level++){
 const q=question(m,level,false,roll);
 sample(q,m===0?q.hand[0]:q.answer);
 sample(special(4,level,roll));
}
for(const i of [14,19])sample({...strategyTask(i),stage:i});
for(let d=20000;d<20028;d++){
 const q=daily(d);
 sample(q,q.exchange?q.recSwap.map(t=>q.hand.indexOf(t)).join(','):q.mode===0?q.hand[0]:q.answer);
}

const decisions=new Set();
for(let i=0;i<120;i++){
 const q=retreatTask(roll);
 assertSupply(q.hand.concat(q.river));
 const rows=analyze(q.hand,q.missing,q.river);
 const pair=q.routes.map(t=>rows.find(r=>r.tile===t));
 assert.deepEqual(pair.map(r=>r.sh).sort(),[0,1]);
 const scores=pair.map(r=>routeStats(q,r).ways);
 assert.notEqual(scores[0],scores[1]);
 assert.equal(q.answer,Number(scores[1]>scores[0]));
 decisions.add(pair[q.answer].sh);
 if(i<12)sample({...q,stage:23});
}
assert.equal(decisions.size,2,'向听倒退训练应同时有保听、退听的正确例题');

const tag=rankMissingSuits(parseTileInput('224466万 1234567条')).find(e=>e.s===0).tag;
assert(!tag.includes('面子'),'224466 不能直接算成面子');
for(let i=0;i<1000;i++){
 const q=special(3,0,roll,'exchange');
 assert.equal(q.answer,rankMissingSuits(q.hand)[0].s,'换牌题误拆强门');
 const indices=q.recSwap.map(t=>q.hand.indexOf(t));
 assert.equal(new Set(indices).size,3);
 assert(evalExchangePick(q,indices).ok);
 const next=chainMissingTask(q,indices,roll);
 assert.equal(next.received.length,3);
 assert.equal(new Set(next.received.map(t=>Math.floor(t/9))).size,1);
 assert.equal(next.hand.length,13);
 assertSupply(q.hand.concat(next.received));
 assert.deepEqual(next.evals,rankMissingSuits(next.hand));
 assert.equal(next.answer,next.evals[0].s);
 if(i<15){sample(q,indices.join(','));sample(next)}
}

for(const seed of [22,1026,...Array.from({length:100},(_,i)=>i)]){
 const q=special(5,0,seeded(seed),'kong');
 assert.equal(tally(q.hand)[q.t],3);
 assert(!splitWin(q.hand.concat(q.t)),'已能自摸时不应出暗杠题');
 if(seed===22){
  assert(q.sevenKongTrap);
  assert.equal(q.before[0].n,3);
 }
 if(seed<12)sample(q);
}
sample(special(5,0,roll,'pong'));

const attackAnswers=new Set(),attackPositions=new Set(),latePositions=new Set(),seen=new Set();
for(let i=0;i<500;i++){
 for(const kind of ['pushpull','avoid','endgame']){
  const q=defenseTask(roll,kind);
  const all=q.hand.concat(q.river,(q.oppMelds||[]).flat(),q.t==null?[]:[q.t]);
  assertSupply(all);
  seen.add(q.kind+q.sub);
  if(i<25)sample(q);
  if(q.kind==='pushpull'){
   const [gain,risk]=[...q.prompt.matchAll(/(\d+)%/g)].map(m=>Number(m[1]));
   assert(Number.isFinite(gain)&&Number.isFinite(risk));
   assert.notEqual(gain-4*risk,0,'攻防期望相同无法唯一判题');
   const attack=q.options.findIndex(o=>o.label.includes('进攻'));
   assert.equal(q.answer,gain>4*risk?attack:1-attack);
   attackAnswers.add(q.answer===attack);
   attackPositions.add(attack);
   assert(!q.hand.some(t=>Math.floor(t/9)===q.missing));
   const moves=analyze(q.hand,q.missing,q.river.concat(q.oppMelds.flat()));
   const picks=q.options.map(o=>moves.find(m=>m.tile===parseTileInput(o.label)[0]));
   assert.equal(picks[attack].sh,0);
   assert(picks[attack].total>0);
   assert.equal(picks[1-attack].sh,1);
   assert.equal(Math.floor(picks[1-attack].tile/9),q.oppMissing);
  }else if(q.kind==='endgame'){
   latePositions.add(q.answer);
   if(q.sub===2)assert.equal(tally(q.hand)[q.t],2);
   if(q.sub===3){
    assert(!splitWin(q.hand));
    const rows=analyze(q.hand,q.missing,q.river);
    for(const o of q.options)assert.equal(rows.find(r=>r.tile===parseTileInput(o.label)[0]).sh,0);
   }
  }
 }
}
assert.equal(seen.size,9);
for(const s of [attackAnswers,attackPositions,latePositions])assert.equal(s.size,2);

const backup={v:2,exportedAt:new Date(100000).toISOString(),logs:entries,progressData:{23:[true,false]},reads:{35:true},
 simLogs:[{time:1000,score:-4,dealtIn:true,won:false,acc:81,tenpaiTurn:null}]};
const raw=JSON.stringify(backup);
assert.deepEqual(parseBackup(raw),JSON.parse(raw));
const legacy=JSON.parse(raw);
legacy.v=1;
delete legacy.simLogs;
delete legacy.logs.find(l=>l.q.mode===6).q.river;
assert.equal(parseBackup(JSON.stringify(legacy)).logs.length,entries.length);
assert.throws(()=>parseBackup('invalid'));
for(const mutate of [
 d=>d.logs[0].q.hand[0]=27,
 d=>d.logs[0].q.hand.fill(1),
 d=>d.logs[0].q.mode=44,
 d=>d.logs[0].q.note='<img src=x>',
 d=>d.logs[0].time='2025',
 d=>d.progressData[23]=[true,1],
 d=>d.reads[99]=true,
 d=>d.simLogs[0].won=1,
 d=>d.v=3
]){
 const copy=JSON.parse(raw);mutate(copy);
 assert.throws(()=>parseBackup(JSON.stringify(copy)));
}
const old=[['quetang-v1','old logs'],['quetang-reader','old chapters'],['quetang-sims','old games']];
const memory=new Map(old);
let fail=true;
const store={
 getItem:k=>memory.get(k)??null,
 setItem(k,v){if(fail&&k==='quetang-sims')throw Error('quota');memory.set(k,v)},
 removeItem:k=>memory.delete(k)
};
assert.throws(()=>commitBackup(parseBackup(raw),store),/quota/);
assert.deepEqual([...memory],old,'导入写入失败后应回滚，包括原先不存在的课程键');
fail=false;
commitBackup(parseBackup(raw),store);
for(const [key,field] of [['v1','logs'],['course','progressData'],['reader','reads'],['sims','simLogs']]){
 assert.deepEqual(JSON.parse(memory.get('quetang-'+key)),JSON.parse(raw)[field]);
}
console.log('V2 OK: two-draw odds, open hands, 120 retreat, 1000 exchanges, 102 kongs, 1500 defense and '+entries.length+' saved entries, rollback');

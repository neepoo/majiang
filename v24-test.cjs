'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const files=[...fs.readFileSync('public/index.html','utf8').matchAll(/<script defer src="([^"]+\.js)"/g)].map(m=>m[1]);
assert.equal(files.pop(),'app.js');
const code=files.map(f=>fs.readFileSync('public/'+f,'utf8')).join('\n');
const api=new Function(code+`
const logs=[];let saved=true;
return {mcWait,mcStart,mcBatch,modelInput,routeGoals,mcDeal,mcDiscard,waits,deal,sequenceTask,sequenceBestChoice,tableTask,dailyExtra,advBest,read24Best,sequenceCorrect,isReading24,analyzeOpenHand,parseTileInput,tally,analyze,rankState,routeStats,routeExample,daily,stages,examples,allModes,skillResults,recordStage,stageStats,validEntry,seeded};
`)();
const {analyzeOpenHand,parseTileInput:read,daily}=api;
const h=read('123456789万 2条'),m=[{type:'pong',tiles:[10,10,10]}];
assert.equal(analyzeOpenHand(h,m,2,[]).sh,1,'碰后自己占用四张，不能等第五张');
assert.equal(analyzeOpenHand(h,m,2,[]).ws.length,0);
assert.equal(analyzeOpenHand(h.concat(13),m,2,[]).ranked.find(r=>r.tile===13).sh,1);
assert.equal(analyzeOpenHand(h,[{type:'pong',tiles:[11,11,11]}],2,[10,10,10]).sh,0,'牌河见光仍是结构听牌');
const fridays=[];
for(let d=Date.parse('2026-12-25')/86400000;d<Date.parse('2029-07-27')/86400000;d+=7){
 const x=daily(d);assert.deepEqual(x,daily(d));assert.equal(x.mode,3);fridays.push(x.answer);
}
for(let i=0;i<=fridays.length-12;i++)assert(new Set(fridays.slice(i,i+12)).size>=2,'连续12周答案相同');
console.log('V2.4 open-hand limits and Friday distribution OK');
const st=api.routeExample();st.river=[6,6,6,6];
const goals=api.routeGoals(st,api.rankState(st));
assert(goals.dead&&goals.short.includes('仅保叫'));
assert.deepEqual(goals.winners.map(x=>x.r.tile).sort(),[7,8]);
assert.equal(goals.winners[0].s.ways,118);
assert.equal(api.stages.length,42);
assert.equal(api.examples.length,42);
assert.equal(api.allModes.length,28);
const roll=api.seeded(24020);
for(let d=20811;d<20847;d++){
 const q=api.dailyExtra(d);assert.deepEqual(api.dailyExtra(d),q);
 const choice=q.mode<13?api.sequenceBestChoice(q):q.mode===13?q.draws.concat(q.answer).join(','):q.mode===14?q.answer:api.isReading24(q.mode)?api.read24Best(q):api.advBest(q);
 const l={q,choice,time:d,id:d,ok:true};
 assert(api.validEntry(l),'daily extra '+q.mode);
 assert(api.skillResults(l).every(([id,ok])=>id>=0&&id<=7&&ok),'skills '+q.mode);
}
for(let i=0;i<5;i++){
 const x=api.sequenceTask(10,0,roll,3,false);
 const l={q:{...x,stage:24},choice:api.sequenceBestChoice(x),ok:true};
 api.recordStage(l);assert(!api.skillResults(l).some(([id])=>id===2));
}
assert(!api.stageStats(24).pass);
for(let i=0;i<150;i++){
 const pool=Array.from({length:72},(_,j)=>j%18);
 const hand=api.deal(pool,13,roll);
 assert.deepEqual(api.mcWait({hand,missing:2,extra:[]}),api.waits(hand,hand,2).map(w=>w.t));
}
const job={...api.modelInput(st),tiles:[23,8,7],seed:24023};
const run=api.mcStart(job);
assert.equal(run.left,51);
const sample=api.mcDeal(run.job,roll);
assert(api.tally(sample.seats.flatMap(p=>p.hand).concat(st.river,sample.wall)).every(x=>x===4));
const a=api.mcBatch(run,100);
const twin=api.mcStart(job);api.mcBatch(twin,30);
assert.deepEqual(api.mcBatch(twin,70),a);
assert(a.rows.every(r=>r.ready>=r.won&&r.won>=r.big&&r.won+r.penalty<=100));
assert.equal(a.rows[0].ready,100);
const reordered=api.mcBatch(api.mcStart({...job,tiles:[7,23,8]}),100);
for(const r of a.rows){
 const alt=reordered.rows.find(s=>s.t===r.t);
 assert.equal(r.net,alt.net);assert.equal(r.won,alt.won);
}
const frame={left:51,players:Array.from({length:4},(_,id)=>({win:null,missing:1,river:id===2?st.river:[],melds:[],secret:'excluded'}))};
const input=api.modelInput(st,frame);
assert(!JSON.stringify(input).includes('excluded'));
assert.throws(()=>api.mcStart({...input,tiles:[23,8],left:12}));
console.log('V2.4 cross-mode OK: 42 stages, 36 daily extras, guided score isolation, 150 waits, paired samples, branch order and wall accounting');

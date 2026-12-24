'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const files=[...fs.readFileSync('public/index.html','utf8').matchAll(/<script defer src="([^"]+\.js)"/g)].map(m=>m[1]);
assert.equal(files.pop(),'app.js');
const script=files.map(f=>fs.readFileSync('public/'+f,'utf8')).join('\n');
const {attemptId,growthDay,independent,nextReview,reviewEntries,reviewState,skillProfile,stageStats,recordStage,validEntry,parseBackup,
 commitBackup,growthDefaults,storeAttempt,carry,profile,tableTask,sequenceTask,sequenceBestChoice,seeded,stages,allModes,examples,question,analyze}=new Function(script+`
let saved=true,logs=[];
const localStorage={setItem(){}};
return {attemptId,growthDay,independent,nextReview,reviewEntries,reviewState,skillProfile,stageStats,recordStage,validEntry,parseBackup,
 commitBackup,growthDefaults,storeAttempt,carry:()=>growth.carry,profile:()=>skillProfile(logs,growth.checks),
 tableTask,sequenceTask,sequenceBestChoice,seeded,stages,allModes,examples,question,analyze};
`)();
assert.equal(stages.length,42);
assert.equal(examples.length,stages.length);
assert.equal(allModes.length,28);
const zero=Date.UTC(2026,0,1,16),day=growthDay(zero);
assert.equal(growthDay(zero-1),day-1);
const roll=seeded(6823);
const q={...question(0,0,true),stage:0};
const attempt=(d,patch={})=>({q,id:zero,time:zero+d*86400000,choice:q.hand[13],ok:true,assisted:false,retry:true,timedOut:false,...patch});
const first=attempt(0,{retry:false,choice:q.hand[0],ok:false});
first.review=nextReview(null,first);
assert.deepEqual(first.review,{step:0,due:day+1});
assert.deepEqual(nextReview(first,attempt(0)),first.review);
let prior=first;
for(const [d,step,due] of [[1,1,3],[3,2,7],[7,3,14],[14,4,null]]){
 const l=attempt(d);
 l.review=nextReview(prior,l);
 assert.deepEqual(l.review,due?{step,due:day+due}:null);
 assert.equal(reviewEntries([l,prior,first],[]).length,due?1:0);
 for(const patch of [{assisted:true},{timedOut:true},{ok:false}]){
  const fail=attempt(d,patch);
  assert(!independent(fail));
  assert.deepEqual(nextReview(prior,fail),{step:0,due:day+d+1});
 }
 prior=l;
}
assert.equal(reviewState({...first,review:undefined,q:{...first.q,fromSim:true}}),null);
assert.equal(reviewEntries([first,first],[]).length,1);
const records=[first,attempt(1,{retry:false,assisted:true}),attempt(2,{retry:false,timedOut:true}),attempt(3,{retry:false}),attempt(4,{retry:false}),attempt(5)];
for(const l of records)recordStage(l);
assert.deepEqual(stageStats(0),{hits:2,n:5,pass:false});
const skill=skillProfile(records,[{skill:3,ok:true}])[3];
assert.deepEqual([skill.n,skill.hits,skill.pct,skill.blindHits],[5,2,40,1]);
storeAttempt(first);
assert.equal(attemptId(zero),zero+1);
for(let i=0;i<500;i++)storeAttempt(attempt(1,{id:zero+i+10,retry:false,review:null}));
assert.equal(carry().length,1);
assert.equal(attemptId(zero),zero+1);
storeAttempt(prior);
assert.equal(carry().length,0);
assert.equal(profile()[3].n,30);
const logs=[first];
for(let mode=10;mode<=14;mode++){
 const x=mode<13?sequenceTask(mode,0,roll):tableTask(mode,2,roll);
 const v=mode<13?sequenceBestChoice(x):mode===13?x.draws.concat(x.answer).join(','):x.answer;
 const l=attempt(0,{id:zero+mode,q:{...x,stage:mode+14},choice:v,retry:false});
 assert(validEntry(l),'mode '+mode+' valid record');logs.push(l);
}
const payload={v:3,logs,growth:growthDefaults(),simLogs:[],reads:{},progressData:{28:[true,false]},replays:[]};
const encoded=JSON.stringify(payload);
assert.deepEqual(parseBackup(encoded),JSON.parse(encoded));
for(const damage of [
 d=>d.logs[0].review.due=-1,d=>d.logs[3].choice='27,27,27',d=>d.logs[4].q.seed=-1,d=>d.logs[5].q.focus='<script>',
 d=>d.logs[0].timedOut='yes',d=>d.growth.checks.push({skill:8,time:0,ok:true}),d=>d.replays.push({time:3}),d=>delete d.growth
]){
 const d=JSON.parse(encoded);damage(d);
 assert.throws(()=>parseBackup(JSON.stringify(d)));
}
const old=JSON.parse(encoded);
old.v=2;old.logs=[first];old.progressData={};
delete old.replays;delete old.growth;
assert.equal(parseBackup(JSON.stringify(old)).logs.length,1);
const saved=new Map([['quetang-v1','x'],['quetang-replays','history']]);
const storage={getItem:k=>saved.get(k)??null,removeItem:k=>saved.delete(k),setItem(k,v){if(k==='quetang-growth')throw Error('quota');saved.set(k,v)}};
assert.throws(()=>commitBackup(payload,storage),/quota/);
assert.throws(()=>commitBackup(old,storage,growthDefaults()),/quota/);
assert.deepEqual([...saved],[['quetang-v1','x'],['quetang-replays','history']]);
console.log('V2.3 growth OK: Beijing midnight, days 1/3/7/14, carry, 8 skills, course gates, 5 new modes, backups and quota rollback');

'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=['engine','art','lessons','course','reader','strategy','real','analyzer','routes','table']
 .map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n');
const api=new Function(src+`
 let q,result,choice;
 const render=()=>{},button=a=>a,feedback=()=>tableReview();
 const submit=()=>{result={choice,ok:tableCorrect(q,choice)}};
 return {tableBuild,tableBranch,tableTask,tableCorrect,validTable,waits,seeded,tally,without,splitWin,evaluateFan,
  exercise(x,attempt){
   q=x;result=null;choice=null;tableBegin();
   if(x.mode===13){
    tableAction('tblmanual',0);
    for(let i=0;i<x.rounds;i++){
     for(let j=0;j<3;j++)tableAction('tblstep',0);
     if(!tableView().includes('tbldrop13'))throw Error('missing draw');
     tableAction('tbldrop',i%2?13:0);tableAction('tblplay',0);
    }
    if(tableView().includes('td-board'))throw Error('opponents still visible');
   }
   tableAction('tblpick',attempt);tableAction('tblsubmit',0);
   return {result,view:tableView()};
  }
 };
`)();
const {tableTask,tableCorrect,validTable,waits,seeded,tally,without,splitWin,evaluateFan}=api;
const roll=seeded(2302),suit=t=>Math.floor(t/9);
const supply=tiles=>assert(tiles.every(t=>Number.isInteger(t)&&t>=0&&t<27)&&Math.max(...tally(tiles))<=4);
const dynamic=['who','missing','count','wall','safe','flushRead'];
let checks=0;
for(const kind of [...dynamic,'push','flush','settle','pong']){
 const mode=dynamic.includes(kind)?13:14;
 const winners=new Set(),livePong=new Set();
 for(let i=0;i<300;i++){
  const q=tableTask(mode,i%3,roll,kind);
  const all=q.hand.concat(q.river,q.draws||[]);
  supply(all);
  assert(!q.hand.some(t=>suit(t)===q.missing));
  assert(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.opts.length);
  assert(tableCorrect(q,q.answer));
  if(i<6){
   const {result,view}=api.exercise(q,q.answer);
   assert(result.ok&&view.includes('参考答案')&&!view.includes('NaN')&&!view.includes('undefined'));
   const copy=JSON.parse(JSON.stringify(q));
   assert(validTable(copy,result.choice));
   assert(!validTable({...copy,answer:(q.answer+1)%q.opts.length},result.choice));
   assert(!validTable(copy,mode===13?'88,99':4));
   assert(!api.exercise(q,(q.answer+1)%q.opts.length).result.ok);
  }
  if(mode===13){
   assert.equal(q.hand.length,13);assert.equal(q.draws.length,i%3+1);
   assert.equal(q.events.length,q.draws.length*3);
   for(const p of q.seats)assert(p.pongs.every(t=>suit(t)!==p.lack));
   const seen=tally(all);
   if(kind==='count')assert.equal(q.answer,4-seen[q.target]);
   if(kind==='missing')assert.equal(q.answer,q.seats[q.seat].lack);
   if(kind==='who'){
    const chunk=q.events.slice(q.round*3,q.round*3+3);
    assert.equal(chunk.filter(t=>t===q.target).length,1);
    assert.equal(chunk.indexOf(q.target),q.answer);
   }
   if(kind==='flushRead'){
    const idx=q.seats.flatMap((p,j)=>p.pongs.length===2&&suit(p.pongs[0])===suit(p.pongs[1])?[j]:[]);
    assert.deepEqual(idx,[q.answer]);
   }
   if(kind==='safe')assert.equal(suit(q.opts[q.answer]),q.seats[q.seat].lack);
   if(kind==='wall')assert.deepEqual(q.opts.filter(t=>seen[t]===4),[q.opts[q.answer]]);
  }else{
   const pong=kind==='pong',late=kind==='settle';
   assert.equal(q.hand.length,pong?13:14);
   assert.equal(q.n,108-all.length);
   assert.equal(q.n,q.wall+39-3*q.pongs.length);
   assert(!splitWin(pong?q.hand.concat(q.claim):q.hand));
   if(pong)assert.equal(tally(q.hand)[q.claim],2);
   assert(q.notReady+q.risk<=100&&q.risk>=0);
   const scores=q.opts.map(p=>{
    const h=p.claim==null?q.hand:q.hand.filter(t=>t!==p.claim);
    const hand=p.discard==null?h:without(h,p.discard);
    if(!pong)assert.equal(suit(p.discard)===q.oppMissing,p.risk===0);
    const w=waits(hand,all,q.missing);
    const gains=w.map(({t,n})=>{
     const opt=p.claim==null?{}:{open:true,extra:[p.claim,p.claim,p.claim]};
     return {t,n,mult:evaluateFan(hand.concat(t),opt).mult};
    });
    assert.deepEqual(gains,p.outs.map(({t,n,mult})=>({t,n,mult})));
    const win=late?q.notReady/100*Math.max(1,...gains.map(z=>z.mult)):
     (1-p.risk/100)*q.active*gains.reduce((v,z)=>v+z.n*z.mult,0)/q.n;
    return win-p.risk/100*q.cost;
   });
   assert(Math.abs(scores[0]-scores[1])>1e-8);
   assert.equal(q.answer,Number(scores[1]>scores[0]));
   const attack=q.opts[q.answer].risk>0||q.opts[q.answer].claim!=null;
   if(!pong)assert.equal(attack,q.risk<q.threshold);
   if(pong){
    const pass=q.opts.find(p=>p.claim==null);
    if(pass.outs.length)livePong.add(attack);
   }else{
    const safe=q.opts.find(p=>!p.risk);
    for(const t of new Set(q.hand)){
     if(suit(t)!==q.oppMissing)continue;
     const alt=api.tableBranch(q.hand,q.river,q.missing,t);
     assert((late?safe.max:safe.sum)>=(late?alt.max:alt.sum),'漏掉更优安全打法 '+q.seed);
    }
   }
   winners.add(attack);
  }
  checks++;
 }
 if(kind==='pong')assert.equal(livePong.size,2,'有活张也要考虑碰牌或过');
 if(mode===14)assert.equal(winners.size,2,'no opposing decisions in '+kind);
}
const old=api.tableBuild(14,1,'push',682254773,23);
assert(validTable(old,old.answer));
const corrected=api.tableBuild(14,1,'push',682254773);
assert.equal(corrected.opts[corrected.answer].discard,11);
console.log(checks+' table decisions OK: six memory topics, four risk models, physical counts, playback and import');

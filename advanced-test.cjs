'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const script=['engine','art','lessons','course','reader','strategy','real','analyzer','routes','sequence','table','growth','advanced','backup']
 .map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n');
const game=new Function(script+`
let q,choice,result;
const button=(a,t)=>'<button data-action="'+a+'">'+t+'</button>';
const render=()=>{},submit=()=>{result={ok:advCorrect(q,choice)}},feedback=()=>advReview();
function play(task,picks){
 q=task;result=null;choice=null;advBegin();
 let html='';
 for(const i of picks){
  html+=advView();
  advAction('advpick',i);advAction('advgo');
 }
 return {q,choice,html:html+advView(),ok:result?.ok};
}
return {advModes,advTask,advBuild,advBest,advResults,advGrade,advSkills,advSpot,advOptions,advCorrect,advValueRows,advHands,advPairs,play,
validEntry,validAdv,seeded,analyze,waits,without,evaluateFan,tally,splitWin,routeTransform,parseTileInput};
`)();
const {advModes,advTask,advBuild,advBest,advResults,advGrade,advSkills,advSpot,advOptions,advCorrect,advValueRows,advHands,advPairs,play,
 validEntry,validAdv,seeded,analyze,waits,without,evaluateFan,tally,splitWin,parseTileInput}=game;
const roll=seeded(24042),dist=new Set(),coverage=new Set(),goals=new Set();
const physical=st=>{
 assert.equal(st.hand.length,st.kind===15?13:14);
 assert(st.hand.concat(st.river).every(t=>Number.isInteger(t)&&t>=0&&t<27));
 assert(Math.max(...tally(st.hand.concat(st.river)))<=4);
 if(st.kind!==15)assert.equal(st.wall+st.river.length,55);
};
for(const [kind,hands] of Object.entries(advHands))for(const shape of hands){
 const h=parseTileInput(shape.replace('/','万 ')+'条');
 assert.equal(h.length,14);
 assert(!splitWin(h));
 const best=analyze(h,2)[0];
 assert(kind==='16'?best.sh===1:kind==='18'?best.sh>=2:best.sh===0,shape);
}
let turns=0,questions=0,changed=0;
for(const mode of advModes){
 for(let i=0;i<30;i++){
  const x=advTask(mode,i%3,roll);
  x.stage=mode+14;
  const optimal=advBest(x),picks=optimal.split(',').map(Number);
  assert(validAdv(x,optimal));
  assert(!validAdv(x,optimal+','));
  assert(!advCorrect(x,'27'));
  assert(advCorrect(x,optimal));
  const full=play(x,picks);
  assert.equal(full.ok,true);
  assert(!/undefined|NaN|Infinity/.test(full.html),'unresolved output '+mode+' '+i);
  assert.equal(full.choice,optimal);
  assert(advSkills(full.q,optimal).every(([skill,ok])=>ok&&skill>=0&&skill<=7));
  assert(validEntry({q:JSON.parse(JSON.stringify(full.q)),id:i,time:0,ok:true,choice:optimal}));
  const tamper=JSON.parse(JSON.stringify(full.q));
  tamper.series[0].hand[0]=27;
  assert(!validAdv(tamper,optimal));
  const alternative=[];
  const evaluated=advResults(x,optimal);
  for(const [j,item] of evaluated.entries()){
   const {st,best,rows}=item;
   physical(st);assert.equal(x.missing,st.missing);
   const allowed=advOptions(advSpot(x,alternative));
   const opt=advGrade(x,alternative);
   alternative.push(allowed.find(t=>!opt.best.includes(t))??allowed[0]);
   if(st.kind===15)dist.add(best[0]);
   if(st.kind===28)assert.equal(best[0],4-tally(st.hand.concat(st.river))[st.target]);
   if(st.kind===17&&j<2){
    assert(!rows[0].draws.some(([t])=>t===x.series[j+1].draw));turns++;
   }
   if(st.kind===20)goals.add(advPairs(without(st.hand,best[0]))===6?'seven':'ordinary');
   if(st.kind===25)coverage.add(rows[0].danger?'attack':'guard');
   if(st.kind>=19&&st.kind<=26)for(const r of rows){
    const hand=without(st.hand,r.tile);
    assert.deepEqual(r.outs.map(w=>w.t),waits(hand,st.hand.concat(st.river),st.missing).map(w=>w.t));
    const onPass=st.kind===26?(r.max?st.noCall*r.max:-(1000-st.noCall)*st.penalty)/1000:r.weight*st.active/r.den;
    assert(Math.abs((1-r.danger/1000)*onPass-r.danger*st.penalty/1000-r.ev)<1e-10);
    assert.equal(best.includes(r.tile),r.score===rows[0].score);
   }
  }
  if(mode===19&&!evaluated[0].best.some(t=>evaluated[1].best.includes(t)))changed++;
  const wrong=play(x,alternative);
  assert.equal(wrong.ok,advCorrect(x,alternative.join(',')));
  assert.doesNotMatch(wrong.html,/undefined|NaN|Infinity/);
  assert(validAdv(wrong.q,wrong.choice));questions++;
 }
}
assert(dist.size>=4);
assert.equal(coverage.size,2);
assert.equal(goals.size,2);
assert(changed>0);
assert.equal(turns,60);
// Independently enumerate every physical first draw, then all legal discards, without shanten pruning.
const st=advBuild(19,0,12345).series[0];
const memo=new Map();
const weighted=(h,seen)=>waits(h,seen,st.missing).reduce((s,w)=>s+w.n*evaluateFan([...h,w.t]).mult,0);
const seen=st.hand.concat(st.river),counts=tally(seen),n=108-seen.length;
for(const row of advValueRows(st)){
 const base=without(st.hand,row.tile);
 let sum=0;
 for(let t=0;t<27;t++){
  if(counts[t]===4)continue;
  const drawn=base.concat(t);
  const direct=Math.floor(t/9)!==st.missing&&splitWin(drawn);
  const best=direct?evaluateFan(drawn).mult*(n-1):Math.max(...[...new Set(Math.floor(t/9)===st.missing?[t]:drawn)].map(d=>weighted(without(drawn,d),seen.concat(t))));
  sum+=(4-counts[t])*best;
 }
 assert.equal(row.weight,sum);
}
console.log('V2.4 advanced OK:',questions,'generated tasks across 10 stages,',turns,'non-improving draws,',changed,'early/late switches, full-hand two-draw EV and backup validation');

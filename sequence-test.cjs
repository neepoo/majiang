'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=['engine','art','lessons','course','reader','strategy','real','analyzer','routes','sequence','backup']
 .map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n');
const {
 seeded,routeTransform,sequenceHands,retreatShapes,sequenceTask,sequenceBestChoice,sequenceCorrect,
 validSequence,sequenceSpot,sequenceSkills,retreatTask,rankState,analyze,tally,routeStats,routeChoice,
 distance,parseTileInput,splitWin,waits,without,changeFocus
}=new Function(source+'\nreturn {seeded,routeTransform,sequenceHands,retreatShapes,sequenceTask,sequenceBestChoice,sequenceCorrect,validSequence,sequenceSpot,sequenceSkills,retreatTask,rankState,analyze,tally,routeStats,routeChoice,distance,parseTileInput,splitWin,waits,without,changeFocus(v){sequenceFocus=v}}')();

const roll=seeded(20261222);
for(let sh=1;sh<=4;sh++)for(const text of sequenceHands[sh]){
 const {cards,missing}=routeTransform(roll),hand=cards(text);
 assert.equal(distance(tally(hand),[0,1,2].filter(s=>s!==missing)),sh);
 assert.equal(hand.length,sh===4?11:14);
}
for(const [shape,h,b,visible,blocked] of retreatShapes){
 const {id,cards,missing}=routeTransform(roll);
 const routes=[id(h),id(b)],hand=cards(shape),river=cards(visible),extra=cards(blocked);
 assert.equal(hand.length,14);
 assert(Math.max(...tally(hand.concat(river,extra)))<=4);
 assert.equal(routeChoice({hand,missing,river:river.concat(extra.map((_,i)=>missing*9+i)),routes}),1);
 assert.equal(routeChoice({hand,missing,river:river.concat(extra),routes}),0);
}
let liveBack=0,liveHold=0;
for(let i=0;i<160;i++){
 const x=retreatTask(roll),rows=analyze(x.hand,x.missing,x.river);
 const keep=rows.find(r=>x.routes.includes(r.tile)&&r.sh===0);
 assert(keep);
 if(keep.total>0){
  if(keep.tile===x.routes[x.answer])liveHold++;
  else liveBack++;
 }
}
assert(liveBack>45&&liveHold>45,'保听与退听均需有足量仍有活张的题目');
for(const [extra,pairs] of [['444666筒',['2.81','3.92']],['444666条',['2.81','2.35']]]){
 const state={hand:parseTileInput('1123478万 2345678条'),missing:2,melds:[],river:parseTileInput('6666999万 '+extra)};
 const [a,b]=[10,7].map(t=>routeStats(state,rankState(state).find(r=>r.tile===t)));
 assert.deepEqual([a,b].map(s=>(s.ways*100/s.total).toFixed(2)),pairs);
 assert(b.live<b.plans.reduce((n,p)=>n+p.n,0)&&b.live>=b.multi);
}
// 两摸进度与独立穷举核对。枚举第一摸后每种弃牌，统计第二摸可达目标的实际未见张数。
for(const sh of [2,3]){
 const state={hand:routeTransform(seeded(11)).cards(sequenceHands[sh][1]),missing:routeTransform(seeded(11)).missing,river:[],melds:[]};
 const suits=[0,1,2].filter(s=>s!==state.missing);
 const row=rankState(state)[0],seen=tally(state.hand);
 let ways=0;
 for(let t=0;t<27;t++){
  if(seen[t]===4||Math.floor(t/9)===state.missing)continue;
  const h=without(state.hand,row.tile).concat(t);
  let max=0;
  for(const d of new Set(h)){
   let total=0;
   const base=without(h,d);
   for(let u=0;u<27;u++){
    const count=4-seen[u]-Number(t===u);
    if(count>0&&Math.floor(u/9)!==state.missing&&distance(tally(base.concat(u)),suits)<=sh-2)total+=count;
   }
   max=Math.max(max,total);
  }
  ways+=max*(4-seen[t]);
 }
 assert.equal(routeStats(state,row).progressWays,ways);
}
let same=0,flips=0;
for(const mode of [10,11,12])for(let i=0;i<60;i++){
 changeFocus(mode===10?i%5:0);
 const x=sequenceTask(mode,0,roll);
 const v=sequenceBestChoice(x);
 assert(validSequence(x,v));
 assert(sequenceCorrect(x,v));
 assert.deepEqual(sequenceSkills(x,v).map(([id])=>id),mode===10?[2,2,3]:mode===11?[4,4]:[3,3,3]);
 assert(!validSequence(x,'1,28,2'));
 assert(!validSequence(x,'<script>'));
 assert(!validSequence({...x,hand:Array(14).fill(3)},v));
 if(mode===11){
  assert.equal(routeChoice(x),x.answers[0]);
  assert.equal(routeChoice({...x,river:x.other}),x.answers[1]);
  const left=[x.river,x.other].map(r=>analyze(x.hand,x.missing,r).find(z=>z.sh===0&&x.routes.includes(z.tile)).total);
  assert.equal(left[0],left[1]);
  if(x.answers[0]===x.answers[1])same++;else flips++;
  assert(!sequenceCorrect(x,[1-x.answers[0],x.answers[1]].join(',')));
 }else if(mode===12){
  const picks=[];
  assert(!validSequence({...x,skillHits:[1],assessed:v},v));
  for(let j=0;j<3;j++){
   const st=sequenceSpot(x,picks);
   assert.equal(st.hand.length,14);
   assert(!splitWin(st.hand));
   assert(Math.max(...tally(st.hand.concat(st.river)))<=4);
   picks.push(st.hand[roll(14)]);
  }
  assert(validSequence(x,picks.join(',')));
 }else{
  const spot=sequenceSpot(x);
  assert.equal(spot.hand.length,14);
  assert(spot.hand.every(t=>Math.floor(t/9)!==x.missing));
  assert(!sequenceCorrect(x,[v[0],(x.blocks+1)%5,x.best[0]].join(',')));
 }
}
assert(flips>15&&same>6);
console.log('V2.3 sequence OK: 43 starting hands, '+retreatShapes.length+' contrast pairs, 160 retreat ('+liveBack+' live retreats, '+liveHold+' live holds), 180 multi-step exercises and two-draw checks');

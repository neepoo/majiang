'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=['engine','art','lessons','course','reader','strategy','real','analyzer','routes','sequence','table','reading','growth']
 .map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n');
const api=new Function(src+`
 let q,choice,result;
 const render=()=>{},button=(id,label)=>'['+id+']'+label,feedback=()=>read24Review(),tiles=a=>a.map(t=>tile(t)).join('');
 function submit(){result={choice,ok:read24Correct(q,choice)}}
 return {read24Task,read24Best,read24Skills,read24Correct,validRead24,seeded,tally,rdSpot,rdActionBest,rdClaimBase,rdDecisions,
 run(x,v){
  q=x;choice=result=null;read24Begin();
  for(const n of v.split(',').map(Number)){
   while(read24View().includes('[rdstep]'))read24Action('rdstep',0);
   if(!read24View().includes('[rdpick'+n+']'))throw Error('Unavailable answer '+n+' in '+q.mode);
   read24Action('rdpick',n);read24Action('rdgo',0);
  }
  const html=read24View();
  return {graded:q,result,html};
 }};
`)();
const {read24Task,read24Best,read24Skills,read24Correct,validRead24,seeded,tally,rdSpot,rdActionBest,rdClaimBase,rdDecisions}=api;
const supply=tiles=>assert(tiles.every(t=>Number.isInteger(t)&&t>=0&&t<27)&&Math.max(...tally(tiles))<=4);
const roll=seeded(240523),winners=new Set();
for(const mode of [22,23,24])for(let i=0;i<mode*5;i++){
 const x=read24Task(mode,i%3,roll);
 supply(x.hand.concat(x.river,x.next||x.draws||[]));
 const v=read24Best(x),steps=v.split(',').map(Number);
 assert(validRead24(x,v));assert(read24Correct(x,v));
 assert(read24Skills(x,v).every(s=>s[1]));
 assert(!validRead24(x,'27,27'));assert(!validRead24({...x,seed:-1},v));
 assert(!validRead24({...x,hand:[]},v));
 if(i<9){
  const {graded,result,html}=api.run(x,v);
  assert(result.ok);
  assert(!/NaN|undefined/.test(html));
  assert(validRead24(JSON.parse(JSON.stringify(graded)),v));
 }
 if(mode===22){
  assert.equal(steps.length,3+x.rounds);
  assert.equal(x.events[x.claimed],x.seats[2].pongs.at(-1));
  assert.equal(x.answers[1],4-tally(x.hand.concat(x.river,x.draws))[x.target]);
  assert.equal(x.answers[0],x.idx%3);
  const bad=steps.slice();bad[bad.length-1]=(bad.at(-1)+1)%3;
  assert(!read24Correct(x,bad.join(',')));
 }else if(mode===23){
  assert.equal(x.answers[2],steps[2]);
  if(x.answers[0]!==3){
   assert.notEqual(x.answers[0],x.out);
   const f=x.seats[x.answers[0]].pongs;
   assert.equal(f.length,2);assert.equal(Math.floor(f[0]/9),Math.floor(f[1]/9));
  }
 }else{
  winners.add(steps[0]);
  assert.equal(tally(x.hand)[x.claim],x.count);
  const {best}=rdDecisions(x);
  for(let k=0;k<x.count;k++){
   const p=[k],base=rdClaimBase(x,k);
   assert.deepEqual(tally(base.hand.concat(base.locked,base.river)),tally(x.hand.concat(x.river)));
   while(p.length<3&&p.at(-1)!==27){
    const st=rdSpot(x,p);
    assert.equal(st.hand.length+(st.locked.length?3:0),14);
    supply(st.hand.concat(st.river,st.locked));
    p.push(rdActionBest(st)[0]);
   }
   const answer=p.join(',');
   assert(validRead24(x,answer));assert.equal(read24Correct(x,answer),best.includes(k));
   if(i<3)assert.equal(api.run(x,answer).result.ok,best.includes(k));
  }
 }
}
assert.equal(winners.size,3);
console.log('345 dynamic reading, intent and claim scenarios OK, all pass/pong/kong continuations, replay and restore');

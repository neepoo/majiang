'use strict';
// 只接受当时的手牌、公开信息与要比较的弃牌。分支之间共享同一份未见牌排列。
// 形状策略不用对手暗牌。不模拟新的吃碰杠，胡牌、退出和流局按血战结算。
const mcSuit=t=>Math.floor(t/9);
const mcShapeCache=new Map();
function mcShape(c,s){
 const a=c.slice(s*9,s*9+9);
 const key=a.reduce((n,x)=>5*n+x,0);
 if(!mcShapeCache.has(key)){
  if(mcShapeCache.size>24000)mcShapeCache.clear();
  mcShapeCache.set(key,suitKeepValue(a));
 }
 return mcShapeCache.get(key);
}
function mcDiscard(p,t,exposed){
 const h=p.hand.concat(t),lack=h.filter(v=>mcSuit(v)===p.missing);
 if(lack.length)return lack[0];
 const c=tally(h),values=[0,1,2].map(s=>mcShape(c,s));
 if(p.wait.length){
  // 持听时也允许改听。未见数为零时仍可拆回有发展空间的牌形。
  const live=w=>w.reduce((n,j)=>n+4-c[j]-exposed[j],0);
  let count=live(p.wait),keep=t;
  for(const v of new Set(p.hand)){
   if(v===t)continue;
   const n=live(mcWait({...p,hand:without(h,v)}));
   if(n>count){count=n;keep=v}
  }
  if(count)return keep;
 }
 const pairs=c.reduce((a,n)=>a+(n>>1),0);
 let best=-Infinity,drop=t;
 for(const v of new Set(h)){
  const s=mcSuit(v);
  c[v]--;
  const lostPair=(c[v]&1);
  const value=mcShape(c,s)-values[s]-(pairs>=5&&!p.extra.length?lostPair*3:0);
  c[v]++;
  if(value>best){best=value;drop=v}
 }
 return drop;
}
// 结构听口只扣自己手牌与副露，不能把牌河见光和第五张虚听混在一起。
const mcWaitCache=new Map();
function mcWait(p){
 if(p.hand.some(t=>mcSuit(t)===p.missing))return [];
 const key=p.missing+'/'+p.extra.join('.')+'/'+p.hand.slice().sort((a,b)=>a-b).join('.');
 if(mcWaitCache.has(key))return mcWaitCache.get(key);
 const used=tally(p.hand.concat(p.extra)),counts=[0,0,0];
 for(const t of p.hand)counts[mcSuit(t)]++;
 const pairs=!p.extra.length&&used.reduce((v,x)=>v+(x>>1),0)>=6;
 const out=[];
 for(let t=0;t<27;t++){
  const s=mcSuit(t);
  if(p.missing===s||used[t]===4||(!pairs&&counts[s]%3===0))continue;
  if(splitWin(p.hand.concat(t)))out.push(t);
 }
 if(mcWaitCache.size>28000)mcWaitCache.clear();
 mcWaitCache.set(key,out);
 return out;
}
function mcFan(p,t){
 return evaluateFan(p.hand.concat(t),{open:!!p.extra.length,extra:p.extra,jingou:p.hand.length===1});
}
function mcDeal(job,roll){
 const wall=job.pool.slice();
 for(let i=wall.length-1;i>0;i--){
  const j=roll(i+1);
  [wall[i],wall[j]]=[wall[j],wall[i]];
 }
 const seats=job.seats.map((s,i)=>{
  const hand=i?wall.splice(0,s.size):job.hand.slice();
  return {...s,hand};
 });
 for(const p of seats.slice(1)){
  if(p.missing==null){
   p.missing=rankMissingSuits(p.hand)[0].s;
  }
 }
 // 优先满足已经亮明的定缺与清缺情况，避免把缺门整把重新发给已清缺者。
 for(const p of seats.slice(1)){
  if(!p.cleared||p.won)continue;
  for(let i=0;i<p.hand.length;i++){
   if(mcSuit(p.hand[i])!==p.missing)continue;
   const j=wall.findIndex(t=>mcSuit(t)!==p.missing);
   if(j>=0){[p.hand[i],wall[j]]=[wall[j],p.hand[i]];continue}
   for(const o of seats.slice(1)){
    if(p===o||o.cleared&&!o.won&&o.missing===p.missing)continue;
    const k=o.hand.findIndex(t=>mcSuit(t)!==p.missing);
    if(k>=0){[p.hand[i],o.hand[k]]=[o.hand[k],p.hand[i]];break}
   }
  }
 }
 for(const p of seats.slice(1))p.wait=p.won?[]:mcWait(p);
 return {seats,wall};
}
function mcRound(job,deal,first){
 const players=deal.seats.map(p=>({...p})),me=players[0];
 const exposed=job.exposed.slice();
 me.hand=without(me.hand,first);me.wait=mcWait(me);
 let seat=0,drop=first,draws=0,net=0,firstReady=me.wait.length?0:null,won=false,big=false,loss=false,penalty=false;
 let active=players.filter(p=>!p.won).length;
 const pay=(i,j,amount)=>{if(!i)net-=amount;if(!j)net+=amount};
 const win=(p,t,from,last)=>{
  const f=mcFan(p,t),n=f.mult*(last?2:1);
  p.won=true;active--;
  if(!p.id){won=true;big=f.fan>=2}
  if(from===p.id){
   for(const o of players)if(!o.won)pay(o.id,p.id,n);
  }else{pay(from,p.id,n);if(!from)loss=true}
 };
 for(let j=0;;j++){
  if(drop!=null){
   exposed[drop]++;
   for(const p of players)if(!p.won&&p.id!==seat&&p.wait.includes(drop))win(p,drop,seat,false);
  }
  if(me.won||active<2)break;
  if(j===deal.wall.length){
   const alive=players.filter(p=>!p.won);
   const clean=alive.filter(p=>!p.hand.some(t=>mcSuit(t)===p.missing));
   for(const p of alive)if(!clean.includes(p))for(const o of clean){
    pay(p.id,o.id,8);if(!p.id)penalty=true;
   }
   for(const p of clean)if(p.wait.length){
    const held=tally(p.hand);
    const max=Math.max(1,...p.wait.filter(t=>exposed[t]+held[t]<4).map(t=>mcFan(p,t).mult));
    for(const o of clean)if(!o.wait.length){pay(o.id,p.id,max);if(!o.id)penalty=true}
   }
   break;
  }
  do{seat=(seat+1)%players.length}while(players[seat].won);
  const p=players[seat],t=deal.wall[j];
  if(!seat)draws++;
  if(p.wait.includes(t)){
   win(p,t,seat,j===deal.wall.length-1);exposed[t]++;drop=null;
  }else{
   drop=mcDiscard(p,t,exposed);
   if(drop!==t){
    p.hand=without(p.hand.concat(t),drop);p.wait=mcWait(p);
    if(!seat&&firstReady==null&&p.wait.length)firstReady=draws;
   }
  }
 }
 return {net,won,big,loss,penalty,ready:firstReady!=null,turn:firstReady??0};
}
function mcStart(job){
 const observed=job.hand.concat(job.river,job.seats[0].extra),c=tally(observed);
 if(c.some(n=>n>4)||job.tiles.some(t=>!job.hand.includes(t)))throw Error('牌面重复或弃牌不可用');
 const pool=c.flatMap((n,t)=>Array(4-n).fill(t));
 const left=pool.length-job.seats.slice(1).reduce((n,p)=>n+p.size,0);
 if(left<0||job.left!=null&&job.left!==left)throw Error('公开牌数与余墙不匹配');
 return {job:{...job,pool,exposed:tally(job.river.concat(job.seats[0].extra))},left,
  roll:seeded(job.seed),n:0,rows:job.tiles.map(t=>({t,net:0,won:0,loss:0,big:0,ready:0,turn:0,penalty:0,sq:0,diffSq:0}))};
}
function mcBatch(run,count){
 for(let i=0;i<count;i++){
  const deal=mcDeal(run.job,run.roll);
  let base=0;
  for(const [idx,r] of run.rows.entries()){
   const out=mcRound(run.job,deal,r.t);
   for(const key of Object.keys(out))r[key]+=Number(out[key]);
   r.sq+=out.net*out.net;
   if(idx===0)base=out.net;
   r.diffSq+=(out.net-base)**2;
  }
  run.n++;
 }
 return {n:run.n,left:run.left,rows:run.rows.map(r=>({...r}))};
}
function mcMargin(sum,sq,n){
 return n<2?Infinity:1.96*Math.sqrt(Math.max(0,sq-sum*sum/n)/(n-1)/n);
}

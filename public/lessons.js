'use strict';
const dayNumber=()=>Math.floor((Date.now()+28800000)/86400000);
const dayText=d=>new Date(d*86400000).toISOString().slice(0,10);
const weekday=d=>(d+3)%7;
const topics=['基础牌效','牌河记忆','未见张数','复合听与清一色','换三张与定缺','碰杠决策','防守与综合'];
function seeded(day){
 let seed=day>>>0;
 return n=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return Math.floor(seed*n/4294967296);
 };
}
const sortHand=h=>h.sort((a,b)=>a-b);
function without(h,t){const copy=h.slice();copy.splice(copy.indexOf(t),1);return copy}
function splitWin(hand){
 const c=tally(hand);
 if(hand.length===14&&c.every(n=>n%2===0))return Array.from({length:7},(_,i)=>hand.slice().sort((a,b)=>a-b).slice(i*2,i*2+2));
 function split(pair){
  const t=c.findIndex(n=>n);
  if(t<0)return pair?[]:null;
  const parts=[];
  if(!pair&&c[t]>=2)parts.push([t,t]);
  if(c[t]>=3)parts.push([t,t,t]);
  if(t%9<7&&c[t+1]&&c[t+2])parts.push([t,t+1,t+2]);
  for(const part of parts){
   part.forEach(x=>c[x]--);
   const next=split(pair||part.length===2);
   part.forEach(x=>c[x]++);
   if(next)return [part,...next];
  }
  return null;
 }
 return split(false);
}
function waits(hand,visible,missing){
 const seen=tally(visible),list=[];
 for(let t=0;t<27;t++){
  if(seen[t]>=4||Math.floor(t/9)===missing)continue;
  const groups=splitWin([...hand,t]);
  if(groups)list.push({t,n:4-seen[t],groups});
 }
 return list;
}
const countOuts=list=>list.reduce((sum,x)=>sum+x.n,0);
// 程序化随机生成纯一门 13 张清一色听牌（覆盖多面顺刻听 + 清一色七对/龙七对，突破固定模板限制）
function flushWaitHand(suit,roll){
 const wantSeven=roll(5)===0; // ~20% 概率练清一色七对/龙七对听口
 if(wantSeven){
  for(let tries=0;tries<120;tries++){
   const ranks=Array(9).fill(0);
   let pairsLeft=7;
   while(pairsLeft>0){
    const r=roll(9);
    if(ranks[r]+2<=4){ranks[r]+=2;pairsLeft--;}
   }
   const full=[];
   ranks.forEach((n,r)=>{for(let k=0;k<n;k++)full.push(suit*9+r);});
   full.splice(roll(14),1);
   const hand=sortHand(full);
   const missing=(suit+1)%3;
   const outs=waits(hand,hand,missing);
   if(outs.length>=1)return {hand,outs,missing,sevenFlush:true};
  }
 }
 // 普通形：随机拼装 4 组面子（偏重顺子与邻近连接以产生丰富多面听）+ 1 对将，再抽掉 1 张
 for(let tries=0;tries<400;tries++){
  const counts=Array(9).fill(0);
  let ok=true;
  const add=(arr)=>{
   const need={};
   for(const r of arr){need[r]=(need[r]||0)+1;if(counts[r]+need[r]>4)return false;}
   for(const r of arr)counts[r]++;
   return true;
  };
  const anchor=roll(5); // 顺子集中在 5 张范围内更容易生成复合多面听
  for(let m=0;m<4;m++){
   const useTrip=roll(4)===0;
   let done=false;
   for(let a=0;a<20&&!done;a++){
    if(useTrip){
     const r=roll(9);
     done=add([r,r,r]);
    }else{
     const start=roll(5)===0?roll(7):Math.min(6,Math.max(0,anchor+roll(4)-1));
     done=add([start,start+1,start+2]);
    }
   }
   if(!done){ok=false;break;}
  }
  if(!ok)continue;
  let paired=false;
  for(let a=0;a<20&&!paired;a++){
   const r=roll(9);
   paired=add([r,r]);
  }
  if(!paired)continue;
  const full=[];
  counts.forEach((n,r)=>{for(let k=0;k<n;k++)full.push(suit*9+r);});
  if(full.length!==14)continue;
  const drop=roll(14);
  full.splice(drop,1);
  const hand=sortHand(full);
  const missing=(suit+1)%3;
  const outs=waits(hand,hand,missing);
  if(outs.length>=3)return {hand,outs,missing};
 }
 const fallback=sortHand([...'1112345678999'.slice(0,13)].map(d=>9*suit+(Number(d)-1)));
 const missing=(suit+1)%3;
 return {hand:fallback,outs:waits(fallback,fallback,missing),missing};
}
// 评估“换三张”手动选出的 3 张牌：必须同花色；优先换最弱门，若该门有 4 张则不把连续中张（23~78）整组送出。
function evalExchangePick(q,indices){
 const picked=indices.map(i=>q.hand[i]).sort((a,b)=>a-b);
 if(picked.length!==3)return {ok:false,reason:'需选满同花色 3 张牌'};
 const s=Math.floor(picked[0]/9);
 if(!picked.every(t=>Math.floor(t/9)===s))return {ok:false,reason:'换三张必须同花色'};
 if(s!==q.answer)return {ok:false,suit:s,picked,wrongSuit:true};
 const suitTiles=q.hand.filter(t=>Math.floor(t/9)===s).sort((a,b)=>a-b);
 if(suitTiles.length===4){
  // 23(r=2)..78(r=7) 均属于两面连张，避免整组送给对手
  const hasMidRun=ts=>ts.some((t,idx)=>idx>0&&t-ts[idx-1]===1&&(t%9)>=2&&(t%9)<=7);
  if(hasMidRun(suitTiles)&&hasMidRun(picked))return {ok:false,suit:s,picked,fedMid:true};
 }
 return {ok:true,suit:s,picked};
}
// 模拟换三张后收到 3 张真实未见牌，并使用修复后的 rankMissingSuits 精确计算最优定缺。
function chainMissingTask(prevQ,pickedIndices,roll=random){
 const kept=prevQ.hand.filter((_,idx)=>!pickedIndices.includes(idx));
 const sent=pickedIndices.map(i=>prevQ.hand[i]);
 const used=tally(prevQ.hand);
 const pool=[];
 for(let t=0;t<27;t++)for(let k=used[t];k<4;k++)pool.push(t);
 const donor=deal(pool,13,roll);
 const give=rankMissingSuits(donor).find(x=>x.cnt>=3).s;
 const received=sortHand(deal(donor.filter(t=>Math.floor(t/9)===give),3,roll));
 const hand=sortHand([...kept,...received]);
 const evals=rankMissingSuits(hand);
 const bestCost=evals[0].cost;
 const bestSuits=evals.filter(e=>Math.abs(e.cost-bestCost)<0.05).map(e=>e.s);
 return {
  mode:3,level:prevQ.level||0,river:[],hand,exchange:false,chained:true,
  sent,received,evals,answer:bestSuits[0],bestSuits,
  strong:evals[1].s,core:evals[2].s,archetype:3
 };
}
function exchangeOrMissing(level,roll,kind){
 const [a,b,c]=deal([0,1,2],3,roll);
 const flip=roll(2);
 const group=(s,digits)=>[...digits].map(d=>9*s+(flip?9-Number(d):Number(d)-1));
 const pick=arr=>arr[roll(arr.length)];
 const exchange=kind?kind==='exchange':!roll(2);
 // 实战多样化开局：0=3-3-7同张比质量，1=4-3-6散牌vs成型（含防送连张中张），2=4-4-5均衡比结构，3=3-3-7双弱门细微比较
 const archetype=roll(4);
 const buildRecSwap=(weak)=>{
  const ws=sortHand(weak.slice());
  if(ws.length<=3)return ws;
  let dropIdx=ws.findIndex((t,idx)=>idx>0&&t-ws[idx-1]===1&&(t%9)>=2&&(t%9)<=7);
  if(dropIdx<0)dropIdx=ws.reduce((bi,t,idx)=>Math.abs(t%9-4)<Math.abs(ws[bi]%9-4)?idx:bi,0);
  return ws.filter((_,idx)=>idx!==dropIdx);
 };
 if(archetype===0){
  const weak=group(a,pick(['149','159','259','148','158','269']));
  const strong=group(b,pick(['234','456','567','345','678','555']));
  const core=group(c,pick(['1235578','2345678','3456678','2234567']));
  const hand=sortHand([...weak,...strong,...core]);
  return {mode:3,level,river:[],hand,exchange,answer:a,strong:b,core:c,archetype:0,recSwap:buildRecSwap(weak)};
 }
 if(archetype===1){
  const weakStr=exchange?pick(['1459','1569','1349','1679','1579','1379','1479']):pick(['1379','1479','1369','1489','2589']);
  const weak=group(a,weakStr);
  const strong=group(b,pick(['234','345','456','567','678','444','666']));
  const core=group(c,pick(['234567','123567','234556','345678','223456']));
  const hand=sortHand([...weak,...strong,...core]);
  return {mode:3,level,river:[],hand,exchange,answer:a,strong:b,core:c,archetype:1,recSwap:buildRecSwap(weak)};
 }
 if(archetype===2){
  const weakStr=exchange?pick(['1459','1569','1579','1379','1479','2689']):pick(['1379','1479','1369','1489','2689']);
  const weak=group(a,weakStr);
  const strong=group(b,pick(['3456','2345','4567','4456','5567','3345']));
  const core=group(c,pick(['23456','34567','12355','45677','22345']));
  const hand=sortHand([...weak,...strong,...core]);
  return {mode:3,level,river:[],hand,exchange,answer:a,strong:b,core:c,archetype:2,recSwap:buildRecSwap(weak)};
 }
 // archetype===3: 3-3-7 两门都有搭子/散牌的质量对比（比如 149 散 vs 349 两面）
 const weak=group(a,pick(['148','159','269','149']));
 const strong=group(b,pick(['349','459','156','167','229','771']));
 const core=group(c,pick(['2345678','1234567','2234567','3345678']));
 const hand=sortHand([...weak,...strong,...core]);
 return {mode:3,level,river:[],hand,exchange,answer:a,strong:b,core:c,archetype:3,recSwap:buildRecSwap(weak)};
}
function special(mode,level,roll=random,kind=null){
 if(mode===3)return exchangeOrMissing(level,roll,kind);
 const [a,b,c]=deal([0,1,2],3,roll);
 const flip=roll(2);
 const group=(s,digits)=>[...digits].map(d=>9*s+(flip?9-Number(d):Number(d)-1));
 const pick=arr=>arr[roll(arr.length)];
 const base={mode,level,missing:c,river:[]};
 if(mode===4){
  if(level===2){
   const {hand,outs,missing,sevenFlush}=flushWaitHand(a,roll);
   return {mode,level,missing,river:[],hand,outs,flush:true,sevenFlush:!!sevenFlush,answer:outs.map(x=>x.t).join(',')};
  }
  const shape=pick([
   ['23456','34567','45678','22234','33345','34555','23345','34456'],
   ['2345678','1234567','3456789','1123456','1112345','2223456','2333456','2233445','3344556']
  ][level]);
  const other=shape.length===7?pick(['123678','234789','111678','456789']):pick(['12355789','23466789','11145688','12344678']);
  const hand=sortHand([...group(a,shape),...group(b,other)]);
  const outs=waits(hand,hand,c);
  if(outs.length<2)return special(mode,level,roll);
  return {...base,hand,outs,answer:outs.map(x=>x.t).join(',')};
 }
 const kong=kind?kind==='kong':!!roll(2);
 // 暗杠 25% 概率考“龙七对千万别杠”（四川血战高频致命失误！13张：3×quad + 4对 + 2散，摸第4张quad即可打1散听龙七对！）
 if(kong&&roll(4)===0){
  const quad=a*9+(1+roll(7));
  const pool=[];
  for(const s of [a,b])for(let r=0;r<9;r++){const t=s*9+r;if(t!==quad)pool.push(t);}
  const picks=deal(pool,6,roll);
  const quadHand=sortHand([quad,quad,quad,...picks.slice(0,4).flatMap(t=>[t,t]),picks[4],picks[5]]);
  const visible=[...quadHand,quad];
  // 不杠时打出 picks[5] 立即听 picks[4]（龙七对 3番·8倍！）
  const before=waits(without([...quadHand,quad],picks[5]),visible,c);
  const after={discard:null,outs:waits(quadHand.filter(t=>t!==quad),visible,c)};
  if(!splitWin(visible)&&quadHand.length===13&&Math.max(...tally(visible))<=4&&before.length){
   return {...base,hand:quadHand,t:quad,kong:true,sevenKongTrap:true,keepDiscard:picks[5],before,after,answer:0};
  }
 }
 // 碰牌 35% 概率考“1向听碰牌提速 vs 锁死刻子缩进张”（不再全是 0听口 vs 听牌的送分题）
 if(!kong&&roll(100)<35){
  const target=roll(2);
  const suitsLeft=[0,1,2].filter(s=>s!==c);
  const countDraws=(h,isOpen,vis)=>drawProgress(tally(h),c,tally(vis),isOpen?1:0,isOpen?Array(3).fill(vis.at(-1)):[]).total;
  for(let attempt=0;attempt<300;attempt++){
   const runA=()=>{const n=roll(7)+1;return group(a,''+n+(n+1)+(n+2))};
   const runB=()=>{const n=roll(7)+1;return group(b,''+n+(n+1)+(n+2))};
   const pt=b*9+roll(9);
   const r1=roll(7); // two-sided/edge
   const pair2=a*9+roll(9);
   const raw=target===1
    ?[...runA(),...runB(),pt,pt,pair2,pair2,a*9+r1,a*9+(r1+1),b*9+roll(9)] // 3+3+2+2+2+1=13 -> 碰后直听！
    :[...runA(),pt,pt,a*9+r1,a*9+(r1+1),b*9+(roll(6)+1),b*9+(roll(6)+1),a*9+roll(9),a*9+roll(9),b*9+roll(9),b*9+roll(9)];
   if(raw.length!==13)continue;
   const hand=sortHand(raw);
   const visible=[...hand,pt];
   if(Math.max(...tally(visible))>4||tally(hand)[pt]!==2)continue;
   const beforeSh=distance(tally(hand),suitsLeft);
   if(beforeSh!==1)continue;
   const before=waits(hand,visible,c);
   const rest=hand.filter(t=>t!==pt);
   const bestDiscard=[...new Set(rest)].map(d=>{
    const afterH=without(rest,d);
    const sh=distance(tally(afterH),suitsLeft,1,[pt,pt,pt]);
    const outs=sh===0?waits(afterH,visible,c):[];
    const draws=sh===0?countOuts(outs):countDraws(afterH,true,visible);
    return {discard:d,sh,outs,draws};
   }).sort((u,v)=>u.sh-v.sh||v.draws-u.draws)[0];
   const passDraws=countDraws(hand,false,visible);
   const ans=Number(bestDiscard.sh<beforeSh);
   if(ans!==target||ans&&!bestDiscard.draws)continue;
   if(!ans&&bestDiscard.draws>=passDraws-2)continue;
   return {...base,hand,t:pt,kong:false,midPong:true,beforeSh,passDraws,before,after:{discard:bestDiscard.discard,sh:bestDiscard.sh,outs:bestDiscard.outs,draws:bestDiscard.draws},answer:ans};
  }
 }
 const target=roll(2);
 for(let attempt=0;attempt<400;attempt++){
  const x=roll(9),t=a*9+x;
  const run=()=>{const n=roll(7)+1;return group(a,''+n+(n+1)+(n+2))};
  const core=group(b,pick(['123','456','777','789','333']));
  const rest=kong?[...run(),...run(),...core,9*a+roll(9)]:
    [...run(),...core,...group(b,pick(['456','678','123','999'])),9*a+roll(9),9*a+roll(9)];
  if(rest.includes(t))continue;
  const hand=sortHand([...rest,...Array(kong?3:2).fill(t)]);
  const visible=[...hand,t];
  if(Math.max(...tally(visible))>4||splitWin(visible))continue;
  const before=waits(hand,visible,c);
  if(!kong&&!before.length&&attempt<320)continue; // 尽量避免“0听口 vs 听牌”送分题
  if(kong&&!before.length)continue;
  const plans=(kong?[null]:[...new Set(rest)]).map(discard=>({
   discard,outs:waits(kong?rest:without(rest,discard),visible,c)
  })).sort((u,v)=>countOuts(v.outs)-countOuts(u.outs));
  const after=plans[0];
  const answer=Number(kong?before.every(w=>after.outs.some(v=>v.t===w.t)):countOuts(after.outs)>countOuts(before));
  if(!kong&&countOuts(before)===countOuts(after.outs))continue;
  if(answer!==target&&attempt<350)continue;
  return {...base,hand,t,kong,before,after,answer};
 }
 throw Error('无法生成碰杠题');
}
function dailySeed(day){
 // 北京时间 2026-12-24 起打散日期的高低位，避免相邻周使用相近的首个随机数。
 if(day<20811)return day;
 let n=Math.imul(day^(day>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return (n^(n>>>16))>>>0;
}
function daily(day){
 const roll=seeded(dailySeed(day)),w=weekday(day),week=Math.floor((day+3)/7);
 // 周四轮换多面听与清一色；周日轮换防守查叫与综合复习
 const mode=[0,1,2,4,3,5,[8,0,8,4,2,5][week%6]][w];
 const level=[0,1+week%2,1+week%2,week%2?2:week%2,0,0,mode===4?2:2][w];
 const kind=w===4?(week%2?'exchange':'missing'):w===5?(week%2?'pong':'kong'):(w===6&&mode===8?(week%4===0?'avoid':'endgame'):null);
 const q=mode===8?defenseTask(roll,kind):mode<3?question(mode,level,false,roll):special(mode,level,roll,kind);
 return {...q,day};
}

'use strict';
// 0..8 万，9..17 条，18..26 筒。每门枚举目标面子与将，最大化可保留的手牌数。
const cache = new Map();
function suitScore(counts,locked=null) {
  const key = counts.join('')+(locked?'/'+locked.join(''):'');
  if (cache.has(key)) return cache.get(key);
  // 状态：已放面子数、是否有将、前两位开始的顺子数。
  let states = [[0,0,0,0,0]];
  for(let i=0;i<9;i++){
    const next = new Map();
    for(const [m,p,a,b,score] of states){
      for(let s=0;s<=(i<7?4-m:0);s++){
        for(let trip=0;trip<=Math.min(1,4-m-s);trip++){
          for(let pair=0;pair<=1-p;pair++){
            const n=a+b+s+trip*3+pair*2;
            if(n+(locked?.[i]||0)>4) continue;
            const nm=m+s+trip, np=p+pair;
            const k=((nm*2+np)*5+b)*5+s;
            const val=score+Math.min(n,counts[i]);
            if(!next.has(k)||next.get(k)[4]<val) next.set(k,[nm,np,b,s,val]);
          }
        }
      }
    }
    states=next.values();
  }
  const out=Array(10).fill(-Infinity);
  for(const [m,p,,,v] of states) out[m*2+p]=v;
  if(cache.size>12000) cache.clear();
  cache.set(key,out);
  return out;
}
// 本人已碰杠的实体牌占用四张上限。外部已见牌只扣进张，不抹掉结构上的听牌。
function distance(c, suits, fixed=0,locked=[]){
  const used=locked.length?tally(locked):null;
  const [a,b]=suits.map(i=>suitScore(c.slice(i*9,i*9+9),used?.slice(i*9,i*9+9)));
  if(fixed){
    // 碰杠每副占一个面子。开副露后不再计算七对路线。
    const need=9-fixed*2;
    let keep=0;
    for(let i=0;i<=need;i++)keep=Math.max(keep,a[i]+b[need-i]);
    return 13-fixed*3-keep;
  }
  // 四川七对允许四张相同的牌作两对。
  let keep=2*c.reduce((sum,n)=>sum+Math.floor(n/2),0);
  keep+=Math.min(7-keep/2,c.filter(n=>n%2).length);
  for(let i=0;i<10;i++) keep=Math.max(keep,a[i]+b[9-i]);
  return 13-keep;
}
function tally(tiles){
  const c=Array(27).fill(0);
  for(const t of tiles) c[t]++;
  return c;
}
function drawProgress(c,missing,visible,fixed=0,locked=[]){
  const suits=[0,1,2].filter(i=>i!==missing);
  const sh=distance(c,suits,fixed,locked),draws=[];
  let total=0;
  visible.forEach((n,t)=>{
    if(n>=4||Math.floor(t/9)===missing)return;
    c[t]++;
    if(distance(c,suits,fixed,locked)<sh){
      draws.push([t,4-n]);
      total+=4-n;
    }
    c[t]--;
  });
  return {sh,draws,total};
}
function analyze(hand,missing,river=[],fixed=0,locked=[]){
  const c=tally(hand),visible=tally(hand.concat(river));
  return [...new Set(hand)].map(tile=>{
    c[tile]--;
    const progress=drawProgress(c,missing,visible,fixed,locked);
    c[tile]++;
    return {tile,...progress};
  }).sort((a,b)=>a.sh-b.sh||b.total-a.total);
}
const firstHand=[0,1,2,3,4,5,7,19,20,21,22,22,23,26];
function random(n){return Math.floor(Math.random()*n)}
function deal(pool,n,roll=random){
  const out=[];
  while(n--) out.push(pool.splice(roll(pool.length),1)[0]);
  return out;
}
function question(mode,level=0,first=false,roll=random){
  const random=roll;
  const draw=(pool,n)=>deal(pool,n,roll);
  const pack=Array.from({length:108},(_,i)=>i%27);
  if(mode===0){
    if(first) return {mode,level,hand:firstHand,missing:1,river:[]};
    for(let tries=0;tries<400;tries++){
      const missing=random(3);
      const available=pack.filter(t=>Math.floor(t/9)!==missing);
      const hand=draw(available,14).sort((a,b)=>a-b);
      const sh=distance(tally(hand),[0,1,2].filter(i=>i!==missing));
      if(sh<0||sh>[1,2,4][level]) continue;
      const river=draw(available,[0,6,12][level]);
      const ranked=analyze(hand,missing,river);
      if(ranked[0].total>0&&ranked.some(r=>r.sh>ranked[0].sh||r.total<ranked[0].total)){
        return {mode,level,hand,missing,river};
      }
    }
    const missing=random(3), available=pack.filter(t=>Math.floor(t/9)!==missing);
    return {mode,level,hand:draw(available,14).sort((a,b)=>a-b),missing,river:draw(available,[0,6,12][level])};
  }
  const missing=random(3);
  const available=pack.filter(t=>Math.floor(t/9)!==missing);
  if(mode===1){
    const target=random(27);
    const answer=[0,1,1,2,2,3,4][random(7)];
    const river=draw(pack.filter(t=>t!==target),[6,10,14][level]-answer);
    for(let i=0;i<answer;i++) river.splice(random(river.length+1),0,target);
    return {mode,level,river,target,answer};
  }
  const suit=(missing+1+random(2))%3;
  const start=suit*9+random(6);
  const targets=level?[start,start+3]:[start];
  const hand=draw(available,13).sort((a,b)=>a-b);
  const river=draw(available.concat(pack.filter(t=>Math.floor(t/9)===missing)),[9,14,24][level]);
  const visible=tally(hand.concat(river));
  const answer=targets.reduce((v,t)=>v+4-visible[t],0);
  return {mode,level,hand,river,targets,answer,missing};
}
// 评估单门牌保留价值（面子/两面/对子/嵌边/中张浮牌），避免定缺时错误丢掉成型顺刻。
function suitKeepValue(sc){
  const memo=new Map();
  const center=[0,0.08,0.14,0.20,0.24,0.20,0.14,0.08,0];
  function dfs(arr){
    const k=arr.join('');
    if(memo.has(k))return memo.get(k);
    const i=arr.findIndex(n=>n>0);
    if(i<0)return 0;
    let best=0;
    const take=(parts,val)=>{
      const next=arr.slice();
      for(const r of parts)next[r]--;
      const v=val+dfs(next);
      if(v>best)best=v;
    };
    if(i<=6&&arr[i+1]&&arr[i+2])take([i,i+1,i+2],3.0);
    if(arr[i]>=3)take([i,i,i],3.15);
    if(arr[i]>=4)take([i,i,i,i],3.8);
    if(arr[i]>=2)take([i,i],1.15+center[i]*0.5);
    if(i>=1&&i<=6&&arr[i+1])take([i,i+1],1.25);
    if(i<=6&&arr[i+2])take([i,i+2],0.55);
    if((i===0||i===7)&&arr[i+1])take([i,i+1],0.55);
    take([i],center[i]);
    memo.set(k,best);
    return best;
  }
  return dfs(sc);
}
// 四川麻将定缺评估（修复旧版 cnt + sh*2 双重计算缺门张数的 Bug）。
function rankMissingSuits(hand){
  const c=tally(hand);
  const totalPairs=c.reduce((s,n)=>s+Math.floor(n/2),0);
  const sevenMode=totalPairs>=4;
  return [0,1,2].map(s=>{
    const sc=c.slice(s*9,s*9+9);
    const cnt=sc.reduce((a,b)=>a+b,0);
    const pairs=sc.reduce((a,b)=>a+Math.floor(b/2),0);
    const normVal=suitKeepValue(sc);
    const val=sevenMode?Math.max(normVal,pairs*1.8+(cnt-pairs*2)*0.15):normVal;
    const cost=cnt===0?0:Number((cnt*1.15+val).toFixed(2));
    const remSuits=[0,1,2].filter(x=>x!==s);
    const rem=hand.filter(t=>Math.floor(t/9)!==s);
    const sh=distance(tally(rem),remSuits);
    // 仅完整顺刻计为面子，成搭分数不能折算面子数。
    const score=suitScore(sc);
    let melds=0;
    for(let m=1;m<=4;m++)if(score[m*2]===3*m)melds=m;
    const tag=cnt===0?'空门':melds>=1?melds+'组面子':pairs>=1?pairs+'对子':normVal>=1.2?'含好搭':'多为散牌';
    return {s,cnt,val:Number(val.toFixed(2)),cost,sh,tag};
  }).sort((u,v)=>u.cost-v.cost||u.cnt-v.cnt);
}
function isAllTriplets(c,pair=false){
  const i=c.findIndex(n=>n);
  if(i<0)return pair;
  if(!pair&&c[i]>=2){c[i]-=2;const ok=isAllTriplets(c,true);c[i]+=2;if(ok)return true;}
  if(c[i]>=3){c[i]-=3;const ok=isAllTriplets(c,pair);c[i]+=3;if(ok)return true;}
  return false;
}
// 四川麻将（血战到底）常见番型与带根估算：清一色(2)、七对(2)、对对胡(1)、金钩钓(1)、每根(+1)。不含带幺九、将对。
function evaluateFan(tiles14,opts={}){
  const all=tiles14.concat(opts.extra||[]);
  const c=tally(tiles14), allC=tally(all);
  const suitsUsed=new Set(all.map(t=>Math.floor(t/9)));
  const flush=suitsUsed.size===1;
  const sevenPairs=!opts.open&&tiles14.length===14&&c.every(n=>n%2===0);
  const triplets=!sevenPairs&&isAllTriplets(c.slice());
  const roots=allC.filter(n=>n===4).length;
  let fan=0;
  const tags=[];
  if(flush){fan+=2;tags.push('清一色');}
  if(sevenPairs){fan+=2;tags.push(roots?'龙七对':'七对');}
  else if(triplets){fan+=1;tags.push('对对胡');}
  if(opts.jingou){fan+=1;tags.push('金钩钓');}
  if(roots){fan+=roots;tags.push(roots+'根');}
  if(!tags.length)tags.push('平胡');
  return {fan,mult:Math.pow(2,fan),tags,roots,flush,sevenPairs,triplets};
}
if(typeof module!=='undefined') module.exports={question,distance,analyze,tally,evaluateFan,suitKeepValue,rankMissingSuits};


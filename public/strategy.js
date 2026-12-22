'use strict';
allModes.push('向听判断','期望比较');
stages.push(
 [6,0,'判断向听数','先判断这 13 张离听牌有几步，再对照拆牌过程。'],
 [0,2,'三向听 · 比较损失','先凑足五组候选。分清浮牌与搭子，想想打哪张会失去独有的进张。'],
 [0,1,'两向听 · 选择搭子','先找将和成组牌。搭子多了就比较重叠，搭子不足就找容易发展的单张。'],
 [0,0,'一向听 · 进张与听口','先按最快听牌选，答后再看哪些进张能留下好形与更多可胡张数。'],
 [0,2,'听牌 · 选听口','比较可以马上听牌的打法，数完手牌再扣牌河。按未见胡牌张数判分。'],
 [7,0,'快胡还是做大','结合真实手牌与川麻番数，用胡牌率、倍数和点炮/查叫风险比较期望收益。']
);
examples.push(
 '普通形用 8 减两倍面子数、搭子数和一对将。面子与搭子之和最多计四组。试不同拆法，再与七对比较，取最小值。',
 '12和45都能接3。拆12还可用45接3，拆45则会失去6。先找只有一边能用的牌。',
 '一个面子、一对将和三个搭子，通常是两向听。若另有一张孤张，先检查它能否与顺子重组，别只看数字大小。',
 '两种打牌都能靠4万进听，只要比较不同的部分。进张相同时，再看进听后平均能胡几张、好形率高不高。',
 '听3万和6万合计只剩两张，单听7条却有四张。只看未见胡牌张数时选7条。实战还要看别人是否可能打出。',
 '血战到底里，平胡往往只赢 1 倍，清一色 2 番（4 倍）、龙七对 3 番（8 倍）。是否放弃快胡去冲大牌，要拿“成功率 × 番数倍数 − 失败被点炮/查叫损失”算账。'
);
function focusHand(target){
 if(target===3){
  const sample=['12256679 124889','13355689 113467','124579 12558899','124689 11233579','124679 22336899','134457889 15889','122345569 14899','13355569 146899','13479 113446679','2335899 1224679','12257899 144589','14578 112244689','1224557 1356889','22335689 144679'];
  const order=deal([0,1,2],3);
  const hand=sample[random(sample.length)].split(' ').flatMap((s,i)=>{
   const flip=random(2);
   return [...s].map(n=>9*order[i]+(flip?9-Number(n):Number(n)-1));
  });
  return {mode:0,level:2,missing:order[2],hand:sortHand(hand),river:[]};
 }
 for(;;){
  const task=question(0,target===1?0:target===2?1:2);
  if(distance(tally(task.hand),[0,1,2].filter(s=>s!==task.missing))!==target)continue;
  const ranked=analyze(task.hand,task.missing,task.river);
  if(ranked[0].total&&ranked.some(r=>r.sh===target&&r.total<ranked[0].total))return task;
 }
}
// 构造带真实手牌的“快胡 vs 做大”川麻期望对比题（严格校准番数倍率与手牌向听描述）
function evScenario(){
 const [a,b,c]=deal([0,1,2],3);
 const flip=random(2);
 const g=(s,digits)=>[...digits].map(d=>9*s+(flip?9-Number(d):Number(d)-1));
 const templates=[
  {
   hand:sortHand([...g(a,'1234566789'),...g(b,'4556')]),
   fastName:'平胡快听（0番 · 1倍）',bigName:'打异门转清一色（2番 · 4倍）',
   fastNote:'打 '+label(g(a,'9')[0])+' 立即听 '+label(g(b,'5')[0])+'（平胡 1 倍）',
   bigNote:'拆掉 '+suits[b]+' 子，10 张 '+suits[a]+' 子冲清一色（4 倍）',
   fastGain:1,bigGain:4,fastLoss:2,bigLoss:3
  },
  {
   hand:sortHand([...g(a,'224466789'),...g(b,'33569')]),
   fastName:'保留顺子打平胡（0番 · 1倍）',bigName:'留 5 对转七对/龙七对（2~3番 · 4~8倍）',
   fastNote:'按普通形推进，快听平胡（1 倍），听口更宽',
   bigNote:'拆掉 789 顺子守七对路线（4 倍），速度变慢但单局收益更高',
   fastGain:1,bigGain:4,fastLoss:2,bigLoss:3
  },
  {
   hand:sortHand([...g(a,'222555789'),...g(b,'33669')]),
   fastName:'留顺子打平胡（0番 · 1倍）',bigName:'转对对胡（1番 · 2倍）',
   fastNote:'打 '+label(g(b,'9')[0])+' 立即听 '+label(g(b,'3')[0])+'、'+label(g(b,'6')[0])+'（平胡 1 倍）',
   bigNote:'拆掉 789 顺子碰牌冲对对胡（2 倍），若再带根更高',
   fastGain:1,bigGain:2,fastLoss:2,bigLoss:2
  }
 ];
 const tpl=templates[random(templates.length)];
 const fast={win:50+5*random(6),gain:tpl.fastGain,loss:5+5*random(3)};
 const big={win:15+5*random(6),gain:tpl.bigGain,loss:10+5*random(4)};
 const scores=[fast,big].map(v=>v.win*v.gain-v.loss*(v===fast?tpl.fastLoss:tpl.bigLoss));
 return {
  mode:7,level:0,hand:tpl.hand,missing:c,river:[],
  fastName:tpl.fastName,bigName:tpl.bigName,fastNote:tpl.fastNote,bigNote:tpl.bigNote,
  fast:{...fast,penalty:tpl.fastLoss},big:{...big,penalty:tpl.bigLoss},scores,
  answer:scores[0]===scores[1]?2:Number(scores[1]>scores[0])
 };
}
function strategyTask(i){
 if(i===19)return evScenario();
 if(i===14){
  const {hand,missing}=focusHand(random(4));
  hand.splice(random(14),1);
  const answer=distance(tally(hand),[0,1,2].filter(s=>s!==missing));
  return {mode:6,level:0,hand,missing,answer};
 }
 return focusHand(18-i);
}
// 将超出四组上限的剩余散牌按实际形状归类，避免把完整对子/搭子拆碎成单张余牌。
function groupLeftovers(singles){
 const c=tally(singles), out=[];
 while(true){
  const i=c.findIndex(n=>n);
  if(i<0)break;
  const r=i%9;
  if(r>=1&&r<=6&&c[i+1]){c[i]--;c[i+1]--;out.push({arr:[i,i+1],kind:'多余两面'});continue;}
  if(c[i]>=2){c[i]-=2;out.push({arr:[i,i],kind:'多余对'});continue;}
  if(r<=6&&c[i+2]){c[i]--;c[i+2]--;out.push({arr:[i,i+2],kind:'多余搭'});continue;}
  if(r<=7&&c[i+1]){c[i]--;c[i+1]--;out.push({arr:[i,i+1],kind:'多余搭'});continue;}
  c[i]--;out.push({arr:[i],kind:'浮牌'});
 }
 return out;
}
// 识别常见复合牌型，提醒学习者不要把复合形写死成唯一拆法。
function detectComposites(hand){
 const c=tally(hand), notes=[];
 for(let s=0;s<3;s++){
  const sc=c.slice(s*9,s*9+9), sn=suits[s];
  for(let i=0;i<=7;i++){
   if(sc[i]>=2&&sc[i+1]>=2){
    const a=i+1,b=i+2;
    const isEdge=(i===0||i===7);
    notes.push(''+a+a+b+b+sn+' 是复合形，既可看作两对（'+a+a+'+'+b+b+'），也可看作两组'+(isEdge?'边搭':'两面')+'（'+a+b+'+'+a+b+'）');
    break;
   }
  }
  if(sc[0]>=1&&sc[1]>=1&&sc[3]>=1&&!sc[2]){
   notes.push('124'+sn+' 既可拆 12+4 也可拆 24+1，理解成 12'+sn+'（边搭）+ 4'+sn+'（浮牌）更能体现中张发展潜力');
  }
  if(sc[5]>=1&&sc[7]>=1&&sc[8]>=1&&!sc[6]){
   notes.push('689'+sn+' 既可拆 89+6 也可拆 68+9，理解成 89'+sn+'（边搭）+ 6'+sn+'（浮牌）更能体现中张发展潜力');
  }
  for(let i=0;i<=6;i++){
   if(sc[i]>=1&&sc[i+1]>=2&&sc[i+2]>=1){
    notes.push(''+(i+1)+(i+2)+(i+2)+(i+3)+sn+' 是中膨复合形，既可拆成顺子加单张，也可双向延展为两组两面');
    break;
   }
  }
  if(notes.length>=2)break;
 }
 return notes.slice(0,2);
}
// 为单门牌求所有 (m, t, p) 状态下的最高教学质量拆法（记忆化搜索，毫秒级）。
function solveSuitDecomp(sc,suitOffset){
 const memo=new Map();
 const center=[0,1,2,3,4,3,2,1,0];
 function dfs(arr){
  const key=arr.join('');
  if(memo.has(key))return memo.get(key);
  const i=arr.findIndex(n=>n);
  if(i<0){
   const base=new Map([['0,0,0',{score:0,groups:[],ways:1}]]);
   memo.set(key,base);
   return base;
  }
  const best=new Map();
  function merge(nextArr,part,kind,dm,dt,dp,bonus){
   const sub=dfs(nextArr);
   const g={arr:part.map(r=>suitOffset+r),kind};
   for(const [sk,sv] of sub){
    const [sm,st,sp]=sk.split(',').map(Number);
    const nm=sm+dm, nt=st+dt, np=sp+dp;
    if(nm+nt>4||np>1)continue;
    const nk=nm+','+nt+','+np;
    const score=sv.score+bonus;
    const cur=best.get(nk);
    if(!cur||score>cur.score){
     best.set(nk,{score,groups:[g,...sv.groups],ways:(cur?cur.ways:0)+sv.ways});
    }else{
     cur.ways+=sv.ways;
    }
   }
  }
  const take=(part,kind,dm,dt,dp,bonus)=>{
   const next=arr.slice();
   for(const r of part)next[r]--;
   merge(next,part,kind,dm,dt,dp,bonus);
  };
  if(i<=6&&arr[i+1]&&arr[i+2])take([i,i+1,i+2],'顺',1,0,0,300);
  if(arr[i]>=3)take([i,i,i],'刻',1,0,0,300);
  if(arr[i]>=2)take([i,i],'将',0,0,1,120+center[i]*2);
  if(i>=1&&i<=6&&arr[i+1])take([i,i+1],'两面',0,1,0,95);
  if(arr[i]>=2)take([i,i],'对搭',0,1,0,75);
  if(i<=6&&arr[i+2])take([i,i+2],'嵌搭',0,1,0,50);
  if((i===0||i===7)&&arr[i+1])take([i,i+1],'边搭',0,1,0,50);
  take([i],'浮牌',0,0,0,center[i]*5);
  memo.set(key,best);
  return best;
 }
 return dfs(sc);
}
// 找到教学质量最高的等价最优拆法：优先保两面与中张浮牌，不拆碎多余对/搭，识别四张虚听与复合形。
function structure(hand,sh){
 const c=tally(hand);
 const perSuit=[0,1,2].map(s=>solveSuitDecomp(c.slice(s*9,s*9+9),s*9));
 function findBest(targetSh){
  let best=null, totalWays=0;
  for(const [k0,v0] of perSuit[0]){
   const [m0,t0,p0]=k0.split(',').map(Number);
   for(const [k1,v1] of perSuit[1]){
    const [m1,t1,p1]=k1.split(',').map(Number);
    if(m0+m1+t0+t1>4||p0+p1>1)continue;
    for(const [k2,v2] of perSuit[2]){
     const [m2,t2,p2]=k2.split(',').map(Number);
     const m=m0+m1+m2, t=t0+t1+t2, p=p0+p1+p2;
     if(m+t>4||p>1)continue;
     if(8-2*m-t-p!==targetSh)continue;
     const score=v0.score+v1.score+v2.score;
     totalWays+=v0.ways*v1.ways*v2.ways;
     if(!best||score>best.score){
      best={m,t,p,score,groups:[...v0.groups,...v1.groups,...v2.groups]};
     }
    }
   }
  }
  if(!best)return null;
  // 把未计入四组上限的单张浮牌重新整理，若其中含对子/搭子标为“多余对/多余搭”
  const main=best.groups.filter(g=>g.kind!=='浮牌');
  const singles=best.groups.filter(g=>g.kind==='浮牌').map(g=>g.arr[0]);
  const extra=groupLeftovers(singles);
  const allGroups=[...main,...extra].sort((a,b)=>a.arr[0]-b.arr[0]);
  return {...best,groups:allGroups,hasExtra:extra.some(g=>g.kind!=='浮牌'),multi:totalWays>1};
 }
 const pairs=c.reduce((n,x)=>n+Math.floor(x/2),0);
 const pairText='七对路线有 '+pairs+' 对，'+(6-pairs)+' 向听。';
 const quads=c.flatMap((n,t)=>n===4?[t]:[]);
 if(quads.length){
  const pseudo=findBest(sh-1);
  if(pseudo&&pseudo.groups.some(g=>g.kind==='浮牌'&&quads.includes(g.arr[0]))){
   const qLabel=quads.map(label).join('、');
   return '按表面拆牌：'+pseudo.groups.map(g=>groupText([g.arr])+'（'+g.kind+'）').join('　')+'。<p>原本按公式看似 '+(sh-1)+' 向听，但 '+qLabel+' 手里已经拿满 4 张，没有第 5 张可配对（虚听/空听），必须换张重组，因此实际为 '+sh+' 向听。</p>'+pairText;
  }
 }
 const solution=findBest(sh);
 if(!solution)return pairText+' 这里按七对计算，四川玩法中四张同牌可作两对（龙七对）。';
 const {m,t,p,hasExtra,multi}=solution;
 const composites=detectComposites(hand);
 return '参考拆法：'+solution.groups.map(g=>groupText([g.arr])+'（'+g.kind+'）').join('　')+'。'
  +'<p>8 − 2 × '+m+' 组面子 − '+t+' 组搭子 − '+p+' 对将 = '+sh+' 向听（面子与搭子最多计四组'+(hasExtra?'；超出部分标为“多余搭/对”，仍能提供进张与灵活性':'')+'）。</p>'
  +(composites.length?'<p class="pro-tip">复合形提示：'+composites.join('；')+'。</p>':'')
  +(multi?'<p><small>提示：满足当前向听数的拆法不止一种，这里优先展示保留好搭与中张浮牌的拆法；算有效进张时会综合所有可能，实战不必写死某一种拆法。</small></p>':'')
  +pairText;
}
function strategyView(){
 let html,opts;
 if(q.mode===6){
  html='<h2>这手牌是几向听？</h2><div class="sub">已经清缺。普通形和七对取更快的一条。</div><div class="river">'+handTiles(q.hand,false)+'</div>';
  opts=Array.from({length:5},(_,i)=>i===0?'听牌':i+' 向听');
 }else{
  html='<h2>血战实战：哪个方案的平均净收益更高？</h2><p class="sub">结合手牌与假设的盈亏概率比较期望，剩余概率为持平。</p>'
   +(q.hand?.length?'<div class="river">'+handTiles(q.hand,false)+'</div>':'')
   +'<div class="payoff">'+[q.fast,q.big].map((v,i)=>'<p><b>'+(i?(q.bigName||'做大'):(q.fastName||'快胡'))+'</b><small>'+(i?(q.bigNote||''):(q.fastNote||''))+'</small><span>'+v.win+'% 赢 '+v.gain+' 倍　·　'+v.loss+'% 亏 '+(v.penalty??2)+' 倍</span></p>').join('')+'</div>';
  opts=['快胡','做大','一样'];
 }
 html+='<div class="options">'+opts.map((s,i)=>button('pick'+i,s,i===choice?'picked':'')).join('')+'</div>';
 return html+(result?feedback():button('submit','确认答案 '+icon('arrow'),'primary',choice===null?'disabled':''));
}
function strategyReview(){
 if(q.mode===6)return '<p>答案是 <b>'+q.answer+' 向听</b>（0 向听即已听牌）。</p>'+structure(q.hand,q.answer);
 const bigPen=q.big.penalty??2, fastPen=q.fast.penalty??2;
 const threshold=Number(((q.scores[0]+bigPen*q.big.loss)/q.big.gain).toFixed(1));
 return '<p>按给定条件，<b>'+['快胡更划算','做大更划算','两者期望相同'][q.answer]+'</b>。</p>'+[q.fast,q.big].map((v,i)=>'<p>'+(i?'做大':'快胡')+'：'+v.win+'% × '+v.gain+' − '+v.loss+'% × '+(i?bigPen:fastPen)+' = <b>'+(q.scores[i]/100).toFixed(2)+' 倍／局</b></p>').join('')+'<p>保持其他条件不变，做大成功率要超过 <b>'+threshold+'%</b> 才优于快胡。血战到底中，点炮风险、刮风下雨杠分与残局查大叫都会拉大盈亏差，不能只凭“牌看着大”硬冲。</p>';
}
function followDraws(r){
 const out=[];
 for(const [t,n] of r.draws){
  const hand=without(q.hand,r.tile).concat(t);
  const visible=q.hand.concat(q.river,t);
  let max=-1,plan;
  for(const discard of new Set(hand)){
   const wins=waits(without(hand,discard),visible,q.missing);
   const count=countOuts(wins);
   if(count>max||count===max&&wins.length>plan.wins.length){max=count;plan={t,n,discard,wins,count}}
  }
  out.push(plan);
 }
 return out;
}
function evalStep2(r){
 const plans=followDraws(r);
 const multi=plans.reduce((n,p)=>n+(p.wins.length>=2?p.n:0),0);
 const avgOuts=r.total?plans.reduce((s,p)=>s+p.n*p.count,0)/r.total:0;
 const goodRate=r.total?Math.round(multi/r.total*100):0;
 return {plans,multi,avgOuts,goodRate};
}
function comparison(){
 const bestRow=rows[0],mine=rows.find(r=>r.tile===choice);
 const alt=best(mine)?rows.find(r=>!best(r)&&r.sh===bestRow.sh):mine;
 const uniqueTiles=(a,b)=>a.draws.filter(([t])=>!b.draws.some(([u])=>u===t));
 let html='<details open><summary>拆牌结构与进张差异</summary><p>'+structure(without(q.hand,bestRow.tile),bestRow.sh)+'</p>';
 if(alt&&alt.sh===bestRow.sh){
  const u1=uniqueTiles(bestRow,alt), u2=uniqueTiles(alt,bestRow);
  html+='<p>剔除共同进张，只看差异：</p>'
   +'<div class="diffrow"><span>打 <b>'+label(bestRow.tile)+'</b> 独有：</span>'+(u1.length?miniDraws(u1):'无')+'</div>'
   +'<div class="diffrow"><span>打 <b>'+label(alt.tile)+'</b> 独有：</span>'+(u2.length?miniDraws(u2):'无')+'</div>';
 }else if(alt){
  html+='<p>打 <b>'+label(alt.tile)+'</b> 后变为 '+alt.sh+' 向听，比最优打法多走 '+(alt.sh-bestRow.sh)+' 步，速度优先原则下不直接比进张数。</p>';
 }
 html+='</details>';
 if(bestRow.sh===1){
  const other=alt?.sh===1?alt:rows.find(r=>r.sh===1&&r!==bestRow);
  const items=[bestRow,other].filter(Boolean).map(r=>({r,stat:evalStep2(r)}));
  html+='<p><b>再看一步 · 进听后好形率与平均可胡张数</b></p>';
  if(items.length===2&&items[1].stat.avgOuts>items[0].stat.avgOuts+0.8){
   html+='<p class="pro-tip">实战进阶视角：打 <b>'+label(items[1].r.tile)+'</b> 虽然少 '+(items[0].r.total-items[1].r.total)+' 张直接进听，但进听后平均可胡 <b>'+items[1].stat.avgOuts.toFixed(1)+' 张</b>（好形率 '+items[1].stat.goodRate+'%），高于打 '+label(items[0].r.tile)+' 的 '+items[0].stat.avgOuts.toFixed(1)+' 张，中盘实战中很有价值。</p>';
  }
  for(const {r,stat} of items){
   html+='<details><summary>打 '+label(r.tile)+' · '+r.total+' 张进听 · 好形率 '+stat.goodRate+'% · 听后均胡 '+stat.avgOuts.toFixed(1)+' 张</summary>'+stat.plans.map(p=>'<p>摸 '+label(p.t)+'（'+p.n+'张）→ 打 '+label(p.discard)+' → '+summaryOuts(p.wins)+'</p>').join('')+'</details>';
  }
  html+='<small>按听后选未见胡牌最多计；未见牌可能在对手手里。</small>';
 }
 return '<div class="lesson">'+html+'</div>';
}

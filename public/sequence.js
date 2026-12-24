'use strict';
// 三个专项都将题面与作答过程分开。题面包括预设补牌，重练时不改变摸牌顺序。
let sequenceFocus=0,sequenceGuided=false,sequenceRun;
const sequenceCache=new WeakMap();
const sequenceHands=[
 [],
 ['155678/12234577','134579/34556789','127899/23677999','34678/122256899','13444557/233367','1233359/1244789','23557778/136678','12333588/334569','13589/122234567','33444569/123459'],
 ['24589/335666779','1123368/1334557','155668/11356777','145568/11344489','13344667889/237','234459/11466799','224556669/23579','1124688/2236889','112259/22446789','255699/13445777'],
 ['1334899/2235689','145557/12256899','246799/13466899','124456899/14458','14579/133446799','1125689/1226689','1246689/1135779','1246889/1357799','2556889/2335689','1445579/1346779'],
 ['2448/1244569','135/11255679','146667/33469','23589/133677','147/23455679','14578/155699','1256889/2247','1339/1345788','125569/44679','15589/256889','2578/1333478','23568/236779','2233689/1359']
];
const sequencePlayable=x=>x.hand.filter(t=>Math.floor(t/9)!==x.missing);
const sequencePairs=x=>tally(sequencePlayable(x)).reduce((sum,n)=>sum+Math.floor(n/2),0);
// 每门分别取不重用同一张牌的最多顺刻，和最终舍牌的最佳拆法分开讲。
function sequenceMelds(x){
 const counts=tally(sequencePlayable(x));
 return [0,1,2].filter(s=>s!==x.missing).flatMap(s=>{
  let best=[];
  for(const solution of solveSuitDecomp(counts.slice(s*9,s*9+9),s*9).values()){
   const groups=solution.groups.filter(g=>g.kind==='顺'||g.kind==='刻');
   if(groups.length>best.length)best=groups.map(g=>g.arr);
  }
  return best;
 });
}
function sequenceSpot(x,answers=[]){
 if(x.mode===10){
  const cleared=x.hand.filter(t=>Math.floor(t/9)===x.missing);
  return {hand:sortHand(sequencePlayable(x).concat(x.next)),missing:x.missing,river:x.river.concat(cleared)};
 }
 if(x.mode===11)return {hand:x.hand,missing:x.missing,river:answers.length?x.other:x.river,routes:x.routes};
 const hand=x.hand.slice(),river=x.river.slice();
 answers.forEach((t,i)=>{
  hand.splice(hand.indexOf(t),1);
  river.push(t);
  if(i<x.next.length)hand.push(x.next[i]);
 });
 return {hand:sortHand(hand),river,missing:x.missing};
}
const sequenceForced=st=>st.hand.find(t=>Math.floor(t/9)===st.missing);
function sequenceRank(st){
 const tile=sequenceForced(st);
 if(tile==null)return analyze(st.hand,st.missing,st.river);
 return [{tile,...drawProgress(tally(without(st.hand,tile)),st.missing,tally(st.hand.concat(st.river)))}];
}
const sequenceTies=ranked=>ranked.filter(r=>r.sh===ranked[0].sh&&r.total===ranked[0].total).map(r=>r.tile);
// 甲乙两局的听口张数、缺门张数和已见总量相同，按实际收益验算答案。
// 两局分别从公开牌池采样，避免只数牌河改动量就能猜出是否反转。
function sequenceContrast(roll,flip=roll(2),attempt=0){
 const target=roll(2);
 const [one,two]=routeContrast(roll);
 const [a,b]=one.answer===target?[one,two]:[two,one];
 const hold=sequenceRank(a).find(r=>a.routes.includes(r.tile)&&r.sh===0);
 const fixed=waits(without(a.hand,hold.tile),a.hand,a.missing).map(w=>w.t);
 const waitsSeen=a.river.filter(t=>fixed.includes(t));
 const known=a.hand.concat(waitsSeen);
 const free=unseenPool(known).filter(t=>!fixed.includes(t)&&Math.floor(t/9)!==a.missing);
 const count=a.river.length-waitsSeen.length;
 const poolMissing=unseenPool([]).filter(t=>Math.floor(t/9)===a.missing),m=roll(8);
 const template=b.river.filter(t=>!fixed.includes(t)&&Math.floor(t/9)!==a.missing);
 const mix=(v,answer,prev)=>{
  const missing=deal(poolMissing.slice(),m,roll);
  for(let j=0;j<8;j++){
   const base=v.filter(t=>!fixed.includes(t)&&Math.floor(t/9)!==a.missing);
   const keep=deal(base,j===7?base.length:Math.min(base.length,roll(count+1)),roll);
   const pool=free.slice();
   for(const t of keep)pool.splice(pool.indexOf(t),1);
   const all=waitsSeen.concat(missing,keep,deal(pool,count-keep.length,roll));
   if(prev){
    const hist=tally(prev);
    const changed=tally(all).reduce((s,n,i)=>s+Math.max(0,n-hist[i]),0);
    if(changed<3)continue;
   }
   if(routeChoice({...a,river:all})===answer)return deal(all,all.length,roll);
  }
  return null;
 };
 const lhs=mix(a.river,a.answer);
 const rhs=lhs&&mix(flip?template:a.river,flip?b.answer:a.answer,lhs);
 if(lhs&&rhs)return [{...a,river:lhs},{...a,river:rhs,answer:flip?b.answer:a.answer}];
 if(attempt<3)return sequenceContrast(roll,flip,attempt+1);
 return [a,b];
}
function sequenceStart(mode,sh,roll){
 const {cards,missing}=routeTransform(roll);
 const suitsLeft=[0,1,2].filter(s=>s!==missing);
 const pool=unseenPool([]).filter(t=>Math.floor(t/9)!==missing);
 const misses=unseenPool([]).filter(t=>Math.floor(t/9)===missing);
 const counts=[[],[0,1,2],[0,1,2,3],[1,2,3,4],[3,4]][sh];
 const dropped=mode===12?0:counts[roll(counts.length)];
 for(let attempt=0;attempt<30;attempt++){
  const kept=deal(pool.slice(),14-dropped,roll);
  if(distance(tally(kept),suitsLeft)!==sh)continue;
  return {hand:sortHand(kept.concat(deal(misses,dropped,roll))),missing};
 }
 // 限次兜底，避免在低性能设备上长时间等待罕见的三向听牌型。
 const samples=sequenceHands[sh],kept=cards(samples[roll(samples.length)]);
 return {hand:sortHand(kept.concat(deal(misses,14-kept.length,roll))),missing};
}
function sequenceTask(mode,level=0,roll=random,focusMode=sequenceFocus,guide=sequenceGuided){
 if(mode===11){
  const [a,b]=sequenceContrast(roll);
  return {mode,level,hand:a.hand,river:a.river,other:b.river,missing:a.missing,routes:a.routes,answers:[a.answer,b.answer]};
 }
 const focus=mode===10?focusMode:0;
 const sh=focus||(mode===12?2+roll(2):1+roll(4));
 const {hand,missing}=sequenceStart(mode,sh,roll);
 const pool=unseenPool(hand);
 const river=deal(pool,4+roll(7),roll);
 const x={mode,level,hand,river,missing,next:[]};
 if(mode===10){
  x.focus=focus;
  x.sh=sh;
  x.blocks=sequenceMelds(x).length;
  const kept=sequencePlayable(x),available=pool.filter(t=>Math.floor(t/9)!==missing);
  if(kept.length<14){
   // 只演示清缺期间的非缺门补牌，若正好胡牌则重新取样。
   x.next=deal(available,14-kept.length,roll);
   if(splitWin(kept.concat(x.next))){
    const safe=available.find(t=>!splitWin(kept.concat(x.next.slice(1),t)));
    x.next[0]=safe;
   }
  }
  x.best=sequenceTies(sequenceRank(sequenceSpot(x)));
  return x;
 }
 x.guided=guide;
 if(!x.guided){
  x.next=deal(pool,2,roll);
  return x;
 }
 // 带练只用于展示有效进张，实战档已在上面独立洗好牌序。
 const line=[];
 for(let i=0;i<2;i++){
  const spot=sequenceSpot(x,line);
  const top=sequenceRank(spot)[0];
  const tiles=top.draws.flatMap(([t,n])=>Array(n).fill(t));
  const available=tiles.length?tiles:unseenPool(spot.hand.concat(spot.river)).filter(t=>Math.floor(t/9)!==missing);
  x.next.push(available[roll(available.length)]);
  line.push(top.tile);
 }
 return x;
}
function sequenceSteps(x,picks){
 return picks.map((t,i)=>{
  const st=sequenceSpot(x,picks.slice(0,i)),ranked=sequenceRank(st);
  return {st,t,mine:ranked.find(r=>r.tile===t),top:ranked[0],best:sequenceTies(ranked)};
 });
}
function sequenceBestChoice(x){
 if(x.mode===10)return [x.focus?sequencePairs(x):x.sh,x.blocks,x.best[0]].join(',');
 if(x.mode===11)return x.answers.join(',');
 const picks=[];
 while(picks.length<3)picks.push(sequenceRank(sequenceSpot(x,picks))[0].tile);
 return picks.join(',');
}
function sequenceSkills(x,v){
 const picks=String(v).split(',').map(Number);
 if(x.mode===10)return [...(x.focus?[]:[[2,picks[0]===x.sh]]),[3,x.best.includes(picks[2])]];
 if(x.mode===11)return x.answers.map((right,i)=>[4,picks[i]===right]);
 if(x.assessed===v&&x.skillHits)return x.skillHits.flatMap((ok,i)=>i&&Math.floor(x.next[i-1]/9)===x.missing?[]:[[3,ok]]);
 const hit=sequenceCache.get(x);
 if(hit?.v===v)return hit.skills;
 const skills=sequenceSteps(x,picks).filter(step=>sequenceForced(step.st)==null).map(step=>[3,step.best.includes(step.t)]);
 sequenceCache.set(x,{v,skills});
 return skills;
}
function sequenceCorrect(x,v){
 if(!validSequence(x,v))return false;
 const p=v.split(',').map(Number);
 if(x.mode===10&&((x.focus&&p[0]!==sequencePairs(x))||p[1]!==x.blocks))return false;
 return sequenceSkills(x,v).every(([,ok])=>ok);
}
function validSequence(x,v){
 if(typeof v!=='string'||!/^\d{1,2}(,\d{1,2}){1,2}$/.test(v)||!indexIn(x.missing,3)||!tileList(x.hand)||x.hand.length!==14||!tileList(x.river))return false;
 const p=v.split(',').map(Number),physical=extra=>Math.max(...tally(x.hand.concat(extra)))<=4;
 if(!physical(x.river))return false;
 const missingCount=x.hand.length-sequencePlayable(x).length;
 if(x.mode===11)return !missingCount&&tileList(x.other)&&x.other.length===x.river.length&&physical(x.other)&&tileList(x.routes)&&new Set(x.routes).size===2&&x.routes.length===2&&x.routes.every(t=>x.hand.includes(t))&&[x.answers,p].every(a=>Array.isArray(a)&&a.length===2&&a.every(n=>indexIn(n,2)));
 if(!tileList(x.next)||!physical(x.river.concat(x.next))||p.length!==3)return false;
 if(x.mode===10){
  if(!indexIn(x.focus,5)||!indexIn(x.sh-1,4)||!indexIn(x.blocks,5)||x.focus&&x.focus!==x.sh||missingCount>x.sh+1||x.next.length!==missingCount||x.next.some(t=>Math.floor(t/9)===x.missing))return false;
  const spot=sequenceSpot(x);
  return indexIn(p[0],x.focus?8:5)&&indexIn(p[1],5)&&spot.hand.includes(p[2])&&tileList(x.best)&&x.best.length>0&&x.best.every(t=>spot.hand.includes(t));
 }
 if(x.skillHits!=null||x.assessed!=null){
  if(x.assessed!==v||!Array.isArray(x.skillHits)||x.skillHits.length!==3||!x.skillHits.every(b=>typeof b==='boolean'))return false;
 }
 return x.mode===12&&!missingCount&&(x.guided==null||typeof x.guided==='boolean')&&x.next.length===2&&p.every((t,i)=>{
  const spot=sequenceSpot(x,p.slice(0,i)),forced=sequenceForced(spot);
  return forced==null?spot.hand.includes(t):t===forced;
 });
}

function sequenceBegin(){
 sequenceRun={picks:[],selected:null};
 if(q.mode===12&&q.assessed!=null){
  const {assessed,skillHits,...task}=q;
  q=task;
 }
}
function sequenceAction(a,i){
 if(![10,11,12].includes(q.mode))return;
 if(result){
  if(a!=='seqexplore')return;
  const picks=String(choice).split(',').map(Number);
  const snapshot=sequenceSpot(q,picks.slice(0,i));
  loadAnalyzerSnapshot({...snapshot,discard:q.mode===11?q.routes[picks[i]]:picks[i]});
  if(q.mode===11){comparePicks=q.routes.slice();render()}
  return;
 }
 const run=sequenceRun;
 if(a==='seqlevel'&&q.mode===10&&!retry&&!q.day&&indexIn(i,5)){
  sequenceFocus=i;
  return start(10,0,null,{...sequenceTask(10),stage:q.stage});
 }
 if(a==='seqguide'&&q.mode===12&&!retry&&!q.day){
  sequenceGuided=!!i;
  return start(12,0,null,{...sequenceTask(12),stage:q.stage});
 }
 if(a==='seqpick'){
  run.selected=i;
  return render();
 }
 if(a!=='seqgo'||run.selected==null)return;
 run.picks.push(run.selected);
 run.selected=null;
 if(run.picks.length===(q.mode===11?2:3)){
  choice=run.picks.join(',');
  // 日常能力画像只读本次评价，避免打开统计页时重新枚举数百局。
  if(q.mode===12)q={...q,assessed:choice,skillHits:sequenceSteps(q,run.picks).map(s=>s.best.includes(s.t))};
  return submit();
 }
 render();
}
function sequenceStrip(st,interactive,mark=null){
 let picked=false;
 return '<div class="hand seq-hand">'+st.hand.map(t=>{
  const cls=(t===mark?' new-tile':'')+(Math.floor(t/9)===st.missing?' miss-tile':'');
  if(!interactive)return tile(t,cls);
  const chosen=t===sequenceRun.selected&&!picked;
  if(chosen)picked=true;
  return button('seqpick'+t,face(t),'tile'+cls+(chosen?' selected':''),'aria-label="打 '+label(t)+'" aria-pressed="'+chosen+'"'+(sequenceForced(st)!=null&&sequenceForced(st)!==t?' disabled':''));
 }).join('')+'</div>';
}
function sequenceRiver(st,caption='已见'){
 return '<div class="river seq-visible"><small>'+caption+'</small>'+tiles(st.river)+'</div>';
}
function sequenceView(){
 const {picks,selected}=sequenceRun,i=picks.length;
 if(result)return '<h2>'+allModes[q.mode]+'</h2>'+feedback();
 const options=list=>'<div class="options seq-options">'+list.map((s,k)=>button('seqpick'+k,s,selected===k?'picked':'','aria-pressed="'+(selected===k)+'"')).join('')+'</div>';
 let title,desc,content='',pre='';
 const total=q.mode===11?2:3;
 if(q.mode===10){
  if(!retry&&!q.day)pre='<div class="seq-focus">'+['混合','一向听','两向听','三向听','四向听'].map((s,k)=>button('seqlevel'+k,s,'mini-btn'+(q.focus===k?' on':''))).join('')+'</div>';
  if(i===0){
   title=q.focus?'这手保留牌里有几对？':'最快打出一张后是几向听？';
   desc=q.focus?'排除缺门，四张同牌算两对。指定练习不计入向听判断和通关。':'普通形与七对取更快的一条。缺门牌不能用于组牌。';
   content=sequenceStrip(q,false)+options(q.focus?Array.from({length:8},(_,k)=>k+' 对'):['听牌','1 向听','2 向听','3 向听','4 向听']);
  }else if(i===1){
   title='最多能同时拆出几组顺子或刻子？';
   desc='不算缺门。每张牌只能用一次，暂不要求留一对将。';
   content=sequenceStrip(q,false)+options(['0 组','1 组','2 组','3 组','4 组']);
  }else{
   const st=sequenceSpot(q);
   title='现在打哪张？';
   desc=(q.next.length?'已打完缺门，期间摸进 '+q.next.map(label).join('、')+'。':'')+'先比向听数，再比有效进张。';
   content=sequenceRiver(st)+sequenceStrip(st,true);
  }
 }else if(q.mode===11){
  const st=sequenceSpot(q,picks);
  title='同一手牌 · 局面 '+(i?'乙':'甲');
  desc='比较两次自摸内的胡牌机会。两局都答完再看解析。';
  content=sequenceStrip(st,false)+(i?sequenceRiver(q,'甲 · 已见'):'')+sequenceRiver(st,(i?'乙':'甲')+' · 已见')+options(q.routes.map(t=>'打 '+label(t)))+
   '<details><summary>计算条件</summary><small>'+modelText+'</small></details>';
 }else{
  const st=sequenceSpot(q,picks);
  title='第 '+(i+1)+' 巡 · '+(i?'摸到 '+label(q.next[i-1]):'从这里开始');
  if(!retry&&!q.day)pre='<div class="seq-focus">'+['实战随机','有效进张带练'].map((v,j)=>button('seqguide'+j,v,'mini-btn'+(!!q.guided===!!j?' on':''))).join('')+'</div>';
  desc=sequenceForced(st)!=null?'摸到缺门，先打这张。本巡不计牌效。':q.guided?'按参考路线预设两次有效进张。带练不计通关。':'两摸从未见牌中无放回抽取。每巡先比向听，再比有效进张。';
  content=sequenceRiver(st,'牌河 · 含之前的弃牌')+sequenceStrip(st,true,q.next[i-1])+
   (i?'<p class="seq-prev">'+picks.map((t,j)=>'打 '+label(t)+' → 摸 '+label(q.next[j])).join('　')+'</p>':'');
 }
 return '<div class="seq">'+pre+'<small class="seq-step">第 '+(i+1)+' / '+total+' 步</small><h2>'+title+'</h2><div class="sub">'+desc+'</div>'+content+
  '<div class="actions">'+button('seqgo',i===total-1?'提交并复盘':q.mode===11?'看下一局':q.mode===12?'打出并摸牌':'下一步','primary',selected==null?'disabled':'')+'</div></div>';
}
const sequenceExplore=i=>button('seqexplore'+i,'从这里自由推演','mini-btn');
function sequenceExplanation(st,t,i){
 if(sequenceForced(st)!=null)return '<p>摸到定缺门 '+label(t)+'，必须打回，不计作牌效判断。</p>'+sequenceExplore(i);
 const ranked=sequenceRank(st),top=ranked[0],mine=ranked.find(r=>r.tile===t);
 const best=sequenceTies(ranked),correct=best.includes(t);
 const alternative=correct?ranked.find(r=>!best.includes(r.tile)):mine;
 const alternatives=alternative?routeCards(st,[correct?mine:top,alternative],false):'';
 const why=correct?'这张保留了最快进度与最多进张。':mine.sh>top.sh?'退了 '+(mine.sh-top.sh)+' 向听。':'同向听少 '+(top.total-mine.total)+' 张未见进张。';
 return '<p>你打 '+label(t)+'，'+why+'推荐 '+best.map(label).join('、')+'（'+shText(top)+'，'+top.total+' 张'+(top.sh?'进张':'可胡')+'）。</p>'+
  '<details><summary>看拆法与路线</summary>'+structure(without(st.hand,top.tile),top.sh)+alternatives+'</details>'+sequenceExplore(i);
}
function sequenceReview(){
 const p=String(choice).split(',').map(Number);
 if(q.mode===10){
  const st=sequenceSpot(q);
  const melds=sequenceMelds(q);
  return '<div class="lesson">'+sequenceStrip(q,false)+
   '<p>起手 '+q.sh+' 向听。'+(q.focus?'保留牌有 '+sequencePairs(q)+' 对，你数了 '+p[0]+' 对。':'你判断为 '+p[0]+' 向听。')+'</p>'+
   '<p>最多拆出 '+melds.length+' 组顺刻'+(melds.length?'，如 '+groupText(melds):'')+'。你选了 '+p[1]+' 组。能拆出的面子未必都要保留，还要比较将和搭子的组合。</p>'+
   (q.next.length?'<p>清缺后摸进 '+q.next.map(label).join('、')+'。</p>'+sequenceStrip(st,false):'')+
   sequenceRiver(st)+sequenceExplanation(st,p[2],2)+'</div>';
 }
 if(q.mode===11){
  const frames=[sequenceSpot(q),sequenceSpot(q,[p[0]])];
  const data=frames.map(st=>{
   const ranked=sequenceRank(st);
   const pair=q.routes.map(t=>ranked.find(r=>r.tile===t));
   const hold=pair.find(r=>r.sh===0),back=pair.find(r=>r.sh===1);
   return {st,pair,hold,back,stats:back&&routeStats(st,back)};
  });
  const [a,b]=data;
  const note=a.hold&&b.hold&&a.stats&&b.stats?
   '<p>保听都剩 '+a.hold.total+' 张。退听后，能进活听的牌从 '+a.stats.live+' 张变为 '+b.stats.live+' 张，进听后平均胡张从 '+a.stats.avgOuts.toFixed(2)+' 变为 '+b.stats.avgOuts.toFixed(2)+'。'+(q.answers[0]===q.answers[1]?'差异还不足以改变选择。':'同一手牌，选择随之反转。')+'</p>':'';
  return '<div class="lesson">'+sequenceStrip(q,false)+note+data.map(({st,pair},i)=>
   '<h3>局面 '+(i?'乙':'甲')+' · '+(p[i]===q.answers[i]?'正确':'再看看')+'</h3>'+sequenceRiver(st)+
   '<p>你打 '+label(q.routes[p[i]])+'，两摸内推荐打 '+label(q.routes[q.answers[i]])+'。</p>'+routeCards(st,pair,false)+sequenceExplore(i)).join('')+'</div>';
 }
 const steps=sequenceSteps(q,p),rated=steps.filter(s=>sequenceForced(s.st)==null);
 return '<div class="lesson"><p>独立比较每巡当时的选择，可选 '+rated.length+' 巡，选优 '+rated.filter(s=>s.best.includes(s.t)).length+' 次。</p>'+
  steps.map(({st,t,best},i)=>'<h3>第 '+(i+1)+' 巡'+(i?' · 摸 '+label(q.next[i-1]):'')+' · '+(best.includes(t)?'正确':'再看看')+'</h3>'+sequenceStrip(st,false)+sequenceRiver(st)+sequenceExplanation(st,t,i)).join('')+'</div>';
}

'use strict';
// 三个专项都将题面与作答过程分开。题面包括预设补牌，重练时不改变摸牌顺序。
let sequenceFocus=0,sequenceRun;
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
const sequenceRank=st=>analyze(st.hand,st.missing,st.river);
const sequenceTies=ranked=>ranked.filter(r=>r.sh===ranked[0].sh&&r.total===ranked[0].total).map(r=>r.tile);
function sequenceTask(mode,level=0,roll=random){
 if(mode===11){
  let [a,b]=routeContrast(roll);
  if(roll(2))[a,b]=[b,a];
  // 部分对照保持最优出牌不变，不能靠第二局反选过关。
  if(roll(3)===0){
   const river=a.river.slice();
   const ready=analyze(a.hand,a.missing,river).find(r=>a.routes.includes(r.tile)&&r.sh===0);
   const fixed=waits(without(a.hand,ready.tile),a.hand,a.missing).map(w=>w.t);
   for(let i=0;i<6;i++){
    const spare=unseenPool(a.hand.concat(river)).filter(t=>!fixed.includes(t));
    const sample=river.slice(),j=roll(sample.length);
    if(fixed.includes(sample[j]))continue;
    sample[j]=spare[roll(spare.length)];
    if(sample[j]!==river[j]&&routeChoice({...a,river:sample})===a.answer)river[j]=sample[j];
   }
   if(sortHand(river.slice()).join()!==sortHand(a.river.slice()).join())b={...a,river};
  }
  return {mode,level,hand:a.hand,river:a.river,other:b.river,missing:a.missing,routes:a.routes,answers:[a.answer,b.answer]};
 }
 const {cards,missing}=routeTransform(roll);
 const focus=mode===10?sequenceFocus:0;
 const sh=focus||(mode===12?2+roll(2):1+roll(4));
 const samples=sequenceHands[sh],kept=cards(samples[roll(samples.length)]);
 const hand=sortHand(kept.concat(sh===4?deal(Array.from({length:36},(_,i)=>9*missing+i%9),3,roll):[]));
 const pool=unseenPool(hand);
 const river=deal(pool,4+roll(7),roll);
 const x={mode,level,hand,river,missing,next:[]};
 if(mode===10){
  x.focus=focus;
  x.sh=sh;
  x.blocks=sequenceMelds(x).length;
  if(sh===4){
   // 清完三张缺门后仍是 13 张，再摸一张需要出牌，此时共补进三张。
   x.next=deal(pool.filter(t=>Math.floor(t/9)!==missing),3,roll);
  }
  x.best=sequenceTies(sequenceRank(sequenceSpot(x)));
  return x;
 }
 // 以两向听或三向听开局，预先挑出沿推荐路线能降向听的两摸。
 // 不偷换学员选牌，以其实际舍牌重新评价每一巡。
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
 if(x.mode===10)return [[2,picks[0]===(x.focus?sequencePairs(x):x.sh)],[2,picks[1]===x.blocks],[3,x.best.includes(picks[2])]];
 if(x.mode===11)return x.answers.map((right,i)=>[4,picks[i]===right]);
 if(x.assessed===v&&x.skillHits)return x.skillHits.map(ok=>[3,ok]);
 const hit=sequenceCache.get(x);
 if(hit?.v===v)return hit.skills;
 const skills=sequenceSteps(x,picks).map(step=>[3,step.best.includes(step.t)]);
 sequenceCache.set(x,{v,skills});
 return skills;
}
function sequenceCorrect(x,v){
 return validSequence(x,v)&&sequenceSkills(x,v).every(([,ok])=>ok);
}
function validSequence(x,v){
 if(typeof v!=='string'||!/^\d{1,2}(,\d{1,2}){1,2}$/.test(v)||!indexIn(x.missing,3)||!tileList(x.hand)||x.hand.length!==14||!tileList(x.river))return false;
 const p=v.split(',').map(Number),physical=extra=>Math.max(...tally(x.hand.concat(extra)))<=4;
 if(!physical(x.river))return false;
 const missingCount=x.hand.length-sequencePlayable(x).length;
 if(x.mode===11)return !missingCount&&tileList(x.other)&&x.other.length===x.river.length&&physical(x.other)&&tileList(x.routes)&&new Set(x.routes).size===2&&x.routes.length===2&&x.routes.every(t=>x.hand.includes(t))&&[x.answers,p].every(a=>Array.isArray(a)&&a.length===2&&a.every(n=>indexIn(n,2)));
 if(!tileList(x.next)||x.next.some(t=>Math.floor(t/9)===x.missing)||!physical(x.river.concat(x.next))||p.length!==3)return false;
 if(x.mode===10){
  if(!indexIn(x.focus,5)||!indexIn(x.sh-1,4)||!indexIn(x.blocks,5)||x.focus&&x.focus!==x.sh||missingCount!==(x.sh===4?3:0)||x.next.length!==missingCount)return false;
  const spot=sequenceSpot(x);
  return indexIn(p[0],x.focus?8:5)&&indexIn(p[1],5)&&spot.hand.includes(p[2])&&tileList(x.best)&&x.best.length>0&&x.best.every(t=>spot.hand.includes(t));
 }
 if(x.skillHits!=null||x.assessed!=null){
  if(x.assessed!==v||!Array.isArray(x.skillHits)||x.skillHits.length!==3||!x.skillHits.every(b=>typeof b==='boolean'))return false;
 }
 return x.mode===12&&!missingCount&&x.next.length===2&&p.every((t,i)=>sequenceSpot(x,p.slice(0,i)).hand.includes(t));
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
 if(a==='seqlevel'&&q.mode===10&&!retry&&indexIn(i,5)){
  sequenceFocus=i;
  return start(10,0,null,{...sequenceTask(10),stage:q.stage});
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
  return button('seqpick'+t,face(t),'tile'+cls+(chosen?' selected':''),'aria-label="打 '+label(t)+'" aria-pressed="'+chosen+'"');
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
  if(!retry)pre='<div class="seq-focus">'+['混合','一向听','两向听','三向听','四向听'].map((s,k)=>button('seqlevel'+k,s,'mini-btn'+(q.focus===k?' on':''))).join('')+'</div>';
  if(i===0){
   title=q.focus?'这手保留牌里有几对？':'最快打出一张后是几向听？';
   desc=q.focus?'排除缺门，按七对数对子，四张同牌算两对。':'普通形与七对取更快的一条。缺门牌不能用于组牌。';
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
  desc='连续打三巡，按你的弃牌继续。每巡先比向听，再比有效进张。';
  content=sequenceRiver(st,'牌河 · 含之前的弃牌')+sequenceStrip(st,true,q.next[i-1])+
   (i?'<p class="seq-prev">'+picks.map((t,j)=>'打 '+label(t)+' → 摸 '+label(q.next[j])).join('　')+'</p>':'');
 }
 return '<div class="seq">'+pre+'<small class="seq-step">第 '+(i+1)+' / '+total+' 步</small><h2>'+title+'</h2><div class="sub">'+desc+'</div>'+content+
  '<div class="actions">'+button('seqgo',i===total-1?'提交并复盘':q.mode===11?'看下一局':q.mode===12?'打出并摸牌':'下一步','primary',selected==null?'disabled':'')+'</div></div>';
}
const sequenceExplore=i=>button('seqexplore'+i,'从这里自由推演','mini-btn');
function sequenceExplanation(st,t,i){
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
 const steps=sequenceSteps(q,p);
 return '<div class="lesson"><p>独立比较每巡当时的选择，三巡选优 '+steps.filter(s=>s.best.includes(s.t)).length+' 次。</p>'+
  steps.map(({st,t,best},i)=>'<h3>第 '+(i+1)+' 巡'+(i?' · 摸 '+label(q.next[i-1]):'')+' · '+(best.includes(t)?'正确':'再看看')+'</h3>'+sequenceStrip(st,false)+sequenceRiver(st)+sequenceExplanation(st,t,i)).join('')+'</div>';
}

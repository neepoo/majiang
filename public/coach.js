'use strict';
// 按观察得到的选择归因，单独保留需要复盘的策略分歧，不能凭最终输赢倒推决策。
const coachTopics=[
 ['拆牌结构',29,'先找不重叠的顺刻，再比较七对。'],
 ['牌效取舍',30,'把自己的弃牌和同向听最多进张的出牌放在一起比较。'],
 ['记牌',36,'先记三家定缺和最后一张弃牌，再延长观察。'],
 ['未见张计算',36,'扣掉手牌、弃牌和碰杠，移走的牌不能扣两次。'],
 ['听口识别',25,'试拆暗刻和对子，区分死听与根本不能和的虚听。'],
 ['做牌方向',33,'比较做大还需几步，每步还剩几次机会。'],
 ['攻防判断',39,'先列对主攻者安全的牌，再找其中能进听的牌。'],
 ['碰杠决策',38,'先想碰后打什么，再比较过牌的听口与收益。'],
 ['残局查叫',40,'先看还能不能摸牌，再比较保叫与改听。']
];
function coachCause(l){
 const x=l.q;
 if(l.assisted||l.timedOut)return -1;
 if(x.mode===10){
  const [sh,groups]=l.choice.split(',').map(Number);
  if(!x.focus&&sh!==x.sh||groups!==x.blocks)return 0;
 }
 if(x.mode===26||x.kind==='endgame'||x.kind==='settle')return 8;
 if(x.mode===3)return 5;
 if(x.mode===0){
  const rank=analyze(x.hand,x.missing,x.river);
  return rank.find(r=>r.tile===l.choice)?.sh>rank[0].sh?0:1;
 }
 const issue=skillResults(l).find(([,ok])=>!ok);
 return issue?[2,3,0,1,4,7,6,5][issue[0]]:-1;
}
const coachFrameCache=new WeakMap();
function coachFrames(game){
 if(coachFrameCache.has(game))return coachFrameCache.get(game);
 const rows=[];
 for(const index of game.keys){
  const f=game.frames[index];
  const graded=repCoach(f,f.choice);
  const kind=f.kind==='missing'||f.kind==='exchange'?5:f.kind==='claim'?graded.skill===4?4:7:
   graded.skill===4?4:f.choice>27?7:f.left<=8?8:1;
  let cause=kind,why=graded.ok===false?'值得重练':null;
  if(f.kind==='play'&&f.choice<27&&graded.skill!==4){
   const r=simDecision(f,f.choice);
   if(r.ok===false){
    cause=r.sh>r.bestSh?0:1;
    why=cause===0?'距离听牌多了 '+(r.sh-r.bestSh)+' 步':'同向听少 '+(r.bestTotal-r.myTotal)+' 张进张';
   }else if(!r.clearedMissing){
    if(r.risk){cause=6;why='同门多碰，复核危险张'}
    else if(r.trade){cause=f.left<=8?8:5;why='复核退听或做大代价'}
   }
  }
  if(!why&&graded.ok==null&&f.kind==='claim')why='比较碰杠与过牌';
  if(why)rows.push({cause,index,why,graded:graded.ok===false});
 }
 coachFrameCache.set(game,rows);
 return rows;
}
function coachPatterns(recent,games){
 const rated=recent.filter(l=>!l.assisted&&!l.timedOut);
 const areas=[
  ['向听盲判',[6,10,15,27],2,29,'先报向听，再对照普通形与七对。'],
  ['非进张后的出牌',[17],3,31,'连续摸到废牌时，先看上巡保留的搭子是否仍然有用。'],
  ['七对与普通形',[20],7,34,'留七对前先数散张还能配对几次。'],
  ['清一色进退',[21],7,35,'把余巡和剩余异门牌一起考虑。'],
  ['碰杠后的出牌',[24],3,38,'回应前就把下一张弃牌想好。'],
  ['残局查叫',[26],6,40,'先确认是否还能摸牌，再算保叫价值。']
 ];
 const samples=areas.map(([name,modes,skill,stage,tip])=>{
  const tests=rated.filter(l=>modes.includes(l.q.mode)).flatMap(l=>skillResults(l).filter(([id])=>id===skill));
  const n=tests.length,miss=tests.filter(([,ok])=>!ok).length;
  return {name,stage,tip,n,miss};
 }).filter(x=>x.n>=3).sort((a,b)=>b.miss/b.n-a.miss/a.n||b.n-a.n);
 const label=samples.filter(s=>s.miss>0).slice(0,2).map(s=>'<div class="coach-entry"><span><b>'+s.name+'</b>'+s.n+' 次判断中有 '+s.miss+' 次偏离题设目标。'+s.tip+'</span>'+button('stage'+s.stage,'练第 '+(s.stage+1)+' 关')+'</div>').join('');
 const byTime=games.filter(g=>g.tenpaiTurn!=null);
 const avg=byTime.length?'有 '+byTime.length+' 局进听，平均第 '+(byTime.reduce((v,g)=>v+g.tenpaiTurn,0)/byTime.length).toFixed(1)+' 巡首次听牌。':'';
 return '<h3>最近的选择</h3><p>'+avg+(label?'每项至少观察 3 次独立判断，按失误比例优先提示。':'在向听、连续废牌、做牌和攻防专项中，每项至少观察 3 次独立判断后再提示反复出现的失误。')+'</p>'+label;
}
function coachView(){
 const games=simLogs.filter(g=>g.version===23).slice(0,30);
 const profile=skillProfile(logs,growth.checks);
 const n=games.length,rate=(a,b)=>b?Math.round(100*a/b)+'%':'—';
 const decisions=games.reduce((a,g)=>a+g.decisions,0),hits=games.reduce((a,g)=>a+g.hits,0);
 const recall=games.flatMap(g=>g.recall||[]);
 const recent=logs.filter(l=>!l.retry&&!l.q.fromSim&&!guidedQuestion(l.q)).slice(0,80);
 const groups=coachTopics.map(([name,stage,tip],id)=>({name,stage,tip,id,miss:[],review:[]}));
 for(const l of recent)if(!l.ok){
  const c=coachCause(l);if(groups[c])groups[c].miss.push(logs.indexOf(l));
 }
 replays.forEach((g,i)=>coachFrames(g).forEach(r=>groups[r.cause].review.push({...r,game:i})));
 for(const g of groups){
  g.live=recall.filter(v=>v.ok===false&&(v.kind==='count'?3:v.kind==='risk'?6:2)===g.id).length;
  g.total=g.miss.length+g.live+g.review.filter(a=>a.graded).length;
 }
 groups.sort((a,b)=>b.total-a.total||b.review.length-a.review.length);
 const focus=groups[0];
 const stats=[['胡牌率',rate(games.filter(g=>g.won).length,n)],['点炮率',rate(games.filter(g=>g.dealtIn).length,n)],
  ['速度最优',rate(hits,decisions)],['每局平均',n?(games.reduce((v,g)=>v+g.score,0)/n).toFixed(2)+' 倍':'—']];
 const blind=profile.reduce((sum,r)=>sum+r.blind,0);
 const pending=replays.findIndex(repCanTest);
 const wrong=recent.filter(l=>l.assisted||l.timedOut).length;
 return '<section class="panel coach"><div class="planhead"><div><small>个人教练 · 近 '+n+' 局 / '+recent.length+' 道新题</small><h2>'+(focus.total?'先补强「'+focus.name+'」':'今天先练一次实战判断')+'</h2></div>'+button('page0','回训练场','outline-dark')+'</div>'+
  '<div class="coach-start"><div>'+(focus.total?focus.tip:'从一局无提示沙盘开始。打完后，回来查看具体哪一巡值得重练。')+'</div>'+
  (focus.total?button('stage'+focus.stage,'去练第 '+(focus.stage+1)+' 关','chosen'):button('simstart','开始沙盘','chosen'))+'</div>'+
  '<div class="coach-metrics">'+stats.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'+
  '<p>最多统计近 30 局。速度最优只比较可判定的 '+decisions+' 手，强制清缺和策略取舍单列。'+(n&&n<10?'目前局数较少，先积累样本。':'')+'</p>'+
  '<div class="quickbar">'+(pending<0?'':button('repquick'+pending,'先盲练最近一局','chosen'))+button('rephome','对局复盘','chosen')+button('page9','今日计划','chosen')+button('modeldemo','示例牌 · 同局模拟','chosen')+'</div>'+
  coachPatterns(recent,games)+
  '<h3>牌桌观察</h3><p>'+['实战','考试','教学'].map((name,i)=>{
   const a=games.filter(g=>g.mode===[1,2,0][i]).flatMap(g=>g.recall||[]);
   return name+' '+a.filter(x=>x.ok).length+' / '+a.filter(x=>x.ok!=null).length+'，跳过 '+a.filter(x=>x.ok===null).length;
  }).join('　')+'</p><div class="coach-meter">'+Object.entries(liveKinds).map(([k,name])=>{
   const a=recall.filter(x=>x.kind===k&&x.ok!=null),v=a.filter(x=>x.ok).length;
   return '<span>'+name+' <b>'+v+' / '+a.length+'</b></span>';
  }).join('')+'</div><h3>九类错因与复盘</h3><p>取最近 '+recent.length+' 道新题和 '+replays.length+' 局可回放的原始关键选择。'+wrong+' 道超时或看过提示，单独安排复习。各项最近 15 次盲练共 '+blind+' 次可判分。策略讨论不算错。</p>'+
  '<div class="coach-cards">'+groups.map(g=>{
   const practice=g.miss.length?logs[g.miss[0]]:null;
   return '<article><div class="planhead"><b>'+g.name+'</b><small>'+(g.total?g.total+' 项待巩固':'暂无明确失误')+'</small></div><p>'+g.tip+'</p><small>新题失误 '+g.miss.length+' · 桌面抽问失误 '+g.live+' · 原局待重看 '+g.review.length+'</small>'+
   (practice?'<p>'+button('redo'+g.miss[0],'重做最近错题','classlink')+'</p>':'')+
   g.review.slice(0,2).map(r=>'<p>'+button('coachhand'+(r.game*1000+r.index),'第 '+(r.game+1)+' 局 · '+repStage(replays[r.game].frames[r.index])+' · '+r.why,'classlink')+(r.graded?'':' <small>讨论</small>')+'</p>').join('')+
   button('stage'+g.stage,'专项练习','outline-dark')+'</article>';
  }).join('')+'</div></section>';
}
function coachReplayActions(f){
 if(f.kind!=='play'||repPlayOptions(f).filter(t=>t<27).length<2||repPlayOptions(f).includes(27))return '';
 return button('modelframe','用当时的牌做同局模拟','outline');
}
function modelInput(st,frame=null){
 const own=st.melds||[];
 const seats=[{id:0,missing:st.missing,extra:own.flatMap(m=>m.tiles),won:false}];
 for(let i=1;i<=3;i++){
  const p=frame?.players[i];
  seats.push({id:i,missing:p?.missing??null,size:13-3*(p?.melds.length||0),extra:p?.melds.flat()||[],
   won:p?.win!=null,cleared:!!p&&(p.melds.length>0||p.river.some(t=>mcSuit(t)!==p.missing))});
 }
 return {hand:st.hand.slice(),river:st.river.slice(),seats,left:frame?.left??null};
}
let comparisonRun=null,simulationWorker=null,simulationTimer=null;
function stopModel(){
 if(simulationWorker)simulationWorker.terminate();
 simulationWorker=null;
 clearTimeout(simulationTimer);
 simulationTimer=null;
}
function openModel(st,frame,picks){
 stopModel();
 const legal=[...new Set(st.hand)],forced=legal.filter(t=>mcSuit(t)===st.missing);
 const allowed=forced.length?forced:legal;
 const ranked=forced.length?allowed:rankState(st).map(r=>r.tile);
 const tiles=[...new Set(picks.concat(ranked))].filter(t=>allowed.includes(t)).slice(0,3);
 comparisonRun={input:modelInput(st,frame),st,allowed,tiles,source:page,samples:400,seed:random(2147483647),running:false,data:null};
 page=11;render();window.scrollTo(0,0);
}
function modelRun(){
 const s=comparisonRun;
 if(!s||s.tiles.length<2||s.running)return;
 stopModel();
 const payload={...s.input,tiles:s.tiles.slice(),seed:s.seed,samples:s.samples};
 s.running=true;s.data=null;s.error='';render();
 const progress=data=>{
  if(comparisonRun!==s||page!==11)return stopModel();
  if(data.error||data.n>=s.samples){stopModel();s.running=false}
  if(data.error)s.error='当前牌面无法核对牌数，请检查手牌与已见牌。';
  else s.data=data;
  const pane=$('#modelOutput');if(pane)pane.innerHTML=modelOutput(s);
  if(!s.running)render();
 };
 const local=()=>{
  let run;
  try{run=mcStart(payload)}catch{return progress({error:true})}
  function step(){
   try{
    progress(mcBatch(run,Math.min(6,s.samples-run.n)));
    if(page===11&&s.running)simulationTimer=setTimeout(step,0);
   }catch{progress({error:true})}
  }
  simulationTimer=setTimeout(step,0);
 };
 if(location.protocol==='file:'||typeof Worker==='undefined')return local();
 try{
  const worker=simulationWorker=new Worker('forecast-worker.js');
  worker.onmessage=e=>progress(e.data);
  worker.onerror=e=>{e.preventDefault();if(worker!==simulationWorker)return;stopModel();local()};
  worker.postMessage(payload);
 }catch{stopModel();local()}
}
function modelOutput(s){
 if(s.error)return '<p class="az-err">'+s.error+'</p>';
 if(!s.data&&!s.running)return '<p>选择 2 至 3 张不同的弃牌，比较后续打法。相同样本可复算。</p>';
 const {n=0,rows=[],left}=s.data||{};
 let html='<div class="coach-progress">'+(s.running?'正在模拟':n===s.samples?'模拟完成':'已暂停')+' · '+n+' / '+s.samples+' 组'+(left!=null?' · 余墙 '+left+' 张':'')+'</div><progress max="'+s.samples+'" value="'+n+'"></progress>';
 if(!n)return html;
 const pct=x=>(100*x/n).toFixed(1)+'%';
 const lines=[['胡牌率',r=>pct(r.won)],['曾经听牌',r=>pct(r.ready)],['平均听牌',r=>r.ready?(r.turn/r.ready).toFixed(1)+' 巡':'—'],['点炮率',r=>pct(r.loss)],['大牌胡率',r=>pct(r.big)],['流局受罚',r=>pct(r.penalty)],['平均净倍',r=>(r.net/n).toFixed(2)],['误差约 ±',r=>mcMargin(r.net,r.sq,n).toFixed(2)]];
 html+='<table class="coach-table"><thead><tr><th>每种打法</th>'+rows.map(r=>'<th>打 '+label(r.t)+'</th>').join('')+'</tr></thead><tbody>'+lines.map(([k,fn])=>'<tr><td>'+k+'</td>'+rows.map(r=>'<td>'+fn(r)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const best=key=>rows.reduce((b,r)=>key(r)>key(b)?r:b);
 const title=(fn)=>{const v=fn(best(fn));return rows.filter(r=>fn(r)===v).map(r=>label(r.t)).join(' / ')};
 html+='<div class="coach-meter"><span>胡牌率较高 <b>'+title(r=>r.won)+'</b></span><span>点炮率较低 <b>'+title(r=>-r.loss)+'</b></span><span>平均净倍较高 <b>'+title(r=>r.net)+'</b></span></div>';
 html+=rows.slice(1).map(r=>{
  const d=r.net-rows[0].net,m=mcMargin(d,r.diffSq,n);
  return '<p>打 '+label(r.t)+' 比打 '+label(rows[0].t)+' 平均相差 '+(d/n).toFixed(2)+' 倍，配对误差约 ±'+m.toFixed(2)+' 倍。'+(Math.abs(d/n)<=m?'样本差异不够明确。':'')+'</p>';
 }).join('');
 return html+'<small>误差按约 95% 的抽样区间估计，只反映抽样波动。大牌按基础番数至少 2 番统计，流局受罚包括查叫与花猪。听牌巡数仅对曾经结构听牌的样本求平均，当巡听牌记 0。</small>';
}
function modelView(){
 const s=comparisonRun;
 const chips=s.allowed.map(t=>button('modelpick'+t,face(t),'tile '+(s.tiles.includes(t)?'lit':''),'aria-pressed="'+s.tiles.includes(t)+'" aria-label="'+label(t)+'" '+(s.running||!s.tiles.includes(t)&&s.tiles.length===3?'disabled':''))).join('');
 const lock=s.running?'disabled':'';
 return '<section class="panel coach"><div class="planhead"><h2>同局模拟</h2>'+button('modelback','返回','outline-dark')+'</div><p>同一批未见牌，改变第一手弃牌。只使用当时你能看见的信息。</p>'+
 '<div class="desk model-hand"><small>定缺 '+suits[s.st.missing]+' · 手牌'+(s.input.seats[0].extra.length?'与副露':'')+'</small><div class="river">'+handTiles(s.st.hand)+handTiles(s.input.seats[0].extra)+'</div><small>已选 '+s.tiles.map(label).join('、')+' · 点击取消后可换牌</small><div class="river">'+chips+'</div></div>'+
 '<div class="quickbar">'+[200,400,1000,2000].map(n=>button('modelsize'+n,n+' 组',s.samples===n?'chosen':'',lock)).join('')+'</div><div class="quickbar">'+
 (s.running?button('modelstop','停止模拟','chosen'):button('modelgo','开始模拟','chosen',s.tiles.length<2?'disabled':'')+button('modelnew','换一批牌墙','outline-dark',s.tiles.length<2?'disabled':''))+'</div>'+
 '<div id="modelOutput" aria-live="polite">'+modelOutput(s)+'</div>'+
 '<details class="model-rules" open><summary>如何理解模拟结果</summary><p>'+(s.input.left==null?'手动录入按三家仍在场、没有额外副露建模。按各自模拟手牌的张数和搭子质量估计定缺。':'按该巡的公开副露、定缺、已胡者与实际余墙建模。')+'未见牌随机分配为各家暗手与余墙，尽量满足已清缺的信息。后续按牌形和活张摸打，可改听、接炮、自摸、一炮多响，胡牌退出，流局查叫与花猪。忽略后续新碰杠、换牌线索与个体风格。</p><p>只估算从此刻起的净收益。模拟对手遵循固定出牌策略，结果依赖假设，尤其是对手暗手和出牌策略，不能当作真实胜率。'+(location.protocol==='file:'?'离线版采用分批运算。':'运算在本机完成。')+'</p></details></section>';
}
function coachAction(a,i){
 if(a==='coachhand'){
  replayAction('repopen',Math.floor(i/1000));
  return replayAction('repview',i%1000);
 }
 if(a==='modeldemo')return openModel(routeExample(),null,[23,8,7]);
 if(a==='modelaz')return openModel(az,azContext,comparePicks);
 if(a==='modelframe'){
  const f=replays[repSession.game].frames[repSession.index];
  return openModel(simSnapshot(f),f,[repSession.pick,f.choice]);
 }
 const s=comparisonRun;
 if(!s||page!==11)return;
 if(a==='modelback'){stopModel();page=s.source;comparisonRun=null;render();window.scrollTo(0,0);return}
 if(a==='modelgo'||a==='modelnew'){
  if(a==='modelnew')s.seed=random(2147483647);
  return modelRun();
 }
 if(a==='modelstop'){stopModel();s.running=false}
 if(s.running)return;
 if(a==='modelsize'){s.samples=i;s.data=null}
 if(a==='modelpick'){
  if(s.tiles.includes(i))s.tiles=s.tiles.filter(t=>t!==i);
  else if(s.tiles.length<3&&s.allowed.includes(i))s.tiles.push(i);
  s.data=null;
 }
 render();
}

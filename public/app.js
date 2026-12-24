const $=s=>document.querySelector(s);
const levels=['初级','中级','高级'];
const tips=['先找成组的顺子和刻子，再看哪些孤张很难与其他牌组成搭子。双击手牌或按 Enter 可直接打出。','先按万、条、筒分组，优先记住出现两次以上的牌。','每种牌有 4 张。先减去自己手里的，再减去牌河里已出现的。'];
const pageNames=['训练场','错题本','训练记录','每日一题','学习路线','牌理课堂','4人血战沙盘','复盘分析台','对局复盘','今日计划','个人教练','同局模拟'];
let logs=[],saved=true;
try{logs=JSON.parse(localStorage.getItem('quetang-v1')||'[]')}catch{saved=false}
let pace=0; // 0=不限时, 8=8秒, 12=12秒
try{pace=Number(localStorage.getItem('quetang-pace')||0)}catch{}
let page=0,q,choice,index,rows,result,phase,timer,left,retry,retryFrom,hint;
if(![0,8,12].includes(pace))pace=0;
let paceTimer,paceLeft=0,paceTimedOut=false,paceDeadline=0,startedAt=0;
const canTime=()=>q.mode!==1&&q.mode<10;
const elapsedPace=()=>paceTimedOut||(paceDeadline>0&&Date.now()>=paceDeadline);
let mistakeFilter=-1; // -1=全部
const date=t=>dayText(Math.floor((t+28800000)/86400000));
const today=()=>logs.filter(l=>!l.retry&&!l.q.fromSim&&date(l.time)===date(Date.now()));
const mistakes=()=>reviewEntries(logs,growth.carry);
const button=(action,html,cls='',attr='')=>'<button data-action="'+action+'" class="'+cls+'" '+attr+'>'+html+'</button>';
const tiles=(arr,highlight=[])=>arr.map(t=>tile(t,highlight.includes(t)?'lit':'')).join('');
let assisted=false;

function clearTimers(){clearInterval(timer);clearInterval(paceTimer);paceDeadline=0;paceTimedOut=false;}
function startPaceTimer(){
 clearInterval(paceTimer);paceDeadline=0;
 if(!pace||result||!(page===0||page===3)||!canTime())return;
 paceLeft=pace;
 const end=paceDeadline=Date.now()+pace*1000;
 paceTimer=setInterval(()=>{
  const rem=Math.max(0,(end-Date.now())/1000);
  paceLeft=Math.ceil(rem);
  const el=$('#paceSec'),bar=$('#paceBar');
  if(el)el.textContent=rem>0?paceLeft+'秒':'已超时';
  if(bar){
   bar.value=Math.round(rem/pace*100);
   bar.classList.toggle('urgent',rem<=3);
  }
  if(rem<=0){
   clearInterval(paceTimer);
   paceTimedOut=true;
   if(el)el.classList.add('urgent-txt');
  }
 },120);
}
function start(mode=0,level=0,old=null,task=null,from=null){
 clearTimers();
 assisted=false;
 retry=old;
 retryFrom=old?(from??page):null;
 q=task||old?.q||(mode>=15?build24(mode,level):mode>=13?tableTask(mode,level):mode>=10?sequenceTask(mode,level):mode===9?retreatTask():mode===8?defenseTask():mode>=3?special(mode,level):question(mode,level,mode===0&&!level&&!logs.length&&!q));
 rows=mode===0?analyze(q.hand,q.missing,q.river):null;
 choice=index=null; result=null; phase='ready'; page=q.day?3:0; hint=false;paceLeft=pace;
 if(q.mode>=15)(isReading24(q.mode)?read24Begin:advBegin)();
 else if(q.mode>=13)tableBegin();
 else if(q.mode>=10)sequenceBegin();
 render();
 startedAt=Date.now();
 startPaceTimer();
}
function render(){
 const navOrder=[0,3,5,4,1,2];
 const navIcons=['home','book','chart','target','check','lesson'];
 $('nav').innerHTML=navOrder.map(i=>button('page'+i,icon(navIcons[i])+pageNames[i],(page===i||(i===0&&(page>=6)))?'on':'')).join('');
 const done=today().length;
 const levelLabels=q.mode===4?['初级·五连','中级·七张','高级·清一色']:levels;
 const subBar=()=>{
  if(q.mode>=13&&q.mode<15&&!retry&&!q.day)return levels.map((v,i)=>button('level'+i,v,q.level===i?'chosen':'')).join('');
  if(q.day||q.stage!=null||q.mode>=9)return '<b>'+allModes[q.mode]+'</b>';
  if(q.mode===3)return ['混合','换三张','定缺'].map((v,i)=>button('kind'+i,v,(q.filter||0)===i?'chosen':'')).join('');
  if(q.mode===5)return ['混合','碰牌','暗杠'].map((v,i)=>button('kind'+i,v,(q.filter||0)===i?'chosen':'')).join('');
  if(q.mode===8)return ['混合','读河与壁','残局查叫','攻防推拉'].map((v,i)=>button('kind'+i,v,(q.filter||0)===i?'chosen':'')).join('');
  return levelLabels.map((v,i)=>button('level'+i,v,q.level===i?'chosen':'')).join('');
 };
 const paceLabel=pace?'限时：'+pace+'秒':'限时：关';
 const showPace=pace&&!result&&(page===0||page===3)&&canTime();
 const paceHtml=showPace?'<div class="pace-wrap"><progress id="paceBar" class="pace-progress'+(paceLeft<=3?' urgent':'')+'" max="100" value="'+Math.round(paceLeft/pace*100)+'"></progress><span id="paceSec" class="'+(paceTimedOut?'urgent-txt':'')+'">'+(paceTimedOut?'已超时':paceLeft+'秒')+'</span></div>':'';

 $('#content').innerHTML=(saved?'':'<p>部分本地记录无法读取或保存。请检查存储权限，并及时导出备份。</p>')
  +(page===11?modelView():page===10?coachView():page===9?planView():page===8?replayView():page===7?analyzerView():page===6?simView():page===5?reader():page===4?course():page===1||page===2?historyView():`
 ${q.day?dailyHeader():q.stage!=null?stageIntro():`
 ${trainingDashboard()}
 <div class="modes">${modes.map((m,i)=>button('mode'+i,'<span class="art">'+tiles([[2,4],[10,12],[19,22]][i])+'</span><span>'+m+'<small>'+['选出最佳出牌','限时记忆牌河','计算未见张数'][i]+'</small></span>'+(q.mode===i?icon('check'):''),q.mode===i?'active':'')).join('')}</div>
 <div class="specials">
  ${button('simstart',icon('play')+'4人血战沙盘','sim-cta')}
  ${button('page7',icon('chart')+'复盘分析台','az-cta')}
  ${button('mode3','换三张与定缺',q.mode===3?'chosen':'')}
  ${button('mode4','多面听识别',q.mode===4&&q.level<2?'chosen':'')}
  ${button('flush','清一色听口',q.mode===4&&q.level===2?'chosen':'')}
  ${button('mode5','碰杠决策',q.mode===5?'chosen':'')}
  ${button('mode8',icon('shield')+'防守与查叫',q.mode===8?'chosen':'')}
 </div>
 ${advancedButtons()}
 <div class="coach-entry"><span><b>实战决策</b>从整手牌里找出攻守兼备的打法</span>
 ${button('stage29','向听盲测')}${button('stage33','好牌做大')}${button('stage39','攻守兼备')}${button('page4','全部 42 关 '+icon('arrow'))}</div>`}
 <div class="toolbar"><div class="levels">${subBar()}</div>
 <div class="goal">${icon('target')}今日新题 <strong>${done}</strong> / 10 题 <progress max="10" value="${Math.min(done,10)}"></progress></div></div>
 <section class="desk"><div class="meta"><span>${retry?'重练':q.day?'每日一题':q.stage!=null?'课程训练':'第 '+String(1+today().filter(l=>l.q.mode===q.mode&&!l.retry).length-(result&&!retry?1:0)).padStart(2,'0')+' 题'} ${q.missing==null?'':'<em>定缺 · '+suits[q.missing]+'</em>'}${q.flush?' <em>清一色 · 2番起</em>':''}</span>
 <span class="meta-btns">${canTime()?button('pace',paceLabel,'mini-btn'+(pace?' on':'')):''}${button('idx',showIdx?'角标：开':'角标：关','mini-btn'+(showIdx?' on':''))}${q.day?button('page0','随机训练 '+icon('arrow'),'mini-btn'):button('skip',icon('swap')+'换一题','mini-btn')}</span></div>
 ${paceHtml}
 <div class="exercise">${exercise()}</div></section>
 <div class="advice">${icon('bulb')}<b>训练小贴士</b><span>${growthTips[q.mode-10]||tips[q.mode]||['换三张优先清弱门、不送连续两面张；换后按新 13 张重新定缺。','清一色先划顺刻再逐位试将，留意七对/龙七对听口。','碰牌兼顾提速与结构弹性；龙七对千万别手滑暗杠。','先试不同的拆法，选向听数最低的一种。','比较净收益时，把真实番数倍数、点炮风险与查叫都算进去。','血战铁律：对手不胡定缺门；川麻无吃，“壁（断张）”威力极强；残局先清花猪再保叫。','先数保听能直接胡的牌，再看退听后哪些摸牌能换来宽听。'][q.mode-3]}</span></div>`);
}
function exercise(){
 if(q.mode>=15)return isReading24(q.mode)?read24View():advView();
 if(q.mode>=13)return tableView();
 if(q.mode>=10)return sequenceView();
 if(q.mode===9)return retreatView();
 if(q.mode===8)return defenseView();
 if(q.mode>=6)return strategyView();
 if(q.mode>=3)return specialView();
 const m=q.mode, answering=phase==='answer', watching=phase==='watch';
 const title=m===0?'打哪张牌，牌效最高？':m===1?(answering||result?label(q.target)+' 出现了几次？':'记住牌河中的牌'):q.targets.map(label).join(' 和 ')+' 还有几张未见？';
 const seconds=[10,8,6][q.level];
 const subtitle=m===0?'先比向听，再比未见进张。双击或按 Enter 打出':m===1?(watching?'剩余 <b id="seconds">'+left+'</b> 秒':answering||result?'回忆刚才的牌河，选择出现次数':seconds+' 秒内记住 '+q.river.length+' 张牌，盖住后回答问题'):'结合手牌和牌河，计算'+(q.level?'两种牌的未见总数':'未见张数');
 let body='<h2>'+title+'</h2><div class="sub">'+subtitle+'</div>';
 const highlights=result?m===1?[q.target]:q.targets||[]:[];
 if(q.river.length)body+='<div class="river">'+(m===1?'':'<small>牌河</small>')+(m===1&&!watching&&!result?'<span class="tile back"></span>'.repeat(q.river.length):tiles(q.river,highlights))+'</div>';
 if(!m) body+='<div class="hand">'+q.hand.map((t,i)=>{
  const gap=i>0&&Math.floor(q.hand[i-1]/9)!==Math.floor(t/9)?' suit-gap':'';
  return button('pick'+i,face(t),'tile'+gap+(i===index?' selected':'')+(result&&best(rows.find(r=>r.tile===t))?' lit':''),'title="'+label(t)+'" aria-label="'+label(t)+'" aria-pressed="'+(index===i)+'"');
 }).join('')+'</div>';
 if(m===2)body+='<div class="river"><small>手牌</small>'+handTiles(q.hand,highlights)+'</div>';
 if(result)return body+feedback();
 if(m===1&&!answering)return body+button(watching?'hide':'watch',watching?'记好了，提前作答':'开始记忆 '+icon('arrow'),'primary');
 if(m)body+='<div class="choices">'+Array.from({length:m===2&&q.level?9:5},(_,i)=>button('pick'+i,i+'',choice===i?'picked':'')).join('')+'</div>';
 if(hint){
  let hintText='';
  if(!m){
   const cands=rows.slice(0,Math.min(3,rows.length)).map(r=>r.tile).sort((a,b)=>a-b);
   hintText='最优打法可达 <b>'+shText(rows[0])+'</b>。先圈出成型顺刻，重点对比 '+cands.map(label).join('、')+' 中哪张最孤立或进张重叠。';
  }else if(m===1){
   hintText='回想'+suits[Math.floor(q.target/9)]+'子所在的位置，留意相同的数字。';
  }else{
   hintText=q.targets.map(t=>label(t)+' 在手中有 '+tally(q.hand)[t]+' 张').join('，');
  }
  body+='<p class="hint">'+hintText+'</p>';
 }
 return body+'<div class="actions">'+button('hint',icon('bulb')+(hint?'收起提示':'看提示'),'outline')+button('submit','确认答案 '+icon('arrow'),'primary',choice===null?'disabled':'')+'</div>';
}
function best(r){return r.sh===rows[0].sh&&r.total===rows[0].total}
const shText=r=>r.sh?r.sh+' 向听':r.total===0?'死听':'已听牌';
function feedback(){
 let s='<div class="feedback"><h3>'+(result.ok?'答对了！':'再看一看')+'</h3>';
 if(!q.mode){
  const my=rows.find(r=>r.tile===choice),top=rows[0];
  s+='你打了 <b>'+label(choice)+'</b>（'+shText(my)+'，'+my.total+' 张进张）。推荐打 <b>'+rows.filter(best).map(r=>label(r.tile)).join('、')+'</b>。';
  if(!result.ok)s+=my.sh>top.sh?' 这样能少走 '+(my.sh-top.sh)+' 步到听牌。':' 向听数相同，多 '+(top.total-my.total)+' 张有效进张。';
  if(q.hand.join()===firstHand.join()&&!q.river.length)s+='<p>9筒旁边没有7筒或8筒。留下6筒，既能与4筒、5筒成顺子，也能和5筒等4筒或7筒。</p>';
  s+='<p>打 '+label(top.tile)+' 后，'+shText(top)+'，'+(top.sh?'有效进张':'可胡牌')+'共 <b>'+top.total+' 张</b>：</p>';
  s+='<div class="draw-bar">'+miniDraws(top.draws)+'</div>';
  s+='<details><summary>查看全部出牌对比</summary><table><tr><th>打出</th><th>进度</th><th>张数</th><th>有效牌 × 未见数</th></tr>'+rows.map(r=>'<tr><td>'+label(r.tile)+'</td><td>'+shText(r)+'</td><td>'+r.total+'</td><td>'+r.draws.map(([t,n])=>label(t)+'×'+n).join('　')+'</td></tr>').join('')+'</table></details>';
 }else if(q.mode<3){
  s+='你的答案是 '+choice+'，正确答案是 '+q.answer+'。';
  s+=q.mode===1?label(q.target)+' '+(q.answer?'出现在第 '+q.river.flatMap((t,i)=>t===q.target?[i+1]:[]).join('、')+' 位。':'没有出现。'):q.targets.map(t=>'<p>'+label(t)+'　4 − 手牌 '+tally(q.hand)[t]+' − 牌河 '+tally(q.river)[t]+' = '+(4-tally(q.hand.concat(q.river))[t])+' 张</p>').join('');
 }
 if(result.timedOut||result.assisted)s+='<p class="assisted">'+[result.timedOut?'已超时':'',result.assisted?'使用过提示':''].filter(Boolean).join(' · ')+'，本次不计独立答对。</p>';
 if(result.review)s+='<p class="reviewdue">'+reviewText(result)+'</p>';
 else if(retry&&reviewState(retry))s+='<p class="reviewdue">已完成四次到期复习，本题已掌握。</p>';
 s+=(q.mode>=15?(isReading24(q.mode)?read24Review():advReview()):q.mode>=13?tableReview():q.mode>=10?sequenceReview():q.mode===9?retreatReview():q.mode===8?defenseReview():q.mode>=6?strategyReview():teaching())+(!q.mode?comparison():'')+'</div>';
 const chainBtn=(q.mode===3&&q.exchange&&!q.chained)?button('chain','模拟收到 3 张牌 → 接着定缺 '+icon('arrow'),'primary'):'';
 if(retry){
  const backLabel=retryFrom===10?'返回个人教练':retryFrom===9?'返回今日计划':retryFrom===3?'返回每日一题':retryFrom===2?'返回训练记录':'返回错题本';
  return s+'<div class="actions">'+chainBtn+button('next',backLabel,chainBtn?'outline':'primary')+'</div>';
 }
 if(q.day)return s+'<div class="actions">'+chainBtn+button('again','重做本题','outline')+button('practice','同类练习',chainBtn?'outline':'primary')+'</div>';
 if(q.stage!=null){
  const st=stageStats(q.stage);
  if(guidedQuestion(q))return s+'<p>指定向听和带练不计通关。切回混合盲测或随机实战后再考核。</p>'+button('next','下一题','primary');
  return s+'<p>本关最近 '+st.n+' 题 · 独立答对 '+st.hits+' 题'+(st.pass?' · 已通过':'')+'</p><div class="actions">'+chainBtn+button(st.pass?'page4':'next',st.pass?'继续学习路线':'下一题',chainBtn?'outline':'primary')+'</div>';
 }
 return s+'<div class="actions">'+chainBtn+button('next','下一题 '+icon('arrow'),chainBtn?'outline':'primary')+'</div>';
}
function simStatsCard(){
 const fresh=simLogs.filter(l=>l.version===23),legacy=simLogs.filter(l=>l.version!==23);
 function stats(games,old){
  const n=games.length;if(!n)return '';
  const rate=f=>Math.round(100*games.filter(f).length/n)+'%';
  const sum=f=>games.reduce((v,g)=>v+f(g),0);
  const tp=games.filter(x=>x.tenpaiTurn!=null);
  const decisions=sum(x=>x.decisions||0),hits=sum(x=>x.hits||0),net=sum(x=>x.score);
  return '<div class="sim-stats dark-stats">'+[
   [(net>=0?'+':'')+net+'倍','累计净盈亏'],[rate(x=>x.won),'胡牌率'],[rate(x=>x.dealtIn),'放炮率'],
   [tp.length?(tp.reduce((v,l)=>v+l.tenpaiTurn,0)/tp.length).toFixed(1)+'巡':'—','平均首次听牌'],
   old?[Math.round(sum(x=>x.acc)/n)+'%','旧版平均牌效']:[decisions?Math.round(hits*100/decisions)+'%':'—','速度最优率 · '+hits+'/'+decisions+' 手']
  ].map(([v,k])=>'<div><b>'+v+'</b><small>'+k+'</small></div>').join('')+'</div>';
 }
 return '<div class="sim-summary-card"><b>4 人血战沙盘战绩 · 新版 '+fresh.length+' 局</b>'+
  (fresh.length?stats(fresh,false)+'<p>速度最优率只统计可评价的主动出牌，强制清缺和有策略取舍的出牌单列。</p>':'<p>完成一局后可在这里查看成绩与关键巡。</p>')+
  (legacy.length?'<details><summary>旧版战绩 · '+legacy.length+' 局</summary><p>V2.3 修正了洗牌和评分规则，旧局保留作历史参考。</p>'+stats(legacy,true)+'</details>':'')+
  '<div class="quickbar">'+button('simstart','开始沙盘','chosen')+button('rephome','对局复盘 · '+replays.length+' 局','chosen')+'</div></div>';
}
function weaknessCard(){
 const stats=allModes.map((m,i)=>{
  const recent=logs.filter(l=>!l.retry&&!l.q.fromSim&&!guidedQuestion(l.q)&&l.q.mode===i).slice(0,30);
  const ok=recent.filter(independent).length;
  return {i,name:m,n:recent.length,ok,pct:recent.length?Math.round(ok/recent.length*100):null};
 });
 const ranked=stats.filter(s=>s.n>=2).sort((a,b)=>a.pct-b.pct||b.n-a.n);
 const weakest=ranked[0];
 return '<div class="weak-card"><b>薄弱模块诊断（每项近 30 道新题的独立正确率）</b>'
  +(weakest&&weakest.pct<85?'<p class="weak-cta">目前最需要补强：<b>'+weakest.name+'（'+weakest.pct+'%）</b> '+button('drill'+weakest.i,'专练最弱项 →','chosen')+'</p>':'<p>各模块继续保持！做满 2 题即可生成薄弱排名。</p>')
  +'<div class="weak-list">'+stats.map(s=>'<div class="weak-row"><span>'+s.name+'</span><progress class="weak-progress" max="100" value="'+(s.pct??0)+'"></progress><b>'+(s.pct==null?'—':s.pct+'% ('+s.ok+'/'+s.n+')')+'</b></div>').join('')+'</div></div>';
}
function historyView(){
 const allMistakes=mistakes();
 const usedModes=[...new Set(allMistakes.map(l=>l.q.mode))].sort((a,b)=>a-b);
 const items=page===1?(mistakeFilter>=0?allMistakes.filter(l=>l.q.mode===mistakeFilter):allMistakes):logs;
 const filterBar=page===1&&usedModes.length?'<div class="filter-chips">'+button('mfilter99','全部 ('+allMistakes.length+')',mistakeFilter<0?'chosen':'')+usedModes.map(m=>button('mfilter'+m,allModes[m]+' ('+allMistakes.filter(l=>l.q.mode===m).length+')',mistakeFilter===m?'chosen':'')).join('')+'</div>':'';
 const backupBar=page===2?'<div class="backup-bar"><span>练习与沙盘记录仅存当前浏览器，可随时导出备份：</span>'+button('export','导出备份 JSON','chosen')+button('import','导入备份','chosen')+'<input id="importFile" type="file" accept=".json" hidden></div>':'';
 return '<section class="panel"><h2>'+pageNames[page]+'</h2>'
  +(page===2?'<div class="quickbar">'+button('page10','个人教练','chosen')+button('page9','今日计划','chosen')+button('rephome','对局复盘','chosen')+'</div>'+skillCards(skillProfile(logs,growth.checks))+weeklyTrend()+simStatsCard()+'<details class="diagnostic"><summary>薄弱模块诊断</summary>'+weaknessCard()+'</details>'+backupBar:
 '<p>答错、看过提示或超时的题都会加入。按第 1、3、7、14 天复习，连续四次到期独立答对即掌握。提前答对不跳级。</p>'+filterBar)
  +(items.length?items.map(l=>'<div class="entry"><span>'+allModes[l.q.mode]+' · '+(l.q.day?(l.q.extension?'实战加练 ':'每日题 ')+dayText(l.q.day).slice(5):l.q.stage!=null?'第 '+(l.q.stage+1)+' 关':levels[l.q.level]||'')+'<small>'+new Date(l.time).toLocaleString()+'　'+(l.retry?'重练 · ':l.q.fromSim?'沙盘 · ':'')+(l.assisted?'看过提示 · ':'')+(l.timedOut?'超时 · ':'')+(l.ok?'正确':'错误')+'</small>'+(page===1?'<small class="when">'+reviewText(l)+'</small>':'')+'</span><span class="preview">'+tiles((l.q.mode===1?[]:(l.q.hand||[])))+'</span>'+button(logs.includes(l)?'redo'+logs.indexOf(l):'carried'+growth.carry.indexOf(l),outdated(l.q)?'练新版':page===1&&reviewState(l).due>dayNumber()?'提前练':'重练','chosen')+'</div>').join(''):'<p>这里暂时没有题目。</p>')
  +button('page0','回训练场','primary')+'</section>';
}
function hideRiver(){clearInterval(timer);phase='answer';if(page===0||page===3)render()}
function canSubmit(){
 if(result)return false;
 if(q.mode===3&&q.exchange)return (choice||'').split(',').filter(Boolean).length===3;
 return choice!==null;
}
function submit(){
 if(!canSubmit())return;
 clearInterval(paceTimer);
 let ok;
 if(q.mode>=15)ok=(isReading24(q.mode)?read24Correct:advCorrect)(q,choice);
 else if(q.mode>=13)ok=tableCorrect(q,choice);
 else if(q.mode>=10)ok=sequenceCorrect(q,choice);
 else if(!q.mode) ok=best(rows.find(r=>r.tile===choice));
 else if(q.mode===3&&q.exchange) ok=evalExchangePick(q,(choice||'').split(',').filter(Boolean).map(Number)).ok;
 else if(q.mode===3&&q.chained) ok=q.bestSuits.includes(choice);
 else ok=choice===q.answer;
 const time=Date.now();
 result={q,choice,ok,time,id:retry?retry.id:attemptId(time),retry:!!retry,assisted,timedOut:elapsedPace(),elapsed:Math.max(0,time-startedAt)};
 result.review=nextReview(retry&&(logs.find(l=>l.id===retry.id)||retry),result);
 recordStage(result);
 storeAttempt(result);
 render();
}
const guideDialog=$('dialog');
$('#help').insertAdjacentHTML('afterbegin',icon('help'));
$('#help').onclick=()=>guideDialog.showModal();
$('#close').onclick=()=>guideDialog.close();
if(!('closedBy' in HTMLDialogElement.prototype)){
 guideDialog.addEventListener('click',e=>{
  if(e.target!==guideDialog)return;
  const r=guideDialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guideDialog.close();
 });
}
function filtered(filter){
 const kind=(q.mode===3?[null,'exchange','missing']:q.mode===5?[null,'pong','kong']:[null,'avoid','endgame','pushpull'])[filter];
 const task=q.mode===8?defenseTask(random,kind):special(q.mode,0,random,kind);
 start(q.mode,0,null,{...task,filter});
}
function exportBackup(){
 const payload=JSON.stringify({v:3,exportedAt:new Date().toISOString(),logs,progressData,reads,simLogs,replays,growth});
 const blob=new Blob([payload],{type:'application/json'});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=url;a.download='quetang-backup-'+dayText(dayNumber())+'.json';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
document.addEventListener('input',e=>{
 if(e.target.id==='azText')az.text=e.target.value;
});
document.addEventListener('change',e=>{
 if(e.target.id!=='importFile')return;
 const file=e.target.files?.[0];
 if(!file)return;
 e.target.value='';
 importBackup(file);
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]');
 if(!el)return;
 const [,a,v]=el.dataset.action.match(/^([a-z]+)(\d*)$/),i=Number(v);
 if(page===11&&a==='page')stopModel();
 if(a.startsWith('coach')||a.startsWith('model'))return coachAction(a,i);
 if(a.startsWith('rd'))return read24Action(a,i);
 if(a.startsWith('adv'))return advAction(a,i);
 if(a==='jump')return document.getElementById('group'+i)?.scrollIntoView({block:'start'});
 if(a.startsWith('rep'))return replayAction(a,i);
 if(a.startsWith('seq'))return sequenceAction(a,i);
 if(a.startsWith('tbl'))return tableAction(a,i);
 if(a.startsWith('sim'))return simAction(a,i);
 if(a.startsWith('az'))return analyzerAction(a,i);
 if(a==='idx'){showIdx=!showIdx;try{localStorage.setItem('quetang-idx',showIdx?'1':'0')}catch{}return render()}
 if(a==='pace'){
  if(elapsedPace())paceTimedOut=true;
  pace=pace===0?8:pace===8?12:0;
  try{localStorage.setItem('quetang-pace',String(pace))}catch{}
  startPaceTimer();render();return;
 }
 if(a==='mfilter'){mistakeFilter=i===99?-1:i;return render()}
 if(a==='drill'){
  if(i>=9)return launchStage(i+14);
  if(i===6)return launchStage(14);
  if(i===7)return launchStage(19);
  if(i===8)return start(8,0);
  return start(i,i===3||i===5?0:q.level||0);
 }
 if(a==='export')return exportBackup();
 if(a==='import'){const inp=$('#importFile');if(inp)inp.click();return}
 if(a==='flush')return start(4,2);
 if(a==='chain'){
  const picked=(choice||'').split(',').filter(Boolean).map(Number);
  const idxList=picked.length===3?picked:q.hand.reduce((acc,t,k)=>{if(acc.length<3&&Math.floor(t/9)===q.answer)acc.push(k);return acc},[]);
  return start(3,q.level,null,chainMissingTask(q,idxList));
 }
 if(a==='chapter'||a==='quiz')return readAction(a,i);
 if(a==='mode')return start(i,i===3||i===5||i===8?0:q.level);
 if(a==='kind')return filtered(i);
 if(a==='day'||a==='extra')return launchDay(i,false,a==='extra');
 if(a==='again')return launchDay(q.day,true,!!q.extension);
 if(a==='practice')return q.extension?launchStage(q.mode+14,q.level):start(q.mode,q.level);
 if(a==='skill'||a==='plan'){window.scrollTo(0,0);return runSkill(i,a==='plan')}
 if(a==='stage'||a==='quick'){window.scrollTo(0,0);return launchStage(i)}
 if(a==='level'&&q.targeted&&q.mode>=13)return start(q.mode,i,null,{...tableTask(q.mode,i,random,q.kind),stage:q.stage,targeted:true});
 if(a==='level')return q.stage!=null?launchStage(q.stage,i):start(q.mode,i);
 if(a==='redo'||a==='carried'||a==='due'){
  const from=page,l=a==='due'?mistakes()[0]:a==='carried'?growth.carry[i]:logs[i];
  if(!l)return;
  window.scrollTo(0,0);
  if(outdated(l.q)){
   // 旧版问题用同类的新题重练，沿用原记录 ID，练对即可移出错题本。
   const x=l.q;
   const task=x.day?(x.extension?dailyExtra(x.day):daily(x.day)):x.mode===14?tableTask(14,x.level,random,x.kind):x.mode===7?evScenario():x.mode===8?defenseTask(random,x.kind):special(x.mode,x.level,random,x.mode===3?(x.exchange?'exchange':'missing'):'kong');
   return start(task.mode,task.level,l,{...task,stage:x.stage},from);
  }
  return start(l.q.mode,l.q.level,l,null,from);
 }
 if(a==='page'){
  if(i===1)mistakeFilter=-1;
  if(i===7){lab=null;replaySource=null;comparePicks=[];azContext=null}
  window.scrollTo(0,0);
  if(i===3&&page===3&&q.day)return;
  if(i===3)return launchDay(dayNumber());
  if(i===5){lessonNo=chapters.findIndex((_,n)=>!reads[n]);if(lessonNo<0)lessonNo=0;readerChoice=null}
  if(i===0&&(q.day||q.stage!=null||page>=6))return start();
  page=i;
 }
 if(a==='skip'||a==='next'){
  if(a==='next'&&retry){
   const dest=retryFrom??1;
   if(dest===3)return launchDay(q.day,false,!!q.extension);
   start();page=dest;return render();
  }
  if(q.targeted&&q.mode>=13)return start(q.mode,q.level,null,{...tableTask(q.mode,q.level,random,q.kind),stage:q.stage,targeted:true});
  if(q.stage!=null)return launchStage(q.stage,q.level);
  if(q.filter)return filtered(q.filter);
  if(q.chained)return start(3,0,null,{...special(3,0,random,'exchange'),filter:1});
  return start(q.mode,q.level);
 }
 if(a==='pick'&&!result){
  if(q.mode===3&&q.exchange){
   let picks=(choice||'').split(',').filter(Boolean).map(Number);
   const suit=Math.floor(q.hand[i]/9);
   if(picks.length&&Math.floor(q.hand[picks[0]]/9)!==suit)picks=[];
   if(picks.includes(i))picks=picks.filter(x=>x!==i);
   else if(picks.length<3)picks=[...picks,i];
   choice=picks.sort((x,y)=>x-y).join(',')||null;
  }else if(q.mode===4){
   const picks=(choice||'').split(',').filter(Boolean).map(Number);
   choice=sortHand(picks.includes(i)?without(picks,i):[...picks,i]).join(',')||null;
  }else if(q.mode===0){
   index=i;choice=q.hand[i];
   // 保留原按钮，让浏览器能在同一目标上触发双击。
   document.querySelectorAll('.hand button').forEach(btn=>{
    const chosen=btn===el;
    btn.classList.toggle('selected',chosen);
    btn.setAttribute('aria-pressed',String(chosen));
   });
   $('[data-action="submit"]').disabled=false;
   return;
  }else{index=i;choice=i}
 }
 if(a==='submit')return submit();
 if(a==='hint'){hint=!hint;assisted=true}
 if(a==='hide')return hideRiver();
 if(a==='watch'){
  phase='watch';left=[10,8,6][q.level];
  const end=Date.now()+left*1000;
  timer=setInterval(()=>{
   left=Math.ceil((end-Date.now())/1000);
   if(left<=0)hideRiver();
   else if($('#seconds'))$('#seconds').textContent=left;
  },150);
 }
 render();
});
document.addEventListener('dblclick',e=>{
 const el=e.target.closest('[data-action^="pick"]');
 if(!el||(page!==0&&page!==3)||q.mode!==0||result)return;
 const i=Number(el.dataset.action.slice(4));
 index=i;choice=q.hand[i];
 submit();
});
document.addEventListener('keydown',e=>{
 if(e.isComposing||guideDialog.open)return;
 if(e.target.id==='azText'&&e.key==='Enter'){e.preventDefault();analyzerAction('azparse');return;}
 if(e.target.matches('input,textarea,select'))return;
 if((page===0||page===3)&&q.mode>=10)return;
 if(e.key==='Enter'){
  if(page===6&&sim){
   if(sim.phase==='play'&&sim.turnSeat===0&&sim.selectedIdx!=null){e.preventDefault();simDiscard(sim.selectedIdx);}
   return;
  }
  if(page!==0&&page!==3)return;
  if(!result&&canSubmit()){e.preventDefault();submit();}
  else if(result){
   const btn=document.querySelector('.desk .primary');
   if(btn){e.preventDefault();btn.click();}
  }
  return;
 }
 if((page===0||page===3)&&!result&&/^[0-9]$/.test(e.key)&&q.mode!==0&&q.mode!==4&&!(q.mode===3&&q.exchange)){
  const btn=document.querySelector('[data-action="pick'+e.key+'"]');
  if(btn){e.preventDefault();btn.click();}
 }
});
checkLocalData();
start();
let currentDay=dayNumber();
setInterval(()=>{
 const now=dayNumber();
 if(now===currentDay)return;
 if(page===3&&q.day===currentDay&&!retry&&phase!=='watch'&&choice===null&&q.mode<10)launchDay(now);
 else render();
 currentDay=now;
},15000);

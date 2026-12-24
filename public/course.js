const modes=['牌效训练','记牌训练','算牌训练'];const allModes=[...modes,'换三张与定缺','多面听识别','碰杠决策'];
const stages=[
 [0,0,'学会拆牌','先找顺子、刻子和对子，再找孤张。比较打出不同牌后离听牌还有几步。'],
 [1,0,'记住六张牌','先按花色分组，再把重复数字单独念一遍。'],
 [2,0,'算清一张牌','从四张里扣掉自己的手牌，再扣桌面公开的牌。'],
 [3,0,'换三张','手动选出同花色 3 张牌换出：优先清弱门、不拆顺刻、少送连续中张。','exchange'],
 [3,0,'换后定缺','换牌后综合张数与组合质量定缺；3 张顺刻有时比 4 张散牌更值得留。','missing'],
 [0,1,'比较进张','向听数相同再比较有效张数，记得扣掉已打出的牌。'],
 [4,0,'识别三面听','从五连形与基础复合形开始，逐端试补一张。'],
 [4,1,'寻找隐藏听口','尝试把暗刻或对子拆进顺子，让另一张牌做将。'],
 [1,2,'短时记忆','用六秒记住十四张牌。按花色和重复次数压缩信息。'],
 [2,2,'两面算牌','分别计算两种牌，再相加。旧弃牌也计入已见数量。'],
 [5,0,'碰还是过','含听牌对比与 1 向听碰牌提速/破结构判断，贴近真实川麻节奏。','pong'],
 [5,0,'暗杠与龙七对','锁定刻子后核对原听口是否保留，同时警惕暗杠拆掉龙七对大番。','kong'],
 [4,1,'七张复合形','主门七张连续或带暗刻形，逐张试将避免漏掉隐藏听口。'],
 [0,2,'综合牌效','结合较长的牌河，在有效进张和向听数之间做选择。']
];
let progressData={};
try{progressData=JSON.parse(localStorage.getItem('quetang-course')||'{}')}catch{}
const examples=[
 '123万已经是一组顺子，45条还缺3条或6条，孤张9筒身边没有同门牌。先把已成组的放一边，再考虑舍掉孤张。0向听就是听牌，1向听还差一次有效进张。',
 '看到 2万、4条、2万、6筒、7条、9筒，可以念成“万二两张，条四七，筒六九”。先记重复牌，再补其他数字。',
 '想摸5筒，手里有1张、牌河有2张。四张减一再减二，还剩1张未见。它也可能在别人手里。',
 '若一门是 1459 散牌、一门是 345 顺子、一门 6 张主门，应换走 1459 里的 3 张；且不要把 45 一起送出，选 149 或 159 既利定缺又不给对手送两面搭。',
 '换完后重新看三门。若万子 4 张是 1379 全散牌、条子 3 张是 456 成型顺子、筒子 6 张主门：宁可多打 1 张缺门定缺万子，也别拆掉 456 条顺子。',
 '两种出牌都能听牌。听36万还剩2张和3张，听7条还剩4张，前者合计5张，更容易等到。若一边还没听，先比较向听数。',
 '其他面子和将都齐了，只剩34567。补2可拆234和567，补5可拆345和567，补8可拆345和678。自己已有5，所以最多11张。',
 '假设已有三组面子，还剩22万和55条。摸2万，222万成刻、55条做将。摸5条，555条成刻、22万做将。所以两对都要试，别先把一对固定为将。',
 '把十四张牌看成三组数字串。先找重复两次以上的，再看两端的1和9。时间不够时先保住一门的记忆，逐渐加到三门。',
 '手里有45万，可以等36万。若3万已见三张、6万已见两张，剩余是1加2，共3张。对比单听时要看总张数。',
 '碰牌既要看能否立刻变宽听口，也要看 1 向听时碰后是否降向听、是否拆碎顺子结构。',
 '暗杠前先列出原听口，再拿走四张同牌检验。七对为 2 番，龙七对至少 3 番。暗杠会切断七对路线。',
 '1234567 加一张要拆成两组面子和将。把将放在不同位置逐一试拆，避免漏掉边头或中段单钓。',
 '先把候选缩到向听数最低的几张，再比较未见有效牌。比如手中有2张5万，河里还有2张，即使5万能改善牌型，也不能算进张。'
];
function stageIntro(){
 const i=q.stage;
 return '<div class="stagehead"><b>第 '+(i+1)+' 关 · '+stages[i][2]+'</b><p>'+stages[i][3]+'</p><details><summary>先学一例</summary><p>'+examples[i]+'</p></details>'+'<div class="stage-actions">'+button('page4','学习路线','chosen')+button('page9','今日计划','chosen')+'</div>'+'</div>';
}
function stageStats(i){
 const a=progressData[i]||[];
 const hits=a.filter(Boolean).length;
 return {hits,n:a.length,pass:a.length===5&&hits>=4};
}
function recordStage(l){
 const i=l.q.stage;
 if(i==null||l.retry||guidedQuestion(l.q))return;
 progressData[i]=[independent(l),...(progressData[i]||[])].slice(0,5);
 try{localStorage.setItem('quetang-course',JSON.stringify(progressData))}catch{saved=false}
}
function weeklyTrend(){
 const days=Array.from({length:7},(_,i)=>dayText(dayNumber()-6+i));
 const data=days.map(d=>logs.filter(l=>!l.retry&&!l.q.fromSim&&date(l.time)===d));
 const points=data.map((a,i)=>{
  const pct=a.length?Math.round(100*a.filter(l=>independent(l)).length/a.length):null;
  const x=40+i*70,y=119-(pct||0)*.89;
  return {x,y,pct,day:days[i].slice(5).replace('-','/')};
 });
 const line=points.filter(p=>p.pct!=null).map(p=>p.x+','+p.y).join(' ');
 return '<div class="trend"><b>近七天 · 新题独立正确率</b><svg role="img" aria-label="近七天新题独立正确率折线图" viewBox="0 0 500 157"><path d="M15 30H485M15 74H485M15 119H485" stroke="#dce3d9"/><polyline points="'+line+'" fill="none" stroke="#178463" stroke-width="3"/>'+points.map(p=>'<text x="'+p.x+'" y="146">'+p.day+'</text>'+(p.pct==null?'<text x="'+p.x+'" y="107">—</text>':'<circle cx="'+p.x+'" cy="'+p.y+'" r="5" fill="#11654f"/><text x="'+p.x+'" y="'+(p.y-11)+'">'+p.pct+'%</text>')).join('')+'</svg><small>包含随机题、每日题与课程新题。提示或超时后答对不计为独立答对，横线表示未练。</small></div>';
}
function course(){
 const progress=stages.map((_,i)=>stageStats(i));
 const next=progress.findIndex(s=>!s.pass);
 const records=logs.filter(l=>!l.retry&&!guidedQuestion(l.q)&&l.q.stage!=null);
 const rate=a=>a.length?Math.round(a.filter(l=>independent(l)).length/a.length*100)+'%':'—';
 const quick=[
  ['page5','牌理课堂 36 节'],
  ['stage14','判断向听'],['stage15','三向听'],['stage16','两向听'],
  ['stage17','一向听'],['stage18','选听口'],['stage19','比期望'],
  ['stage20','清一色听口'],['stage21','避炮查叫'],['stage22','读壁推拉'],['stage23','向听倒退'],...stages.slice(24,29).map(([m],k)=>['stage'+(24+k),allModes[m]])
 ];
 const groups={0:'起步 · 拆牌与读牌',5:'基础 · 进张与听口',14:'进阶 · 向听与收益',20:'局势 · 攻防与退听',24:'连续判断 · 读牌与摸打',29:'实战一 · 从烂牌到做大',36:'实战二 · 观察与应变',41:'毕业考核'};
 return `<section class="panel course"><h2>学习路线</h2>
 <div class="quickbar course-jump">${[0,5,14,20,24,29,36,41].map(i=>button('jump'+i,groups[i].split(' · ')[0],'chosen')).join('')}</div><details><summary>快速选择专项</summary><div class="quickbar">${quick.map(([a,t])=>button(a.replace('stage','quick'),t,'chosen')).join('')}</div></details>
 <p>已通过 ${progress.filter(s=>s.pass).length} / ${stages.length} 关　·　每关最近 5 道新题，独立答对 4 道即通过。提示与超时不算独立答对。重练、指定向听与带练不计通关。</p>
 <p>课程独立正确率　此前 10 题 ${rate(records.slice(10,20))} → 最近 10 题 ${rate(records.slice(0,10))}</p>
 ${button('stage'+(next<0?0:next),next<0?'从头复习':'继续第 '+(next+1)+' 关 · '+stages[next][2],'primary')}
 ${stages.map((s,i)=>(groups[i]?'<h3 id="group'+i+'">'+groups[i]+'</h3>':'')+'<div class="entry"><span><b>'+(i+1)+'　'+s[2]+'</b><small>'+s[3]+'</small><small>'+(progress[i].pass?'已通过':'已练 '+progress[i].n+'/5')+' · 独立答对 '+progress[i].hits+' 题</small></span>'+button('stage'+i,progress[i].pass?'复习':'练习','chosen')+'</div>').join('')}</section>`;
}
function launchStage(i,level){
 const [m,base,,,kind]=stages[i],l=level??base;
 const recent=logs.filter(r=>r.q.stage===i).slice(0,5);
 let task,attempts=0;
 do{task=m>=15?build24(m,l):m>=13?tableTask(m,l):m>=10?sequenceTask(m,l):i===23?retreatTask():m===8?defenseTask(random,kind):i>=14&&i<=19?strategyTask(i):m<3?question(m,l):special(m,l,random,kind)}
 while(++attempts<(m>=9?3:25)&&recent.some(r=>JSON.stringify(r.q.scores||r.q.hand||r.q.river)===JSON.stringify(task.scores||task.hand||task.river)));
 start(m,l,null,{...task,stage:i});
}
function dailyExtra(day){
 const roll=seeded(dailySeed(day)^0x2537),m=10+((day+3)%18);
 const x=m>=15?build24(m,0,roll):m>=13?tableTask(m,1,roll):sequenceTask(m,0,roll,0,false);
 return {...x,day,extension:true};
}
function launchDay(day,again=false,extension=false){
 const prior=logs.find(l=>l.q.day===day&&!!l.q.extension===extension&&!l.retry&&!outdated(l.q));
 const task=prior?.q||(extension?dailyExtra(day):daily(day));
 start(task.mode,task.level,again?prior:null,task,again?3:null);
 if(prior&&!again){
  result=prior;choice=prior.choice;index=task.hand?.indexOf(choice);clearTimers();render();
 }
}
function dailyHeader(){
 const now=dayNumber();
 return '<div class="calendar">'+Array.from({length:7},(_,i)=>{
  const day=now-6+i;
  const record=logs.find(l=>l.q.day===day&&!l.q.extension&&!l.retry&&!outdated(l.q));
  return button('day'+day,'<b>'+(i===6?'今天':'周'+'一二三四五六日'[weekday(day)])+'</b><small>'+dayText(day).slice(5).replace('-','/')+'</small><small>'+(record?(independent(record)?'已答对':'需复习'):'未练')+'</small>',q.day===day?'chosen':'');
 }).join('')+'</div><p class="dailyTitle">'+dayText(q.day)+'　·　'+(q.extension?allModes[q.mode]:topics[weekday(q.day)])+'　·　北京时间零点更新</p><div class="daily-tabs">'+button('day'+q.day,'每日一题',q.extension?'':'chosen')+button('extra'+q.day,'实战加练 · '+allModes[10+(q.day+3)%18],q.extension?'chosen':'')+'</div>';
}
const summaryOuts=a=>a.length?a.map(w=>label(w.t)+'×'+w.n).join('、')+'，共 '+countOuts(a)+' 张':'没有可立即胡的未见牌';
const groupText=g=>g.map(part=>part.map(t=>t%9+1).join('')+suits[Math.floor(part[0]/9)]).join(' + ');
const breakdown=a=>a.map(w=>{
 const fanInfo=q.flush&&q.hand.length===13?evaluateFan([...q.hand,w.t]):null;
 const tag=fanInfo?' <em class="fan-tag">'+fanInfo.tags.join('·')+' '+fanInfo.fan+'番×'+fanInfo.mult+'</em>':'';
 return '<p>胡 '+label(w.t)+tag+'　'+groupText(w.groups)+'</p>';
}).join('');
function specialView(){
 let title,sub,opts,body='';
 if(q.mode===3&&q.exchange){
  const picked=(choice||'').split(',').filter(Boolean).map(Number);
  const pickedSuit=picked.length?suits[Math.floor(q.hand[picked[0]]/9)]:'';
  title='手动选出同花色 3 张牌换出';
  sub=picked.length?'已选 '+picked.length+' / 3 张（'+pickedSuit+'子）· 点击其他花色会自动切换，选满 3 张后确认':'优先换空或削弱最散一门、保住顺子刻子；4 张门尽量别把连续中张（如 45 / 78）一起送人。';
  body='<h2>'+title+'</h2><div class="sub">'+sub+'</div>';
  const recPool=(result&&q.recSwap)?q.recSwap.slice():[];
  body+='<div class="hand hand-13">'+q.hand.map((t,i)=>{
   const gap=i>0&&Math.floor(q.hand[i-1]/9)!==Math.floor(t/9)?' suit-gap':'';
   const sel=picked.includes(i)?' selected':'';
   let lit='';
   const ri=recPool.indexOf(t);
   if(ri>=0){recPool.splice(ri,1);lit=' lit';}
   return button('pick'+i,face(t),'tile'+gap+sel+lit,'title="'+label(t)+'" aria-label="'+label(t)+'" aria-pressed="'+picked.includes(i)+'"');
  }).join('')+'</div>';
  if(result)return body+feedback();
  if(hint)body+='<p class="hint">先数三门各自有几张，再看哪一门几乎没有顺刻或紧邻好搭；若有 4 张弱门，留 1 张拆开连续两面张再换出。</p>';
  return body+'<div class="actions">'+button('hint',icon('bulb')+(hint?'收起提示':'看提示'),'outline')+button('submit','确认换出 '+picked.length+'/3 '+icon('arrow'),'primary',picked.length!==3?'disabled':'')+'</div>';
 }
 if(q.mode===3){
  title=q.chained?'收到 3 张新牌，现在定缺哪一门？':'换完三张，选哪门定缺？';
  sub=q.chained?'模拟实战第二步：已把换出的 3 张替换成新收到的 3 张（高亮标出），请重新评估定缺。':'综合缺门张数与成型面子质量，优先让胡牌速度最快。';
  opts=[...suits].map((s,i)=>{
   const cnt=q.hand.filter(t=>Math.floor(t/9)===i).length;
   return '缺'+s+'（'+cnt+'张）';
  });
  const chainBanner=q.chained?'<div class="chain-banner"><span>换出：'+q.sent.map(label).join(' ')+'</span><span>新收到：'+q.received.map(label).join(' ')+'</span></div>':'';
  body='<h2>'+title+'</h2><div class="sub">'+sub+'</div>'+chainBanner+'<div class="river">'+handTiles(q.hand,[],q.chained?q.received:[])+'</div>';
  body+='<div class="options">'+opts.map((o,i)=>button('pick'+i,o,i===choice?'picked':'')).join('')+'</div>';
  if(result)return body+feedback();
  if(hint)body+='<p class="hint">先看张数最少的门；如果 3 张门已是完整顺子/刻子而 4 张门全是散牌，保留顺刻通常更划算。</p>';
  return body+'<div class="actions">'+button('hint',icon('bulb')+(hint?'收起提示':'看提示'),'outline')+button('submit','确认答案 '+icon('arrow'),'primary',choice===null?'disabled':'')+'</div>';
 }
 if(q.mode===4){
  title=q.flush?(q.sevenFlush?'清一色七对/龙七对！这手牌能胡哪些牌？':'清一色听牌！这手牌能胡哪些牌？'):'这手牌能胡哪些牌？';
  sub=q.flush?'血战高频大牌（清一色 2 番起，随机生成防背模板）。多选所有可胡听口，再次点击可取消。':'多选所有能胡的牌。再次点击可取消。';
  body='<h2>'+title+'</h2><div class="sub">'+sub+'</div><div class="river">'+handTiles(q.hand,[])+'</div>';
  const picked=(choice||'').split(',').filter(Boolean).map(Number);
  const gridSuits=q.flush?[Math.floor(q.hand[0]/9)]:[0,1,2].filter(s=>s!==q.missing);
  for(const s of gridSuits){
   body+='<div class="waitgrid">'+Array.from({length:9},(_,i)=>{
    const t=s*9+i;
    return button('pick'+t,face(t),'tile '+(picked.includes(t)?'selected ':'')+(result&&q.outs.some(w=>w.t===t)?'lit':''),'aria-label="'+label(t)+'" aria-pressed="'+picked.includes(t)+'"');
   }).join('')+'</div>';
  }
  if(result)return body+feedback();
  if(hint)body+='<p class="hint">这手牌共有 <b>'+q.outs.length+' 种</b> 听口。试着把不同对子当将，再从左到右剥离顺子/刻子（清一色也要检查七对！）。</p>';
  return body+'<div class="actions">'+button('hint',icon('bulb')+(hint?'收起提示':'看提示'),'outline')+button('submit','确认答案 '+icon('arrow'),'primary',choice===null?'disabled':'')+'</div>';
 }
 title=q.kong?'现在要暗杠吗？':(q.midPong?'中盘 1 向听：这张牌要碰吗？':'这张牌要碰吗？');
 sub=q.kong?'摸到第四张。优先保留龙七对听牌，否则原有未见听口全部保留才杠。':(q.midPong?'对比碰后最佳出牌的向听数/进张，与不碰保持门清的速度与弹性。':'只比较能立即胡的未见张数。碰后更多才碰，不计后续摸牌与番数。');
 opts=q.kong?['不杠','暗杠']:['过','碰'];
 body='<h2>'+title+'</h2><div class="sub">'+sub+'</div><div class="river">'+handTiles(q.hand,[])+'<small>'+(q.kong?'摸到':'上家打出')+'</small>'+tile(q.t,'lit')+'</div>';
 body+='<div class="options">'+opts.map((o,i)=>button('pick'+i,o,i===choice?'picked':'')).join('')+'</div>';
 if(result)return body+feedback();
 if(hint)body+='<p class="hint">'+(q.kong?'先数自己手里是不是七对/龙七对路线，再拿走四张 '+label(q.t)+' 检查原听口是否全部保留。':(q.midPong?'碰掉 '+label(q.t)+' 后打出一张，看是立刻听牌（降向听），还是依然 1 向听且有效进张变少了？':'先数不碰时能立即胡几张，再试碰掉 '+label(q.t)+' 后打哪张听口最宽。'))+'</p>';
 return body+'<div class="actions">'+button('hint',icon('bulb')+(hint?'收起提示':'看提示'),'outline')+button('submit','确认答案 '+icon('arrow'),'primary',choice===null?'disabled':'')+'</div>';
}
function teaching(){
 let steps=[];
 if(q.mode===0){
  const top=rows[0],alt=rows.find(r=>r.tile===choice&&!best(r))||rows.find(r=>!best(r));
  const [t,n]=top.draws[0]||[];
  steps=[
   '速度优先：打 '+label(top.tile)+' 后'+shText(top)+'（'+top.total+' 张有效进张），'+(top.sh?'还差 '+top.sh+' 次有效进张听牌。':top.total?'下张有效牌即可胡牌。':'当前无活张，想胡需改听。'),
   alt?'对照打 '+label(alt.tile)+'：'+shText(alt)+'、'+alt.total+' 张进张。'+(alt.sh>top.sh?'退了 '+(alt.sh-top.sh)+' 向听，两边的进张用途不同。':'向听相同，少了 '+(top.total-alt.total)+' 张机会。'):'所有选择同分。',
   n?'以 '+label(t)+' 为例：共 4 张 − 手中 '+tally(q.hand)[t]+' 张 − 牌河 '+tally(q.river)[t]+' 张 = 剩 '+n+' 张未见。':'未见有效牌为零，实战需要改听。'
  ];
 }else if(q.mode===1){
  const suit=Math.floor(q.target/9),same=q.river.filter(t=>Math.floor(t/9)===suit);
  steps=['按花色分组记忆：'+[0,1,2].map(i=>suits[i]+'：'+(q.river.filter(t=>Math.floor(t/9)===i).map(t=>t%9+1).join('、')||'无')).join('　'),
   '只看'+suits[suit]+'子共 '+same.length+' 张，其中 '+q.answer+' 张是 '+label(q.target)+'。另两门同数字有 '+q.river.filter(t=>t!==q.target&&t%9===q.target%9).length+' 张，别混记。',
   '口诀：“花色 + 数字 + 次数”。仅看这排牌，'+label(q.target)+' 还有 '+(4-q.answer)+' 张未见。'];
 }else if(q.mode===2){
  steps=['先算总量：'+q.targets.length+' 种牌 × 4 张 = '+q.targets.length*4+' 张。','扣去可见牌：手里 '+q.hand.filter(t=>q.targets.includes(t)).length+' 张，牌河 '+q.river.filter(t=>q.targets.includes(t)).length+' 张。','还剩 '+q.answer+' 张未见（可能仍在对手手里，不等于牌墙余量）。'];
 }else if(q.mode===3){
  const cards=s=>q.hand.filter(t=>Math.floor(t/9)===s).map(label).join('、')||'无';
  if(q.chained){
   const evText=q.evals.map(e=>'缺'+suits[e.s]+'（'+e.cnt+'张·'+e.tag+'·成本'+e.cost+'）').join('；');
   steps=[
    '换后重新定缺：推荐缺'+q.bestSuits.map(s=>suits[s]).join('或')+'（综合考虑张数和拆牌损失）。',
    '三门综合对比：'+evText+'。',
    '换牌后哪怕刚换空一门，若又收到同门好顺刻，也必须按新 13 张重新评估！'
   ];
  }else if(q.exchange){
   const evalRes=evalExchangePick(q,(choice||'').split(',').filter(Boolean).map(Number));
   steps=[
    '推荐换出 '+suits[q.answer]+' 子的 3 张（如 '+q.recSwap.map(label).join('、')+'）。'+suits[q.strong]+'（'+cards(q.strong)+'）结构更好，'+suits[q.core]+'是主门。',
    evalRes.fedMid?'你选对了最弱门，但把连续两面张（23~78）一起送给了对手，建议拆开送边张！':(q.archetype===0||q.archetype===3?cards(q.answer)+' 互相分散无法成顺，换空一门最利后续定缺。':suits[q.answer]+' 虽然有 4 张但结构松散，换走 3 张后只剩 1 张废牌，且不破坏 '+suits[q.strong]+' 的好结构。'),
    '点击下方“模拟收到 3 张牌 → 接着定缺”，把两步连起来练！'
   ];
  }else{
   steps=[
    '推荐定缺'+suits[q.answer]+'。'+suits[q.answer]+'（'+cards(q.answer)+'）结构最散，拆掉损失最小。',
    q.archetype===1?suits[q.strong]+' 虽只有 3 张，但已是完整面子（'+cards(q.strong)+'），拆掉它就要重新凑一组。':suits[q.strong]+'（'+cards(q.strong)+'）结构优于 '+suits[q.answer]+'，'+suits[q.core]+' 是主力花色。',
    '定缺口诀：张数相近时先保顺子/刻子，再比较清缺需要几巡。'
   ];
  }
 }else if(q.mode===4){
  const picked=choice.split(',').map(Number);
  const missed=q.outs.filter(w=>!picked.includes(w.t)).map(w=>label(w.t));
  const extra=picked.filter(t=>!q.outs.some(w=>w.t===t)).map(label);
  steps=['完整听口：'+miniDraws(q.outs.map(w=>[w.t,w.n]))+'（共 '+countOuts(q.outs)+' 张）。'+(missed.length?'漏选 '+missed.join('、')+'。':'')+(extra.length?'多选 '+extra.join('、')+'。':''),
   '逐张放回验证拆法：'+breakdown(q.outs),
   q.sevenFlush?'这是清一色七对/龙七对听口！记住“四张同牌可作两对”且带 1 根就是龙七对（3番·8倍起）。':(q.flush?'清一色听口常带多面听与带根加番，实战听牌前从 1 到 9 快速扫一遍避免漏胡！':'换个位置做将，再从两头拆顺子，每个听口都要扣掉手里已有的同种牌。')];
 }else if(q.sevenKongTrap){
  steps=[
   '保留四张 '+label(q.t)+'，打掉 '+label(q.keepDiscard)+' 后，全部听口为 '+miniDraws(q.before.map(w=>[w.t,w.n]))+'。能补成七对的听口有根，按龙七对计算。',
   '暗杠后不能再做七对。'+(q.after.outs.length?'普通形仍可听 '+summaryOuts(q.after.outs)+'。'+breakdown(q.after.outs):'此时没有可胡的未见牌。'),
   '这道题以保留龙七对为目标，选不杠。实际还要看补牌、杠分和剩余巡数。'
  ];
 }else if(q.midPong){
  steps=[
   '不碰原局面：'+q.beforeSh+' 向听，有效进张约 '+q.passDraws+' 张。',
   '碰 '+label(q.t)+' 并打 '+label(q.after.discard)+' 后：'+(q.after.sh===0?'立即听牌！'+(q.after.outs.length?miniDraws(q.after.outs.map(w=>[w.t,w.n])):''):q.after.sh+' 向听，有效进张仅 '+q.after.draws+' 张')+'。',
   q.answer?'建议碰！碰牌直接从 1 向听加速进听（抢占先胡与免查叫先机）。':'建议过！碰完不仅没降低向听，反而锁死刻子缩窄了进张，继续门清更灵活。'
  ];
 }else{
  const lost=q.before.filter(w=>!q.after.outs.some(v=>v.t===w.t));
  steps=[(q.kong?'摸牌前听口':'不碰原听口')+'：'+(q.before.length?miniDraws(q.before.map(w=>[w.t,w.n])):'无立即听口')+'（共 '+countOuts(q.before)+' 张）。',
   (q.kong?'四张 '+label(q.t)+' 暗杠后':'碰 '+label(q.t)+' 并打 '+label(q.after.discard)+' 后')+'：'+(q.after.outs.length?miniDraws(q.after.outs.map(w=>[w.t,w.n])):'无立即听口')+'（共 '+countOuts(q.after.outs)+' 张）。'+breakdown(q.after.outs),
   q.kong?(lost.length?'不杠！暗杠会丢掉 '+lost.map(w=>label(w.t)).join('、')+' 听口，原拆法：'+breakdown(lost):'可以暗杠！原听口全部保留，实战另计杠分和补牌。'):(q.answer?'建议碰！':'建议过！')+'两种选择立即胡牌张数相差 '+Math.abs(countOuts(q.before)-countOuts(q.after.outs))+' 张。实战还要权衡对对胡番数与暴露手牌风险。'];
 }
 return '<div class="lesson"><b>逐步解析</b><ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol></div>';
}

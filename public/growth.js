'use strict';
// 原 24 关及各模式编号保持不变，旧的课堂链接、错题与进度可直接使用。
allModes.push('多向听拆解','同手对照','连续三巡','动态读牌','攻防收益');
stages.push(
 [10,0,'多向听拆解','从一到四向听，先判断离听牌有多远，再找完整面子、选出牌。'],
 [11,0,'同手牌，不同局势','手牌相同，先根据各自的已见牌分别选打法，最后再比较。'],
 [12,0,'连续三巡','记住自己的手牌和弃牌。每次新摸一张，都要重新评估结构。'],
 [13,0,'动态读牌','按顺序观察三家摸打，记住牌河、定缺、公开副露和关键张。'],
 [14,0,'攻防与收益','结合手牌、余巡、还在打的对手和题设收益，做进攻或防守的决定。']
);
examples.push(
 '两组面子、一对将和两组搭子通常是一向听。牌形重叠时，先验证同一张牌有没有被用了两次，再看七对是否更快。',
 '两局都只剩一张 9 万可胡。若拆掉 8 万以后能进听的 4 条、6 条都已经大量出现，退听的收益会变小。',
 '每巡先判断上巡保留的搭子有没有因新摸牌而改变。原来孤立的 6 筒，摸到 7 筒后已能接 5 筒和 8 筒。',
 '上家碰出三个 4 条，手里又有一个 4 条，四张就已全见。被碰的牌已从原牌河移走，不能再减一次。',
 '假设进攻有 30% 净赢 1 倍，另有 10% 亏 4 倍，其余持平。每局平均净收益为 −0.1 倍。若防守可持平，这个局面更适合守。'
);
const growthTips=[
 '先估向听，再拆面子和搭子。四张相同的牌也可以在七对中算作两对。',
 '比较活张时，把下一步需要的牌也从牌河里扣一遍。',
 '每巡都重新整理牌形，自己刚打出的牌也要算进已见数。',
 '先记三家各缺哪门，再跟踪已见三四张的牌。被碰走的弃牌只算一次。',
 '区分能算清的未见张数和题目假设的风险。临近流局还要考虑查叫。'
];
const battleStages=[
 ['向听盲测','隐藏目标向听，混合判断陌生手牌的普通形、七对和清缺速度。','先标出不重叠的面子、搭子与将，再单独数七对。两条路线取更快的一条。'],
 ['搭子取舍','看重叠进张与后续发展，比较不同形状。','有 3456 时，先试 345 和 456 两种拆法，再数打掉两端各会损失几种进张。'],
 ['连续废牌','进张不顺时，逐巡重新评估，避免把上巡的决定照搬到这巡。','摸到无效牌也可能改变下一步的好形率。先检查有没有增加两面，再比较活张。'],
 ['烂牌提速','从多向听起步，保留能迅速成形的部分。','只有两组面子候选时，多留能连接两侧的中张。搭子足够时再拆掉进张重叠的部分。'],
 ['好牌做大','对照余巡、可胡张数和番数，衡量做大的代价。','把成功机会与每次收益相乘，再扣除失败成本。多两番仅说明成功时的收益更高。'],
 ['七对与普通形','先判断两条路线的距离，再计算每张牌对两条路线的影响。','五对加三张各异的散张，七对是一向听。若三张散牌各只剩一枚未见，要再比较普通形。'],
 ['清一色进退','用活张和剩余机会判断是否继续做清一色。','先数还需打掉几张异门，检查主门需要的牌是否已被碰走。余巡很少时还要考虑查叫。'],
 ['动态记牌与算牌','结合多家的新弃牌、副露和自己的手牌更新未见张数。','对家先打 5 筒，下家碰走后按 3 张已见计。自己还有 1 张，就已经看齐四张。'],
 ['对手意图判断','区分已知的定缺信息和根据出牌推测的做牌方向。','两副同门碰牌值得留意。不能据此断言已经听牌，也不能把旧弃牌当作绝对安全牌。'],
 ['碰杠连续决策','从响应别人的出牌到后续摸打，检查每一步的代价。','碰牌要先想好下一张打什么。开杠前核对听口的变化，补杠还要考虑抢杠风险。'],
 ['攻守兼备','在整副手牌里寻找兼顾速度与安全的打法。','先枚举对主要威胁安全的牌，再看哪张也能进听。还在场的其他人需要分别判断。'],
 ['残局查叫与收益','根据剩余摸牌机会权衡保叫、换听、放炮和查叫损失。','手里已有四张同牌却需要第五张，属于虚听。若只是牌河见光，本站按结构听牌查叫。'],
 ['综合实战毕业考试','混合不同阶段的陌生局面。独立作答，答完再复盘。','依次看向听、活张、做牌方向、各家威胁和余巡。结算后回到失误最多的环节练习。']
];
battleStages.forEach(([name,desc,tip],i)=>{
 allModes.push(name);
 stages.push([15+i,0,name,desc]);
 examples.push(tip);
 growthTips.push(tip);
});
const isReading24=m=>m>=22&&m<=24;
const build24=(m,l,roll=random)=>isReading24(m)?read24Task(m,l,roll):advTask(m,l,roll);
const guidedQuestion=x=>x.mode===10&&!!x.focus||x.mode===12&&!!x.guided;
const growthSkills=['记牌','未见张计算','向听判断','牌效选择','听口识别','碰杠决策','攻防判断','做大与收益'];
const skillStages=[27,9,24,26,25,10,28,19];
const skillGoals=['记住定缺和出牌顺序','同时扣掉手牌、牌河与副露','先拆顺刻，再与七对比较','每次新摸牌后重估搭子','比较活张与改听的机会','判断碰杠能否提速','用定缺和余巡权衡风险','比较番数和净收益'];
function skillPractice(id,stage,source){
 const level=source?.q.level??0;
 if(stage>=29)return launchStage(stage,level);
 if(stage>=27){
  const kind=source?.q.kind??(id===0?'who':id===6?'push':null);
  const task=tableTask(stages[stage][0],level,random,kind);
  return start(task.mode,level,null,{...task,stage,targeted:true});
 }
 if(stage===24)sequenceFocus=0;
 return launchStage(stage);
}
function planStage(s){
 const l=s.misses[0];
 if(!l)return skillStages[s.id];
 if(l.q.mode>=15)return l.q.mode+14;
 return l.q.stage??[0,1,2,l.q.exchange?3:4,[6,7,20][l.q.level],l.q.kong?11:10,14,19,l.q.kind==='pushpull'?22:21,23,24,25,26,27,28][l.q.mode];
}
function runSkill(id,prior){
 const entries=prior?logs.filter(l=>growthDay(l.time)<dayNumber()):logs;
 const s=skillProfile(entries,growth.checks)[id];
 return skillPractice(id,planStage(s),s.misses[0]);
}
const growthDay=t=>Math.floor((t+28800000)/86400000);
const independent=l=>l.ok&&!l.assisted&&!l.timedOut;
const growthDefaults=()=>({checks:[],carry:[]});
let growth=growthDefaults();
try{growth=JSON.parse(localStorage.getItem('quetang-growth')||'null')||growthDefaults()}catch{}
function saveGrowth(){
 try{localStorage.setItem('quetang-growth',JSON.stringify(growth))}catch{saved=false}
}
function trackReview(skill,ok){
 if(!Number.isInteger(skill)||!growthSkills[skill])return;
 growth.checks=[{time:Date.now(),skill,ok:!!ok},...growth.checks].slice(0,200);
 saveGrowth();
}
// 同一天提前练习不升级。迟到的复习从实际作答日继续，下一次仍留足间隔。
const reviewIntervals=[1,2,4,7];
function reviewState(l){
 if(l.review!==undefined)return l.review;
 if(l.q.fromSim&&l.q.simVersion!==23)return null;
 return independent(l)?null:{step:0,due:growthDay(l.time)+1};
}
function nextReview(old,l){
 const prior=old&&reviewState(old),day=growthDay(l.time);
 if(!independent(l))return {step:0,due:day+1};
 if(!prior||day<prior.due)return prior||null;
 const step=prior.step+1;
 return step>=reviewIntervals.length?null:{step,due:day+reviewIntervals[step]};
}
function reviewText(l,day=dayNumber()){
 const x=reviewState(l);
 if(!x)return '';
 const delta=x.due-day;
 return (delta<=0?'今日待练':delta===1?'明天复习':dayText(x.due).slice(5)+' 复习')+' · 已通过 '+x.step+'/4';
}
function reviewEntries(records,archive){
 const seen=new Set();
 return records.concat(archive).filter(l=>{
  if(seen.has(l.id))return false;
  seen.add(l.id);
  return !!reviewState(l);
 }).sort((a,b)=>reviewState(a).due-reviewState(b).due||b.time-a.time);
}
function attemptId(time){
 const used=new Set([...logs,...growth.carry].map(l=>l.id));
 while(used.has(time))time++;
 return time;
}
function storeAttempt(l){
 const updated=[l,...logs];
 logs=updated.slice(0,500);
 // 即使高频训练挤出了原始记录，仍让未完成的跨日复习继续到期。
 if(updated.length>500||growth.carry.length){
  const kept=new Set(logs.map(x=>x.id));
  growth.carry=reviewEntries(updated.slice(500),growth.carry).filter(x=>!kept.has(x.id)).slice(0,200);
  saveGrowth();
 }
 try{localStorage.setItem('quetang-v1',JSON.stringify(logs))}catch{saved=false}
}
function skillResults(l){
 const x=l.q;
 if(guidedQuestion(x))return [];
 if(x.mode>=10&&(x.mode<=12||x.mode>=15))return (x.mode<=12?sequenceSkills:isReading24(x.mode)?read24Skills:advSkills)(x,l.choice).map(([id,ok])=>[id,ok&&!l.assisted&&!l.timedOut]);
 const id=x.mode>=13?x.skill:[3,0,1,3,4,5,2,7,6,4][x.mode];
 return [[id??(x.mode===13?0:6),independent(l)]];
}
function skillProfile(records,checks){
 const out=growthSkills.map((name,id)=>({id,name,n:0,hits:0,blind:0,blindHits:0,misses:[]}));
 for(const l of records){
  if(l.retry||l.q.fromSim)continue;
  for(const [id,ok] of skillResults(l)){
   const s=out[id];
   if(!s||s.n>=30)continue;
   s.n++;
   if(ok)s.hits++;
   else s.misses.push(l);
  }
 }
 for(const c of checks){
  const s=out[c.skill];
  if(s.blind>=15)continue;
  s.blind++;if(c.ok)s.blindHits++;
 }
 for(const s of out){
  s.pct=s.n?Math.round(s.hits/s.n*100):null;
  // 数据少时向中间收缩，避免偶然错一道就占据全部推荐名额。
  s.priority=(s.n-s.hits+s.blind-s.blindHits+1)/(s.n+s.blind+3);
 }
 return out;
}
function diagnose(l,id){
 const x=l.q;
 if(l.timedOut)return '时间不够，先练不限时拆解';
 if(l.assisted)return '依赖提示，试一次独立判断';
 if(x.mode===0){
  const ranked=analyze(x.hand,x.missing,x.river),r=ranked.find(a=>a.tile===l.choice);
  return r.sh>ranked[0].sh?'出牌后多走了 '+(r.sh-ranked[0].sh)+' 步':'同向听少了 '+(ranked[0].total-r.total)+' 张进张';
 }
 if(x.mode===2)return '未见张数'+(l.choice>x.answer?'多算':'少算')+'了 '+Math.abs(l.choice-x.answer)+' 张';
 if(x.mode===4){
  const missed=x.outs.filter(w=>!l.choice.split(',').map(Number).includes(w.t));
  return missed.length?'漏看 '+missed.map(w=>label(w.t)).join('、'):'多选了不能胡的牌';
 }
 if(x.mode===5)return x.kong?'杠前后听口有变化吗？':'碰后还要打哪张？';
 if(x.mode===3)return x.exchange?'换牌时比较弱门与连张':'重新比较三门拆牌代价';
 if(x.mode===8)return x.kind==='endgame'?'残局先看花猪和查叫':x.kind==='pushpull'?'进攻收益与放炮代价':'定缺、已见牌与壁';
 if(x.mode>=13&&typeof x.focus==='string')return x.focus;
 return ['漏记或重复计数','手牌和已见牌分别扣减','复合形与面子拆分','新摸牌后的结构变化','改听后还有多少活张','复核碰杠前后形状','安全范围与进攻代价','做大的成功率与损失'][id];
}
function trainingDashboard(){
 const due=mistakes().filter(l=>reviewState(l).due<=dayNumber()).length;
 const next=stages.findIndex((_,i)=>!stageStats(i).pass);
 return '<div class="studybar homebar">'+button('page9',icon('target')+'今日计划'+(due?' · '+due+' 待练':''),'todaylink')+
 button('stage'+Math.max(next,0),icon('book')+(next<0?'复习课程':'继续第 '+(next+1)+' 关'))+
 button('page10','个人教练','coachlink')+button('rephome','对局复盘')+button('azdemo','自由推演 '+icon('arrow'))+'</div>';
}
function advancedButtons(){
 return '<div class="advanced">'+[23,24,25,26,27,28].map(i=>button('stage'+i,allModes[stages[i][0]])).join('')+'</div>';
}
function skillCards(profile){
 return '<div class="profilebox"><h3>八项能力</h3><small>每项按最近 30 次新题判断计算独立正确率。关键巡盲练分开统计，横线表示还没有记录。</small><div class="skills">'+profile.map(s=>{
  const l=s.misses[0],f=l?diagnose(l,s.id):'';
  return '<div class="skill"><div><b>'+s.name+'</b><strong>'+(s.n?s.pct+'%':'—')+'</strong></div><progress class="weak-progress" max="100" value="'+(s.pct||0)+'"></progress>'+
   '<small>独立 '+s.hits+' / '+s.n+(s.blind?'　盲练 '+s.blindHits+' / '+s.blind:'')+'</small>'+
   '<p>'+(f?'上次未通过 · '+f:skillGoals[s.id])+'</p>'+button('skill'+s.id,'专项练习 '+icon('arrow'))+'</div>';
 }).join('')+'</div></div>';
}
function planView(){
 const profile=skillProfile(logs,growth.checks);
 const due=mistakes().filter(l=>reviewState(l).due<=dayNumber());
 const completed=today(),done=completed.length;
 const prior=skillProfile(logs.filter(l=>growthDay(l.time)<dayNumber()),growth.checks.filter(c=>growthDay(c.time)<dayNumber()));
 const ranked=prior.slice().sort((a,b)=>b.priority-a.priority||b.n-a.n);
 const use=new Set(),menu=[];
 // 固定当天的主目标，避免做对一题后训练计划整页重排。
 for(const s of ranked){
  if(!s.misses.length&&s.blind===s.blindHits)continue;
  const stage=planStage(s);
  if(!use.has(stage)){use.add(stage);menu.push([stage,'补强'+s.name,s.id])}
  if(menu.length===2)break;
 }
 const rotation=[[27,24,25,26,28],[36,29,30,31,39],[37,32,33,34,40],[36,35,38,39,41]];
 for(const stage of rotation[dayNumber()%rotation.length]){
  if(menu.length===5)break;
  if(!use.has(stage)){menu.push([stage,stage>=29?stages[stage][3]:['跟踪三家弃牌','拆顺刻，比较进张','用牌河判断是否退听','提前想好下一巡','计算点炮风险分界'][[27,24,25,26,28].indexOf(stage)]]);use.add(stage)}
 }
 const rows=menu.map(([stage,why,skill])=>{
  const n=completed.filter(l=>l.q.stage===stage).length;
  return '<div class="planline"><span><b>'+allModes[stages[stage][0]]+'</b><small>'+why+'</small></span><span>'+n+' / 2</span>'+button(skill!=null?'plan'+skill:'stage'+stage,n>=2?'加练':'练习','outline-dark')+'</div>';
 }).join('');
 const solved=logs.filter(l=>l.retry&&growthDay(l.time)===dayNumber()&&independent(l)).length;
 const game=simLogs.filter(l=>l.version===23&&growthDay(l.time)===dayNumber()).length;
 return '<section class="panel plan"><div class="planhead"><div><small>'+dayText(dayNumber())+' · 北京时间</small><h2>今日计划</h2></div>'+button('page0','回训练场','outline-dark')+'</div>'+
 '<p>每天约 30 分钟。优先复习到期错题，再完成五组专项和一局无提示沙盘。次日根据表现调整专项。</p>'+
 '<div class="planstart"><div><b>到期复习 · '+due.length+' 题</b><small>今日重练独立答对 '+solved+' 次</small></div>'+button(due.length?'due':'page1',due.length?'开始复习':'查看错题','chosen')+'</div>'+
 '<h3>专项练习</h3><small>每组建议做 2 道新题。今天已完成 '+done+' 道新题，含其他练习。</small>'+rows+
 '<div class="planline"><span><b>四人血战</b><small>今天已完整打完 '+game+' 局</small></span>'+button('simstart','开局','outline-dark')+button('rephome','复盘','outline-dark')+'</div>'+
 button('page10','查看个人教练报告','chosen')+skillCards(profile)+'</section>';
}

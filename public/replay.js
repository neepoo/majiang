'use strict';
// 每一帧只保存决策前的公开信息。事件线用于还原牌序，不参加当时的判题。
const repEventNames={draw:'摸',discard:'打',pong:'碰',gang:'明杠',angang:'暗杠',bugang:'补杠',robbed:'补杠被抢',self:'自摸',ron:'胡',rob:'抢杠胡',pass:'过'};
const repClaimNames=['过','碰','明杠','胡'];
const repLimit=20;
const repInt=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const repTile=t=>repInt(t,26);
const repTiles=ts=>Array.isArray(ts)&&ts.length<=108&&ts.every(repTile);
function repSeatsValid(seats,opening){
 return Array.isArray(seats)&&seats.length===4&&seats.every(p=>p&&
  (opening?p.missing===null:repInt(p.missing,2))&&repTiles(p.river)&&Array.isArray(p.melds)&&p.melds.length<=4&&
  p.melds.every(m=>repTiles(m)&&(m.length===3||m.length===4)&&m.every(t=>t===m[0]))&&
  Number.isSafeInteger(p.score)&&(p.win===null||repTile(p.win))&&typeof p.self==='boolean'&&(!p.self||p.win!=null)&&
  !('hand' in p||'drawn' in p));
}
function repPlayOptions(f){
 const state=simSnapshot(f),{hand,missing,melds}=state;
 const clear=hand.filter(t=>Math.floor(t/9)===missing);
 if(clear.length)return [...new Set(clear)];
 const picks=[...new Set(hand)];
 if(f.drawn!=null){
  if(splitWin(hand))picks.push(27);
  if(f.left){
   tally(hand).forEach((n,t)=>{if(n===4)picks.push(28+t)});
   for(const m of melds)if(m.tiles.length===3&&hand.includes(m.tiles[0]))picks.push(55+m.tiles[0]);
  }
 }
 return picks;
}
function repValidChoice(f,v){
 if(f.kind==='exchange'){
  return Array.isArray(v)&&v.length===3&&new Set(v).size===3&&v.every(i=>repInt(i,12))&&new Set(v.map(i=>Math.floor(f.hand[i]/9))).size===1;
 }
 if(f.kind==='missing')return repInt(v,2);
 return (f.kind==='claim'?f.options:repPlayOptions(f)).includes(v);
}
function repValidFrame(f,i,eventCount){
 if(!f||!repInt(f.turn,56)||!repInt(f.left,56)||!repInt(f.cursor,eventCount)||!repSeatsValid(f.players,i<2)||
    !repTiles(f.hand)||!(f.drawn===null||repTile(f.drawn)))return false;
 if(i<2?f.kind!==['exchange','missing'][i]:!['play','claim'].includes(f.kind))return false;
 if(i<2&&f.players.some(p=>p.river.length||p.melds.length||p.win!=null))return false;
 if(f.players[0].win!=null)return false;
 if(f.kind==='claim'&&(!repTile(f.tile)||!repInt(f.seat,3)||!f.seat||typeof f.rob!=='boolean'||
    !Array.isArray(f.options)||!f.options.includes(0)||!f.options.every(n=>repInt(n,3))))return false;
 if(f.kind==='claim'){
  const copies=tally(f.hand)[f.tile];
  if((f.options.includes(1)&&copies<2)||(f.options.includes(2)&&copies!==3))return false;
  if(!f.rob&&f.players[f.seat].river.at(-1)!==f.tile)return false;
 }
 const s=simSnapshot(f);
 if(s.hand.length+3*s.melds.length!==(f.kind==='play'?14:13)||f.kind!=='play'&&f.drawn!==null)return false;
 return Math.max(...tally(s.hand.concat(s.river,s.melds.flatMap(m=>m.tiles),f.rob?[f.tile]:[])))<=4&&repValidChoice(f,f.choice);
}
function validReplays(data){
 return Array.isArray(data)&&data.length<=repLimit&&data.every(g=>g&&repInt(g.time,8640000000000000)&&
  repInt(g.swap,2)&&['allwon','wall'].includes(g.reason)&&repSeatsValid(g.final,false)&&
  Array.isArray(g.events)&&g.events.length<=350&&g.events.every(e=>Array.isArray(e)&&e.length===4&&repInt(e[0],3)&&
   typeof e[1]==='string'&&Object.hasOwn(repEventNames,e[1])&&repTile(e[2])&&repInt(e[3],3))&&
  Array.isArray(g.frames)&&g.frames.length>=2&&g.frames.length<=180&&g.frames.every((f,i)=>repValidFrame(f,i,g.events.length))&&
  Array.isArray(g.keys)&&g.keys.length>0&&g.keys.length<=5&&g.keys.every(i=>repInt(i,g.frames.length-1))&&
  Array.isArray(g.attempts)&&g.attempts.length<=g.frames.length&&g.attempts.every(a=>a&&repInt(a.index,g.frames.length-1)&&
   repInt(a.time,8640000000000000)&&repValidChoice(g.frames[a.index],a.choice)));
}
let replays=[];
try{
 const data=JSON.parse(localStorage.getItem('quetang-replays')||'[]');
 if(validReplays(data))replays=data;
}catch{}
function repPersist(){
 try{
  localStorage.setItem('quetang-replays',JSON.stringify(replays));
  return true;
 }catch{return false}
}
function repKeyFrames(){
 // 优先需要动脑的选择，过手、退听和防守也值得重练。单一合法弃牌不入选。
 let d=0;
 const weighted=sim.frames.map((f,i)=>{
  let weight=0;
  if(f.kind==='play'){
   if(f.choice<27){
    const step=sim.history[d++];
    if(repPlayOptions(f).length>1){
     if(step.clearedMissing)weight=3;
     else if(sim.dealInEvents.some(e=>e.turn===f.turn&&e.tile===f.choice))weight=100;
     else if(step.trade||step.risk)weight=85;
     else if(step.ok===false)weight=55+Math.min(25,step.loss);
     else weight=step.defense?44:step.sh===0?32:20;
    }
   }else weight=f.choice===27?6:78;
  }else if(f.kind==='claim')weight=f.options.includes(3)?25:65;
  else weight=f.kind==='exchange'?12:sim.missingFeedback?.ok?18:60;
  return {i,weight};
 });
 return weighted.filter(x=>x.weight).sort((a,b)=>b.weight-a.weight).slice(0,5).map(x=>x.i).sort((a,b)=>a-b);
}
function saveReplay(summary){
 if(sim.endReason==='manual'||sim.frames.length<2)return;
 const game={time:summary.time,reason:sim.endReason,swap:sim.swapDir,events:sim.events,
  frames:sim.frames,final:simPublicSeats(),keys:repKeyFrames(),attempts:[]};
 if(!validReplays([game])){sim.replaySaved=false;return}
 replays=[game,...replays].slice(0,repLimit);
 while(replays.length>10&&JSON.stringify(replays).length>900000)replays.pop();
 sim.replaySaved=repPersist();
}
let repSession=null;
const repStage=f=>f.kind==='exchange'?'换三张':f.kind==='missing'?'定缺':'第 '+f.turn+' 巡 · '+(f.kind==='claim'?'响应':'出牌');
const repCompound=ts=>ts.map(label).join('、');
function repActionName(f,pick){
 if(f.kind==='exchange')return '换出 '+repCompound(pick.map(i=>f.hand[i]));
 if(f.kind==='missing')return '缺'+suits[pick];
 if(f.kind==='claim')return repClaimNames[pick];
 if(pick===27)return '自摸';
 if(pick>27)return (pick<55?'暗杠 ':'补杠 ')+label(pick<55?pick-28:pick-55);
 return '打 '+label(pick);
}
function repCoach(f,pick){
 const st=simSnapshot(f),{hand,missing,melds,river}=st;
 if(f.kind==='exchange'){
  const example=aiPickExchange(hand);
  const weakest=rankMissingSuits(hand).find(x=>x.cnt>=3);
  return {text:'先看张数和搭子质量。'+suits[weakest.s]+'门有 '+weakest.cnt+' 张，'+weakest.tag+'。按保留顺刻和两面的思路，可试换出 '+repCompound(example)+'。换牌效果还取决于收到的三张。'};
 }
 if(f.kind==='missing'){
  const ranked=rankMissingSuits(hand);
  return {text:'按张数与拆搭损失估算，优先缺'+suits[ranked[0].s]+'。'+ranked.map(r=>suits[r.s]+' '+r.cnt+' 张，'+r.tag+'，代价 '+r.cost).join('。')+'。代价越小越优先考虑。'};
 }
 if(f.kind==='claim'){
  const tips=[];
  if(f.options.includes(3))tips.push('此刻可以'+(f.rob?'抢杠':'')+'胡牌，放过后还要承担等牌与点炮风险。');
  if(f.options.includes(1)){
   const rest=removeTiles(hand,[f.tile,f.tile]);
   const pub=river.concat(melds.flatMap(m=>m.tiles));
   const pass=drawProgress(tally(hand),missing,tally(hand.concat(pub)),melds.length);
   // 对方的来牌已在牌河，只需把手里被碰走的两张移入已见区。
   const best=analyze(rest,missing,pub.concat(f.tile,f.tile),melds.length+1)[0];
   const effect=r=>r.sh===0?'听牌，'+r.total+' 张可胡':r.sh+' 向听，'+r.total+' 张有效进张';
   tips.push('过牌维持 '+effect(pass)+'。碰后打 '+label(best.tile)+' 可到 '+effect(best)+'。碰后固定一副，不能再做七对。');
  }
  if(f.options.includes(2))tips.push('明杠可收 2 倍，还要考虑补牌和杠上炮。');
  return {text:tips.join('')};
 }
 if(pick===27)return {text:'手牌已能自摸。按本桌规则，仍在场的每位对手都要支付相应倍数。'};
 if(pick>27){
  const gang=pick<55?pick-28:pick-55;
  const seen=hand.concat(river,melds.flatMap(m=>m.tiles));
  const before=waits(f.hand,seen,missing);
  const after=waits(removeTiles(hand,Array(pick<55?4:1).fill(gang)),seen,missing);
  return {text:'本巡摸牌前，'+summaryOuts(before)+'。杠后补牌前，'+summaryOuts(after)+'。'+(pick<55?'暗杠把四张固定成一副，不能再走七对。':'补杠要防抢杠胡。')};
 }
 const step=simDecision(f,pick);
 let text=step.note;
 if(repPlayOptions(f).includes(27))text+='此刻也可直接自摸。';
 return {text,skill:3,ok:step.ok};
}
function repTable(players){
 return '<div class="seat-grid">'+players.slice(1).map((p,i)=>'<div class="seat-card'+(p.win==null?'':' won')+'">'+
  '<div class="seat-head"><b>'+seatNames[i+1]+'</b><em>缺'+suits[p.missing]+'</em>'+
  (p.win!=null?'<span class="won-tag">'+(p.self?'自摸':'胡')+label(p.win)+'</span>':'')+'<span>'+p.score+' 倍</span></div>'+
  (p.melds.length?'<div class="seat-melds">'+p.melds.map(m=>'<span class="meld-xs">'+m.map(t=>tile(t,'xs')).join('')+'</span>').join('')+'</div>':'')+
  '<div class="seat-river">'+(p.river.map(t=>tile(t,'xs')).join('')||'<small>暂无弃牌</small>')+'</div></div>').join('')+'</div>';
}
function repTimeline(g,end){
 if(!end)return '';
 return '<details class="rep-log"><summary>公开动作 · '+end+' 次</summary><ol>'+g.events.slice(0,end).map(([s,k,t,from])=>
  '<li>'+seatNames[s]+' '+repEventNames[k]+' '+label(t)+(s!==from?'（来自'+seatNames[from]+'）':'')+'</li>').join('')+'</ol></details>';
}
function repList(){
 return '<section class="panel rep-home"><h2>对局复盘</h2>'+
  '<p>重回当时的牌桌，先独立决策，再看原来的选择。只记录完整结束的沙盘，根据存储用量保留最近 10–'+repLimit+' 局。</p>'+
  (replays.length?replays.map((g,i)=>{
   const done=g.keys.filter(k=>g.attempts.some(a=>a.index===k)).length;
   return '<div class="entry"><span><b>'+new Date(g.time).toLocaleString()+'</b><small>'+g.frames.length+' 次操作 · 关键巡已练 '+done+'/'+g.keys.length+'</small></span>'+
    '<div class="rep-actions">'+button('repopen'+i,'查看全局','outline-dark')+button('repquick'+i,'盲练关键巡','chosen')+'</div></div>';
  }).join(''):'<p>还没有完整对局。打完一局后，就能在这里练习当时的选择。</p>')+
  '<div class="rep-actions">'+button('simstart','开始沙盘','primary')+button('page0','返回训练场','outline-dark')+'</div></section>';
}
function repOverview(g){
 const summary=g.final.map((p,i)=>seatNames[i]+' '+(p.score>0?'+':'')+p.score+' 倍'+(p.win==null?'':' · '+(p.self?'自摸':'胡')+label(p.win))).join('　');
 return '<section class="panel rep-home"><div class="rep-head"><h2>完整对局复盘</h2>'+button('rephome','全部对局','outline-dark')+'</div>'+
  '<p>'+new Date(g.time).toLocaleString()+' · '+g.frames.length+' 次操作 · '+g.keys.length+' 个关键选择</p>'+
  '<div class="rep-actions">'+button('repbegin','盲练关键巡','primary')+button('repreveal',repSession.reveal?'隐藏原打法':'揭晓战报','outline-dark')+'</div>'+
  (repSession.reveal?'<div class="az-result"><b>'+(g.reason==='wall'?'牌墙摸完':'血战结束')+'</b><p>'+summary+'</p>'+repTable(g.final)+repTimeline(g,g.events.length)+'</div>':'<p>结果和后续摸牌已隐藏。可以任选一手重练。</p>')+
  g.frames.map((f,i)=>{
   const a=g.attempts.find(x=>x.index===i);
   return '<div class="entry"><span><b>'+repStage(f)+'</b>'+(g.keys.includes(i)?' · 关键选择':'')+
   (f.kind==='claim'?'<small>'+seatNames[f.seat]+(f.rob?' 补杠 ':' 打出 ')+label(f.tile)+'</small>':'')+
   (repSession.reveal?'<small>原来'+repActionName(f,f.choice)+(a?'，上次重练'+repActionName(f,a.choice):'')+'</small>':a?'<small>练过</small>':'')+
   '</span>'+button('repview'+i,'重练','chosen')+'</div>';
  }).join('')+'</section>';
}
function repReveal(f,pick){
 const original=repActionName(f,f.choice),now=repActionName(f,pick);
 let html='<div class="feedback rep-feedback"><h3>重练选了'+now+'</h3><p>原来'+original+'</p><p>'+repCoach(f,pick).text+'</p>';
 if(now!==original)html+='<p>回看原打法 · '+repCoach(f,f.choice).text+'</p>';
 const state=simSnapshot(f);
 if(f.kind==='play'&&pick<27&&!state.hand.some(t=>Math.floor(t/9)===state.missing)&&!splitWin(state.hand)){
  const ranked=analyze(state.hand,state.missing,state.river.concat(state.melds.flatMap(m=>m.tiles)),state.melds.length);
  const mine=ranked.find(r=>r.tile===pick),other=ranked.find(r=>r.tile!==pick&&r.tile===f.choice)||ranked.find(r=>r.tile!==pick);
  if(other)html+=routeCards(state,[mine,other],false);
 }
 if(f.kind==='play'||f.kind==='missing')html+=button('repaz','带到复盘分析台','outline');
 return html+'</div>';
}
function repExercise(g){
 const {index,series,pick,answered}=repSession,f=g.frames[index];
 const opening=f.kind==='exchange'||f.kind==='missing';
 const me=f.players[0],exchange=f.kind==='exchange';
 const labelTurn=series?'关键选择 '+(g.keys.indexOf(index)+1)+' / '+g.keys.length:'单手重练';
 const title=exchange?'换出哪三张？':opening?'换牌后定缺哪门？':f.kind==='play'?'轮到你，怎么打？':seatNames[f.seat]+(f.rob?' 补杠 ':' 打出 ')+label(f.tile)+'，怎么选？';
 const choices=f.kind==='play'?repPlayOptions(f):f.kind==='claim'?f.options:[0,1,2];
 const tbtn=v=>button('reppick'+v,repActionName(f,v),v===pick?'picked':'',answered?'disabled':'');
 const hand=f.hand.concat(f.drawn==null?[]:[f.drawn]);
 const handHtml=hand.map((t,i)=>{
  if(f.kind==='claim'||f.kind==='missing')return tile(t);
  const v=exchange?i:t;
  const selected=exchange?pick?.includes(i):pick===v;
  const disabled=answered||(!exchange&&!choices.includes(t));
  return button('reppick'+v,face(t),'tile'+(selected?' selected':'')+(i===f.hand.length?' drawn-tile':''),'aria-label="'+label(t)+'" aria-pressed="'+!!selected+'" '+(disabled?'disabled':''));
 }).join('');
 return '<section class="desk rep-desk"><div class="meta"><span>'+labelTurn+' · '+repStage(f)+'</span>'+button('repback','对局目录','mini-btn')+'</div><h2>'+title+'</h2>'+
  (opening?'<p>'+['顺时针','逆时针','对家互换'][g.swap]+(exchange?' · 请选择同门三张':' · 收到 '+repCompound(repReceived(g)))+'</p>':
  '<p>余墙 '+f.left+' 张　·　定缺 '+suits[me.missing]+'　·　已胡 '+f.players.filter(p=>p.win!=null).length+' 家　·　净得 '+me.score+' 倍</p>'+
  repTable(f.players)+'<div class="river compact-river"><small>我的牌河</small>'+(me.river.map(t=>tile(t,'xs')).join('')||'暂无')+'</div>'+
  (me.melds.length?'<div class="river compact-river"><small>我的副露</small>'+me.melds.map(m=>'<span class="meld-xs">'+m.map(t=>tile(t,'xs')).join('')+'</span>').join('')+'</div>':'')+repTimeline(g,f.cursor))+
  '<div class="hand sim-hand">'+handHtml+'</div>'+
  (!exchange?'<div class="options">'+choices.filter(v=>f.kind!=='play'||v>=27).map(tbtn).join('')+'</div>':'')+
  (answered?repReveal(f,pick)+'<div class="actions">'+button('repnext',series&&index!==g.keys.at(-1)?'下一关键巡':'回到对局目录','primary')+'</div>':
   button('repconfirm','确认选择'+(exchange?' '+(pick?.length||0)+'/3':''),'primary',repValidChoice(f,pick)?'':'disabled'))+
  (repSession.failed?'<p>存储空间不足，本次重练仅在当前页面保留。</p>':'')+'</section>';
}
function repReceived(g){
 const [first,second]=g.frames;
 return removeTiles(second.hand,first.hand.filter((_,i)=>!first.choice.includes(i)));
}
function replayView(){
 const g=replays[repSession?.game];
 if(!g)return repList();
 return repSession.index==null?repOverview(g):repExercise(g);
}
function replayAction(a,i){
 page=8;
 if(a==='rephome')repSession=null;
 if(a==='repopen'||a==='repquick')repSession={game:i||0};
 const g=replays[repSession?.game];
 if(g){
  const s=repSession;
  const start=(index,series)=>{repSession={game:s.game,index,series,pick:null,answered:false}};
  if(a==='repback')start(null,false);
  if(a==='repreveal')s.reveal=!s.reveal;
  if(a==='repbegin'||a==='repquick')start(g.keys[0],true);
  if(a==='repview'&&g.frames[i])start(i,false);
  const f=g.frames[s.index];
  if(f){
   if(a==='reppick'&&!s.answered){
    if(f.kind==='exchange'){
     let picks=s.pick||[];
     if(picks.length&&Math.floor(f.hand[picks[0]]/9)!==Math.floor(f.hand[i]/9))picks=[];
     if(picks.includes(i))picks=picks.filter(n=>n!==i);
     else if(picks.length<3)picks.push(i);
     s.pick=picks;
    }else s.pick=i;
   }
   if(a==='repconfirm'&&!s.answered&&repValidChoice(f,s.pick)){
    const first=!g.attempts.some(r=>r.index===s.index);
    const feedback=repCoach(f,s.pick);
    s.answered=true;
    g.attempts=g.attempts.filter(r=>r.index!==s.index);
    g.attempts.push({index:s.index,choice:s.pick,time:Date.now()});
    s.failed=!repPersist();
    if(first&&typeof feedback.ok==='boolean'&&typeof trackReview==='function')trackReview(feedback.skill,feedback.ok);
   }
   if(a==='repnext'&&s.answered)start(s.series?g.keys[g.keys.indexOf(s.index)+1]:null,s.series);
   if(a==='repaz'&&s.answered){
    const snap=simSnapshot(f);
    if(f.kind==='missing')snap.missing=s.pick;
    if(f.kind==='play'&&s.pick<27)snap.discard=s.pick;
    return loadAnalyzerSnapshot(snap);
   }
  }
 }
 render();
 if(a!=='reppick'&&typeof window!=='undefined'){
  if(a==='repconfirm')document.querySelector('.rep-feedback')?.scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
 }
}

'use strict';
// 专用的公开动作暂停点。一次只推进一个动作，决定和摸牌都在继续后发生。
// 快进沿用同步路径。观察题不消耗牌局随机数，不改动任何手牌和牌墙。
const liveModes=['教学','实战','考试'];
const liveSpeeds=['快进','快速','标准','手动'];
const liveKinds={missing:'记定缺',who:'记出牌',count:'算余张',pong:'记副露',risk:'读风险'};
let liveTimer;
function validLiveRecall(list){
 return Array.isArray(list)&&list.length<=56&&list.every(x=>x&&typeof x.kind==='string'&&Object.hasOwn(liveKinds,x.kind)&&
   (x.ok===null||typeof x.ok==='boolean')&&Number.isInteger(x.turn)&&x.turn>=1&&x.turn<=56);
}
function liveSettings(old){
 clearTimeout(liveTimer);
 return {speed:old?.live?.speed??(typeof document==='undefined'?0:2),ask:old?.live?.ask??true,
  assisted:false,recall:[],resume:null,quiz:null,cursor:0};
}
function liveSchedule(){
 clearTimeout(liveTimer);
 const current=sim;
 if(!current||page!==6||current.phase!=='watch'||typeof document==='undefined'||document.hidden)return;
 const ms=[0,680,1500,0][current.live.speed];
 if(!ms)return;
 liveTimer=setTimeout(()=>{
  if(page===6&&sim===current&&sim.phase==='watch'&&!document.hidden)liveContinue();
 },ms);
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',liveSchedule);
function livePause(resume){
 if(!sim.live.speed)return false;
 sim.live.resume=resume;
 sim.live.cursor=sim.events.length;
 sim.phase='watch';
 render();
 return true;
}
function liveContinue(){
 if(sim.phase!=='watch'||!sim.live.resume)return;
 clearTimeout(liveTimer);
 const resume=sim.live.resume;
 sim.live.resume=null;
 sim.phase='play';
 resume();
}
function liveMemory(kind){
 const u=sim.players[0],opps=sim.players.slice(1),who=opps[(sim.round+sim.live.recall.length)%3];
 const discards=sim.events.filter(e=>e[0]&&e[1]==='discard');
 const recent=discards.slice(-3);
 const choices=seatNames.slice(1);
 const melds=opps.flatMap(p=>p.melds.map(m=>({p,t:m.tiles[0]})));
 if(kind==='missing')return {kind,title:who.name+'定缺哪一门？',opts:[...suits],answer:who.missing,
  note:opps.map(p=>p.name+'缺'+suits[p.missing]).join('，')+'。记住三家各自不能接炮的花色。'};
 if(kind==='who'&&recent.length){
  const offset=sim.round%recent.length,[s,,t]=recent[recent.length-1-offset];
  return {kind,title:'只看对手，倒数第 '+(offset+1)+' 次打出的 '+label(t)+' 来自哪家？',opts:choices,answer:s-1,
   note:'对手最近出牌依次为 '+recent.map(([seat,,x])=>seatNames[seat]+label(x)).join(' → ')+'。被碰走的牌也算一次出牌。'};
 }
 if(kind==='count'&&recent.length){
  const t=recent[sim.round%recent.length][2];
  const hands=tally(u.hand)[t],river=tally(sim.players.flatMap(p=>p.river))[t];
  const shown=tally(sim.players.flatMap(p=>p.melds.flatMap(m=>m.tiles).concat(p.won&&p.winFrom===p.seat?[p.winTile]:[])))[t];
  const answer=4-hands-river-shown;
  return {kind,title:'全桌可见信息加自己的手牌，'+label(t)+' 还剩几张未见？',opts:['0','1','2','3','4'],answer,
   note:'4 − 手牌 '+hands+' − 牌河 '+river+' − 副露和公开自摸张 '+shown+' = '+answer+' 张未见。碰走的牌已移出牌河，未见的牌可能在别人手里。'};
 }
 if(kind==='pong'&&melds.length){
  const {p,t}=melds[sim.round%melds.length];
  return {kind,title:'哪家碰或杠了 '+label(t)+'？',opts:choices,answer:p.seat-1,
   note:'三家副露有 '+melds.map(x=>x.p.name+label(x.t)).join('、')+'。先记花色，再记数字。'};
 }
 if(kind==='risk'){
  const active=opps.filter(p=>!p.won);
  const threats=active.filter(p=>p.melds.some((m,i)=>p.melds.slice(i+1).some(n=>Math.floor(m.tiles[0]/9)===Math.floor(n.tiles[0]/9))));
  if(active.length&&threats.length===1){
   const p=threats[0];
   return {kind,title:'仍在场的对手中，谁已亮出至少两副同门牌？',opts:choices,answer:p.seat-1,
    note:p.name+'已亮出 '+p.melds.map(m=>label(m.tiles[0])).join('、')+'。同门多碰是做清一色的线索，不能据此断言他已听牌。'};
  }
  const s=sim.round%3;
  const spared=active.filter(p=>p.missing===s);
  return {kind,title:'只看定缺，打'+suits[s]+'子肯定不能点给几个仍在场的对手？',opts:['0 家','1 家','2 家','3 家'],answer:spared.length,
   note:(active.map(p=>p.name+'缺'+suits[p.missing]).join('，')||'其余玩家均已胡牌')+'。只计还未胡的玩家，不能根据定缺判断其他人是否已听。'};
 }
 return null;
}
function liveAsk(resume){
 const live=sim.live,turn=sim.round,interval=sim.mode===1?3:2;
 if(!live.speed||!live.ask||!turn||turn%interval||live.recall.some(a=>a.turn===turn))return false;
 const usage=k=>live.recall.filter(r=>r.kind===k).length;
 const quiz=Object.keys(liveKinds).sort((a,b)=>usage(a)-usage(b)).map(liveMemory).find(Boolean);
 if(!quiz)return false;
 live.quiz=quiz;live.resume=resume;
 sim.phase='quiz';render();
 return true;
}
function liveQuizView(){
 const q=sim.live.quiz,answered=q.pick!=null;
 return '<section class="desk live-quiz"><div class="meta"><span>第 '+sim.round+' 巡 · '+liveKinds[q.kind]+'</span>'+
 '<span>牌河已遮住</span></div><h2>'+q.title+'</h2><p>先回忆刚才的牌桌，本题不消耗摸牌机会。</p>'+
 '<div class="options">'+q.opts.map((o,i)=>button('simanswer'+i,o,answered&&i===q.answer?'picked':'',answered?'disabled':'')).join('')+'</div>'+
 (answered?'<div class="feedback"><h3>'+(q.pick===q.answer?'正确':'你选了 '+q.opts[q.pick]+'，答案是 '+q.opts[q.answer])+'</h3><p>'+q.note+'</p></div>'+
  button('simresume','继续摸牌','primary'):button('simskip','跳过这题','outline'))+'</section>';
}
function liveOptions(setup){
 const live=sim.live;
 const toggle=(prefix,i,title,on)=>button(prefix+i,title,'mini-btn'+(on?' on':''),'aria-pressed="'+on+'"');
 const intro=['显示手牌点评，每两巡抽问一次。','隐藏听口与提示，每三巡抽问一次。','全局关闭教练提示，每两巡抽问，跳过单列。'][sim.mode];
 return '<div class="live-options">'+(setup?'<div>'+liveModes.map((name,i)=>toggle('simmode',i,name,i===sim.mode)).join('')+'</div>':'<b>'+liveModes[sim.mode]+'局</b>')+
  '<div>'+liveSpeeds.map((name,i)=>toggle('simspeed',i,name,i===live.speed)).join('')+'</div>'+
  (live.speed&&sim.mode!==2?toggle('simrecall',0,live.ask?'遮河抽问开':'遮河抽问关',live.ask):'')+
  '</div>'+(setup?'<p class="live-intro">'+(live.speed?(live.ask?intro:'本局不抽问，可随时开启。'):'快进会直接走到你的决定，暂停遮河抽问。')+'</p>':'');
}
function liveEventBar(){
 const watch=sim.phase==='watch',last=sim.events.at(-1);
 const faceUp=watch&&last&&last[0]&&last[1]==='discard';
 return liveOptions(false)+'<div class="sim-event live-event" role="status">'+(faceUp?tile(last[2],'xs'):'')+
 '<span>'+sim.lastEvent+'</span>'+(watch?button('simstep',sim.live.speed===3?'下一步 →':'跳到下一步','mini-btn'):'')+'</div>';
}
function liveSummary(mode,recall){
 if(mode==null||!recall)return '';
 const answered=recall.filter(x=>x.ok!=null),hits=answered.filter(x=>x.ok).length;
 return '<div class="live-summary"><b>'+liveModes[mode]+'局 · 遮河抽问</b>'+
 (recall.length?'　答对 '+hits+' / '+answered.length+'　跳过 '+(recall.length-answered.length)+
 '<div>'+recall.map(x=>'<span>第 '+x.turn+' 巡 '+liveKinds[x.kind]+' · '+(x.ok==null?'跳过':x.ok?'正确':'需复习')+'</span>').join('')+'</div>':'　无抽问')+'</div>';
}
function liveAction(a,i){
 if(!sim)return false;
 const live=sim.live;
 if(a==='simmode'&&sim.phase==='exchange'&&liveModes[i]){
  sim.mode=i;sim.coach=i===0;
  if(i===2){live.ask=true;if(!live.speed)live.speed=2}
 }else if(a==='simspeed'&&liveSpeeds[i]&&sim.phase!=='quiz'){
  live.speed=i;
  if(i===0&&sim.phase==='watch'){liveContinue();return true}
 }else if(a==='simrecall'&&sim.mode!==2)live.ask=!live.ask;
 else if(a==='simstep'){liveContinue();return true}
 else if(sim.phase==='quiz'){
  const quiz=live.quiz;
  if(a==='simanswer'&&quiz.pick==null&&i>=0&&i<quiz.opts.length){
   quiz.pick=i;
   live.recall.push({kind:quiz.kind,ok:i===quiz.answer,turn:sim.round});
  }else if(a==='simskip'&&quiz.pick==null||a==='simresume'&&quiz.pick!=null){
   if(quiz.pick==null)live.recall.push({kind:quiz.kind,ok:null,turn:sim.round});
   live.quiz=null;sim.phase='watch';liveContinue();return true;
  }else return true;
 }else return false;
 render();
 return true;
}

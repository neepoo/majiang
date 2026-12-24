'use strict';
// 37 至 39 关。种子只生成当时可见的牌面与未展示的后续摸牌，选牌后才评价。
let rdRun,rdTimer;
const rdLabels=['过','碰','明杠'];
const rdCache=new WeakMap();
const rdRange=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
function read24Task(mode,level=0,roll=random){
 return rdBuild(mode,level,roll(2147483647));
}
function rdBuild(mode,level,seed){
 const roll=seeded(seed),base={mode,level,seed},pool=tablePack();
 const pick=arr=>arr[roll(arr.length)];
 const take=filter=>tableTake(pool,pick(pool.filter(filter)));
 const missing=roll(3);
 if(mode===24){
  // 上家刚出的牌同时放在牌河。碰、杠时移入本人的副露，再计算已见张数。
  const count=roll(2)?2:3;
  for(;;){
   const pack=tablePack();
   const claim=pick(pack.filter(t=>tableSuit(t)!==missing));
   for(let i=0;i<=count;i++)tableTake(pack,claim);
   const available=pack.filter(t=>t!==claim&&tableSuit(t)!==missing);
   const hand=sortHand(Array(count).fill(claim).concat(deal(available,13-count,roll)));
   if(splitWin(hand.concat(claim)))continue;
   for(const t of hand)if(t!==claim)tableTake(pack,t);
   const river=deal(pack,5+level*7+roll(6),roll).concat(claim);
   return {...base,missing,hand,river,claim,count,next:deal(pack,5,roll)};
  }
 }
 const memory=mode===22,rounds=level+2;
 const seats=[],events=[];
 const suspect=memory?2:roll(4),out=!memory&&roll(3)===0?roll(3):-1;
 for(let i=0;i<3;i++){
  const lack=roll(3),first=(lack+1+roll(2))%3,second=3-lack-first;
  const groups=i===suspect?[first,first]:roll(2)?[first,second]:[first];
  const pongs=groups.map(s=>{
   const supply=tally(pool);
   const t=take(t=>tableSuit(t)===s&&supply[t]>=3);
   tableTake(pool,t);tableTake(pool,t);
   return t;
  });
  seats.push({lack,pongs});
 }
 const claimed=memory?roll(rounds)*3+1:-1;
 // 在对家打出时先放进牌河，下一步上家碰走并打牌。被碰的牌只在碰牌里计数一次。
 for(let i=0;i<rounds*3;i++){
  const seat=seats[i%3],postPong=memory&&i===claimed+1;
  const early=i<3&&!postPong&&roll(2);
  events.push(i===claimed?seats[2].pongs.at(-1):take(t=>early?tableSuit(t)===seat.lack:!postPong||tableSuit(t)!==seat.lack));
 }
 const river=tableMelds(seats).concat(events.filter((_,i)=>i!==claimed));
 const hand=sortHand(deal(pool.filter(t=>tableSuit(t)!==missing),13,roll));
 const x={...base,missing,hand,river,seats,rounds,events,claimed,out};
 if(memory){
  for(const t of hand)tableTake(pool,t);
  const draws=deal(pool.filter(t=>tableSuit(t)!==missing),rounds,roll);
  const candidates=events.map((t,i)=>i).filter(i=>{
   const j=i-i%3;
   return events.slice(j,j+3).filter(t=>t===events[i]).length===1;
  });
  const idx=candidates.length?pick(candidates):claimed;
  const who=candidates.length?idx%3:1;
  const target=roll(3)===0?events[claimed]:pick(events.concat(draws));
  const seat=roll(3),count=4-tally(hand.concat(river,draws))[target];
  return {...x,draws,idx,seat,target,askClaim:!candidates.length,answers:[who,count,seats[seat].lack]};
 }
 // 只在仍对局的玩家中比较，若证据不足可以选“没有”。
 const active=seats.filter((_,i)=>i!==out);
 const common=active.every(p=>p.lack===active[0].lack)?active[0].lack:3;
 const watch=suspect===out?3:suspect;
 const seat=pick([0,1,2].filter(i=>i!==out)),op=seats[seat],t=pick(op.pongs);
 const cases=[
  [tableSeats[seat]+'不能胡'+suits[op.lack]+'子',0,'定缺公开，对这家是硬约束。'],
  [tableSeats[seat]+'已经听牌',2,'只能看到副露和牌河，看不到暗手是否已经听牌。'],
  [tableSeats[seat]+'打过的牌以后一定安全',2,'旧弃牌只能描述过去，对手之后可以换听。'],
  [tableSeats[seat]+'已经碰牌，不能再做七对',0,'七对要求门清，明碰后不能保留这条路线。'],
  [tableSeats[seat]+'碰了 '+label(t)+'，可能想靠碰牌加快进度',1,'碰牌固定一组面子，也可能是在做对对胡。只能推测意图。'],
  [tableSeats[seat]+'碰了 '+label(t)+'，也许想做对对胡',1,'碰牌与对对胡相容，剩余手牌的组合仍不确定。']
 ];
 if(watch!==3)cases.push([tableSeats[watch]+'可能在做清一色',1,'同门两碰支持这个推测，暗手仍可能有其他花色。']);
 const [statement,category,why]=pick(cases);
 return {...x,statement,why,answers:[watch,common,category]};
}
function rdNotes(x,discards=[]){
 if(x.mode===22){
  const hand=tableHand(x,discards),t=x.target;
  const ns=[hand,discards,tableMelds(x.seats),x.events.filter((_,i)=>i!==x.claimed)].map(a=>tally(a)[t]);
  const start=x.idx-x.idx%3,round=x.events.slice(start,start+3);
  return [
   [x.askClaim?'被上家碰走的那张牌是谁打出的？':'第 '+(1+start/3)+' 巡谁打了 '+label(x.events[x.idx])+'？',tableSeats,'这一巡下、对、上依次打了 '+round.map(label).join('、')+'。'],
   [label(t)+' 还有几张未见？',Array.from({length:5},(_,n)=>n+' 张'),'4 − 手牌 '+ns[0]+' − 自己弃牌 '+ns[1]+' − 三家碰牌 '+ns[2]+' − 三家牌河 '+ns[3]+' = '+x.answers[1]+' 张未见。对家被碰走的 '+label(x.events[x.claimed])+' 只在上家的碰牌里算一次。'],
   [tableSeats[x.seat]+' 定缺哪门？',[...suits],x.seats.map((p,i)=>tableSeats[i]+'缺'+suits[p.lack]).join('、')+'。']
  ];
 }
 const watch=x.answers[0],desc=x.seats.map((p,i)=>tableSeats[i]+(x.out===i?'已胡':('缺'+suits[p.lack]))).join('、');
 return [
  ['谁仍在场且已有至少两副同门碰牌？',[...tableSeats,'没有'],watch===3?'在场玩家中没有同门两碰。仍不能排除暗手在做清一色。':tableSeats[watch]+'碰了 '+x.seats[watch].pongs.map(label).join('、')+'。打这门要多想一步，但不能认定对方一定做清一色。'],
  ['只看定缺，打哪一门能保证不点给所有在场对手？',[...suits,'没有共同安全门'],desc+'。只有所有在场对手都缺同一门，才能凭定缺给出全门保证。'],
  [x.statement+'。这句话属于哪一类？',['确定事实','有依据的推测','证据不足的断言'],x.why]
 ];
}
function rdClaimBase(x,action){
 let hand=x.hand.slice(),river=x.river.slice(),locked=[];
 if(action){
  const n=action===1?2:3;
  river.pop();
  for(let j=0;j<n;j++)hand=without(hand,x.claim);
  locked=Array(n+1).fill(x.claim);
 }
 return {hand,river,locked,missing:x.missing};
}
const rdVisible=st=>st.river.concat(st.locked);
const rdRank=st=>analyze(st.hand,st.missing,rdVisible(st),Number(!!st.locked.length),st.locked);
function rdDecisions(x){
 const options=rdLabels.slice(0,x.count).map((name,i)=>{
  const st=rdClaimBase(x,i);
  if(i===1){
   const ranked=rdRank(st);
   return {name, ...ranked[0],best:sequenceTies(ranked)};
  }
  return {name,...drawProgress(tally(st.hand),x.missing,tally(st.hand.concat(rdVisible(st))),Number(!!i),st.locked)};
 });
 const sorted=options.slice().sort((a,b)=>a.sh-b.sh||b.total-a.total);
 const equal=options.flatMap((p,i)=>p.sh===sorted[0].sh&&p.total===sorted[0].total?[i]:[]);
 return {options,best:equal.includes(2)?[2]:equal,equal};
}
function rdSpot(x,picks){
 const action=picks[0],st=rdClaimBase(x,action);
 const drew=action!==1;
 if(drew)st.hand.push(x.next[0]);
 if(picks.length>1){
  st.hand=sortHand(without(st.hand,picks[1]));
  const k=Number(drew);
  st.river.push(picks[1],...x.next.slice(k,k+3));
  st.hand.push(x.next[k+3]);
 }
 const force=st.hand.find(t=>tableSuit(t)===st.missing);
 const win=force==null&&!!splitWin(st.hand);
 return {...st,force,win,drew:drew||picks.length>1};
}
function rdActionBest(st){
 if(st.win)return [27];
 if(st.force!=null)return [st.force];
 return sequenceTies(rdRank(st));
}
function read24Best(x){
 if(x.mode!==24)return (x.draws||[]).concat(x.answers).join(',');
 const p=[rdDecisions(x).best[0]];
 while(p.length<3&&p.at(-1)!==27)p.push(rdActionBest(rdSpot(x,p))[0]);
 return p.join(',');
}
function rdGrades(x,v){
 const cached=rdCache.get(x);
 if(cached?.v===v)return cached;
 const p=String(v).split(',').map(Number),steps=[];
 if(x.mode===24){
  const choice=rdDecisions(x);
  steps.push({...choice,skill:5,ok:choice.best.includes(p[0])});
  for(let i=1;i<p.length;i++){
   const st=rdSpot(x,p.slice(0,i)),best=rdActionBest(st);
   steps.push({st,best,skill:st.win?4:3,ok:best.includes(p[i]),forced:st.force!=null});
  }
 }else{
  const answers=p.slice(-3);
  x.answers.forEach((n,i)=>steps.push({ok:n===answers[i],skill:x.mode===22?[0,1,0][i]:6}));
 }
 const scores=steps.filter(s=>!s.forced).map(s=>[s.skill,s.ok]);
 const g={steps,scores,v};rdCache.set(x,g);
 return g;
}
function read24Skills(x,v){
 return x.measured===v&&x.rdScore?x.rdScore:rdGrades(x,v).scores;
}
function read24Correct(x,v){
 return rdLegal(x,v)&&rdGrades(x,v).steps.every(s=>s.ok);
}
function rdLegal(x,v){
 if(typeof v!=='string'||!/^\d{1,2}(,\d{1,2}){1,6}$/.test(v))return false;
 const p=v.split(',').map(Number);
 if(x.mode===24){
  if(p.length>3||p[0]>=x.count||p.length===2&&p[1]!==27||p.length===3&&p[1]===27)return false;
  return p.slice(1).every((t,i)=>{
   const st=rdSpot(x,p.slice(0,i+1));
   return st.win?t===27:st.force!=null?t===st.force:st.hand.includes(t);
  });
 }
 const n=x.draws?.length||0;
 if(p.length!==n+3)return false;
 if(!p.slice(0,n).every((t,i)=>tableHand(x,p.slice(0,i)).concat(x.draws[i]).includes(t)))return false;
 return p.slice(n).every((v,i)=>v<(x.mode===22?[3,5,3]:[4,4,3])[i]);
}
function validRead24(x,v){
 if(![22,23,24].includes(x.mode)||!rdRange(x.level,3)||!rdRange(x.seed,2147483647))return false;
 const expected=rdBuild(x.mode,x.level,x.seed);
 if(!Object.keys(expected).every(k=>JSON.stringify(expected[k])===JSON.stringify(x[k])))return false;
 if(x.mode!==22&&x.draws!=null)return false;
 if(x.measured!=null||x.rdScore!=null){
  if(x.measured!==v||!Array.isArray(x.rdScore)||x.rdScore.length<1||x.rdScore.length>3||
    !x.rdScore.every(a=>Array.isArray(a)&&a.length===2&&rdRange(a[0],8)&&typeof a[1]==='boolean'))return false;
 }
 return rdLegal(expected,v);
}
function rdBoard(x,count){
 const moved=x.claimed>=0&&count>x.claimed+1;
 return '<div class="td-board rd-board">'+x.seats.map((p,i)=>{
  const visible=x.events.slice(0,count).filter((_,idx)=>idx%3===i&&!(moved&&idx===x.claimed));
  const open=x.claimed>=0&&!moved&&i===2?p.pongs.slice(0,-1):p.pongs;
  const active=x.mode===22&&(count-1)%3===i;
  return '<div class="td-seat'+(active?' td-turn':'')+'"><b>'+tableSeats[i]+'<small>'+(x.out===i?'已胡':'缺'+suits[p.lack])+'</small></b>'+
   '<div class="td-open">'+open.map(t=>'<span class="td-trip">'+tile(t,'mini').repeat(3)+'</span>').join('')+'</div>'+
   '<div class="td-river">'+visible.map((t,j)=>tile(t,'mini'+(active&&j===visible.length-1?' lit':''))).join('')+'</div></div>';
 }).join('')+'</div>';
}
function read24Begin(){
 clearTimeout(rdTimer);
 rdRun={picks:[],selected:null,manual:false,shown:0};
}
function rdHand(cards,drawn,force){
 return '<div class="hand rd-hand">'+cards.map((t,i)=>{
  const selected=rdRun.selected===t&&cards.indexOf(t)===i;
  return button('rdpick'+t,face(t),'tile'+(selected?' selected':'')+(drawn&&i===cards.length-1?' new-tile':''),
   'aria-label="打 '+label(t)+'" aria-pressed="'+selected+'"'+(force!=null&&force!==t?' disabled':''));
 }).join('')+'</div>';
}
function rdOptions(items,offset=0){
 return '<div class="options rd-options">'+items.map((v,i)=>button('rdpick'+(i+offset),v,rdRun.selected===i+offset?'picked':'','aria-pressed="'+(rdRun.selected===i+offset)+'"')).join('')+'</div>';
}
function rdObserve(x){
 const run=rdRun,round=run.picks.length,hand=tableHand(x,run.picks);
 const ready=run.shown===(round+1)*3;
 const last=run.shown-1;
 const event=last<0?'先记住三家定缺和碰牌':tableSeats[last%3]+(last===x.claimed+1?'碰走 '+label(x.events[x.claimed])+'，':'')+'打 '+label(x.events[last]);
 if(!ready&&!run.manual&&typeof document!=='undefined'&&!document.hidden){
  rdTimer=setTimeout(()=>{
   if(rdRun!==run||q!==x||result||run.manual||document.hidden||!document.querySelector('[data-action="rdstep"]'))return;
   run.shown++;render();
  },run.shown?[1750,1400,1100][x.level]:2400);
 }
 return '<h2>第 '+(round+1)+' / '+x.rounds+' 巡 · '+(ready?'轮到你出牌':'观察下家、对家、上家')+'</h2>'+
  '<div class="td-event" aria-live="polite">'+event+'</div>'+rdBoard(x,run.shown)+
  '<p class="sub">只考这段的记牌、未见数和定缺。先按自己的想法摸打，最后遮住三家牌面。</p>'+
  (round?'<div class="td-thrown">我的舍牌 '+run.picks.map(t=>tile(t,'mini')).join('')+'</div>':'')+
  (ready?rdHand(hand.concat(x.draws[round]),true):'<div class="river">'+handTiles(hand)+'</div><div class="actions">'+
   button('rdpause',run.manual?'自动播放':'暂停','outline')+button('rdstep','看下一张','primary')+'</div>');
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
 if(document.hidden)clearTimeout(rdTimer);
 else if(document.querySelector('[data-action="rdstep"]'))render();
});
function rdClaimView(x,p){
 if(!p.length)return '<h2>上家打 '+label(x.claim)+'，你怎么接？</h2><div class="sub">先比向听，再比未见进张。碰后要先出一张，杠后补牌算下一摸。</div>'+
  '<div class="river">'+handTiles(x.hand)+'</div><div class="river seq-visible"><small>之前已见</small>'+tiles(x.river.slice(0,-1))+'</div>'+
  '<p class="td-model">比较到下一摸前。若明杠与最佳方案同向听、同张数，按本桌明杠可收 2 倍优先杠。忽略点炮、转移及番数变化。选定后按你的实际选择继续摸打。</p>'+rdOptions(rdLabels.slice(0,x.count));
 const st=rdSpot(x,p);
 const desc=st.win?'已能自摸，按本题目标立即胡牌。':st.force!=null?'先清缺。本巡不计牌效。':'按当前牌面选出牌，先比向听，再比未见进张。';
 return '<h2>'+(p.length===1?['过牌后轮到你','碰后必须出一张','明杠后补牌'][p[0]]:'三家各打一张，又轮到你')+'</h2>'+
  '<div class="sub">'+(st.drew?'摸到 '+label(st.hand.at(-1))+'。':'')+desc+'</div>'+
  (st.locked.length?'<div class="td-thrown">我的副露 '+st.locked.map(t=>tile(t,'mini')).join('')+'</div>':'')+
  '<div class="river seq-visible"><small>牌河</small>'+tiles(st.river)+'</div>'+
  (st.win?'<div class="river">'+handTiles(st.hand)+'</div>'+rdOptions(['自摸'],27):rdHand(st.hand,st.drew,st.force));
}
function read24View(){
 clearTimeout(rdTimer);
 if(result)return '<h2>'+allModes[q.mode]+'</h2>'+feedback();
 const p=rdRun.picks,memory=q.mode===22,n=memory?q.rounds:0,idx=p.length-n;
 let html='';
 if(q.mode===24)html=rdClaimView(q,p);
 else if(idx<0){
  html=rdObserve(q);
  if(rdRun.shown!==(p.length+1)*3)return '<div class="td-scene">'+html+'</div>';
 }else{
  const [question,opts]=rdNotes(q,p.slice(0,n))[idx];
  html='<h2>'+question+'</h2><div class="sub">第 '+(idx+1)+' / 3 问 · '+(memory?'牌面已遮住，回忆刚才的三家舍牌':'只凭公开信息作答。牌河从左到右，已胡者退出。')+'</div>'+
   (memory?'<div class="river">'+handTiles(tableHand(q,p.slice(0,n)))+'</div><div class="td-thrown">我的舍牌 '+p.slice(0,n).map(t=>tile(t,'mini')).join('')+'</div>':
   rdBoard(q,q.events.length))+rdOptions(opts);
 }
 const done=idx===2||rdRun.selected===27;
 return '<div class="td-scene">'+html+'<div class="actions">'+button('rdgo',done?'提交并复盘':idx<0?'打出并继续':'下一步','primary',rdRun.selected==null?'disabled':'')+'</div></div>';
}
function read24Action(a,i){
 if(![22,23,24].includes(q.mode)||result)return;
 const s=rdRun,p=s.picks,n=q.mode===22?q.rounds:0;
 if(a==='rdpause')s.manual=!s.manual;
 if(a==='rdstep'&&s.shown<(p.length+1)*3)s.shown++;
 if(a==='rdpick')s.selected=i;
 if(a==='rdgo'&&s.selected!=null){
  p.push(s.selected);s.selected=null;
  if(p.length===n+3||p.at(-1)===27){
   choice=p.join(',');
   if(q.mode===24)q={...q,measured:choice,rdScore:rdGrades(q,choice).scores};
   return submit();
  }
 }
 render();
}
function rdClaimReview(x,p,steps){
 const detail=row=>row.sh===0?(row.total?'已听，'+row.total+' 张可胡':'死听，暂无活张'):row.sh+' 向听，'+row.total+' 张进张';
 const cmp=steps[0];
 let html='<div class="lesson"><p>你选了 '+rdLabels[p[0]]+'。按题设优先 '+cmp.best.map(i=>rdLabels[i]).join('、')+'。</p>'+
  cmp.options.map(r=>'<p><b>'+r.name+(r.best?'后打 '+r.best.map(label).join('、'):'')+'</b> · '+detail(r)+'</p>').join('')+
  '<p>碰杠后不能再走七对。上家的 '+label(x.claim)+' 从牌河移入副露，未见数不能重复扣。'+(x.count===3?'同速优先明杠收 2 倍。若杠后更慢，应按速度目标保留暗手，实战还需防杠上炮。':'')+'</p>';
 for(let i=1;i<steps.length;i++){
  const {st,best,forced}=steps[i];
  html+='<h3>'+(i===1?'响应后':'下一巡')+(st.drew?' · 摸 '+label(st.hand.at(-1)):'')+'</h3><div class="river seq-visible">'+handTiles(st.hand)+'</div>';
  if(st.win)html+='<p>凑齐胡牌结构，按本题规则自摸。</p>';
  else if(forced)html+='<p>摸到缺门 '+label(st.force)+'，必须打回，不计入牌效。</p>';
  else{
   const rows=rdRank(st),mine=rows.find(r=>r.tile===p[i]);
   html+='<p>你打 '+label(mine.tile)+'，'+detail(mine)+'。推荐打 '+best.map(label).join('、')+'，'+detail(rows[0])+'。</p>'+
    '<div class="draw-bar">'+miniDraws(rows[0].draws)+'</div>';
  }
 }
 return html+'</div>';
}
function read24Review(){
 const v=result.choice,p=v.split(',').map(Number);
 if(q.mode===24)return rdClaimReview(q,p,rdGrades(q,v).steps);
 const rows=rdNotes(q,p.slice(0,-3)),picks=p.slice(-3);
 return '<div class="lesson">'+rdBoard(q,q.events.length)+
  rows.map(([title,opts,note],i)=>'<h3>'+title+'</h3><p>你选了 '+opts[picks[i]]+'。参考答案 <b>'+opts[q.answers[i]]+'</b>。</p><p>'+note+'</p>').join('')+'</div>';
}

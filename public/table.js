'use strict';
// 中盘片段只展示已知牌。固定题目种子使重练、备份与回放能复原同一段牌序。
const tableSeats=['下家','对家','上家'];
const tableTopics={
 who:[0,'记住出牌顺序'],missing:[0,'记住三家定缺'],count:[1,'动态扣减未见牌'],
 wall:[1,'识别四张断壁'],flushRead:[6,'识别清一色信号'],safe:[6,'按对手定缺避炮'],
 push:[6,'带风险的进听'],flush:[7,'清一色与快胡'],settle:[6,'残局防炮与查叫'],pong:[5,'七对与碰牌']
};
const tableSuit=t=>Math.floor(t/9);
const tablePack=()=>Array.from({length:108},(_,i)=>i%27);
const tableMelds=seats=>seats.flatMap(p=>p.pongs.flatMap(t=>[t,t,t]));
function tableTake(pool,t){
 const i=pool.indexOf(t);
 if(i<0)throw Error('桌面牌数超出上限');
 return pool.splice(i,1)[0];
}
function tableTask(mode,level=0,roll=random,kind=null){
 const kinds=mode===13?['who','missing','count','wall','flushRead','safe']:['push','flush','settle','pong'];
 if(!kinds.includes(kind))kind=kinds[roll(kinds.length)];
 return tableBuild(mode,level,kind,roll(2147483647));
}
function tableBuild(mode,level,kind,seed,version=24){
 const roll=seeded(seed);
 const [skill,focus]=tableTopics[kind];
 return {mode,level,seed,kind,skill,focus,...(mode===13?tableMemory(level,kind,roll):tableRisk(level,kind,roll,version))};
}
function tableMemory(level,kind,roll){
 const pool=tablePack(),missing=roll(3),rounds=level+1;
 const seats=deal(['same','mixed','single'],3,roll).map(type=>{
  const lack=roll(3),a=(lack+1+roll(2))%3,b=3-a-lack;
  const pongs=(type==='same'?[a,a]:type==='mixed'?[a,b]:[a]).map(s=>{
   const supply=tally(pool);
   const t=deal(pool.filter(t=>tableSuit(t)===s&&supply[t]>=3),1,roll)[0];
   for(let i=0;i<3;i++)tableTake(pool,t);
   return t;
  });
  return {lack,pongs};
 });
 // 一张第四枚随机落在三家的近期舍牌里，让“壁”既可能来自碰牌，也可能与自己的牌重合。
 const melds=tableMelds(seats),block=melds[roll(melds.length)];
 const events=[];
 tableTake(pool,block);
 events.push(...deal(pool,rounds*3-1,roll));
 events.splice(roll(events.length+1),0,block);
 const takeSelf=deal(pool.filter(t=>tableSuit(t)!==missing),13+rounds,roll);
 for(const t of takeSelf)tableTake(pool,t);
 const hand=sortHand(takeSelf.slice(0,13)),draws=takeSelf.slice(13);
 const river=melds.concat(events),seen=tally(river.concat(takeSelf));
 const seat=roll(3),pick=xs=>xs[roll(xs.length)];
 let target=null,round=null,opts,answer;
 if(kind==='count'){
  const candidates=[...new Set(events.concat(draws))];
  target=roll(5)?pick(candidates):roll(27);
  opts=[0,1,2,3,4];
  answer=4-seen[target];
 }else if(kind==='wall'){
  target=block;
  const near=[...new Set(melds)].filter(t=>seen[t]===3);
  const other=[...new Set(takeSelf.concat(events))].filter(t=>seen[t]<3);
  const rest=deal(near,near.length,roll).concat(deal(other,other.length,roll));
  opts=deal([block,...rest.slice(0,2)],3,roll);
  answer=opts.indexOf(block);
 }else if(kind==='safe'){
  opts=deal([0,1,2],3,roll).map(s=>pick(Array.from({length:9},(_,r)=>s*9+r).filter(t=>seen[t]<4)));
  answer=opts.findIndex(t=>tableSuit(t)===seats[seat].lack);
 }else if(kind==='missing'){
  opts=[0,1,2];
  answer=seats[seat].lack;
 }else if(kind==='who'){
  // 强制出现的第四枚在所有舍牌里只出现一次，因此至少有一张可问。
  const unique=events.map((t,i)=>i).filter(i=>{
   const start=Math.floor(i/3)*3;
   return events.slice(start,start+3).filter(t=>t===events[i]).length===1;
  });
  const idx=pick(unique);
  round=Math.floor(idx/3);target=events[idx];opts=[0,1,2];answer=idx%3;
 }else{
  opts=[0,1,2];
  answer=seats.findIndex(p=>p.pongs.length===2&&tableSuit(p.pongs[0])===tableSuit(p.pongs[1]));
 }
 return {hand,missing,river,seats,events,draws,rounds,target,seat,round,opts,answer};
}
function tableMemoryQuestion(x){
 const who=tableSeats[x.seat];
 switch(x.kind){
 case 'count':return '计入手牌、碰牌和这段舍牌，'+label(x.target)+' 还有几张未见？';
 case 'wall':return '刚才哪张牌四枚都已出现？';
 case 'safe':return '假设下一巡要弃牌，哪张属于 '+who+' 的定缺门，不能点给这家？';
 case 'missing':return who+' 定缺哪一门？';
 case 'who':return '这段第 '+(x.round+1)+' 巡，谁打出了 '+label(x.target)+'？';
 default:return '谁碰出了两副同一花色的牌，值得警惕清一色？';
 }
}
function tableOption(x,i){
 const v=x.opts[i];
 if(x.mode===14)return v.action;
 return x.kind==='count'?v+' 张':x.kind==='missing'?'缺'+suits[v]:['safe','wall'].includes(x.kind)?label(v):tableSeats[v];
}
function tableMemoryLesson(x,hand,discards){
 const p=x.seats[x.answer],who=tableSeats[x.seat];
 const desc=x.seats.map((s,i)=>tableSeats[i]+'缺'+suits[s.lack]).join('、');
 const deduction=t=>{
  const ns=[hand,tableMelds(x.seats),x.events,discards].map(arr=>tally(arr)[t]);
  return label(t)+' 共 4 张 − 手牌 '+ns[0]+' − 三家碰牌 '+ns[1]+' − 三家舍牌 '+ns[2]+' − 自己舍牌 '+ns[3]+' = '+(4-ns.reduce((a,b)=>a+b,0))+' 张未见。';
 };
 switch(x.kind){
 case 'count':return deduction(x.target)+'自己打出的牌从手里移到牌河，不能重复扣。未见牌也可能在对手手中。';
 case 'wall':return deduction(x.target)+'其他人不能再靠手里的这张搭顺。断壁只能排除部分顺子，仍要防单钓和双碰。';
 case 'safe':return desc+'。'+who+'不能胡'+suits[x.seats[x.seat].lack]+'子，仍需检查另外两家。';
 case 'missing':return desc+'。每次摸牌前扫一下三家定缺，先找不能点给目标对手的花色。';
 case 'who':return '这一巡按下、对、上顺序依次打出 '+x.events.slice(x.round*3,x.round*3+3).map(label).join('、')+'。同一张牌要连同出牌人一起记。';
 default:return tableSeats[x.answer]+'碰了 '+p.pongs.map(label).join(' 和 ')+'。同门两碰只能提示清一色风险，无法确认是否已经听牌。';
 }
}

// 只比较明确给出的两个方案。胡张与每种胡法的番数来自真实手牌。
// 风险概率由题目给定，不从对手的隐藏牌或训练结果估计。
function tableBranch(hand,river,missing,discard,claim=null){
 const open=claim!=null,extra=open?[claim,claim,claim]:[];
 const rest=open?hand.filter(t=>t!==claim):hand;
 const after=discard==null?rest:without(rest,discard);
 const left=[0,1,2].filter(s=>s!==missing);
 const sh=distance(tally(after),left,open?1:0,extra);
 const outs=waits(after,hand.concat(river),missing).map(({t,n})=>{
  const f=evaluateFan(after.concat(t),{open,extra});
  return {t,n,mult:f.mult,tags:f.tags.join('、')};
 });
 const sum=outs.reduce((v,w)=>v+w.n*w.mult,0);
 const max=sh===0?Math.max(1,...outs.map(w=>w.mult)):0;
 const action=open?'碰后打 '+label(discard):discard==null?'过，保留门清':'打 '+label(discard);
 return {action,discard,claim,sh,outs,sum,max};
}
function tableRisk(level,kind,roll,version){
 const [a,b,missing]=deal([0,1,2],3,roll),flip=roll(2);
 const id=(s,n)=>s*9+(flip?9-n:n-1);
 const group=(s,str)=>[...str].map(n=>id(s,+n));
 const pick=xs=>xs[roll(xs.length)];
 const settle=kind==='settle',pong=kind==='pong',push=kind==='push';
 const active=settle?1:level===0?3:level===1?2:1+roll(3);
 const wall=settle?1:([34,23,10][level]+roll(8));
 const pool=tablePack();
 const updated=version>=24;
 let hand,danger,safe,claim=null,pongs=[],oppMissing=null;
 const purePong=pong&&updated&&roll(3)===0;
 if(purePong){
  // 既有七对单钓，也能碰后转清一色多面听。即使七对有活张也要比较收益。
  const [base,r]=pick([['1122334455',8],['2233445566',9],['4455667788',1]]);
  claim=id(a,r);safe=id(b,1+roll(9));
  hand=sortHand(group(a,base).concat(claim,claim,safe));
 }else if(pong){
  // 六对加孤张。碰出一对后，另两对能双碰，七对听口取决于外面还剩几张孤张。
  const [x,y]=pick([['223366','3344558'],['224477','5566772'],['115588','3344557'],['336699','1122336']]);
  hand=sortHand(group(a,x).concat(group(b,y)));
  claim=id(a,+x[roll(6)]);safe=id(b,+y.at(-1));danger=null;
 }else if(push){
  const base=pick(['123456','234567','345678']);
  danger=id(a,pick([5,6]));safe=id(b,base==='234567'?8:pick([7,8]));
  hand=sortHand(group(a,'123').concat(danger,group(b,base+'2278')));
  pongs=group(a,'79');oppMissing=b;
 }else{
  const [base,d]=pick([['1233455677891',1],['1233455677895',5],['1122334445667',6]]);
  danger=id(b,pick([4,5,6]));safe=id(a,d);
  hand=sortHand(group(a,base).concat(danger));
  pongs=group(b,'19');oppMissing=a;
 }
 const melds=pongs.flatMap(t=>[t,t,t]);
 for(const t of hand.concat(melds,pong?[claim]:[]))tableTake(pool,t);
 // 上家刚打出的碰牌计一次。打牌前的 14 张和响应时的 13 张分别对应 55 和 56 个已用摸牌位置。
 const extra=[];
 const wantAttack=roll(2)===1;
 if(pong){
  const old=purePong?roll(3):wantAttack?3:roll(2);
  for(let j=0;j<old;j++)extra.push(tableTake(pool,safe));
 }
 // 给定提示的局面中，两种听法都保留可核对的目标。其余舍牌打乱以改变实际可用张数。
 const left=55-wall;
 const guaranteed=new Set();
 if(pong){
  guaranteed.add(safe);
  for(const t of hand)if(tableSuit(t)===a&&t!==claim)guaranteed.add(t);
 }else{
  const direct=waits(without(hand,danger),hand.concat(melds),missing);
  const reserve=direct[roll(direct.length)].t;
  guaranteed.add(reserve);guaranteed.add(danger);
 }
 if(!pong)for(const t of guaranteed)tableTake(pool,t);
 const available=pong?pool.filter(t=>!guaranteed.has(t)):pool;
 extra.push(...deal(available,left-extra.length,roll));
 const prior=deal(extra,extra.length,roll);
 const river=prior.concat(melds,pong?[claim]:[]);
 let off=pong?tableBranch(hand,river,missing,safe,claim):tableBranch(hand,river,missing,danger);
 let guard=tableBranch(hand,river,missing,pong?null:safe);
 const n=108-hand.length-river.length;
 // 进攻比防守多赚的部分，刚好抵掉点炮损失时就是风险分界线。
 const notReady=settle?pick([6,10,15,20]):0;
 const cost=pong?0:4;
 const limit=()=>pong?0:settle?(off.max-guard.max)*notReady/cost:
  100*(off.sum-guard.sum)*active/(off.sum*active+n*cost);
 const initial=limit();
 const gap=[6,3,1][level]+roll(3);
 const low=initial>gap?Math.floor(initial)-gap:Math.floor(5*initial)/10;
 const risk=pong?0:wantAttack?Math.max(0.1,low):Math.min(90-notReady,Math.ceil(initial)+gap);
 // 保留原始题设的风险，再逐一核算所有安全弃牌或碰后弃牌。
 // 不因发现更好的第三条路而回头修改题目的风险假设。
 let equivalent=[];
 if(updated){
  const candidates=[...new Set(hand)].filter(t=>pong?t!==claim:tableSuit(t)===oppMissing);
  const value=p=>settle?p.max:p.sum;
  const alternatives=candidates.map(t=>tableBranch(hand,river,missing,t,claim))
   .sort((x,y)=>value(y)-value(x)||x.sh-y.sh);
  const top=alternatives[0];
  if(pong)off=top;else guard=top;
  equivalent=alternatives.slice(1).filter(p=>value(p)===value(top)).map(p=>p.discard);
 }
 const threshold=limit();
 for(const plan of [off,guard]){
  plan.risk=plan===off?risk:0;
  // 整数分子避免小数舍入改变判题。查叫只结算对手无叫的分支。
  plan.score=settle?10*notReady*plan.max-10*plan.risk*cost:
   (1000-10*plan.risk)*plan.sum*active-10*plan.risk*cost*n;
 }
 if(updated&&off.score===guard.score){
  // 完全打平时换一道题，两个同分选项都不应被判错。
  return tableRisk(level,kind,roll,version);
 }
 const opts=deal([off,guard],2,roll),answer=Number(opts[1].score>opts[0].score);
 return {hand,missing,river,prior,pongs,oppMissing,claim,active,wall,n,notReady,cost,risk,threshold,opts,answer,...(updated?{tableVersion:version,equivalent}:{})};
}
function tablePlanLabel(x,p){
 const weights=p.outs.map(w=>w.n+'×'+w.mult).join(' + ')||'0';
 const edge=p.sh?p.sh+' 向听':p.outs.length?countOuts(p.outs)+' 张可胡':'死听';
 const equation=x.kind==='settle'?x.notReady+'% × '+p.max+' − '+p.risk+'% × '+x.cost:
  '(1 − '+p.risk+'%) × ('+weights+') × '+x.active+' ÷ '+x.n+(x.cost?' − '+p.risk+'% × '+x.cost:'');
 const value=p.score/(x.kind==='settle'?1000:1000*x.n);
 return '<div class="td-equation"><b>'+p.action+' · '+edge+'</b>'+
  (p.outs.length?'<div>'+p.outs.map(w=>label(w.t)+'余 '+w.n+' 张（'+w.tags+' '+w.mult+' 倍）').join('、')+'</div>':'')+
  '<div>'+equation+' = <strong>'+value.toFixed(3)+' 倍</strong></div></div>';
}
function tableRiskLesson(x){
 const winner=x.opts[x.answer],pong=x.kind==='pong',late=x.kind==='settle';
 const step1=late?'最后一张由对家摸。若双方有叫则不赔。对方无叫时按自己的最高可胡倍数收取查叫，点炮则另计损失。':
  '扣掉手里和已经亮出的牌，未见 '+x.n+' 张。每种胡张按未见数乘对应倍数相加，自摸时由 '+x.active+' 家支付。';
 const step2=pong?'碰牌后少了七对机会，先比剩余张数与每张收益的乘积。上家打出的牌移入碰牌，只扣一次。':
  x.threshold<=0?'即使点炮风险降至零，进攻在这次比较中也没有收益优势。':
  '其他条件不变，点炮风险的分界线约为 '+x.threshold.toFixed(2)+'%。低于它时可以进攻，高于它时防守更划算。';
 const step3=late?'若对手也可能自摸、打出你的胡张，或查叫规则不同，需另算这些分支。':pong?'这里忽略了后续再碰、接炮和放炮。保留七对前先检查还剩几张，别只看番数。':
  '同门两碰只提示清一色风险。点炮率是题设，不能从副露直接反推出精确概率。';
 return '<div class="lesson"><b>本题按给定模型选 '+winner.action+'</b><p>'+step1+'</p>'+
  x.opts.map(p=>tablePlanLabel(x,p)).join('')+
  (x.tableVersion===24?'<p>已比较全部'+(pong?'碰后合法弃牌':'对家定缺门的安全弃牌')+'。'+(x.equivalent.length?'在题设下打 '+x.equivalent.map(label).join('、')+' 也能得到同样的'+(pong?'碰后收益。':'防守收益。'):'')+'</p>':'')+'<p>'+step2+'</p><small>'+step3+'</small></div>';
}
function tableRiskView(x){
 const pong=x.kind==='pong',late=x.kind==='settle';
 const target=x.opts.find(p=>p.risk)?.discard;
 const title=late?'剩最后一张，保叫时值得冲吗？':pong?'碰牌还是保留七对？':x.kind==='push'?'冒险进听还是打安全牌？':'现在值得冲清一色吗？';
 const context='<div class="td-band"><span>余牌 '+x.wall+' 张</span><span>已有 '+(3-x.active)+' 家胡牌</span><span>仍对局 '+(x.active+1)+' 人</span></div>';
 const exposure=pong?'<span>上家刚打出</span>'+tile(x.claim,'mini lit'):'<span>对家缺'+suits[x.oppMissing]+' · 已碰</span>'+
  x.pongs.map(t=>'<span class="td-trip">'+tile(t,'mini').repeat(3)+'</span>').join('');
 const hazard=pong?'上家是上一位出牌人。过或碰后打牌，都只算你下一摸的自摸收益，不计接炮和点炮。':
  '假设打 '+label(target)+' 有 '+x.risk+'% 概率点给对家，亏 '+x.cost+' 倍。另一张是对家的定缺门。'+
  (late?'另有 '+x.notReady+'% 概率对家流局无叫，其余双方有叫。只算点炮和查叫。':
   '其余人不接炮。先算点炮损失，安全通过后只算你下一摸的自摸收益。');
 const formula=late?'净收益 = 对家无叫率 × 最高可胡倍数 − 点炮率 × 赔付。':
  '从 '+x.n+' 张未见牌等概率摸一张。自摸收益 = 各听口的剩余张数 × 倍数求和，再乘 '+x.active+' 家并除以 '+x.n+'。'+
  (pong?'':'净收益 = 通过率 × 自摸收益 − 点炮率 × 赔付。');
 return '<h2>'+title+'</h2>'+context+'<div class="td-exposure">'+exposure+'</div>'+
  '<div class="river">'+handTiles(x.hand)+'</div>'+
  '<p class="td-model"><b>题设</b>　'+hazard+'</p>'+
  '<details class="td-known"><summary>其余已见牌 · '+x.prior.length+' 张（按花色排好）</summary><div class="river">'+handTiles(sortHand(x.prior.slice()))+'</div></details>'+
  '<p class="td-math">'+formula+'</p>'+
  '<div class="td-values">'+x.opts.map(p=>'<div><b>'+p.action+'</b><small>'+
   (p.sh?p.sh+' 向听':p.outs.map(w=>label(w.t)+' 余'+w.n+'张 · '+w.mult+'倍').join('<br>')||'死听，0 张可胡')+
  '</small></div>').join('')+'</div><p>两个方案，哪个平均净收益更高？</p>';
}

// 演示进度只存在当前练习，避免重练时泄露后续舍牌。
let tableRun=null,tableClock=null;
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
 if(document.hidden){clearTimeout(tableClock);return}
 if(tableRun?.state==='watch'&&!tableRun.manual&&document.querySelector('[data-action="tblstep"]'))render();
});
function tableBegin(){
 clearTimeout(tableClock);
 tableRun={task:q,state:q.mode===13?'ready':'ask',shown:0,manual:false,discards:[],index:null,pick:null};
}
function tableHand(x,discards){
 let hand=x.hand.slice();
 for(let i=0;i<discards.length;i++){
  hand=sortHand(without(hand.concat(x.draws[i]),discards[i]));
 }
 return hand;
}
function tableBoard(x,count,highlight=null){
 return '<div class="td-board">'+x.seats.map((p,i)=>{
  const recent=x.events.slice(0,count).filter((_,k)=>k%3===i);
  const turn=count>0&&(count-1)%3===i&&highlight===null;
  const faceTile=t=>tile(t,'mini'+(t===highlight?' lit':''));
  const groups=p.pongs.map(t=>'<span class="td-trip">'+faceTile(t).repeat(3)+'</span>').join('');
  return '<div class="td-seat'+(turn?' td-turn':'')+'"><b>'+tableSeats[i]+'<small>缺'+suits[p.lack]+'</small></b>'+
   '<div class="td-open">'+groups+'</div>'+
   '<div class="td-river">'+recent.map((t,j)=>turn&&j+1===recent.length?tile(t,'mini lit'):faceTile(t)).join('')+'</div></div>';
 }).join('')+'</div>';
}
function tableStep(){
 const s=tableRun;
 if(s.state!=='watch')return;
 s.shown++;
 if(s.shown%3===0)s.state='play';
}
function tableMemoryView(x){
 const s=tableRun;
 const round=s.discards.length;
 const hand=tableHand(x,s.discards);
 const subtitle='本段 '+x.rounds+' 巡 · 依次看下家、对家、上家出牌，再摸打自己的牌。';
 if(s.state==='ready')return '<h2>动态读牌</h2><div class="sub">'+subtitle+'</div><div class="river">'+handTiles(hand)+'</div>'+
  '<p class="td-model">记录三家的定缺、碰牌和每巡舍牌。你出牌后会遮住对手的牌，抽问其中一项。只计这段里看见的牌，不处理碰杠胡。</p>'+
  '<div class="actions">'+button('tblstart','开始观察 '+icon('arrow'),'primary')+button('tblmanual','手动逐张','outline')+'</div>';
 if(s.state==='ask')return '<h2>'+tableMemoryQuestion(x)+'</h2><div class="sub">对手信息已盖住 · 按刚才看到的桌面作答</div>'+
  '<div class="river">'+handTiles(hand)+'</div><div class="td-thrown">我的舍牌 '+s.discards.map(t=>tile(t,'mini')).join('')+'</div>';
 const play=s.state==='play';
 const event=s.shown?tableSeats[(s.shown-1)%3]+' 打出 '+label(x.events[s.shown-1]):'先看定缺和碰牌';
 const cards=play?hand.concat(x.draws[round]):hand;
 if(!s.manual&&!play){
  tableClock=setTimeout(()=>{
   if(tableRun!==s||s.task!==q||result||s.state!=='watch'||s.manual||!document.querySelector('[data-action="tblstep"]')||document.hidden)return;
   tableStep();render();
  },s.shown?[1650,1300,1050][x.level]:3000);
 }
 return '<h2>第 '+(round+1)+' / '+x.rounds+' 巡 · '+(play?'轮到你出牌':'观察三家')+'</h2>'+
  '<div class="td-event" aria-live="polite">'+event+'</div>'+
  tableBoard(x,s.shown)+
  (s.discards.length?'<div class="td-thrown">我的舍牌 '+s.discards.map(t=>tile(t,'mini')).join('')+'</div>':'')+
  (play?'<div class="hand">'+cards.map((t,i)=>button('tbldrop'+i,face(t),'tile'+(s.index===i?' selected':'')+(i===13?' new-tile':''),'aria-label="'+(i===13?'摸到 ':'')+label(t)+'"')).join('')+'</div>'+
   '<div class="sub">最后一张是摸牌，按自己的思路打。只评读牌题。</div><div class="actions">'+button('tblplay',s.index==null?'请选择一张牌':'打出 '+label(cards[s.index]),'primary',s.index==null?'disabled':'')+'</div>':
   '<div class="river">'+handTiles(hand)+'</div><div class="actions">'+button('tblpause',s.manual?'自动播放':'暂停','outline')+button('tblstep','看下一张','primary')+'</div>');
}
function tableView(){
 clearTimeout(tableClock);
 if(tableRun?.task!==q)tableBegin();
 const s=tableRun;
 if(result&&q.mode===13){
  const played=String(result.choice).split(',').map(Number);
  s.state='ask';s.pick=played.pop();s.discards=played;
 }
 let html='<div class="td-scene">'+(q.mode===13?tableMemoryView(q):tableRiskView(q));
 if(s.state==='ask'){
  const pick=result?Number(String(result.choice).split(',').at(-1)):s.pick;
  html+='<div class="options td-opts">'+q.opts.map((v,i)=>button('tblpick'+i,tableOption(q,i),pick===i?'picked':'',result?'disabled':'')).join('')+'</div>';
  if(!result)html+=button('tblsubmit','确认答案 '+icon('arrow'),'primary',s.pick==null?'disabled':'');
 }
 return html+'</div>'+(result?feedback():'');
}
function tableAction(a,i){
 const s=tableRun;
 if(!s||s.task!==q||result)return;
 if((a==='tblstart'||a==='tblmanual')&&s.state==='ready'){
  s.state='watch';s.manual=a==='tblmanual';
 }else if(a==='tblpause'&&s.state==='watch')s.manual=!s.manual;
 else if(a==='tblstep'&&s.state==='watch')tableStep();
 else if(a==='tbldrop'&&s.state==='play'&&i>=0&&i<=13)s.index=i;
 else if(a==='tblplay'&&s.state==='play'&&s.index!=null){
  const cards=tableHand(q,s.discards).concat(q.draws[s.discards.length]);
  s.discards.push(cards[s.index]);s.index=null;
  s.state=s.discards.length===q.rounds?'ask':'watch';
 }else if(a==='tblpick'&&s.state==='ask'&&i>=0&&i<q.opts.length){
  s.pick=i;
  choice=q.mode===13?s.discards.concat(i).join(','):i;
 }else if(a==='tblsubmit'&&s.state==='ask'&&s.pick!=null)return submit();
 else return;
 render();
}
function tableCorrect(x,v){
 return Number(String(v).split(',').at(-1))===x.answer;
}
function tableReview(){
 const raw=String(result.choice).split(',').map(Number);
 const pick=raw.pop();
 let html='<p>你的选择　'+tableOption(q,pick)+'　·　参考答案　<b>'+tableOption(q,q.answer)+'</b></p>';
 if(q.mode===14)return html+tableRiskLesson(q);
 const hand=tableHand(q,raw);
 const recap=raw.map((t,j)=>{
  const row=q.events.slice(j*3,j*3+3);
  return '<tr><th>'+(j+1)+'</th>'+row.concat(q.draws[j],t).map(v=>'<td>'+label(v)+'</td>').join('')+'</tr>';
 }).join('');
 return html+'<div class="lesson"><b>回看刚才的桌面</b>'+tableBoard(q,q.events.length,q.target??-1)+
  '<table class="td-recap"><thead><tr><th>巡</th><th>下家</th><th>对家</th><th>上家</th><th>我摸</th><th>我打</th></tr></thead><tbody>'+recap+'</tbody></table>'+
  '<p>'+tableMemoryLesson(q,hand,raw)+'</p></div>';
}
function validTable(x,v){
 if(![13,14].includes(x.mode)||!Number.isInteger(x.level)||x.level<0||x.level>2||
    !Number.isInteger(x.seed)||x.seed<0||x.seed>=2147483647||!Object.hasOwn(tableTopics,x.kind))return false;
 const kinds=Object.keys(tableTopics);
 if((kinds.indexOf(x.kind)<6)!==(x.mode===13))return false;
 if(x.tableVersion!=null&&x.tableVersion!==24)return false;
 const expected=tableBuild(x.mode,x.level,x.kind,x.seed,x.tableVersion??23);
 if(!Object.keys(expected).every(k=>JSON.stringify(x[k])===JSON.stringify(expected[k])))return false;
 if(x.mode===14)return v===0||v===1;
 if(typeof v!=='string'||!/^\d{1,2}(,\d{1,2}){1,3}$/.test(v))return false;
 const played=v.split(',').map(Number),pick=played.pop();
 if(played.length!==x.rounds||pick>=x.opts.length)return false;
 return played.every((t,i)=>tableHand(x,played.slice(0,i)).concat(x.draws[i]).includes(t));
}

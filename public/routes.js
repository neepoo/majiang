'use strict';
allModes.push('向听倒退');
stages.push([9,0,'向听倒退 · 保听还是改良','两次自摸机会内，比较立即听牌和退回一向听。只看自摸，不计番数、对手出牌或查叫。']);
examples.push('如果边张只剩一张，保听可以马上胡，退一步却可能接到更多宽听。两条路线都允许在第一摸后换听，用相同的两次机会比较。');

const routeExample=()=>({hand:parseTileInput('2234455689万 6888筒'),missing:1,river:[],melds:[]});
const routeCache=new Map();
const knownTiles=state=>state.hand.concat(state.river,(state.melds||[]).flatMap(m=>m.tiles));
const routePercent=(wins,all)=>all?(100*wins/all).toFixed(2)+'%':'—';
const modelText='假设从所有未见牌中等概率、不放回地摸两次。第一摸能胡即胡，否则按下一摸可胡张数最多出牌，摸缺门必须先打。忽略对手行动、碰杠、番数及流局罚分。';
function routeStats(state,row){
 const key=JSON.stringify([state.hand,state.missing,state.river,state.melds,row.tile]);
 if(routeCache.has(key))return routeCache.get(key);
 const seen=tally(knownTiles(state)),N=108-knownTiles(state).length;
 const stats=row.sh===1?evalStep2(row,state):row.sh>=2?progressInTwo(state,row,seen):{plans:[]};
 if(row.sh===1)stats.live=stats.plans.reduce((n,p)=>n+(p.count?p.n:0),0);
 const direct=row.sh===0?row.total:0;
 // 已听也能改听。第一摸直接胡覆盖任意第二摸，未胡时仅计实际可胡的第二摸。
 let second=0;
 if(row.sh===0){
  for(let t=0;t<27;t++){
   if(seen[t]>=4||row.draws.some(([x])=>x===t))continue;
   const plan=nextWait(state,row,t,4-seen[t]);
   second+=plan.count*plan.n;
   if(plan.count>direct)stats.plans.push(plan);
  }
 }else if(row.sh===1)second=stats.plans.reduce((v,p)=>v+p.n*p.count,0);
 const ways=direct*(N-1)+second;
 const result={...stats,direct,second,ways,N,total:N*(N-1)};
 if(routeCache.size>=100)routeCache.delete(routeCache.keys().next().value);
 routeCache.set(key,result);
 return result;
}
function routeCards(state,pair,editable){
 const hasOdds=pair.some(r=>r.sh<2);
 let conclusion='';
 if(hasOdds&&pair.some(r=>r.sh>=2)){
  conclusion='<p class="route-note">两条路线目标不同。两向听及以上，两摸内不能自摸，改看能否连续降低两步向听。</p>';
 }else if(hasOdds&&pair.length===2){
  const [a,b]=pair.map(r=>routeStats(state,r));
  const winner=pair[Number(b.ways>a.ways)];
  conclusion='<p class="route-note">'+(a.ways===b.ways?'两条路线在两摸内自摸的机会相同。':'只比两摸内自摸，打 '+label(winner.tile)+' 高 '+(100*Math.abs(a.ways-b.ways)/a.total).toFixed(2)+' 个百分点。')+
   (pair[0].sh!==pair[1].sh&&pair.every(r=>r.sh<2)?'可胡张数和进听张数用途不同。':'')+'</p>';
 }
 if(!hasOdds&&pair.length===2&&pair[0].sh!==pair[1].sh)conclusion='<p class="route-note">两条路线起始向听数不同。即使都能前进两步，离胡牌的距离也不同。</p>';
 if(!hasOdds&&pair.length===2&&pair[0].sh===pair[1].sh){
  const [a,b]=pair.map(r=>routeStats(state,r));
  const delta=Math.abs(a.progressWays-b.progressWays);
  conclusion='<p class="route-note">两摸内'+progressGoal(pair[0].sh)+(delta?'，打 '+label(pair[Number(b.progressWays>a.progressWays)].tile)+' 高 '+(100*delta/a.total).toFixed(2)+' 个百分点。':'的机会相同。')+'</p>';
 }
 const cards=pair.map((r,i)=>{
  const s=routeStats(state,r);
  const title=editable?'<label>路线 '+(i?'B':'A')+' <select aria-label="路线 '+(i?'B':'A')+'" data-route="'+i+'">'+[...new Set(state.hand)].map(t=>'<option value="'+t+'" '+(r.tile===t?'selected':'')+'>打 '+label(t)+'</option>').join('')+'</select></label>':'打 '+label(r.tile);
  let body='<h4>'+title+'</h4><div>'+shText(r)+' · '+r.total+' 张'+(r.sh===0?'可胡':r.sh===1?'进听':'有效进张')+'</div>';
  if(r.sh<=1){
   body+='<strong>'+routePercent(s.ways,s.total)+'</strong><small>两摸内自摸<br>'+s.ways+' / '+s.total+'</small>';
   if(r.sh===1)body+='<p>结构进听 '+r.total+' 张<br>其中活听 '+s.live+' 张<br>其中宽听 '+s.multi+' 张</p><small>进听后平均可胡 '+s.avgOuts.toFixed(2)+' 张</small>';
   else body+='<p>'+(r.total?'当前听 '+r.draws.map(([t,n])=>label(t)+'×'+n).join('、'):'死听 · 已无未见胡张')+'</p>';
  }else body+='<strong>'+routePercent(s.progressWays,s.total)+'</strong><small>两摸内'+progressGoal(r.sh)+'<br>'+s.progressWays+' / '+s.total+'</small>';
  if(editable)body+=button('azout'+r.tile,'从这里推演','mini-btn');
  return '<div class="routecard">'+body+'</div>';
 }).join('');
 const legs=pair.map(r=>{
  const s=routeStats(state,r);
  if(!s.plans.length)return '';
  return '<details class="branches"><summary>打 '+label(r.tile)+' · '+(r.sh>1?'逐张看下一步进张':r.sh?'逐张看进听路线':'可增加胡张的改听路线')+'（'+s.plans.length+' 种）</summary>'+s.plans.map(p=>'<p>摸 '+label(p.t)+' ×'+p.n+' → '+(p.count?'打 '+label(p.discard)+' → '+(p.wins?summaryOuts(p.wins):'第二摸有 '+p.count+' 张有效进张'):r.sh>1?'第二摸无有效进张':'死听，无未见胡张')+'</p>').join('')+'</details>';
 }).join('');
 return '<div class="routes"><div class="routepair">'+cards+'</div>'+conclusion+legs+
 (hasOdds?'<details><summary>两摸概率怎么算？</summary><p>'+modelText+'</p><p>未见 N 张，共 N × (N−1) 种有序摸法。首摸能胡的每张计 N−1 种，其余按第二摸剩余可胡数加总。进听均值按每种进张的未见数加权，只对成功进听的分支求平均。活听至少剩一张可胡牌，宽听至少剩两种可胡牌。</p></details>':'')+
 (pair.some(r=>r.sh>1)?'<details><summary>两摸降向听怎么算？</summary><p>'+progressModel+'</p></details>':'')+'</div>';
}
// 只在第一摸降向听时才可能两摸降两步。逐个尝试合法弃牌，再按第二摸有效张数选优。
function progressInTwo(state,row,seen){
 const hand=without(state.hand,row.tile),fixed=state.melds?.length||0;
 const locked=(state.melds||[]).flatMap(m=>m.tiles);
 const suitsLeft=[0,1,2].filter(s=>s!==state.missing);
 const plans=row.draws.map(([t,n])=>{
  const drawn=hand.concat(t),c=tally(drawn);
  seen[t]++;
  let best={t,n,count:0};
  for(const d of new Set(drawn)){
   c[d]--;
   if(distance(c,suitsLeft,fixed,locked)===row.sh-1){
    const next=drawProgress(c,state.missing,seen,fixed,locked);
    if(next.total>best.count)best={t,n,discard:d,count:next.total};
   }
   c[d]++;
  }
  seen[t]--;
  return best;
 });
 return {plans,progressWays:plans.reduce((sum,p)=>sum+p.n*p.count,0)};
}
const progressGoal=sh=>sh===2?'进听':'降至 '+(sh-2)+' 向听';
const progressModel='按未见牌等概率、不放回摸两次。第一摸降向听后，在保持进度的出牌中选下次有效张数最多的一张，再算第二摸继续降向听的机会。按结构计算，进听可能没有活张。';
// 牌型、保听与退听的候选、已见的听口、压缩改良空间的已见牌。花色及方向均可变换。
// 每对题都从同一状态出发，尽量让两局的保听余量相同，只有后续可用的牌不同。
const retreatShapes=[
 ['1123478/2345678',10,7,'6666999/','/444666'],
 ['22344556/345556',13,1,'/444777','333666/22'],
 ['45567/345667899',11,4,'333666/','/22277799'],
 ['4567789/2378999',3,10,'/1114444','33344888/'],
 ['455566778/66679',6,17,'/888','33356/555'],
 ['12334556/344456',14,4,'444777/','/22234777'],
 ['3458899/4566778',15,7,'889/','/33355588'],
 ['4566778/1345699',3,9,'/222','33355588/'],
 ['4567/2255666778',3,14,'/44447','333888/22'],
 ['2345678/3455599',4,13,'/222599','11144466/'],
 ['33335/222345667',14,2,'444/','/55566888'],
 ['455667788/23678',6,10,'/1111444','33345588/'],
 ['12334/356667999',11,2,'222555/','/12224446'],
 ['11179/456667888',14,8,'888/','/33367778'],
 ['1344/2344556678',13,0,'222/','/11133344'],
 ['114455667/68999',3,16,'/777','33377888/'],
 ['13567/556677778',13,0,'222/','/44455668'],
 ['123445678/79999',7,17,'/888','11144666/'],
 ['455556777/45555',4,12,'/333666','33366688/'],
 ['233445667888/67',2,14,'/5558888','22255566/'],
 ['22345/333445999',11,1,'/222555','11666/666'],
 ['234445789/22345',3,10,'333666/','1114/1666'],
 ['44566/344555678',12,3,'55/','/22233356'],
 ['123455567/24678',0,10,'/333','3335888/5']
];
function routeTransform(roll){
 const order=deal([0,1,2],3,roll),flips=[roll(2),roll(2)];
 const id=t=>{
  const s=Math.floor(t/9),n=t%9;
  return order[s]*9+(flips[s]?8-n:n);
 };
 const cards=text=>sortHand(text.split('/').flatMap((r,s)=>[...r].map(d=>id(s*9+Number(d)-1))));
 return {id,cards,missing:order[2]};
}
function unseenPool(known){
 const seen=tally(known);
 return seen.flatMap((n,t)=>Array(4-n).fill(t));
}
function routeChoice(state){
 const rows=analyze(state.hand,state.missing,state.river);
 const [a,b]=state.routes.map(t=>routeStats(state,rows.find(r=>r.tile===t)).ways);
 return a===b?-1:Number(b>a);
}
function routeContrast(roll=random){
 for(let attempt=0;attempt<6;attempt++){
  const [shape,h,b,visible,blocked]=retreatShapes[roll(retreatShapes.length)];
  const {id,cards,missing}=routeTransform(roll);
  const hand=cards(shape),hold=id(h),back=id(b),base=cards(visible),risk=cards(blocked);
  const routes=deal([hold,back],2,roll);
  const waitsNow=waits(without(hand,hold),hand,missing);
  const others=unseenPool(hand.concat(base,risk)).filter(t=>!waitsNow.some(w=>w.t===t));
  const common=deal(others,attempt===5?0:roll(5),roll);
  // 同样的已见张数，两局都混入普通牌，避免根据某门张数猜答案。
  const spare=attempt===5?others.filter(t=>Math.floor(t/9)===missing):others;
  const relief=deal(spare,risk.length,roll);
  const state={level:0,hand,missing,routes};
  const frame=extra=>({...state,river:deal(base.concat(common,extra),base.length+common.length+extra.length,roll)});
  const open=frame(relief),closed=frame(risk);
  const a=routeChoice(open),c=routeChoice(closed);
  if(a<0||c<0||a===c)continue;
  return [{...open,answer:a},{...closed,answer:c}];
 }
 throw Error('对照牌型缺少可区分的路线');
}
function retreatTask(roll=random){
 const pair=routeContrast(roll);
 const state=pair[roll(2)];
 // 保留死听与宽听基础题，多数题让保听仍有活张，须同时考虑退听后的进张质量。
 if(roll(5)===0){
  const hold=analyze(state.hand,state.missing,state.river).find(r=>r.sh===0&&state.routes.includes(r.tile));
  const ws=waits(without(state.hand,hold.tile),state.hand,state.missing);
  const river=state.river.filter(t=>!ws.some(w=>w.t===t));
  if(roll(2))river.push(...ws.flatMap(w=>Array(w.n).fill(w.t)));
  const variant={...state,river:deal(river,river.length,roll)};
  const answer=routeChoice(variant);
  if(answer>=0)return {...variant,mode:9,answer};
 }
 return {...state,mode:9};
}
function retreatView(){
 return '<h2>保听还是退一步？</h2><div class="sub">哪种出牌在两次自摸内更容易胡？</div>'+
 '<div class="river"><small>已见</small>'+(tiles(q.river)||'暂无')+'</div><div class="river">'+handTiles(q.hand,q.routes)+'</div>'+
 '<small class="conditions">'+modelText+'</small><div class="options">'+q.routes.map((t,i)=>button('pick'+i,'打 '+label(t),choice===i?'picked':'')).join('')+'</div>'+
 (result?feedback():button('submit','确认答案','primary',choice===null?'disabled':''));
}
function retreatReview(){
 const ranked=analyze(q.hand,q.missing,q.river);
 const pair=q.routes.map(t=>ranked.find(r=>r.tile===t));
 const win=pair[q.answer],stat=routeStats(q,win);
 return '<p>两摸内优先打 '+label(win.tile)+'。'+(win.sh?'第一摸不能胡，但改良后的第二摸机会足以补回损失。':'立即听牌的优势更大，而且第一摸没胡也能改听。')+'</p><div class="lesson"><ol><li>先看牌河，扣掉手里与桌上能看见的牌。</li><li>保听比较直接胡张，退听则要看进听后还能胡几张。</li><li>打 '+label(win.tile)+'，第一摸直接胡占 '+stat.direct*(stat.N-1)+' 种，第二摸才胡占 '+stat.second+' 种。</li></ol></div>'+routeCards(q,pair,false)+button('azpractice','自由推演','outline');
}

// 复盘台只操作手牌快照。每一次打、摸都生成独立状态；撤销或切换路线不会修改原局。
let lab=null,comparePicks=[],replaySource=null;
function readyState(st){
 const m=st.melds.length;
 return st.hand.length+3*m===13;
}
function rankState(st){
 if(st.melds.length)return analyzeOpenHand(st.hand,st.melds,st.missing,st.river).ranked;
 return analyze(st.hand,st.missing,st.river);
}
function routeSelection(ranked){
 const first=ranked.find(r=>r.tile===comparePicks[0])||ranked[0];
 const second=ranked.find(r=>r.tile===comparePicks[1]&&r!==first)||ranked.find(r=>r!==first);
 comparePicks=[first,second].filter(Boolean).map(r=>r.tile);
 return [first,second].filter(Boolean);
}
function routeGoals(st,ranked){
 const top=ranked[0],dead=top.sh===0&&!top.total;
 const keep=ranked.filter(r=>r.sh===top.sh&&r.total===top.total).map(r=>label(r.tile)).join('、');
 const candidates=ranked.filter(r=>r.sh<2).map(r=>({r,s:routeStats(st,r)}));
 const max=Math.max(0,...candidates.map(x=>x.s.ways));
 const winners=candidates.filter(x=>x.s.ways===max);
 const names=winners.map(x=>label(x.r.tile)).join('、');
 const forecast=max?'两摸内自摸优先打 '+names+'（'+routePercent(max,winners[0].s.total)+'）':'按已见牌，两摸内没有自摸路线';
 return {dead,keep,winners,forecast,short:dead?'仅保叫可打 '+keep+'，没有未见胡张。'+forecast:'按向听与进张推荐打 '+keep};
}
function routePanel(ranked){
 const pair=routeSelection(ranked);
 const goals=routeGoals(az,ranked);
 const note=ranked[0].sh<2?'<div class="route-goal'+(goals.dead?' dead':'')+'"><strong>'+goals.forecast+'</strong>'+
  (goals.dead?'这手只能保叫，必须改听才有机会胡。':'')+'按所有合法弃牌比较，允许改听。若已没两次摸牌机会，应优先看实际余墙和查叫。</div>':'';
 azLastReport+='\n'+(ranked[0].sh<2?goals.forecast+'\n':'')+routeReport(az,pair);
 return note+'<div id="routeBox"><h3>多路线比较</h3><p>下拉可选任意弃牌。每条路线都能继续摸打。</p>'+routeCards(az,pair,true)+(pair.length===2&&pair[0].sh===pair[1].sh?diffDrawsHtml(...pair):'')+
 (ranked.length>=2?button('modelaz','同局模拟 · 比胡率、点炮与净收益','chosen'):'')+'</div>';
}
function routeReport(state,pair){
 return pair.map(r=>{
  const stats=routeStats(state,r);
  return '打 '+label(r.tile)+'：'+shText(r)+'，'+r.total+' 张'+(r.sh?'进张':'可胡')+(r.sh<2?'，两摸自摸 '+routePercent(stats.ways,stats.total):'，两摸内'+progressGoal(r.sh)+' '+routePercent(stats.progressWays,stats.total));
 }).join('\n')+'\n'+[pair.some(r=>r.sh<2)&&modelText,pair.some(r=>r.sh>=2)&&progressModel].filter(Boolean).join('\n');
}
function varyRoutes(slot,t){
 const old=comparePicks[slot];
 if(comparePicks[1-slot]===t)comparePicks[1-slot]=old;
 comparePicks[slot]=t;
}
function discardState(st,t){
 if(readyState(st)||!st.hand.includes(t))return null;
 if(st.hand.some(x=>Math.floor(x/9)===st.missing)&&Math.floor(t/9)!==st.missing)return null;
 return {...st,hand:without(st.hand,t),river:[...st.river,t],move:'打 '+label(t)};
}
function drawState(st,t){
 if(!readyState(st)||!Number.isInteger(t)||t<0||t>26||tally(knownTiles(st))[t]>=4)return null;
 return {...st,hand:sortHand([...st.hand,t]),move:'摸 '+label(t),drawn:t};
}
function beginLab(first){
 const base={hand:az.hand.slice(),river:az.river.slice(),missing:az.missing,melds:az.melds.slice()};
 lab={paths:[[base],[base]],slot:0};
 if(first!=null){
  const picks=comparePicks.includes(first)?comparePicks:[first];
  lab.slot=picks.indexOf(first);
  picks.forEach((t,i)=>{const next=discardState(base,t);if(next)lab.paths[i].push(next)});
 }
}
function labAction(a,i){
 const go=(anchor='')=>{
  render();
  const target=anchor&&document.getElementById(anchor);
  if(target)target.scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
 };
 if(a==='azreturn'){
  lab=null;page=replaySource??0;replaySource=null;return go();
 }
 if(a==='azdemo'||a==='azpractice'){
  const src=a==='azdemo'?routeExample():q;
  loadAnalyzerSnapshot({...src,discard:q===src&&!q.mode?choice:undefined});
  if(q===src&&q.routes)comparePicks=q.routes.slice();
  return go('azHand');
 }
 if(a==='azout'||a==='azlab'){
  beginLab(a==='azout'?i:null);
  return go('lab');
 }
 if(a==='azedit'){lab=null;return go('azHand')}
 if(!lab)return;
 const path=lab.paths[lab.slot],st=path.at(-1);
 if(a==='azswitch')lab.slot=i;
 if(a==='azundo'&&path.length>1)path.pop();
 if(a==='azreset')path.splice(1);
 if(a==='azdraw'||a==='azdrop'){
  const next=a==='azdraw'?drawState(st,i):discardState(st,i);
  if(next)path.push(next);
 }
 go('lab');
}
function labView(){
 const path=lab.paths[lab.slot],st=path.at(-1),waiting=readyState(st),seen=tally(knownTiles(st));
 const forced=st.hand.some(t=>Math.floor(t/9)===st.missing);
 const groups=!waiting&&!forced&&splitWin(st.hand);
 const active=(t,btn,disabled,cls='')=>{
  const count=4-seen[t],draw=btn==='azdraw';
  const caption=label(t)+(draw?'，未见 '+count+' 张':'')+(cls==='lit'?'，可胡':cls==='improves'?'，有效进张':'');
  return button(btn+t,face(t)+(draw?'<b class="cnt-badge">'+count+'</b>':''),'tile '+cls,'aria-label="'+caption+'" title="'+caption+'" '+(disabled?'disabled':''));
 };
 let info='',picker='';
 if(groups){
  const f=evaluateFan(st.hand,{extra:st.melds.flatMap(m=>m.tiles),open:!!st.melds.length,jingou:st.melds.length===4});
  info='<h3>已胡 · '+f.tags.join(' + ')+' · '+f.fan+' 番</h3>'+groupText(groups);
 }else if(waiting){
  const progress=forced?null:drawProgress(tally(st.hand),st.missing,seen,st.melds.length,st.melds.flatMap(m=>m.tiles));
  const ws=progress?.sh===0?waits(st.hand,knownTiles(st),st.missing):[];
  info=forced?'手里还有缺门。摸牌后先清缺。':progress.sh?progress.sh+' 向听 · '+progress.draws.length+' 种有效进张，共 '+progress.total+' 张':ws.length?'已听 · '+summaryOuts(ws):'死听 · 尝试摸牌改良';
  const tip=forced?'':progress.sh?'绿色外框为有效进张。':'金色为当前胡张。';
  picker='<h3>选择摸牌</h3><small>'+tip+'右上角为未见张数。</small>'+[0,1,2].map(s=>'<div class="waitgrid">'+Array.from({length:9},(_,r)=>{
   const t=9*s+r,hit=progress?.draws.some(([x])=>x===t);
   return active(t,'azdraw',seen[t]>=4,hit?(progress.sh?'improves':'lit'):'');
  }).join('')+'</div>').join('');
 }else if(forced){
  info='先打缺门（'+suits[st.missing]+'）。';
 }else{
  const ranked=rankState(st),top=ranked[0];
  info='点击手牌打出 · '+routeGoals(st,ranked).short+(top.sh===0&&!top.total?'':'（'+shText(top)+'，'+top.total+' 张'+(top.sh?'进张':'可胡')+'）');
 }
 const action=waiting?'摸牌':groups?'已胡':'出牌';
 const history=lab.paths.map((p,i)=>button('azswitch'+i,'<b>路线 '+(i?'B':'A')+'</b> '+(p.slice(1).map(s=>s.move).join(' → ')||'起手'),i===lab.slot?'current':'')).join('');
 const controls=button('azundo','撤销一步','outline',path.length===1?'disabled':'')+button('azreset','本路重来','outline')+button('azedit','返回比较','outline');
 return '<section id="lab" class="desk"><h2>自由推演 · '+action+'</h2><p>定缺 '+suits[st.missing]+'　·　两路独立，点击切换</p><div class="labpaths">'+history+'</div>'+
 (st.melds.length?'<p>固定副露　'+groupText(st.melds.map(m=>m.tiles))+'</p>':'')+
 '<div class="river">'+st.hand.map(t=>waiting||groups?tile(t):active(t,'azdrop',forced&&Math.floor(t/9)!==st.missing,st.drawn===t?'new-tile':'')).join('')+'</div>'+
 '<div class="labinfo">'+info+'</div><div class="actions">'+controls+'</div>'+picker+
 '<details><summary>已见牌河及他家副露 · '+st.river.length+' 张</summary><div class="river">'+tiles(st.river)+'</div></details></section>';
}
if(typeof document!=='undefined')document.addEventListener('change',e=>{
 if(!e.target.matches('select[data-route]'))return;
 const slot=Number(e.target.dataset.route);
 varyRoutes(slot,Number(e.target.value));render();
 document.querySelector('[data-route="'+slot+'"]')?.focus({preventScroll:true});
});

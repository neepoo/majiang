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
 const stats=row.sh===1?evalStep2(row,state):{plans:[]};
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
 if(hasOdds&&pair.length===2){
  const [a,b]=pair.map(r=>routeStats(state,r));
  const winner=pair[Number(b.ways>a.ways)];
  conclusion='<p class="route-note">'+(a.ways===b.ways?'两条路线在两摸内自摸的机会相同。':'只比两摸内自摸，打 '+label(winner.tile)+' 高 '+(100*Math.abs(a.ways-b.ways)/a.total).toFixed(2)+' 个百分点。')+
   (pair[0].sh!==pair[1].sh&&pair.every(r=>r.sh<2)?'可胡张数和进听张数用途不同。':'')+'</p>';
 }
 const cards=pair.map((r,i)=>{
  const s=routeStats(state,r);
  const title=editable?'<label>路线 '+(i?'B':'A')+' <select aria-label="路线 '+(i?'B':'A')+'" data-route="'+i+'">'+[...new Set(state.hand)].map(t=>'<option value="'+t+'" '+(r.tile===t?'selected':'')+'>打 '+label(t)+'</option>').join('')+'</select></label>':'打 '+label(r.tile);
  let body='<h4>'+title+'</h4><div>'+shText(r)+' · '+r.total+' 张'+(r.sh===0?'可胡':r.sh===1?'进听':'有效进张')+'</div>';
  if(r.sh<=1){
   body+='<strong>'+routePercent(s.ways,s.total)+'</strong><small>两摸内自摸<br>'+s.ways+' / '+s.total+'</small>';
   if(r.sh===1)body+='<p>'+s.multi+' 张能进多面听<br>进听后平均可胡 '+s.avgOuts.toFixed(2)+' 张</p>';
   else body+='<p>'+(r.total?'当前听 '+r.draws.map(([t,n])=>label(t)+'×'+n).join('、'):'死听 · 已无未见胡张')+'</p>';
  }else body+='<p>至少需要 '+(r.sh+1)+' 次自摸才能胡</p>';
  if(editable)body+=button('azout'+r.tile,'从这里推演','mini-btn');
  return '<div class="routecard">'+body+'</div>';
 }).join('');
 const legs=pair.map(r=>{
  const s=routeStats(state,r);
  if(!s.plans.length)return '';
  return '<details class="branches"><summary>打 '+label(r.tile)+' · '+(r.sh?'逐张看进听路线':'可增加胡张的改听路线')+'（'+s.plans.length+' 种）</summary>'+s.plans.map(p=>'<p>摸 '+label(p.t)+' ×'+p.n+' → '+(p.count?'打 '+label(p.discard)+' → '+summaryOuts(p.wins):'没有可胡的未见牌')+'</p>').join('')+'</details>';
 }).join('');
 return '<div class="routes"><div class="routepair">'+cards+'</div>'+conclusion+legs+
 (hasOdds?'<details><summary>两摸概率怎么算？</summary><p>'+modelText+'</p><p>未见 N 张，共 N × (N−1) 种有序摸法。首摸能胡的每张计 N−1 种，其余按第二摸剩余可胡数加总。进听均值按每种进张的未见数加权，只对成功进听的分支求平均。多面听按至少两种有效听口计算。</p></details>':'')+'</div>';
}
function retreatTask(roll=random){
 const [a,b,missing]=deal([0,1,2],3,roll);
 const flip=roll(2);
 const id=(s,n)=>9*s+(flip?9-n:n-1);
 // 每组先给出保听与退听两种合法出牌，再改变花色、方向和已见张数。
 const shapes=[
  ['2234455689','6888',1,6,0,9],
  ['1123478','2345678',1,2,0,8],
  ['34999','344556688',1,3,0,3],
  ['1234456678','2499',0,1,1,2],
  ['12555678','234899',1,8,0,1]
 ];
 const [x,y,f,d,g,h]=shapes[roll(shapes.length)];
 const hand=sortHand([...x].map(n=>id(a,+n)).concat([...y].map(n=>id(b,+n))));
 const hold=id([a,b][f],d),back=id([a,b][g],h);
 const ready=waits(without(hand,hold),hand,missing);
 const river=ready.flatMap(w=>Array(w.n).fill(w.t)).slice([0,1,1,2,8][roll(5)]);
 const seen=tally(hand.concat(river));
 const pool=[];
 for(let t=0;t<27;t++)if(!ready.some(w=>w.t===t))for(let n=seen[t];n<4;n++)pool.push(t);
 river.push(...deal(pool,roll(7),roll));
 const state={mode:9,level:0,hand,river:deal(river,river.length,roll),missing};
 const ranked=analyze(hand,missing,state.river);
 const routes=deal([hold,back],2,roll);
 const scores=routes.map(t=>routeStats(state,ranked.find(r=>r.tile===t)).ways);
 if(scores[0]===scores[1])return retreatTask(roll);
 return {...state,routes,answer:Number(scores[1]>scores[0])};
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
function trainingBar(){
 const i=stages.findIndex((_,i)=>!stageStats(i).pass);
 return '<div class="studybar">'+button('stage'+(i<0?0:i),icon('book')+(i<0?'复习课程':'继续学习 · 第 '+(i+1)+' 关'))+button('stage23','向听倒退')+button('azdemo','自由推演 '+icon('arrow'))+'</div>';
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
function routePanel(ranked){
 const pair=routeSelection(ranked);
 azLastReport+='\n'+routeReport(az,pair);
 return '<div id="routeBox"><h3>多路线比较</h3><p>下拉可选任意弃牌。每条路线都能继续摸打。</p>'+routeCards(az,pair,true)+(pair.length===2&&pair[0].sh===pair[1].sh?diffDrawsHtml(...pair):'')+'</div>';
}
function routeReport(state,pair){
 return pair.map(r=>{
  const stats=routeStats(state,r);
  return '打 '+label(r.tile)+'：'+shText(r)+'，'+r.total+' 张'+(r.sh?'进张':'可胡')+(r.sh<2?'，两摸自摸 '+routePercent(stats.ways,stats.total):'');
 }).join('\n')+'\n'+modelText;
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
  const progress=forced?null:drawProgress(tally(st.hand),st.missing,seen,st.melds.length);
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
  info='点击手牌打出 · 速度优先可打 '+ranked.filter(r=>r.sh===top.sh&&r.total===top.total).map(r=>label(r.tile)).join('、')+'（'+shText(top)+'，'+top.total+' 张'+(top.sh?'进张':'可胡')+'）';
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

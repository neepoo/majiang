'use strict';
// 所有题先固定可见牌和假设。答案不依赖随后实际摸到的牌，也不把对手暗牌当作已知。
const advSuit=t=>Math.floor(t/9);
const advModes=[15,16,17,18,19,20,21,25,26,27];
const advMemo=new WeakMap();
const advTally=(a,f)=>a.reduce((v,x)=>v+f(x),0);
const advPairs=hand=>advTally(tally(hand),n=>Math.floor(n/2));
const advLegal=(st,rows)=>st.hand.some(t=>advSuit(t)===st.missing)?rows.filter(r=>advSuit(r.tile)===st.missing):rows;
// 2 次无放回自摸的整数组合数。第一摸直接胡即停止，否则选下一摸「张数 × 倍数」之和最大的出牌。
// 缓存只在当前题生效。同一副 13 张牌的结构听口可复用，余张随第一摸单独扣减。
function advValueRows(st){
 const {hand,river,missing,kind,wall,active,risk,opp,penalty,noCall}=st;
 const seen=tally(hand.concat(river)),n=108-hand.length-river.length;
 const end=kind===26,two=!end&&wall>=(active+1)*2;
 const unit=two?n*(n-1):n;
 const cache=new Map();
 function winning(h,draw=-1){
  const k=sortHand(h.slice()).join(',');
  if(!cache.has(k)){
   const outs=[];
   for(let t=0;t<27;t++){
    if(seen[t]===4||advSuit(t)===missing)continue;
    const full=h.concat(t);
    if(!splitWin(full))continue;
    const fan=evaluateFan(full);
    outs.push({t,mult:fan.mult,tags:fan.tags.join('·'),n:4-seen[t]});
   }
   cache.set(k,outs);
  }
  const outs=cache.get(k);
  return draw===-1?outs:outs.map(o=>o.t===draw?{...o,n:o.n-1}:o).filter(o=>o.n>0);
 }
 const value=outs=>advTally(outs,w=>w.mult*w.n);
 const rows=analyze(hand,missing,river).map(r=>{
  const disc=r.tile,base=without(hand,disc);
  const outs=r.sh===0?winning(base):[];
  const direct=value(outs),plans=[];
  if(two&&r.sh<=1){
   const first=r.sh===0?seen.map((c,t)=>[t,4-c]):r.draws;
   for(const [t,count] of first){
    if(!count||outs.some(o=>o.t===t))continue;
    const h=base.concat(t);
    let best=null;
    for(const d of advSuit(t)===missing?[t]:new Set(h)){
     const ws=winning(without(h,d),t);
     const sum=value(ws);
     if(sum&&(!best||sum>best.sum||sum===best.sum&&countOuts(ws)>countOuts(best.ws)))best={t,count,d,sum,ws};
    }
    if(best)plans.push(best);
   }
  }
  const weight=direct*(two?n-1:1)+advTally(plans,p=>p.sum*p.count);
  const danger=advSuit(disc)===opp?0:risk;
  const max=!r.sh?Math.max(1,...outs.map(o=>o.mult)):0;
  // 百分率均用千分数，防止相近收益被四舍五入成相同答案。
  const onPass=end?(max?noCall*max:-(1000-noCall)*penalty):weight*active;
  const den=end?1000:unit;
  const score=(1000-danger)*onPass-danger*penalty*den;
  return {...r,outs,plans,danger,max,two,direct,n,weight,score,den,ev:score/(1000*den)};
 });
 return rows.sort((a,b)=>b.score-a.score||a.sh-b.sh||b.total-a.total);
}

// 数字串仅限定起手结构，换花、镜像、牌河及风险条件都在开题时重新抽取。
const advHands={
 16:['45679/223566799','13378/334455788','1234777889/5888','5799/4556778999','233478/22235679','246788999/11388','113447899/11577','11225799/113559','22335788/123456','125577/11134588','12346788/455789','12379/114455789','2346779/1235788','2347778/3566899','33577788/111349','23556779/223567','445669/12345689','114568/22344578'],
 18:['122345778/11459','11245778/278899','1133448/1225689','2568899/1234589','357889/13357889','1244599/1225568','1233479/1346679','12478999/334468','12235599/346689','2233566779/1378','115679/14455889','112446789/13568','2399/1233568899','12579/133347899','24556899/344567','23899/122335899','1224799/2457789','12445567/346889','124557/11255689','2446689/1346889','145778/12245578','11245578/356899','11245899/147899','2355689/3446689','12556889/125578','1445899/2455689'],
 19:['22234999/234779','222345/34445688','345/12355557799','44555666677/234','77889/123333456','2233444567/2348','7/1112334555777','11122399/123888','1234567777/3399','234/22333777889','33789/113333567','11666/122233789','45556789/222566','22555567889/789','12223345/223666','56777/555666679','3334566/1117899','34445777/233678','456667/22233678','4466777/6677889','223445/33366678'],
 20:['55677/223344566','556677/22345599','2244778899/4556','4556778899/4488','112233445699/44','99/113445566788','116677889/44566','11/122334467788','224566/22445566','22778899/224456','122344/33445566','1233778899/4466','223344/11566799','11223399/233455','2244/3455667788','33778899/344577','12233/116778899','2233/3344557889','55/113344556678','667899/33445599','4456/4455667788'],
 21:['445556677899/44','3444555666778/6','112223345677/33','344555666678/55','123444556789/55','233455566778/55','122345677889/33','123334455689/77','5666777788899/8','1234556778899/5','445666677788/11','245556667789/22','1233456777889/2','222333444568/66','1233455667778/3','1234556677889/6','334445556778/66','3445556677789/4','123667778899/22','1235666777889/5','1235566777889/5'],
 25:['1237/4445678889','1236/6666777788','1235/2333344566','1235/4445667888','1237/4555566667','1235/5666677778','1235/5567788889','1237/3334555567','1237/1233345666','1236/4567778999','1235/5555666677','1236/1234456777','1237/5666677899','1235/5556677888','1235/1233456666','1237/2333444678','1236/3334555567','1235/1112222334','1235/2223344445','1236/1112333456','1236/2345567888']
};
const advPick=(arr,roll)=>arr[roll(arr.length)];
const advFive=['117889/34478899','2244566788/5579','22345599/455677','2233446/2446899','123377889/35566','23346688/556799','22466/334566788','566799/33446678','1122336/1123447','11277/223344579','445667899/44588'];
function advScene(kind,level,roll,fixedMissing=null){
 const src=routeTransform(roll),missing=fixedMissing??src.missing;
 const swap=t=>t%9+9*(advSuit(t)===missing?src.missing:advSuit(t)===src.missing?missing:advSuit(t));
 const cards=text=>sortHand(src.cards(text).map(swap)),id=t=>swap(src.id(t));
 const pool=()=>unseenPool([]).filter(t=>advSuit(t)!==missing);
 if(kind===15){
  const size=roll(5)<2?1+roll(3):0;
  let hand=deal(pool(),13-size,roll);
  if(!size&&roll(4)===0){
   // 给已听牌的拆法留足比例，避免随机手牌几乎全是两向听。
   hand=cards(advPick(advHands[19],roll));
   hand=without(hand,hand.find(t=>waits(without(hand,t),hand,missing).length));
  }
  hand=sortHand(hand.concat(deal(unseenPool([]).filter(t=>advSuit(t)===missing),size,roll)));
  return {kind,hand,missing,river:[]};
 }
 const five=kind===20&&roll(3)===0;
 const shapes=five?advFive:advHands[kind]||advHands[kind===17?18:advPick([19,20,21,25],roll)];
 const hand=cards(advPick(shapes,roll));
 const end=kind===26,attack=kind===25||end;
 const active=end?1:3;
 const wall=end?1:five?16+roll(25):kind===19?35+roll(11):kind===17?27+roll(10):kind===16?15+roll(22):
  kind===18?22+roll(18):kind===25?12+roll(17):advPick([4+roll(4),11+roll(15),32+roll(13)],roll);
 const opp=advSuit(id(kind===25&&roll(4)?9:roll(2)*9));
 const risk=attack?advPick(end?[8,35,90,180,300,450]:[3,12,27,48,100,180,250],roll):0;
 const noCall=end?advPick([100,200,350,550,750],roll):0;
 const penalty=end?advPick([2,4,8],roll):4;
 const pile=unseenPool(hand);
 // 有时已见牌会严重挤压七对单钓。普通形也要按同一副牌河重新计算。
 const short=[];
 if(kind===20&&!five&&roll(2)){
  for(const t of hand.filter(t=>tally(hand)[t]===1)){
   const n=1+roll(3);
   for(let i=0;i<n;i++)short.push(...pile.splice(pile.indexOf(t),1));
  }
 }
 // 保留至少一种活听，避免所有打法的收益都为零。
 if(five){
  for(const t of hand.filter(t=>tally(hand)[t]===1))pile.splice(pile.indexOf(t),1);
 }else if(kind>=19&&!end){
  const options=[...new Set(hand)].flatMap(d=>waits(without(hand,d),hand.concat(short),missing));
  const reserve=advPick(options,roll);
  if(reserve)pile.splice(pile.indexOf(reserve.t),1);
 }
 const shown=short.concat(deal(pile,55-wall-short.length,roll));
 const river=deal(shown,shown.length,roll);
 return {kind,hand,missing,river,wall,active,opp,risk,noCall,penalty};
}
function advBlind(st){
 const kept=st.hand.filter(t=>advSuit(t)!==st.missing);
 return distance(tally(kept),[0,1,2].filter(s=>s!==st.missing));
}
function advBuild(mode,level,seed){
 const roll=seeded(seed),first=advScene(mode===27?15:mode,level,roll);
 const series=[first];
 if(mode===17){
  // 特意训练连续不进张，按参考路线预设摸牌。用户走其他路线时不再重新发牌。
  const pile=unseenPool(first.hand.concat(first.river));
  let h=first.hand,visible=first.river;
  for(let j=0;j<2;j++){
   const best=advLegal({hand:h,missing:first.missing},analyze(h,first.missing,visible))[0];
   const other=deal(pile,3,roll);
   const blanks=pile.filter(t=>!best.draws.some(([u])=>t===u));
   const same=blanks.filter(t=>advSuit(t)!==first.missing);
   const draw=advPick(same.length&&roll(4)?same:blanks,roll);
   pile.splice(pile.indexOf(draw),1);
   series.push({other,draw});
   h=sortHand(without(h,best.tile).concat(draw));
   visible=visible.concat(best.tile,other);
  }
 }else if(mode===18){
  series.push({...first,kind:28,target:advPick(first.hand.concat(first.river),roll)});
 }else if(mode===19){
  const wall=4+roll(4);
  const known=first.hand.concat(first.river),pile=unseenPool(known);
  const routes=[...new Set(first.hand)].map(d=>{
   const base=without(first.hand,d),outs=waits(base,known,first.missing);
   return {outs,sum:advTally(outs,o=>o.n*evaluateFan(base.concat(o.t)).mult)};
  }).sort((a,b)=>b.sum-a.sum);
  const alternate=routes.flatMap(r=>r.outs).filter(o=>!routes[0].outs.some(w=>w.t===o.t));
  const reserve=advPick(alternate.length?alternate:routes[0].outs,roll);
  if(reserve)pile.splice(pile.indexOf(reserve.t),1);
  // 一部分对照局让早巡的主力听口在晚巡耗尽，另一些自然抽取，不能机械反选。
  const blocked=[];
  if(alternate.length&&roll(2))for(const w of routes[0].outs){
   while(pile.includes(w.t))blocked.push(...pile.splice(pile.indexOf(w.t),1));
  }
  const river=first.river.concat(blocked,deal(pile,first.wall-wall-blocked.length,roll));
  series.push({...first,wall,river});
 }else if(mode===27){
  const main=advScene(19+roll(3),level,roll,first.missing);
  series.push({...main,kind:28,target:advPick(main.hand.concat(main.river),roll)},main,
   advScene(25,level,roll,first.missing),advScene(26,level,roll,first.missing));
 }
 return {mode,level,seed,hand:first.hand,missing:first.missing,river:first.river,series};
}
function advTask(mode,level=0,roll=random){
 if(!advModes.includes(mode))throw Error('不支持的进阶关卡');
 return advBuild(mode,level,roll(2147483647));
}

function advSpot(x,picks){
 if(x.mode!==17)return x.series[picks.length];
 const st=x.series[0],hand=st.hand.slice(),river=st.river.slice();
 for(let i=0;i<picks.length;i++){
  const d=picks[i],frame=x.series[i+1];
  hand.splice(hand.indexOf(d),1);
  hand.push(frame.draw);
  river.push(d,...frame.other);
 }
 return {...st,hand:sortHand(hand),river,wall:st.wall-picks.length*4};
}
function advOptions(st){
 if(st.kind===15)return [0,1,2,3,4,5,6];
 if(st.kind===28)return [0,1,2,3,4];
 const forced=st.hand.filter(t=>advSuit(t)===st.missing);
 return [...new Set(forced.length?forced:st.hand)];
}
function advShapeRows(st){
 return advLegal(st,analyze(st.hand,st.missing,st.river)).map(r=>{
  // 仅当向听相同才比较一摸进张，先处理强制清缺。
  if(st.kind!==16||r.sh!==1)return {...r,score:-1000*r.sh+r.total};
  const quality=evalStep2(r,st);
  return {...r,quality,score:-1000*r.sh+quality.multi+r.total/100};
 }).sort((a,b)=>b.score-a.score);
}
function advGrade(x,picks){
 if(!advMemo.has(x))advMemo.set(x,new Map());
 const cache=advMemo.get(x),key=x.mode===17?picks.join(','):picks.length;
 if(cache.has(key))return cache.get(key);
 const st=advSpot(x,picks),k=st.kind;
 let rows=[],best;
 if(k===15)best=[advBlind(st)];
 else if(k===28)best=[4-tally(st.hand.concat(st.river))[st.target]];
 else{
  rows=k<19?advShapeRows(st):advValueRows(st);
  best=rows.filter(r=>r.score===rows[0].score).map(r=>r.tile);
 }
 const skill=k===15?2:k===28?1:k<19?3:k>=25?6:7;
 const hit={st,rows,best,skill};
 cache.set(key,hit);
 return hit;
}
function advBest(x){
 const picks=[];
 while(picks.length<x.series.length)picks.push(advGrade(x,picks).best[0]);
 return picks.join(',');
}
function advPicksOk(x,v){
 if(typeof v!=='string'||!/^(0|[1-9]\d?)(,(0|[1-9]\d?)){0,4}$/.test(v))return false;
 const p=v.split(',').map(Number);
 return p.length===x.series.length&&p.every((t,i)=>advOptions(advSpot(x,p.slice(0,i))).includes(t));
}
function validAdv(x,v){
 if(!advModes.includes(x.mode)||!Number.isInteger(x.seed)||x.seed<0||x.seed>=2147483647||!Number.isInteger(x.level)||x.level<0||x.level>2)return false;
 // 只接受按题号能完整复原的手牌和牌河，避免导入内容改写收益参数或夹带额外摸牌。
 const src=advBuild(x.mode,x.level,x.seed);
 if(['hand','missing','river','series'].some(k=>JSON.stringify(src[k])!==JSON.stringify(x[k])))return false;
 if(x.advChoice!==undefined||x.advHits!==undefined){
  if(x.advChoice!==v||!Array.isArray(x.advHits)||x.advHits.length!==x.series.length||!x.advHits.every(b=>typeof b==='boolean'))return false;
 }
 return advPicksOk(x,v);
}
function advResults(x,v){
 const answers=v.split(',').map(Number);
 return answers.map((t,i)=>{
  const item=advGrade(x,answers.slice(0,i));
  return {...item,t,ok:item.best.includes(t)};
 });
}
function advCorrect(x,v){
 return advPicksOk(x,v)&&advResults(x,v).every(r=>r.ok);
}
function advSkills(x,v){
 if(x.advChoice===v&&Array.isArray(x.advHits)){
  return x.advHits.map((ok,i)=>{
   const k=x.mode===17?17:x.series[i].kind;
   return [k===15?2:k===28?1:k<19?3:k>=25?6:7,ok];
  });
 }
 return advResults(x,v).map(({skill,ok})=>[skill,ok]);
}
let advRun=null;
function advBegin(){
 if(q.advChoice!==undefined){
  const {advChoice,advHits,...task}=q;
  q=task;
 }
 advRun={picks:[],selected:null};
}
function advAction(a,i){
 if(!advModes.includes(q.mode))return;
 if(result){
  if(a!=='advexplore'||i>=q.series.length)return;
  const p=choice.split(',').map(Number),st=advSpot(q,p.slice(0,i));
  loadAnalyzerSnapshot({...st,discard:[15,28].includes(st.kind)?undefined:p[i]});
  return;
 }
 const run=advRun;
 if(a==='advpick'&&advOptions(advSpot(q,run.picks)).includes(i)){
  run.selected=i;
  render();
 }else if(a==='advgo'&&run.selected!=null){
  run.picks.push(run.selected);run.selected=null;
  if(run.picks.length===q.series.length){
   choice=run.picks.join(',');
   const hits=advResults(q,choice).map(r=>r.ok);
   // 将分项结果一并写入日志，能力面板无需重复枚举几百道两摸题。
   const task={...q,advChoice:choice,advHits:hits};
   advMemo.set(task,advMemo.get(q));q=task;
   return submit();
  }
  render();
 }
}

const advName={
 15:'还差几次有效进张才听牌？',16:'怎样留下更多宽听机会？',17:'这一巡怎么调整？',18:'这手散牌怎么提速？',
 19:'按当前余巡，打哪张收益更高？',20:'留七对，还是走普通形？',21:'冲清一色，还是保留异门？',
 25:'哪张能兼顾安全与进听？',26:'最后一巡，怎样少赔多收？'
};
const advTitle=st=>st.kind===28?label(st.target)+' 还有几张未见？':advName[st.kind];
const advStepLabel=(x,i)=>x.mode===17?'第 '+(i+1)+' 巡':x.mode===19?(i?'晚巡':'早巡'):'第 '+(i+1)+' 问';
const advPct=n=>(n/10)+'%';
const advAmount=n=>(n>0?'+':'')+n.toFixed(4);
function advContext(st){
 const k=st.kind;
 if(k===15)return '按 13 张手牌判断。普通形与七对取较快的一条。缺门牌必须换掉，清缺期间摸到的牌可同时补齐结构。';
 if(k===16)return '先保向听，再比能转宽听的进张数。每次进听选剩余胡张最多的打法，其中有两种及以上活听口才算宽听。最后比总进张。';
 if(k===17)return '按你实际的舍牌继续。先清缺，再比向听和进张。练习预设了沿参考打法连续不进张的两摸。';
 if(k===18)return '先找最短听牌距离，再数有效进张。同向听时，未见进张更多的打法优先。';
 if(k===28)return '手牌与公开牌都要扣掉。每一张只数一次。';
 const risk='对家缺'+suits[st.opp]+'。假设打该门不会点炮，打另一门有 '+advPct(st.risk)+' 的点炮风险，赔 '+st.penalty+' 倍。';
 if(k===26)return risk+'安全通过后，对家有 '+advPct(st.noCall)+' 概率无叫。只剩我们两家，算点炮与查叫。';
 const horizon=st.wall>=8?'两次':'一次';
 return (k===25?risk+'其他人不接炮。':'')+'只算接下来'+horizon+'自摸机会的'+(k===25?'净':'')+'收益。自摸由三家分别支付对应倍数。';
}
function advModel(st){
 if(st.kind<19||st.kind===28)return '';
 const n=108-st.hand.length-st.river.length;
 const rules=st.kind===26?'最后一张由对家摸，略去摸牌后的胡牌。双方同为有叫或无叫时持平。仅你有叫则收最高活听倍数，死听按 1 倍，仅对家有叫则赔 '+st.penalty+' 倍。':
  '从 '+n+' 张未见牌中等概率、不放回地摸牌。'+(st.wall>=8?'首摸能胡就胡，否则强制清缺或打出下一摸「剩余张数 × 倍数」合计最高的一张。':'余牌只够自己再摸一次。')+
  '忽略碰杠、接炮、特殊事件和查叫，其他三家始终在场。'+(st.kind===25?'只算本次弃牌的点炮风险。':'不计点炮。');
 return '<details class="adv-model"><summary>查看收益假设</summary>'+rules+(st.kind>=25?'点炮率来自题设，不能据此推断真实牌桌上的概率。':'')+'</details>';
}
function advHand(st,playable,mark=null){
 const options=advOptions(st);
 let high=false,picked=false;
 return '<div class="hand adv-hand">'+st.hand.map(t=>{
  const hit=t===mark&&!high;
  const sel=playable&&advRun.selected===t&&!picked;
  if(hit)high=true;
  if(sel)picked=true;
  const cls=(hit?' new-tile':'')+(advSuit(t)===st.missing?' miss-tile':'');
  return playable?button('advpick'+t,face(t),'tile'+cls+(sel?' selected':''),'aria-label="打 '+label(t)+'" aria-pressed="'+sel+'"'+(options.includes(t)?'':' disabled')):tile(t,cls);
 }).join('')+'</div>';
}
const advRiver=st=>!st.river.length?'':'<details class="adv-known" open><summary>公开牌 · '+st.river.length+' 张，已按花色整理</summary><div class="river">'+sortHand(st.river.slice()).map(t=>tile(t,'mini')).join('')+'</div></details>';
function advView(){
 if(result)return '<h2>'+allModes[q.mode]+'</h2>'+feedback();
 const {picks,selected}=advRun,i=picks.length,st=advSpot(q,picks);
 const manual=st.kind!==15&&st.kind!==28,total=q.series.length,k=st.kind;
 const caption=advStepLabel(q,i)+(q.mode===27?' · 综合考试':'');
 const draw=q.mode===17&&i?q.series[i]:null;
 const next=i+1===total?'提交并复盘':q.mode===17?'打出并摸牌':q.mode===19?'看晚巡':'下一问';
 const picked=selected===null?'':manual?'打 '+label(selected)+' · ':'';
 const ask=!manual?'<div class="options adv-options">'+advOptions(st).map(n=>
  button('advpick'+n,k===15?(n?n+' 向听':'听牌'):n+' 张',selected===n?'picked':'','aria-pressed="'+(selected===n)+'"')
 ).join('')+'</div>':'';
 const head='<div class="adv-head">'+(total>1?'<b>'+caption+' / '+total+'</b>':'')+
  (st.wall!=null?'<span>余墙 '+st.wall+' 张</span>':'')+(k>=19&&k<=26?'<span>对手 '+st.active+' 家</span>':'')+'</div>';
 const events=draw?'<p class="adv-turn">上巡打 '+label(picks.at(-1))+'　·　三家依次打 '+draw.other.map(label).join('、')+'　·　摸到 '+label(draw.draw)+'</p>':'';
 return '<div class="adv-body">'+head+'<h2>'+advTitle(st)+'</h2>'+events+
  '<p class="adv-prompt">'+advContext(st)+'</p>'+advModel(st)+
  advRiver(st)+advHand(st,manual,draw?.draw)+ask+
  '<div class="actions">'+button('advgo',picked+next,'primary',selected===null?'disabled':'')+'</div></div>';
}

function advCountReview(st,t,answer){
 if(st.kind===28){
  const h=tally(st.hand)[st.target],r=tally(st.river)[st.target];
  return '<p>'+label(st.target)+' · 4 − 手牌 '+h+' − 已见 '+r+' = <b>'+answer+' 张未见</b>。你数了 '+t+' 张。未见牌也可能在对手手里。</p>';
 }
 const kept=st.hand.filter(v=>advSuit(v)!==st.missing),pairs=advPairs(kept);
 const [a,b]=[0,1,2].filter(s=>s!==st.missing).map(s=>suitScore(tally(kept).slice(s*9,s*9+9)));
 const normal=13-Math.max(...a.map((score,i)=>score+b[9-i]));
 const seven=13-2*pairs-Math.min(7-pairs,kept.length-2*pairs);
 return '<p>你判断为 '+t+' 向听。普通形 '+normal+' 向听，七对 '+seven+' 向听，较快的是 <b>'+answer+' 向听</b>。</p>'+
  (kept.length===13?structure(kept,answer):
   '<p>有 '+(13-kept.length)+' 张缺门牌，先去掉。保留的 '+kept.length+' 张里有 '+pairs+' 对。普通形最多能留下 '+(13-normal)+' 张，七对最多能留下 '+(13-seven)+' 张。补牌和清缺可以同时完成，不能再把缺门数加一次。</p>');
}
function advProgress(r){
 return r.sh?r.sh+' 向听 · '+r.total+' 张进张':r.total?'听 '+r.total+' 张':'死听';
}
function advTable(st,rows,t){
 const value=st.kind>=19,wide=st.kind===16;
 const cols=value?'<th>点炮率</th><th>净收益</th>':wide?'<th>转宽听</th>':'<th>进张种类</th>';
 const body=rows.map(r=>{
  const cols=value?'<td>'+advPct(r.danger)+'</td><td>'+advAmount(r.ev)+'</td>':wide?'<td>'+(r.quality?r.quality.multi+' 张':'—')+'</td>':'<td>'+r.draws.length+' 种</td>';
  return '<tr'+(r.score===rows[0].score?' class="adv-good"':'')+'><td>'+label(r.tile)+(r.tile===t?' · 你':'')+'</td><td>'+advProgress(r)+'</td>'+cols+'</tr>';
 }).join('');
 return '<details class="adv-all"><summary>比较全部 '+rows.length+' 种合法出牌</summary><table><thead><tr><th>打出</th><th>进度</th>'+cols+'</tr></thead><tbody>'+body+'</tbody></table></details>';
}
function advShapeReview(st,mine,top){
 const forced=st.hand.some(t=>advSuit(t)===st.missing);
 if(forced)return '<p>这巡摸回定缺门，先清缺。原先的结构不变，这张已经打出，下一巡应作为已见牌扣掉。</p>';
 let why='';
 if(st.kind===16){
  const q=top.quality;
  const multi=q.plans.filter(p=>p.wins.length>=2);
  why='<p>能进听的 '+top.total+' 张中，有 <b>'+q.multi+' 张能变宽听</b>。'+
   (multi.length?'摸 '+multi.map(p=>label(p.t)+'×'+p.n).join('、')+' 后，按胡张数选优仍有至少两种听口。':'本局没有满足条件的宽听，转而比较进张。')+'</p>'+
   '<details><summary>每种进张后的听口</summary>'+q.plans.map(p=>'<p>摸 '+label(p.t)+' → 打 '+label(p.discard)+' → '+summaryOuts(p.wins)+'</p>').join('')+'</details>';
 }else if(mine.sh>top.sh)why='<p>这次多走了 '+(mine.sh-top.sh)+' 步。先检查是否打断顺刻，或把唯一可用的将拆掉。</p>';
 else if(mine.total<top.total){
  const only=(a,b)=>a.draws.filter(([t])=>!b.draws.some(([u])=>u===t)).map(([t,n])=>label(t)+'×'+n).join('、')||'无';
  why='<p>同向听少了 '+(top.total-mine.total)+' 张进张。打 '+label(top.tile)+' 独有 '+only(top,mine)+'，打 '+label(mine.tile)+' 独有 '+only(mine,top)+'。</p>';
 }
 return why+'<p>打 '+label(top.tile)+' 可达 '+advProgress(top)+'。</p><div class="draw-bar">'+miniDraws(top.draws)+'</div>'+
  '<details><summary>如何拆牌</summary>'+structure(without(st.hand,top.tile),top.sh)+'</details>';
}
const advWins=outs=>outs.map(w=>label(w.t)+'余'+w.n+'张（'+w.tags+' ×'+w.mult+'）').join('、');
function advEquation(st,r){
 const end=st.kind===26;
 const pass=end?(r.max?advPct(st.noCall)+' × '+r.max:'−'+advPct(1000-st.noCall)+' × '+st.penalty):
  r.weight+' × '+st.active+' ÷ '+r.den;
 const eq=r.danger?'(1 − '+advPct(r.danger)+') × ('+pass+') − '+advPct(r.danger)+' × '+st.penalty:pass;
 const counted=r.two&&r.plans.length&&!end?'<details><summary>两摸收益如何相加</summary>'+
  '<p>首摸直接胡的加权张数为 '+r.direct+'，乘 '+(r.n-1)+' 种后续位置。首摸没胡时，各分支用首摸张数乘下一摸的加权张数，再相加得 '+(r.weight-r.direct*(r.n-1))+'。分母为 '+r.n+' × '+(r.n-1)+'。</p>'+
  r.plans.map(p=>'<p>摸 '+label(p.t)+' ×'+p.count+' → 打 '+label(p.d)+' → '+advWins(p.ws)+'，本分支计 '+p.count+' × '+p.sum+'。</p>').join('')+'</details>':'';
 return '<div class="adv-equation"><b>打 '+label(r.tile)+'</b> · '+advProgress(r)+'<br>'+
  (r.outs.length?advWins(r.outs)+'<br>':'')+eq+' = <b>'+advAmount(r.ev)+' 倍</b>'+counted+'</div>';
}
function advValueReview(st,rows,mine){
 const top=rows[0];
 const alt=mine.tile!==top.tile?mine:rows.find(r=>r.tile!==top.tile&&
  (st.kind===20?advPairs(without(st.hand,r.tile))!==advPairs(without(st.hand,top.tile)):
   st.kind===21?advSuit(r.tile)!==advSuit(top.tile):st.kind>=25?r.danger!==top.danger:r.direct!==top.direct))||rows[1];
 const fastest=rows.slice().sort((a,b)=>a.sh-b.sh||b.total-a.total)[0];
 let note='';
 if(st.kind===19)note='直接胡牌时，打 '+label(top.tile)+' 的加权张数是 '+top.direct+'。'+(top.two?'还要给首摸改良后的高番机会计入收益。':'余牌只够再摸一次，当前听口的剩余张数与倍数决定选择。');
 if(st.kind===20)note='打 '+label(top.tile)+' 留 '+advPairs(without(st.hand,top.tile))+' 对，打 '+label(alt.tile)+' 留 '+advPairs(without(st.hand,alt.tile))+' 对。七对按 4 倍起算，若单钓已见太多，普通形的宽听也能反超。';
 if(st.kind===21)note='打 '+label(top.tile)+' 后还留 '+Math.min(...[0,1,2].filter(s=>s!==st.missing).map(s=>without(st.hand,top.tile).filter(t=>advSuit(t)===s).length))+' 张异门。清一色多 2 番，每种胡牌还要乘实际未见张数。';
 if(st.kind===25)note='对家缺'+suits[st.opp]+'。'+(top.danger?'本题的进攻收益仍能覆盖点炮损失。':top.sh?'减少眼前的点炮损失优先。':'打对家缺门也能保叫，先找这种兼顾速度和安全的出牌。');
 if(st.kind===26)note='安全通过后，只有一家有叫时才收付查叫。打 '+label(top.tile)+' 后'+(top.max?'有叫，最多收 '+top.max+' 倍。':'无叫，对家有叫时赔 '+st.penalty+' 倍。');
 const speed=fastest.score<top.score?'若只求快，可打 '+label(fastest.tile)+'，但按本题条件平均少 '+(top.ev-fastest.ev).toFixed(4)+' 倍。':'';
 return '<p>'+note+speed+'</p>'+advEquation(st,top)+advEquation(st,alt)+
  '<details><summary>本题条件与边界</summary>'+advContext(st)+advModel(st)+'</details>';
}
function advReview(){
 const parts=advResults(q,choice);
 let summary=parts.length>1?'<p>'+parts.length+' 次判断中答对 '+parts.filter(p=>p.ok).length+' 次，全部答对计本题通过。</p>':'';
 if(q.mode===19){
  const [a,b]=parts;
  const overlap=a.best.some(t=>b.best.includes(t));
  summary+='<p>早巡能算两摸，晚巡只剩一摸，牌河也新增 '+(b.st.river.length-a.st.river.length)+' 张。'+
   (overlap?'本局仍有共同的推荐出牌，不必为了变招而变招。':'本局最优出牌改变了。先看高番听口还剩多少，再看是否还有改良时间。')+'</p>';
 }
 return '<div class="lesson adv-report">'+summary+parts.map(({st,rows,best,t,ok},i)=>{
  const start='<h3>'+advStepLabel(q,i)+' · '+(ok?'正确':'再看看')+'</h3><b>'+advTitle(st)+'</b>';
  const info=st.wall!=null?'<small>　余墙 '+st.wall+' 张</small>':'';
  const recap=st.river.length?'<details><summary>回看已见牌</summary><div class="river">'+sortHand(st.river.slice()).map(t=>tile(t,'mini')).join('')+'</div></details>':'';
  const mine=rows.find(r=>r.tile===t);
  const top=ok?mine:rows[0];
  const review=!rows.length?advCountReview(st,t,best[0]):
   '<p>你打 '+label(t)+'。本题推荐 <b>'+best.map(label).join('、')+'</b>。</p>'+
   (st.kind<19?advShapeReview(st,mine,top):advValueReview(st,rows,mine))+advTable(st,rows,t);
  const explore=st.kind===28||st.kind===15&&st.hand.some(t=>advSuit(t)===st.missing)?'':button('advexplore'+i,'带到分析台','mini-btn');
  return '<article>'+start+info+advHand(st,false)+review+recap+explore+'</article>';
 }).join('')+'</div>';
}

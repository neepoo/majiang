'use strict';
// ============ Page 7: 实战手牌复盘分析台（支持门清/副露、13张三门定缺、独有进张对比、复制文字报告） ============
let az={
 target:'hand', // 'hand' | 'river' | 'meld'
 missing:2,
 hand:[2,3,5,7,8,9,9,10,12,15,15,16,16],
 melds:[], // [{type:'pong'|'gang', tiles:[t,t,t,(t)]}]
 river:[],
 text:'',
 err:'',
 copyNote:''
};
let azLastReport='',azContext=null;
function parseTileInput(str){
 const clean=(str||'').trim();
 if(!clean)return [];
 const out=[];
 const suitMap={m:0,万:0,w:0,s:1,条:1,t:1,索:1,p:2,筒:2,b:2,饼:2};
 let buf=[];
 for(const ch of clean){
  if(/[1-9]/.test(ch))buf.push(Number(ch)-1);
  else if(suitMap[ch.toLowerCase()]!==undefined||suitMap[ch]!==undefined){
   const s=suitMap[ch]!==undefined?suitMap[ch]:suitMap[ch.toLowerCase()];
   for(const r of buf)out.push(s*9+r);
   buf=[];
  }
 }
 return sortHand(out);
}
function azAllUsed(){
 return tally(az.hand.concat(az.river,az.melds.flatMap(m=>m.tiles)));
}
function loadAnalyzerSnapshot(snap){
 azContext=page===8?replays[repSession.game]?.frames[repSession.index]??null:null;
 if(page!==7)replaySource=page;
 lab=null;comparePicks=[undefined,snap.discard??snap.tile];az.target="hand";
 az.hand=(snap.hand||[]).slice();
 az.melds=(snap.melds||[]).map(m=>({type:m.type==='pong'?'pong':'gang',tiles:m.tiles.slice()}));
 az.river=(snap.river||[]).slice();
 az.missing=snap.missing??2;
 az.text='';az.err='';az.copyNote='';
 page=7;
 window.scrollTo(0,0);
 render();
}
function analyzerAction(a,i){
 if(['azdemo','azpractice','azout','azlab','azreturn','azedit','azswitch','azundo','azreset','azdraw','azdrop'].includes(a))return labAction(a,i);
 if(!['azcopy','azmode'].includes(a)){comparePicks=[];azContext=null}
 az.copyNote='';
 if(a==='azmode'){az.target=i===1?'river':i===2?'meld':i===3?'gang':'hand';render();return}
 if(a==='azmiss'){az.missing=i;render();return}
 if(a==='azclear'){az.target='hand';az.hand=[];az.melds=[];az.river=[];az.err='';az.text='';render();return}
 if(a==='azpreset'){
  const presets=[
   {hand:[2,3,5,7,8,9,9,10,12,15,15,16,16],melds:[],missing:2,river:[]},
   {hand:[0,0,0,1,2,3,4,5,6,7,8,8,8,3],melds:[],missing:1,river:[4,4]},
   {hand:[0,1,2,10,11,12,13,14,15,15,16],melds:[{type:'pong',tiles:[8,8,8]}],missing:2,river:[7,16]}
  ];
  const p=presets[i]||presets[0];
  az.target='hand';az.text='';az.hand=p.hand.slice();az.melds=p.melds.map(m=>({type:m.type,tiles:m.tiles.slice()}));
  az.missing=p.missing;az.river=p.river.slice();az.err='';
  render();return;
 }
 if(a==='azcopy'){
  if(!azLastReport){az.copyNote='当前暂无可复制的分析报告';render();return}
  if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(azLastReport).then(()=>{az.copyNote='已复制分析报告！';render()}).catch(()=>{az.copyNote='复制失败，请手动选取文字';render()});
  }else{az.copyNote='当前环境不支持一键复制，请手动选取文字';render()}
  return;
 }
 if(a==='azadd'){
  az.err='';
  const used=azAllUsed();
  if(az.target==='meld'||az.target==='gang'){
   const size=az.target==='gang'?4:3;
   if(az.melds.length>=4){az.err='副露最多 4 副';render();return}
   if(used[i]+size>4){az.err=label(i)+' 数量不足，无法添加该副露';render();return}
   az.melds=[...az.melds,{type:size===3?'pong':'gang',tiles:Array(size).fill(i)}];
   render();return;
  }
  if(used[i]>=4){az.err=label(i)+' 已有 4 张，无法再添加';render();return}
  if(az.target==='hand'){
   const maxClosed=14-az.melds.length*3;
   if(az.hand.length>=maxClosed){az.err='当前副露下，门清手牌最多 '+maxClosed+' 张（点手牌可移除）';render();return}
   az.hand=sortHand([...az.hand,i]);
  }else{
   if(az.river.length>=45){az.err='已见牌过多';render();return}
   az.river=[...az.river,i];
  }
  render();return;
 }
 if(a==='azrmh'){az.hand.splice(i,1);az.err='';render();return}
 if(a==='azrmr'){az.river.splice(i,1);az.err='';render();return}
 if(a==='azrmm'){az.melds.splice(i,1);az.err='';render();return}
 if(a==='azparse'){
  const inp=$('#azText');
  const raw=(inp?inp.value:az.text)||'';
  const parsed=parseTileInput(raw);
  if(/[^1-9万条筒索饼mwsptb\s,，、]/i.test(raw)){az.err='含无法识别的字符，请仅输入 1–9 和花色';render();return}
  if(/[1-9]\s*$/.test(raw.trim())){az.err='末尾数字缺少花色（请在最后加上 万/条/筒 或 m/s/p）';render();return}
  const maxClosed=14-az.melds.length*3;
  if(!parsed.length||parsed.length>maxClosed){az.err='请按如“34689万 11247788条”输入 1~'+maxClosed+' 张手牌';render();return}
  if(Math.max(...tally(parsed.concat(az.river,az.melds.flatMap(m=>m.tiles))))>4){az.err='手牌、副露与已见牌河合计，同种牌不能超过 4 张';render();return}
  az.hand=parsed;az.err='';
  const emptySuit=[0,1,2].find(s=>!parsed.concat(az.melds.flatMap(m=>m.tiles)).some(t=>Math.floor(t/9)===s));
  if(emptySuit!=null)az.missing=emptySuit;
  render();return;
 }
}
function analyzeOpenHand(hand,melds,missing,river){
 const extra=melds.flatMap(m=>m.tiles),fixed=melds.length;
 const known=river.concat(extra);
 if(hand.length===13-fixed*3){
  const sh=distance(tally(hand),[0,1,2].filter(s=>s!==missing),fixed,extra);
  const ws=sh===0?waits(hand,hand.concat(known),missing):[];
  return {kind:'wait',sh,ws};
 }
 if(splitWin(hand))return {kind:'win',fan:evaluateFan(hand,{open:true,extra,jingou:fixed===4})};
 return {kind:'discard',ranked:analyze(hand,missing,known,fixed,extra)};
}
function analyzerView(){
 if(lab)return labView();
 const mCount=az.melds.length;
 const expected13=13-mCount*3, expected14=14-mCount*3;
 const allHandTiles=az.hand.concat(az.melds.flatMap(m=>m.tiles));
 const hasMissInHand=allHandTiles.some(t=>Math.floor(t/9)===az.missing);
 const suitsUsedCount=new Set(allHandTiles.map(t=>Math.floor(t/9))).size;
 const suitsLeft=[0,1,2].filter(s=>s!==az.missing);
 let analysisHtml='';
 azLastReport='';

 // 1. 开局 13 张三门定缺评估
 if(Math.max(...azAllUsed())>4||az.hand.length>expected14){
  analysisHtml='<p class="az-err">牌数超过上限，请检查副露是否重复录入，或移除多余手牌。</p>';
 }else if(mCount===0&&az.hand.length===13&&suitsUsedCount===3){
  const evs=rankMissingSuits(az.hand);
  azLastReport='【开局定缺评估】手牌：'+az.hand.map(label).join(' ')+'\n推荐缺：'+suits[evs[0].s]+'（'+evs[0].cnt+'张，'+evs[0].tag+'）\n对比：'+evs.map(e=>'缺'+suits[e.s]+'='+e.cnt+'张/'+e.tag+'/成本'+e.cost).join('；');
  analysisHtml='<div class="az-result"><h3>开局 13 张三门定缺评估 · 推荐缺【'+suits[evs[0].s]+'】</h3>'
   +'<p>成本综合张数、成组与搭子质量，分数仅供开局参考。</p>'
   +'<table><tr><th>定缺门</th><th>张数</th><th>牌型评估</th><th>综合成本（越低越优）</th></tr>'
   +evs.map((e,idx)=>'<tr><td><b>'+(idx===0?'★ ':'')+'缺'+suits[e.s]+'</b></td><td>'+e.cnt+'</td><td>'+e.tag+'</td><td>'+e.cost+'</td></tr>').join('')
   +'</table></div>';
 }else if(mCount>0&&!hasMissInHand&&(az.hand.length===expected13||az.hand.length===expected14)){
  // 2. 副露（已碰/杠）手牌复盘
  const res=analyzeOpenHand(az.hand,az.melds,az.missing,az.river);
  const extra=az.melds.flatMap(m=>m.tiles);
  if(res.kind==='win'){
   azLastReport='【副露已胡牌】'+res.fan.tags.join(' + ')+' · '+res.fan.fan+' 番';
   analysisHtml='<div class="az-result"><h3>'+azLastReport+'</h3>'+groupText([...az.melds.map(m=>m.tiles),...splitWin(az.hand)])+'</div>';
  }else if(res.kind==='wait'){
   azLastReport='【副露听牌分析】副露'+mCount+'副，手牌：'+az.hand.map(label).join(' ')+'，缺'+suits[az.missing]+'\n进度：'+(res.sh===0?(res.ws.length?'听 '+res.ws.map(w=>label(w.t)+'×'+w.n).join('、'):'死听'):res.sh+'向听');
   analysisHtml='<div class="az-result"><h3>副露分析（'+mCount+' 副 + '+az.hand.length+' 张）· '+(res.sh===0?(res.ws.length?'已听牌！':'死听（无未见胡张）'):res.sh+' 向听')+'</h3>'
    +(res.sh===1&&distance(tally(az.hand),suitsLeft,mCount)===0?'<p>已把自己的副露扣除。表面听口需要第五张同牌，属于虚听，仍须换张。</p>':'')
    +(res.ws.length?'<p><b>全部听口（共 '+countOuts(res.ws)+' 张未见）：</b></p><div class="draw-bar">'+miniDraws(res.ws.map(w=>[w.t,w.n]))+'</div>'
     +res.ws.map(w=>{const f=evaluateFan([...az.hand,w.t],{open:true,extra,jingou:mCount===4&&az.hand.length===1});return '<p>胡 '+label(w.t)+'（余 '+w.n+' 张）<em class="fan-tag">'+f.tags.join('·')+' '+f.fan+'番×'+f.mult+'</em>　'+groupText(w.groups)+'</p>'}).join(''):'')+'</div>';
  }else{
   const top=res.ranked[0],goals=routeGoals(az,res.ranked);
   azLastReport='【副露切牌分析】副露'+mCount+'副，手牌：'+az.hand.map(label).join(' ')+'，缺'+suits[az.missing]+'\n'+goals.short+'（'+shText(top)+'，'+top.total+'张进张）';
   analysisHtml='<div class="az-result"><h3>副露分析（'+mCount+' 副 + '+az.hand.length+' 张）· '+goals.short+'</h3>'
    +'<p>结构进度 <b>'+shText(top)+'</b>，有效进张 <b>'+top.total+' 张</b>：</p>'
    +'<div class="draw-bar">'+miniDraws(top.draws)+'</div>'
    +routePanel(res.ranked)
    +'<details><summary>全部出牌对比</summary><table><tr><th>打出</th><th>向听</th><th>进张</th><th>有效牌 × 未见数</th></tr>'
    +res.ranked.map(r=>'<tr><td><b>'+label(r.tile)+'</b></td><td>'+shText(r)+'</td><td>'+r.total+'</td><td>'+r.draws.map(([t,n])=>label(t)+'×'+n).join('　')+'</td></tr>').join('')+'</table></details></div>';
  }
 }else if(az.hand.length===13&&!hasMissInHand){
  const sh=distance(tally(az.hand),suitsLeft);
  const ws=sh===0?waits(az.hand,az.hand.concat(az.river),az.missing):[];
  azLastReport='【13张听牌分析】手牌：'+az.hand.map(label).join(' ')+'，缺'+suits[az.missing]+'\n进度：'+(sh===0?(ws.length?'听 '+ws.map(w=>label(w.t)+'×'+w.n).join('、')+'（共'+countOuts(ws)+'张）':'死听'):sh+'向听');
  analysisHtml='<div class="az-result"><h3>分析结果（13 张）· '+(sh===0?(ws.length?'已听牌！':'死听（结构 0 向听，但桌面已无未见胡张）'):sh+' 向听')+'</h3>'
   +(ws.length?'<p><b>全部听口（共 '+countOuts(ws)+' 张未见）：</b></p><div class="draw-bar">'+miniDraws(ws.map(w=>[w.t,w.n]))+'</div>'
    +ws.map(w=>{const f=evaluateFan([...az.hand,w.t]);return '<p>胡 '+label(w.t)+'（余 '+w.n+' 张）<em class="fan-tag">'+f.tags.join('·')+' '+f.fan+'番×'+f.mult+'</em>　'+groupText(w.groups)+'</p>'}).join(''):'')
   +'<div class="lesson">'+structure(az.hand,sh)+'</div></div>';
 }else if(az.hand.length===14&&!hasMissInHand){
  const sh14=distance(tally(az.hand),suitsLeft);
  if(sh14===-1){
   const f=evaluateFan(az.hand);
   azLastReport='【已胡牌】'+az.hand.map(label).join(' ')+' → '+f.tags.join('+')+' '+f.fan+'番×'+f.mult;
   analysisHtml='<div class="az-result"><h3>这手牌已经胡牌！'+f.tags.join(' + ')+'（'+f.fan+'番 · ×'+f.mult+'）</h3><div class="lesson">不含带幺九、将对。</div></div>';
  }else{
   const ranked=analyze(az.hand,az.missing,az.river);
   const top=ranked[0];
   const goals=routeGoals(az,ranked);
   azLastReport='【14张牌效分析】手牌：'+az.hand.map(label).join(' ')+'，缺'+suits[az.missing]+(az.river.length?'，已见牌河：'+az.river.map(label).join(' '):'')+'\n'+goals.short+'（'+shText(top)+'，'+top.total+'张进张）';
   analysisHtml='<div class="az-result"><h3>分析结果（14 张）· '+goals.short+'</h3>'
    +'<p>结构进度 <b>'+shText(top)+'</b>，有效进张 <b>'+top.total+' 张</b>：</p>'
    +'<div class="draw-bar">'+miniDraws(top.draws)+'</div>'
    +routePanel(ranked)
    +'<div class="lesson">'+structure(without(az.hand,top.tile),top.sh)+'</div>'
    +'<details><summary>全部出牌对比</summary><table><tr><th>打出</th><th>向听</th><th>进张</th><th>有效牌 × 未见数</th></tr>'
    +ranked.slice(0,14).map(r=>'<tr><td><b>'+label(r.tile)+'</b></td><td>'+shText(r)+'</td><td>'+r.total+'</td><td>'+r.draws.map(([t,n])=>label(t)+'×'+n).join('　')+'</td></tr>').join('')+'</table></details></div>';
  }
 }else if(hasMissInHand){
  analysisHtml='<div class="az-result"><h3>提示：手牌/副露中仍含定缺花色（'+suits[az.missing]+'子）</h3><p>血战到底清缺前请优先打掉定缺牌；或切换上方定缺花色后再分析（无副露 13 张三门会自动给出定缺建议）。</p></div>';
 }else{
  analysisHtml='<div class="az-result"><h3>当前 '+az.hand.length+' 张手牌'+(mCount?'（副露 '+mCount+' 副）':'')+'</h3><p>请补齐至 <b>'+expected13+' 张</b>（看听口与拆牌）或 <b>'+expected14+' 张</b>（看最优出牌对比）。</p></div>';
 }

 const used=azAllUsed();
 const invalidMeld=az.melds.some(m=>Math.floor(m.tiles[0]/9)===az.missing);
 const canExplore=!invalidMeld&&Math.max(...used)<=4&&(az.hand.length===expected13||hasMissInHand&&az.hand.length===expected14);
 const picker=[0,1,2].map(s=>'<div class="az-suit"><small>'+suits[s]+'子</small><div class="waitgrid">'
  +Array.from({length:9},(_,r)=>{const t=s*9+r;return button('azadd'+t,face(t)+(used[t]?'<b class="cnt-badge">'+used[t]+'</b>':''),'tile'+(used[t]>=4?' full-tile':''),'aria-label="'+label(t)+'"')}).join('')
  +'</div></div>').join('');

 const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
 return '<section class="panel analyzer"><h2>实战手牌复盘分析台</h2>'
  +(replaySource!=null?button('azreturn',replaySource===8?'← 返回对局复盘':replaySource===6?'← 返回沙盘战报':'← 返回训练','classlink'):'')
  +'<p>输入手牌，或点下方牌面录入。自己的碰杠单独添加，已见区只录弃牌和其他玩家的副露。</p>'
  +'<div class="az-controls">'
  +'<div class="az-input-row"><input id="azText" type="text" placeholder="快捷粘贴：如 34689万 11247788条 或 123m456s789p" value="'+esc(az.text)+'">'+button('azparse','解析填入','chosen')+(azLastReport?button('azcopy','复制报告','chosen'):'')+'</div>'
  +'<div class="az-bar">'
  +button('azmode0','录入：手牌 ('+az.hand.length+'/'+expected14+')',az.target==='hand'?'primary mini-cta':'chosen')
  +button('azmode2','录入：碰副露 ('+mCount+'/4)',az.target==='meld'?'primary mini-cta':'chosen')
  +button('azmode3','录入：杠副露',az.target==='gang'?'primary mini-cta':'chosen')
  +button('azmode1','录入：已见牌河 ('+az.river.length+')',az.target==='river'?'primary mini-cta':'chosen')
  +'<span class="az-miss-grp">定缺：'+[0,1,2].map(s=>button('azmiss'+s,suits[s],az.missing===s?'chosen':'')).join('')+'</span>'
  +button('azclear','清空','outline-dark')
  +'</div>'
  +'<div class="az-presets"><span>经典示例：</span>'+button('azdemo','6筒与9万 · 推演','chosen')+button('azpreset0','34689万 11247788条','chosen')+button('azpreset1','清一色 14 张复合形','chosen')+button('azpreset2','碰牌副露 11 张复盘','chosen')+'</div>'
  +(az.err?'<p class="az-err">'+az.err+'</p>':'')
  +(az.copyNote?'<p class="az-copy-ok">'+az.copyNote+'</p>':'')
  +'</div>'
  +'<div id="azHand" class="az-table">'
  +(az.melds.length?'<div class="river compact-river"><small>副露（点击移除）</small>'+az.melds.map((m,i)=>button('azrmm'+i,'<span class="meld">'+m.tiles.map(t=>tile(t,'mini')).join('')+'</span>','meld-btn')).join('')+'</div>':'')
  +'<div class="river"><small>当前手牌（点击移除）</small>'+(az.hand.length?az.hand.map((t,i)=>button('azrmh'+i,face(t),'tile'+(i>0&&Math.floor(az.hand[i-1]/9)!==Math.floor(t/9)?' suit-gap':''))).join(''):'<small>点下方牌面添加手牌</small>')+'</div>'
  +(az.river.length?'<div class="river compact-river"><small>已见牌河/他家副露（点击移除）</small>'+az.river.map((t,i)=>button('azrmr'+i,face(t),'tile mini')).join('')+'</div>':'')
  +'</div>'
  +(canExplore?button('azlab',az.hand.length===expected13?'自由推演 · 选择摸牌':'自由推演 · 先清缺','primary'):'')
  +analysisHtml
  +'<div class="az-picker">'+picker+'</div></section>';
}
function diffDrawsHtml(bestRow,altRow){
 const u1=bestRow.draws.filter(([t])=>!altRow.draws.some(([u])=>u===t));
 const u2=altRow.draws.filter(([t])=>!bestRow.draws.some(([u])=>u===t));
 if(!u1.length&&!u2.length)return '';
 return '<div class="lesson"><b>独有进张对比（打 '+label(bestRow.tile)+' vs 打 '+label(altRow.tile)+'）</b>'
  +'<div class="diffrow"><span>打 <b>'+label(bestRow.tile)+'</b> 独有：</span>'+(u1.length?miniDraws(u1):'无')+'</div>'
  +'<div class="diffrow"><span>打 <b>'+label(altRow.tile)+'</b> 独有：</span>'+(u2.length?miniDraws(u2):'无')+'</div></div>';
}

'use strict';
// 真实血战到底进阶：防守读河、壁与攻防推拉（mode 8）+ 4人血战沙盘（page 6）
allModes.push('防守与查叫');
stages.push(
 [4,2,'清一色多面与龙七对','血战高频大牌！随机生成的纯一门 13 张听牌（含龙七对/七对），逐张验证避免漏胡。'],
 [8,0,'读河避炮与查叫','少输钱的核心：看对手定缺、现物、绝张与壁避开大牌炮张，残局保叫防查花猪。'],
 [8,0,'读壁与攻防推拉','川麻无吃，“壁（断张）”防守价值极大；面对疑似清一色时学会权衡硬冲还是兜牌。','pushpull']
);
examples.push(
 '清一色 13 张听口常有 3~6 种，也可能是七对或龙七对。先剥离明确顺刻，再逐位试将，最后快速从 1 扫到 9 检查带根听口。',
 '血战到底铁律：对手绝对不能胡定缺门；对手牌河现物最安全；单钓时桌面已见 3 张的绝张不可能点炮；残局剩 4~6 张时优先清缺防花猪、保听免查大叫。',
 '川麻不能吃，“壁（4张断张）”威力极强：若 4 张 3 万全公开，对手几乎凑不出 12/23/34 顺子，1/2 万相对安全得多。平胡 1 向听面对对手清一色 2~4 番听牌时，盲目硬冲中张生张期望极差。'
);

// ============ Mode 8: 读河避炮 / 读壁 / 攻防推拉 / 残局查叫 ============
function defenseTask(roll=random,kind=null){
 const type=kind?kind:(roll(3)?'avoid':'endgame');
 const [a,b,c]=deal([0,1,2],3,roll); // a=对手主做花色，b=次门，c=对手定缺门
 const pick=arr=>arr[roll(arr.length)];
 const sName=s=>suits[s];
 const countOk=(arr)=>Math.max(...tally(arr))<=4;

 if(type==='pushpull'||type==='avoid'){
  const sub=type==='pushpull'?4:roll(5); // 0=定缺 1=现物 2=绝张(不剧透) 3=壁(断张) 4=攻防推拉
  if(sub===0){
   const pong1=a*9+pick([1,2,3]), pong2=a*9+pick([5,6,7]);
   const oppMelds=[[pong1,pong1,pong1],[pong2,pong2,pong2]];
   const oppRiver=[c*9+1,c*9+6,b*9+0,b*9+8,b*9+3,c*9+4,b*9+6,b*9+2];
   const danger=[a*9+pick([2,3,4]),a*9+pick([4,5,6]),a*9+pick([1,7])];
   const uniqueDanger=[...new Set(danger)].filter(t=>t!==pong1&&t!==pong2);
   while(uniqueDanger.length<3){
    const cand=a*9+(1+roll(7));
    if(cand!==pong1&&cand!==pong2&&!uniqueDanger.includes(cand))uniqueDanger.push(cand);
   }
   const safe=c*9+(1+roll(7));
   const opts=deal([...uniqueDanger.slice(0,3),safe],4,roll);
   return {
    mode:8,level:0,kind:'avoid',sub,hand:opts,missing:b,river:oppRiver,
    oppSeat:pick(['下家','对家','上家']),oppMissing:c,oppMelds,oppRiver,
    prompt:'对手碰出两副'+sName(a)+'子，疑似听清一色大牌！以下四张弃牌，打哪张绝对安全？',
    subPrompt:'血战到底对手不可能胡定缺门。先瞄各家定缺标签再看副露。',
    options:opts.map(t=>({t,label:'打 '+label(t)})),
    answer:opts.indexOf(safe),
    reason:[
     '对手已碰出两组'+sName(a)+'子且牌河不断舍出'+sName(b)+'、'+sName(c)+'，高度疑似听'+sName(a)+'子清一色（2番·4倍起）。',
     '对手定缺的是【'+sName(c)+'】！按血战到底规则，定缺花色绝对不可能成胡，打 '+label(safe)+' 是 100% 绝对安全牌。',
     '其余三张都是'+sName(a)+'子生张，直接打给清一色极易点大炮。'
    ]
   };
  }
  if(sub===1){
   // 修复 5 张同牌 Bug：从 safe 候选中严格排除 pong1 和 pong2
   const pong1=a*9+pick([0,1,2]), pong2=a*9+pick([6,7,8]);
   const oppMelds=[[pong1,pong1,pong1],[pong2,pong2,pong2]];
   const safePool=[2,3,4,5,6].map(r=>a*9+r).filter(t=>t!==pong1&&t!==pong2);
   const safe=pick(safePool);
   const oppRiver=[c*9+2,c*9+7,b*9+1,b*9+5,c*9+8,b*9+3,safe,b*9+7];
   const danger=[2,3,4,5,6,7].map(r=>a*9+r).filter(t=>t!==safe&&t!==pong1&&t!==pong2);
   const opts=deal([...deal(danger,3,roll),safe],4,roll);
   return {
    mode:8,level:0,kind:'avoid',sub,hand:opts,missing:c,river:oppRiver,
    oppSeat:pick(['下家','对家','上家']),oppMissing:c,oppMelds,oppRiver,
    prompt:'手里只剩'+sName(a)+'子可拆，对手疑似听'+sName(a)+'子清一色！打哪张最安全？',
    subPrompt:'无法避开花色时，先在对手牌河里找现物。',
    options:opts.map(t=>({t,label:'打 '+label(t)})),
    answer:opts.indexOf(safe),
    reason:[
     '对手碰出两副'+sName(a)+'子，手里全是'+sName(a)+'子生张时，3–7 中张极易点两面或多面听。',
     '仔细对照对手牌河：'+label(safe)+' 是对手自己已经打过的现物，打 '+label(safe)+' 是唯一稳妥下车的选择。',
     '宁可拆掉普通搭子切现物，也不要在没大牌价值时硬冲清一色生张。'
    ]
   };
  }
  if(sub===2){
   // 修复剧透 Bug：题干不再直接点名安全牌，逼玩家真正去牌河里数 3 张！
   const p1=a*9+1, p2=a*9+4, p3=b*9+7;
   const oppMelds=[[p1,p1,p1],[p2,p2,p2],[p3,p3,p3]];
   const safePool=[a*9+2,a*9+5,a*9+6,a*9+8];
   const safe=pick(safePool);
   const oppRiver=deal([c*9+0,c*9+4,c*9+8,safe,safe,safe,b*9+2,b*9+5],8,roll);
   const danger=[a*9+0,a*9+3,a*9+7,b*9+1,b*9+3,b*9+6].filter(t=>t!==safe&&t!==p1&&t!==p2&&t!==p3);
   const opts=deal([...deal(danger,3,roll),safe],4,roll);
   return {
    mode:8,level:0,kind:'avoid',sub,hand:opts,missing:c,river:oppRiver,
    oppSeat:pick(['下家','对家']),oppMissing:c,oppMelds,oppRiver,
    prompt:'对手已碰出三副，极可能听对对胡/金钩钓！仔细看对手牌河，打哪张绝对不会点单钓？',
    subPrompt:'每种牌只有 4 张。牌河里已出现 3 张的牌，手握第 4 张就是绝张。',
    options:opts.map(t=>({t,label:'打 '+label(t)})),
    answer:opts.indexOf(safe),
    reason:[
     '对手已碰三副进入金钩钓/对对胡尾声，手上极可能单钓一张牌成将。',
     '数清对手牌河：'+label(safe)+' 已经出现了 3 张！你手里这张是第 4 张绝张，对手不可能还有 '+label(safe)+' 配对单钓，也不可能再碰。',
     '记住绝张是算牌在防守端的直接变现，能帮你免点一把大番金钩钓。'
    ]
   };
  }
  if(sub===3){
   // 新增：壁（断张）读河！川麻不能吃，4 张 3X 或 7X 全见时，外侧 1X/2X（或 8X/9X）相对安全得多！
   const lowWall=roll(2)===0;
   const wallTile=a*9+(lowWall?2:6); // 3 or 7
   const safeTile=a*9+(lowWall?1:7); // 2 or 8 (cut off by the wall!)
   const pong1=a*9+(lowWall?5:1), pong2=a*9+(lowWall?7:3);
   const oppMelds=[[pong1,pong1,pong1],[pong2,pong2,pong2]];
   const oppRiver=deal([wallTile,wallTile,wallTile,wallTile,c*9+1,c*9+5,b*9+2,b*9+6],8,roll);
   const dangerRanks=lowWall?[3,4,6]:[2,4,5];
   const danger=dangerRanks.map(r=>a*9+r).filter(t=>t!==pong1&&t!==pong2&&t!==safeTile&&t!==wallTile);
   while(danger.length<3){
    const cand=a*9+(lowWall?3+roll(6):roll(6));
    if(cand!==safeTile&&cand!==wallTile&&cand!==pong1&&cand!==pong2&&!danger.includes(cand))danger.push(cand);
   }
   const opts=deal([...danger.slice(0,3),safeTile],4,roll);
   const wallName=label(wallTile), safeName=label(safeTile);
   return {
    mode:8,level:0,kind:'avoid',sub,hand:opts,missing:c,river:oppRiver,
    oppSeat:pick(['下家','对家','上家']),oppMissing:c,oppMelds,oppRiver,
    prompt:'没有现物也没缺门可打！对手疑似听'+sName(a)+'子清一色，结合“壁（断张）”，打哪张相对最安全？',
    subPrompt:'川麻不能吃，顺子全靠摸。某张牌 4 张全见时，外侧牌被隔断成“绝壁”。',
    options:opts.map(t=>({t,label:'打 '+label(t)})),
    answer:opts.indexOf(safeTile),
    reason:[
     '桌面上 '+wallName+' 已经 4 张全见（形成“壁 / 断张”），对手手里不可能再有 '+wallName+' 去凑包含它的顺子！',
     '因此对手不可能用两面顺子来听 '+safeName+'（只能靠极低概率的单钓/双碰），而其他 '+sName(a)+' 子中张生张仍随时可能点两面/嵌张/多面听。',
     '读懂“壁”是在没有现物和定缺牌时，降低点炮率最实用的川麻进阶防守技巧。'
    ]
   };
  }
  // sub===4: 新增 攻防推拉（平胡 1 向听 vs 对手清一色听牌）
  const pong1=a*9+pick([1,2]), pong2=a*9+pick([7,8]);
  const oppMelds=[[pong1,pong1,pong1],[pong2,pong2,pong2]];
  const liveTile=a*9+pick([3,4,5]);
  const safeTile=c*9+pick([1,3,7]);
  const oppRiver=[c*9+0,c*9+6,b*9+1,b*9+8,c*9+8,b*9+4,b*9+2,b*9+5];
  const g=(s,digits)=>[...digits].map(d=>9*s+(Number(d)-1));
  const myHand=sortHand([...g(b,'123456'),...g(a,'34'),liveTile,b*9+6,b*9+7,b*9+7,safeTile,b*9+8]);
  // 简化清晰：保证 options[0]=兜牌下车(正确)，options[1]=硬冲生张(错)
  const opts=[
   {label:'切 '+label(safeTile)+' 兜牌防守（暂缓平胡，绝不送清一色大炮）'},
   {label:'硬冲 '+label(liveTile)+' 保持 1 向听（赌自己先摸平胡 1 倍）'}
  ];
  return {
   mode:8,level:0,kind:'pushpull',sub,hand:myHand,missing:c,river:oppRiver,
   oppSeat:pick(['下家','对家']),oppMissing:c,oppMelds,oppRiver,wallLeft:24,
   prompt:'攻防推拉：你只有平胡 1 向听（0番·1倍），对手已碰两副'+sName(a)+'子疑似听清一色（4倍+）！牌墙还剩 24 张，你怎么选？',
   subPrompt:'算期望而不是拼胆量：用 -4~-8 倍的点炮风险去换 +1 倍平胡，长期必输。',
   options:opts,answer:0,
   reason:[
    '对手碰两副'+sName(a)+'子且牌河全是'+sName(b)+'、'+sName(c)+'，听清一色的概率极高（点炮至少 4 倍，带根就是 8 倍）。',
    '你自己目前才 1 向听且只有平胡 1 倍价值，此时硬冲 '+label(liveTile)+' 这种'+sName(a)+'子中张生张，收益与风险严重不对等！',
    '切 '+label(safeTile)+'（对手定缺）先安全过这一巡，后续观察局面再找机会重新进听或保叫，这才是血战长期赢钱的“推拉”心法。'
   ]
  };
 }

 // type === 'endgame': 残局查叫（防花猪 / 保听免查大叫 / 残局碰牌抢听[修复点杠 Bug] / 残局保叫 vs 冲大番生张）
 const sub=roll(4);
 const g=(s,digits)=>[...digits].map(d=>9*s+(Number(d)-1));
 if(sub===0){
  const badTile=c*9+pick([1,3,5,7]);
  const hand=sortHand([...g(a,'123456'),...g(b,'345778'),badTile,a*9+8]);
  const keepTile=a*9+8;
  return {
   mode:8,level:0,kind:'endgame',sub,hand,missing:c,river:[b*9+0,b*9+8,a*9+0,c*9+2,c*9+6],wallLeft:4,
   prompt:'残局牌墙只剩 4 张！你定缺【'+sName(c)+'】，手里还夹着一张 '+label(badTile)+'，怎么打？',
   subPrompt:'血战到底流局未清缺＝查花猪，赔所有未胡玩家满贯。',
   options:[
    {label:'立刻打掉缺门 '+label(badTile)+'（优先清缺防花猪）'},
    {label:'打 '+label(keepTile)+'，留着 '+label(badTile)+' 等下巡再打'}
   ],answer:0,
   reason:[
    '牌墙仅剩 4 张，随时可能流局，最多再摸 0~1 次牌。',
    '血战流局手里还留着缺门牌就是“花猪”，必须赔全场未胡玩家最大番（远比点普通炮痛得多）。',
    '残局第一优先级永远是：清缺防花猪 > 保听免查大叫 > 好听口。'
   ]
  };
 }
 if(sub===1){
  const endHand=sortHand([...g(a,'123456'),...g(b,'3345689'),a*9+6]);
  return {
   mode:8,level:0,kind:'endgame',sub,hand:endHand,missing:c,river:[b*9+6,b*9+6,b*9+6,c*9+1,c*9+5,c*9+7],wallLeft:4,
   prompt:'残局牌墙仅剩 4 张（最多再摸 1 次），河里已见三张 '+label(b*9+6)+'，怎么抉择？',
   subPrompt:'残局首要目标是“流局有叫免被查大叫”，其次才是自摸。',
   options:[
    {label:'打 '+label(a*9+6)+' 保住听牌（哪怕边张只剩 1 张）'},
    {label:'打 '+label(b*9+8)+' 退回 1 向听，赌最后 1 巡改两面'}
   ],answer:0,
   reason:[
    '只剩 4 张牌墙时，大概率摸不到下一张有效改良牌；此时退向听基本等于主动交出查大叫罚分。',
    '只要保持听牌，流局就能免赔大叫，还能反向查没听牌的对手！',
    '中盘可以退向听改好形，但残局剩 4~6 张时“保叫”远比“改宽”值钱。'
   ]
  };
 }
 if(sub===2){
  // 修复 Bug：pTile 严格避开 g(b,'123')，确保手里恰好 2 张 + 上家打出第 3 张（真碰，不是点杠！）
  const pTile=b*9+pick([4,5,6]);
  const hand=sortHand([...g(a,'234567'),...g(b,'123'),pTile,pTile,a*9+8,b*9+8]);
  return {
   mode:8,level:0,kind:'endgame',sub,hand,missing:c,river:[c*9+1,c*9+3,c*9+7,a*9+0,b*9+0],t:pTile,wallLeft:6,
   prompt:'牌墙仅剩 6 张，已有两家疑似听大牌！上家打出 '+label(pTile)+'，你目前 1 向听，碰不碰？',
   subPrompt:'残局无叫流局要按对手听牌最大番赔分。',
   options:[
    {label:'果断碰 '+label(pTile)+' 抢听保叫（免流局被查大叫）'},
    {label:'过牌不碰，继续 1 向听等自摸'}
   ],answer:0,
   reason:[
    '牌墙只剩 6 张，最多剩 1~2 次摸牌机会，硬摸 1 向听极易流局无叫。',
    '血战查大叫很狠（对手听清一色/龙七对直接赔 4~8 倍）。碰 '+label(pTile)+' 打孤张单钓立刻有叫，瞬间免掉查大叫！',
    '口诀：前中盘重牌效与番数，最后两轮优先抢听保叫。'
   ]
  };
 }
 // sub===3: 残局有叫（无危险）vs 拆牌抢听点大炮
 const safeWait=b*9+8;
 const hand=sortHand([...g(a,'123456789'),...g(b,'345'),b*9+6,b*9+6]);
 const oppTile=a*9+4;
 return {
  mode:8,level:0,kind:'endgame',sub,hand:[...hand],missing:c,river:[c*9+0,c*9+3,c*9+7,b*9+0,b*9+1],wallLeft:2,
  prompt:'牌墙只剩最后 2 张！你已经听牌（单钓 '+label(b*9+6)+'），但刚摸到 '+label(oppTile)+'（对手疑似听清一色'+sName(a)+'子），怎么打？',
  subPrompt:'已经听牌且马上流局，切勿把确定能查叫的牌送进对手大炮。',
  options:[
   {label:'模切打掉安全牌，保听进入流局查叫'},
   {label:'拆掉 '+label(b*9+6)+' 对子硬冲 '+label(oppTile)+' 改听两面'}
  ],answer:0,
  reason:[
   '牌墙只剩 2 张，你已经处于听牌状态（流局稳稳免查大叫，还能赢没听牌的对手）。',
   '此时拆掉听牌去冲对手主做花色中张 '+label(oppTile)+'，即便换听成功也几乎没有下一轮摸牌机会，点炮却要瞬间大失血！',
   '血战残局铁律：已经听牌且余牌 ≤ 4 张时，尽量不要向疑似大牌听牌者放生张。'
  ]
 };
}

function defenseView(){
 let oppHtml='';
 if(q.kind==='avoid'||q.kind==='pushpull'){
  oppHtml='<div class="opp-box"><div class="opp-meta"><b>'+q.oppSeat+'</b><em>定缺 · '+suits[q.oppMissing]+'</em><span>副露 '+q.oppMelds.length+' 副</span>'+(q.wallLeft?'<span>余牌 '+q.wallLeft+' 张</span>':'')+'</div>'
   +'<div class="opp-melds">'+q.oppMelds.map(m=>'<span class="meld">'+m.map(t=>tile(t,'mini')).join('')+'</span>').join('')+'</div>'
   +'<div class="opp-river"><small>对手牌河</small>'+q.oppRiver.map(t=>tile(t,'mini')).join('')+'</div></div>'
   +(q.kind==='pushpull'?'<div class="river"><small>你的手牌</small>'+handTiles(q.hand,false)+'</div>':'');
 }else{
  oppHtml='<div class="wall-banner"><b>残局警戒</b><span>牌墙仅剩 <b>'+q.wallLeft+'</b> 张</span><span>定缺 · '+suits[q.missing]+'</span></div>'
   +(q.river?.length?'<div class="river"><small>牌河</small>'+tiles(q.river)+'</div>':'')
   +'<div class="river"><small>你的手牌</small>'+handTiles(q.hand,false)+(q.t!=null?'<small>上家打出</small>'+tile(q.t,'lit'):'')+'</div>';
 }
 let html='<h2>'+q.prompt+'</h2><div class="sub">'+q.subPrompt+'</div>'+oppHtml;
 if(q.kind==='avoid'){
  html+='<div class="sub pick-sub">点击选择你要打出的安全牌：</div><div class="hand hand-pick4">'+q.options.map((o,i)=>button('pick'+i,face(o.t),'tile '+(i===choice?'selected ':'')+(result&&i===q.answer?'lit':''),'title="'+label(o.t)+'" aria-label="'+label(o.t)+'"')).join('')+'</div>';
 }else{
  html+='<div class="options options-stack">'+q.options.map((o,i)=>button('pick'+i,o.label,i===choice?'picked':'')).join('')+'</div>';
 }
 if(result)return html+feedback();
 return html+'<div class="actions">'+button('hint',icon('bulb')+(hint?'收起提示':'看提示'),'outline')+button('submit','确认答案 '+icon('arrow'),'primary',choice===null?'disabled':'')+'</div>'
  +(hint?'<p class="hint">'+q.subPrompt+'</p>':'');
}

function defenseReview(){
 return '<p>推荐选择：<b>'+q.options[q.answer].label+'</b>。</p><div class="lesson"><b>实战解析</b><ol>'+q.reason.map(r=>'<li>'+r+'</li>').join('')+'</ol></div>';
}

// ============ Page 6: 轻量 4 人血战到底沙盘（换三张 → 定缺 → 碰/杠/胡 → 查花猪/查大叫 → 净倍结算 + 入库） ============
let sim=null, simLogs=[];
try{simLogs=JSON.parse(localStorage.getItem('quetang-sims')||'[]')}catch{}
function saveSimLogs(){try{localStorage.setItem('quetang-sims',JSON.stringify(simLogs.slice(0,100)))}catch{saved=false}}
const seatNames=['你','下家','对家','上家'];

function allVisibleTiles(extra=[]){
 if(!sim)return extra;
 const arr=[...extra];
 for(const p of sim.players){
  arr.push(...p.river);
  for(const m of p.melds)arr.push(...m.tiles);
 }
 return arr;
}
function playerClosedWaits(p,extraVisible=[]){
 const hasMissing=p.hand.some(t=>Math.floor(t/9)===p.missing);
 if(hasMissing)return [];
 const vis=allVisibleTiles([...p.hand,...extraVisible]);
 return waits(p.hand,vis,p.missing);
}
function playerStructSh(p){
 const hasMissing=p.hand.some(t=>Math.floor(t/9)===p.missing);
 if(hasMissing)return 9;
 const suitsLeft=[0,1,2].filter(s=>s!==p.missing);
 const meldCount=p.melds.length;
 if(!meldCount)return distance(tally(p.hand),suitsLeft);
 // 副露后计算手牌向听：已有 meldCount 组固定面子，仅需 (4 - meldCount) 组面子 + 1 对将
 const c=tally(p.hand);
 const [s0,s1]=suitsLeft.map(s=>suitScore(c.slice(s*9,s*9+9)));
 const needSlots=(4-meldCount)*2+1;
 let keep=0;
 for(let i=0;i<=needSlots;i++)if(i<10&&needSlots-i<10)keep=Math.max(keep,s0[i]+s1[needSlots-i]);
 return (13-meldCount*3)-keep;
}
function evalPlayerWin(p,winTile,isSelfDraw,bonusTags=[]){
 const all14=[...p.hand,winTile];
 const extra=p.melds.flatMap(m=>m.tiles);
 const jingou=p.melds.length===4&&p.hand.length===1;
 const info=evaluateFan(all14,{open:p.melds.length>0,extra,jingou});
 const tags=[...info.tags];
 let fan=info.fan;
 for(const bt of bonusTags){fan+=1;tags.push(bt);}
 if(isSelfDraw)tags.push('自摸');
 return {...info,fan,mult:Math.pow(2,fan),tags};
}
function isDangerousToFlush(seat,tileOut){
 for(const opp of sim.players){
  if(opp.seat===seat||opp.won||opp.melds.length<2)continue;
  const suitSet=new Set(opp.melds.map(m=>Math.floor(m.tiles[0]/9)));
  if(suitSet.size!==1)continue;
  const fs=[...suitSet][0];
  if(Math.floor(tileOut/9)===fs&&!opp.river.includes(tileOut))return opp;
 }
 return null;
}
function safeTilesAgainstOpps(hand,seat){
 const dangerOpps=sim.players.filter(opp=>opp.seat!==seat&&!opp.won&&opp.melds.length>=2&&new Set(opp.melds.map(m=>Math.floor(m.tiles[0]/9))).size===1);
 if(!dangerOpps.length)return [];
 const pub=allVisibleTiles(hand);
 const seen=tally(pub);
 return [...new Set(hand)].map(t=>{
  if(dangerOpps.every(o=>Math.floor(t/9)===o.missing))return {t,why:'对手定缺'};
  if(dangerOpps.every(o=>o.river.includes(t)))return {t,why:'对手现物'};
  if(seen[t]>=4&&dangerOpps.every(o=>o.melds.length>=3))return {t,why:'绝张'};
  return null;
 }).filter(Boolean);
}
function aiPickExchange(hand){
 // AI 按最弱门严格选出 3 张同花色（>=4 张时逐张留下连续中张/最靠中心牌，确保永远恰好 3 张！）
 const ranked=[0,1,2].map(s=>{
  const ts=hand.filter(t=>Math.floor(t/9)===s).sort((a,b)=>a-b);
  return {s,cnt:ts.length,val:ts.length>=3?suitKeepValue(tally(ts).slice(s*9,s*9+9)):999,ts};
 }).filter(x=>x.cnt>=3).sort((u,v)=>u.val-v.val||u.cnt-v.cnt);
 const ws=ranked[0].ts.slice();
 while(ws.length>3){
  let dropIdx=ws.findIndex((t,idx)=>idx>0&&t-ws[idx-1]===1&&(t%9)>=2&&(t%9)<=7);
  if(dropIdx<0)dropIdx=ws.reduce((bi,t,idx)=>Math.abs(t%9-4)<Math.abs(ws[bi]%9-4)?idx:bi,0);
  ws.splice(dropIdx,1);
 }
 return ws;
}
function removeTiles(hand,toRemove){
 const copy=hand.slice();
 for(const t of toRemove){
  const k=copy.indexOf(t);
  if(k>=0)copy.splice(k,1);
 }
 return copy;
}
function startSim(){
 const pack=Array.from({length:108},(_,i)=>i%27);
 const players=Array.from({length:4},(_,seat)=>({
  seat,name:seatNames[seat],hand:sortHand(deal(pack,13)),
  drawn:null,missing:null,melds:[],river:[],
  won:false,winInfo:null,winFrom:null,winTile:null,
  score:0,sent:[],received:[]
 }));
 const swapDir=random(3); // 0=顺时针 1=逆时针 2=对换
 sim={
  phase:'exchange', // 'exchange' | 'missing' | 'play' | 'claim' | 'done'
  swapDir,swapPicked:[],
  players,wall:pack,
  turnSeat:0,round:0,
  coach:!!(sim&&sim.coach),
  selectedIdx:null,
  pendingDiscard:null, // {seat, tile, options}
  lastEvent:'',
  lastTip:null,
  missingFeedback:null,
  tenpaiTurn:null,
  dealtInCount:0,
  dealInEvents:[],
  lastKong:null,
  history:[],
  settled:false,
  summaryText:[]
 };
 page=6;
 render();
}
function simConfirmExchange(){
 if(!sim||sim.phase!=='exchange'||sim.swapPicked.length!==3)return;
 const dirLabel=['顺时针','逆时针','对家互换'][sim.swapDir];
 const sentBySeat=[sim.swapPicked.map(i=>sim.players[0].hand[i])];
 for(let s=1;s<4;s++)sentBySeat.push(aiPickExchange(sim.players[s].hand));
 // 移除换出牌
 for(let s=0;s<4;s++){
  sim.players[s].sent=sortHand(sentBySeat[s].slice());
  sim.players[s].hand=sortHand(removeTiles(sim.players[s].hand,sentBySeat[s]));
 }
 // 分配收到牌
 for(let s=0;s<4;s++){
  const from=sim.swapDir===0?(s+3)%4:sim.swapDir===1?(s+1)%4:(s+2)%4;
  sim.players[s].received=sortHand(sentBySeat[from].slice());
  sim.players[s].hand=sortHand([...sim.players[s].hand,...sim.players[s].received]);
 }
 sim.lastEvent='换三张完成（'+dirLabel+'），请重新评估定缺。';
 sim.phase='missing';
 render();
}
function simChooseMissing(suit){
 if(!sim||sim.phase!=='missing')return;
 const evals=rankMissingSuits(sim.players[0].hand);
 const best=evals[0], mine=evals.find(e=>e.s===suit);
 const ok=Math.abs(mine.cost-best.cost)<0.05;
 sim.players[0].missing=suit;
 sim.missingFeedback={
  ok,
  text:ok
   ?'定缺【'+suits[suit]+'】（'+mine.cnt+'张，'+mine.tag+'）合理，清缺快且保留了主力结构。'
   :'你选了缺'+suits[suit]+'（'+mine.cnt+'张，'+mine.tag+'），更推荐缺'+suits[best.s]+'（'+best.cnt+'张，'+best.tag+'）。'
 };
 for(let s=1;s<4;s++){
  sim.players[s].missing=rankMissingSuits(sim.players[s].hand)[0].s;
 }
 sim.lastEvent='定缺已锁定（缺'+suits[suit]+'），对局开始！先清缺门。';
 sim.phase='play';
 sim.turnSeat=0;
 simAdvanceDraw(0);
}
function nextActiveSeat(from){
 for(let k=1;k<=4;k++){
  const s=(from+k)%4;
  if(!sim.players[s].won)return s;
 }
 return -1;
}
function activePlayersCount(){return sim.players.filter(p=>!p.won).length}
function canSelfKongTiles(p,drawn){
 const full=[...p.hand,drawn];
 const hasMissing=full.some(t=>Math.floor(t/9)===p.missing);
 if(hasMissing)return {an:[],bu:[]};
 const c=tally(full);
 const an=[...new Set(full)].filter(t=>c[t]===4&&Math.floor(t/9)!==p.missing);
 const bu=p.melds.filter(m=>m.type==='pong'&&c[m.tiles[0]]>=1).map(m=>m.tiles[0]);
 return {an,bu};
}
function canSelfWin(p,drawn){
 if(Math.floor(drawn/9)===p.missing)return false;
 if(p.hand.some(t=>Math.floor(t/9)===p.missing))return false;
 if(!p.melds.length)return distance(tally([...p.hand,drawn]),[0,1,2].filter(s=>s!==p.missing))===-1;
 const c=tally([...p.hand,drawn]);
 return !!splitWin([...p.hand,drawn])||((p.melds.length===4&&p.hand.length===1&&p.hand[0]===drawn));
}
function canOpenWin(p,tileIn){
 if(Math.floor(tileIn/9)===p.missing)return false;
 if(p.hand.some(t=>Math.floor(t/9)===p.missing))return false;
 if(p.melds.length===4&&p.hand.length===1)return p.hand[0]===tileIn;
 const full=[...p.hand,tileIn];
 if(!p.melds.length)return distance(tally(full),[0,1,2].filter(s=>s!==p.missing))===-1;
 // 副露后检验能否凑成 (4 - melds.length) 面子 + 1 对将
 const c=tally(full);
 function ok(pair){
  const i=c.findIndex(n=>n);
  if(i<0)return pair;
  if(!pair&&c[i]>=2){c[i]-=2;const r=ok(true);c[i]+=2;if(r)return true;}
  if(c[i]>=3){c[i]-=3;const r=ok(pair);c[i]+=3;if(r)return true;}
  if(i%9<7&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;const r=ok(pair);c[i]++;c[i+1]++;c[i+2]++;if(r)return true;}
  return false;
 }
 return ok(false);
}
function settleIfEnd(){
 if(!sim.wall.length||activePlayersCount()<=1){
  simFinish(activePlayersCount()<=1?'allwon':'wall');
  return true;
 }
 return false;
}
function simAdvanceDraw(seat,afterKong=false){
 if(!sim||sim.phase!=='play')return;
 if(!afterKong)sim.lastKong=null;
 if(settleIfEnd())return;
 const p=sim.players[seat];
 if(p.won){simAdvanceDraw(nextActiveSeat(seat));return;}
 sim.turnSeat=seat;
 if(seat===0)sim.round++;
 const tileDrawn=sim.wall.pop();
 p.drawn=tileDrawn;
 sim.selectedIdx=null;

 if(seat===0){
  render();
  return;
 }
 const bonusSelf=[];
 if(afterKong&&sim.lastKong?.seat===seat)bonusSelf.push('杠上花');
 if(sim.wall.length===0)bonusSelf.push('海底捞月');
 // AI 回合：优先自摸 → 暗杠/补杠（保听且非七对） → 清缺 → 进攻兼基础避炮
 if(canSelfWin(p,tileDrawn)){
  p.won=true;p.winTile=tileDrawn;p.winFrom=seat;
  p.winInfo=evalPlayerWin(p,tileDrawn,true,bonusSelf);
  p.drawn=null;
  const mult=p.winInfo.mult;
  for(const o of sim.players)if(o!==p&&!o.won){o.score-=mult;p.score+=mult;}
  sim.lastEvent=p.name+' 自摸 '+p.winInfo.tags.join('·')+'（+'+mult+'倍/家）！';
  sim.lastKong=null;
  if(settleIfEnd())return;
  simAdvanceDraw(nextActiveSeat(seat));
  return;
 }
 const kongs=canSelfKongTiles(p,tileDrawn);
 const fullAI=[...p.hand,tileDrawn];
 const is7pAI=!p.melds.length&&tally(fullAI).reduce((s,n)=>s+Math.floor(n/2),0)>=5;
 const aiSafeKong=(tKong,isAn)=>{
  // 保听校验：若当前已听牌，确保杠后依然听牌（不自拆听口）
  const beforeSh=playerStructSh(p);
  const rem=removeTiles(fullAI,isAn?[tKong,tKong,tKong,tKong]:[tKong]);
  if(beforeSh>0)return true;
  const afterMelds=[...p.melds,isAn?{type:'angang',tiles:[tKong,tKong,tKong,tKong]}:{type:'bugang',tiles:[tKong,tKong,tKong,tKong]}];
  const afterP={...p,hand:rem,melds:afterMelds};
  const origW=playerClosedWaits(p).map(w=>w.t);
  const newW=playerClosedWaits(afterP).map(w=>w.t);
  return origW.length>0&&origW.every(t=>newW.includes(t));
 };
 if(!is7pAI&&(kongs.an.length||kongs.bu.length)){
  const tKong=kongs.an.find(t=>aiSafeKong(t,true))??kongs.bu.find(t=>aiSafeKong(t,false));
  if(tKong!=null){
   const isAn=kongs.an.includes(tKong);
   // 若是补杠，先检查其他玩家能否“抢杠胡”！
   if(!isAn){
    const robbers=sim.players.filter(o=>o.seat!==seat&&!o.won&&canOpenWin(o,tKong));
    if(robbers.length){
     if(robbers.some(r=>r.seat===0)){
      sim.pendingDiscard={seat,tile:tKong,win:true,pong:false,gang:false,isRobKong:true,aiWinners:robbers.filter(r=>r.seat!==0)};
      sim.phase='claim';
      sim.lastEvent=p.name+' 尝试补杠 '+label(tKong)+'，你可以抢杠胡！';
      render();
      return;
     }
     p.hand=sortHand(removeTiles(fullAI,[tKong]));p.drawn=null;p.river.push(tKong);
     processAiWins(seat,tKong,robbers,['抢杠胡']);
     sim.lastKong=null;
     if(settleIfEnd())return;
     simAdvanceDraw(nextActiveSeat(seat));
     return;
    }
   }
   p.hand=sortHand(removeTiles(fullAI,isAn?[tKong,tKong,tKong,tKong]:[tKong]));
   p.drawn=null;
   const payouts=[];
   if(isAn){
    p.melds.push({type:'angang',tiles:[tKong,tKong,tKong,tKong]});
    for(const o of sim.players)if(o!==p&&!o.won){o.score-=2;p.score+=2;payouts.push({seat:o.seat,amt:2});}
    sim.lastEvent=p.name+' 暗杠 '+label(tKong)+'（下雨 +2倍/家）';
   }else{
    const m=p.melds.find(x=>x.type==='pong'&&x.tiles[0]===tKong);
    m.type='bugang';m.tiles.push(tKong);
    for(const o of sim.players)if(o!==p&&!o.won){o.score-=1;p.score+=1;payouts.push({seat:o.seat,amt:1});}
    sim.lastEvent=p.name+' 补杠 '+label(tKong)+'（刮风 +1倍/家）';
   }
   sim.lastKong={seat,payouts};
   simAdvanceDraw(seat,true);
   return;
  }
 }
 const missList=fullAI.filter(t=>Math.floor(t/9)===p.missing);
 let outIdx;
 if(missList.length){
  outIdx=fullAI.indexOf(missList[0]);
 }else{
  const vis=allVisibleTiles(fullAI);
  const suitsLeft=[0,1,2].filter(s=>s!==p.missing);
  const c=tally(fullAI);
  const scored=[...new Set(fullAI)].map(t=>{
   c[t]--;
   let sh;
   if(!p.melds.length)sh=distance(c,suitsLeft);
   else{
    const [s0,s1]=suitsLeft.map(s=>suitScore(c.slice(s*9,s*9+9)));
    const need=(4-p.melds.length)*2+1;
    let keep=0;for(let i=0;i<=need;i++)if(i<10&&need-i<10)keep=Math.max(keep,s0[i]+s1[need-i]);
    sh=(13-p.melds.length*3)-keep;
   }
   let draws=0;
   const seen=tally(vis);
   for(let x=0;x<27;x++){
    if(seen[x]>=4||Math.floor(x/9)===p.missing)continue;
    c[x]++;
    let nsh;
    if(!p.melds.length)nsh=distance(c,suitsLeft);
    else{
     const [s0,s1]=suitsLeft.map(s=>suitScore(c.slice(s*9,s*9+9)));
     const need=(4-p.melds.length)*2+1;
     let keep=0;for(let i=0;i<=need;i++)if(i<10&&need-i<10)keep=Math.max(keep,s0[i]+s1[need-i]);
     nsh=(13-p.melds.length*3)-keep;
    }
    if(nsh<sh)draws+=4-seen[x];
    c[x]--;
   }
   c[t]++;
   const danger=isDangerousToFlush(seat,t)?1:0;
   return {t,sh,draws,danger};
  }).sort((u,v)=>{
   // 基础防守：面对 2+ 副清一色副露且自己未听牌时，优先避开该花色生张
   if(u.sh>0&&v.sh>0&&u.danger!==v.danger&&Math.abs(u.sh-v.sh)<=1)return u.danger-v.danger;
   return u.sh-v.sh||v.draws-u.draws;
  });
  const pickTile=(scored.length>1&&random(8)===0&&scored[1].sh===scored[0].sh&&!scored[1].danger)?scored[1].t:scored[0].t;
  outIdx=fullAI.indexOf(pickTile);
 }
 const discardTile=fullAI[outIdx];
 fullAI.splice(outIdx,1);
 p.hand=sortHand(fullAI);
 p.drawn=null;
 p.river.push(discardTile);
 resolveAfterDiscard(seat,discardTile);
}
function resolveAfterDiscard(fromSeat,tileOut){
 // 1. 检查其他未胡玩家能否荣胡（优先截胡或全胡 — 血战支持一炮多响！）
 const winners=sim.players.filter(p=>p.seat!==fromSeat&&!p.won&&canOpenWin(p,tileOut));
 const userCanWin=winners.some(w=>w.seat===0);
 const user=sim.players[0];
 const userCanPong=!user.won&&fromSeat!==0&&Math.floor(tileOut/9)!==user.missing&&tally(user.hand)[tileOut]>=2&&!user.hand.some(t=>Math.floor(t/9)===user.missing);
 const userCanGang=!user.won&&fromSeat!==0&&Math.floor(tileOut/9)!==user.missing&&tally(user.hand)[tileOut]===3&&!user.hand.some(t=>Math.floor(t/9)===user.missing);

 if(userCanWin||userCanPong||userCanGang){
  // 若其他 AI 也能胡且玩家不能胡，先判 AI 胡（玩家碰/杠让位于荣胡！）
  if(!userCanWin&&winners.length){
   processAiWins(fromSeat,tileOut,winners);
   if(settleIfEnd())return;
   simAdvanceDraw(nextActiveSeat(fromSeat));
   return;
  }
  sim.pendingDiscard={seat:fromSeat,tile:tileOut,win:userCanWin,pong:userCanPong,gang:userCanGang,aiWinners:winners.filter(w=>w.seat!==0)};
  sim.phase='claim';
  sim.lastEvent=sim.players[fromSeat].name+' 打出 '+label(tileOut)+'，请选择操作！';
  render();
  return;
 }
 if(winners.length){
  processAiWins(fromSeat,tileOut,winners);
  if(settleIfEnd())return;
  simAdvanceDraw(nextActiveSeat(fromSeat));
  return;
 }
 // 2. 检查其他 AI 是否碰牌（简单策略：清缺后且碰了不退向听）
 for(const p of sim.players){
  if(p.seat===fromSeat||p.seat===0||p.won)continue;
  if(Math.floor(tileOut/9)===p.missing||p.hand.some(t=>Math.floor(t/9)===p.missing))continue;
  if(tally(p.hand)[tileOut]>=2&&random(3)!==0){
   const curSh=playerStructSh(p);
   const rem=removeTiles(p.hand,[tileOut,tileOut]);
   const suitsLeft=[0,1,2].filter(s=>s!==p.missing);
   const tempP={...p,hand:rem,melds:[...p.melds,{type:'pong',tiles:[tileOut,tileOut,tileOut]}]};
   // 检查碰后最佳弃牌向听
   let bestSh=99,bestD=rem[0];
   for(const d of new Set(rem)){
    const tSh=playerStructSh({...tempP,hand:without(rem,d)});
    if(tSh<bestSh){bestSh=tSh;bestD=d;}
   }
   if(bestSh<=curSh&&bestSh<2){
    p.hand=sortHand(without(rem,bestD));
    p.melds.push({type:'pong',tiles:[tileOut,tileOut,tileOut]});
    p.river.push(bestD);
    sim.players[fromSeat].river.pop();
    sim.lastEvent=p.name+' 碰了 '+label(tileOut)+'，打出 '+label(bestD);
    resolveAfterDiscard(p.seat,bestD);
    return;
   }
  }
 }
 simAdvanceDraw(nextActiveSeat(fromSeat));
}
function processAiWins(fromSeat,tileOut,winners,extraTags=[]){
 const names=[];
 const isGsp=sim.lastKong&&sim.lastKong.seat===fromSeat&&!extraTags.includes('抢杠胡');
 const tags=isGsp?[...extraTags,'杠上炮']:extraTags;
 const gspTotal=isGsp?sim.lastKong.payouts.reduce((a,x)=>a+x.amt,0):0;
 for(let wi=0;wi<winners.length;wi++){
  const w=winners[wi];
  w.won=true;w.winTile=tileOut;w.winFrom=fromSeat;
  w.winInfo=evalPlayerWin(w,tileOut,false,tags);
  const mult=w.winInfo.mult;
  sim.players[fromSeat].score-=mult;
  w.score+=mult;
  // 呼叫转移：杠上炮把刚收到的刮风下雨转给胡家（精确零和）
  if(isGsp&&wi===0&&gspTotal>0){
   sim.players[fromSeat].score-=gspTotal;w.score+=gspTotal;
  }
  if(fromSeat===0){
   sim.dealtInCount++;
   const u=sim.players[0];
   const handAtDealIn=sortHand([...u.hand,tileOut]);
   const vis=sim.players.filter(p=>p.seat!==0).flatMap(p=>[...p.river,...p.melds.flatMap(m=>m.tiles)]).concat(u.river.slice(0,-1),u.melds.flatMap(m=>m.tiles));
   sim.dealInEvents.push({
    turn:sim.round,tile:tileOut,winner:w.name,winnerMissing:w.missing,
    tags:w.winInfo.tags,mult:mult+(isGsp&&wi===0?gspTotal:0),
    hand:handAtDealIn,melds:u.melds.map(m=>({type:m.type,tiles:m.tiles.slice()})),
    missing:u.missing,river:vis,
    safeAlts:safeTilesAgainstOpps(handAtDealIn,0).filter(x=>x.t!==tileOut)
   });
  }
  names.push(w.name+'（'+w.winInfo.tags.join('·')+' '+mult+'倍）');
 }
 const transferNote=isGsp&&gspTotal>0?'（触发呼叫转移 '+gspTotal+'倍）':'';
 sim.lastEvent=sim.players[fromSeat].name+' 点炮 '+label(tileOut)+' → '+names.join('、')+transferNote+'！';
 if(isGsp)sim.lastKong=null;
}
function simHandleClaim(act){
 if(!sim||sim.phase!=='claim'||!sim.pendingDiscard)return;
 const {seat:fromSeat,tile:tileOut,aiWinners,isRobKong}=sim.pendingDiscard;
 const user=sim.players[0];
 sim.pendingDiscard=null;
 sim.phase='play';
 if(act==='win'){
  const bonusTags=isRobKong?['抢杠胡']:(sim.lastKong?.seat===fromSeat?['杠上炮']:[]);
  user.won=true;user.winTile=tileOut;user.winFrom=fromSeat;
  user.winInfo=evalPlayerWin(user,tileOut,false,bonusTags);
  user.score+=user.winInfo.mult;
  sim.players[fromSeat].score-=user.winInfo.mult;
  if(isRobKong){
   const ai=sim.players[fromSeat];
   ai.hand=sortHand(removeTiles([...ai.hand,ai.drawn],[tileOut]));ai.drawn=null;ai.river.push(tileOut);
  }
  if(bonusTags.includes('杠上炮')&&sim.lastKong){
   const gspTotal=sim.lastKong.payouts.reduce((a,x)=>a+x.amt,0);
   if(gspTotal>0){sim.players[fromSeat].score-=gspTotal;user.score+=gspTotal;}
  }
  for(const w of aiWinners){
   w.won=true;w.winTile=tileOut;w.winFrom=fromSeat;
   w.winInfo=evalPlayerWin(w,tileOut,false,bonusTags);
   w.score+=w.winInfo.mult;sim.players[fromSeat].score-=w.winInfo.mult;
  }
  sim.lastEvent='你'+(isRobKong?'抢杠胡':'荣胡')+' '+label(tileOut)+'（'+user.winInfo.tags.join('·')+' +'+user.winInfo.mult+'倍）！';
  sim.lastKong=null;
  simFinish('win');
  return;
 }
 if(isRobKong){
  const ai=sim.players[fromSeat];
  if(aiWinners.length){
   ai.hand=sortHand(removeTiles([...ai.hand,ai.drawn],[tileOut]));ai.drawn=null;ai.river.push(tileOut);
   processAiWins(fromSeat,tileOut,aiWinners,['抢杠胡']);
   sim.lastKong=null;
   if(settleIfEnd())return;
   simAdvanceDraw(nextActiveSeat(fromSeat));
   return;
  }
  ai.hand=sortHand(removeTiles([...ai.hand,ai.drawn],[tileOut]));ai.drawn=null;
  const m=ai.melds.find(x=>x.type==='pong'&&x.tiles[0]===tileOut);
  m.type='bugang';m.tiles.push(tileOut);
  const payouts=[];
  for(const o of sim.players)if(o!==ai&&!o.won){o.score-=1;ai.score+=1;payouts.push({seat:o.seat,amt:1});}
  sim.lastKong={seat:fromSeat,payouts};
  sim.lastEvent=ai.name+' 补杠 '+label(tileOut)+'（刮风 +1倍/家）';
  simAdvanceDraw(fromSeat,true);
  return;
 }
 if(aiWinners.length){
  processAiWins(fromSeat,tileOut,aiWinners);
  if(settleIfEnd())return;
  simAdvanceDraw(nextActiveSeat(fromSeat));
  return;
 }
 if(act==='pong'){
  const beforeSh=playerStructSh(user);
  const rem=removeTiles(user.hand,[tileOut,tileOut]);
  const tempP={...user,hand:rem,melds:[...user.melds,{type:'pong',tiles:[tileOut,tileOut,tileOut]}]};
  let bestAfterSh=99;
  for(const d of new Set(rem)){
   const sh=playerStructSh({...tempP,hand:without(rem,d)});
   if(sh<bestAfterSh)bestAfterSh=sh;
  }
  sim.lastTip=bestAfterSh<beforeSh
   ?{turn:sim.round,ok:true,note:'好碰！碰 '+label(tileOut)+' 直接从 '+beforeSh+' 向听降到 '+bestAfterSh+' 向听。'}
   :{turn:sim.round,ok:bestAfterSh<=beforeSh,note:'碰 '+label(tileOut)+' 后仍为 '+bestAfterSh+' 向听（未降向听），注意保留手牌灵活性。'};
  user.hand=sortHand(rem);
  user.melds.push({type:'pong',tiles:[tileOut,tileOut,tileOut]});
  sim.players[fromSeat].river.pop();
  sim.lastEvent='你碰了 '+label(tileOut)+'，请打出一张牌。';
  sim.turnSeat=0;user.drawn=null;sim.selectedIdx=null;
  render();
  return;
 }
 if(act==='gang'){
  const is7p=!user.melds.length&&tally(user.hand).reduce((s,n)=>s+Math.floor(n/2),0)>=5;
  if(is7p)sim.lastTip={turn:sim.round,ok:false,note:'注意：手牌接近七对/龙七对，明杠可能破坏对子大牌！'};
  else sim.lastTip={turn:sim.round,ok:true,note:'明杠 '+label(tileOut)+' 赚刮风 +2 倍（注意补摸杠上花/防杠上炮）。'};
  user.hand=sortHand(removeTiles(user.hand,[tileOut,tileOut,tileOut]));
  user.melds.push({type:'minggang',tiles:[tileOut,tileOut,tileOut,tileOut]});
  sim.players[fromSeat].river.pop();
  user.score+=2;sim.players[fromSeat].score-=2;
  sim.lastKong={seat:0,payouts:[{seat:fromSeat,amt:2}]};
  sim.lastEvent='你明杠 '+label(tileOut)+'（刮风 +2倍）！补摸一张。';
  simAdvanceDraw(0,true);
  return;
 }
 simAdvanceDraw(nextActiveSeat(fromSeat));
}
function simUserSelfAction(act,tileVal){
 if(!sim||sim.phase!=='play'||sim.turnSeat!==0||sim.players[0].drawn==null)return;
 const u=sim.players[0];
 if(act==='selfwin'&&canSelfWin(u,u.drawn)){
  const bonusTags=[];
  if(sim.lastKong?.seat===0)bonusTags.push('杠上花');
  if(sim.wall.length===0)bonusTags.push('海底捞月');
  u.won=true;u.winTile=u.drawn;u.winFrom=0;
  u.winInfo=evalPlayerWin(u,u.drawn,true,bonusTags);
  u.drawn=null;
  for(const o of sim.players)if(o!==u&&!o.won){o.score-=u.winInfo.mult;u.score+=u.winInfo.mult;}
  sim.lastEvent='你自摸胡牌！'+u.winInfo.tags.join('·')+'（+'+u.winInfo.mult+'倍/家）';
  sim.lastKong=null;
  simFinish('win');
  return;
 }
 if(act==='angang'){
  const full=[...u.hand,u.drawn];
  const is7p=!u.melds.length&&tally(full).reduce((s,n)=>s+Math.floor(n/2),0)>=6;
  if(is7p)sim.lastTip={turn:sim.round,ok:false,note:'提示：七对/龙七对路线一般不暗杠，暗杠会拆掉对子！'};
  u.hand=sortHand(removeTiles(full,[tileVal,tileVal,tileVal,tileVal]));
  u.drawn=null;
  u.melds.push({type:'angang',tiles:[tileVal,tileVal,tileVal,tileVal]});
  const payouts=[];
  for(const o of sim.players)if(o!==u&&!o.won){o.score-=2;u.score+=2;payouts.push({seat:o.seat,amt:2});}
  sim.lastKong={seat:0,payouts};
  sim.lastEvent='你暗杠 '+label(tileVal)+'（下雨 +2倍/家），补摸一张。';
  simAdvanceDraw(0,true);
  return;
 }
 if(act==='bugang'){
  const full=[...u.hand,u.drawn];
  const robbers=sim.players.filter(o=>o.seat!==0&&!o.won&&canOpenWin(o,tileVal));
  if(robbers.length){
   u.hand=sortHand(removeTiles(full,[tileVal]));u.drawn=null;u.river.push(tileVal);
   processAiWins(0,tileVal,robbers,['抢杠胡']);
   sim.lastKong=null;
   if(settleIfEnd())return;
   simAdvanceDraw(nextActiveSeat(0));
   return;
  }
  u.hand=sortHand(removeTiles(full,[tileVal]));
  u.drawn=null;
  const m=u.melds.find(x=>x.type==='pong'&&x.tiles[0]===tileVal);
  m.type='bugang';m.tiles.push(tileVal);
  const payouts=[];
  for(const o of sim.players)if(o!==u&&!o.won){o.score-=1;u.score+=1;payouts.push({seat:o.seat,amt:1});}
  sim.lastKong={seat:0,payouts};
  sim.lastEvent='你补杠 '+label(tileVal)+'（刮风 +1倍/家），补摸一张。';
  simAdvanceDraw(0,true);
 }
}
function simDiscard(idx){
 if(!sim||sim.phase!=='play'||sim.turnSeat!==0)return;
 const u=sim.players[0];
 const full=u.drawn!=null?[...u.hand,u.drawn]:u.hand.slice();
 const tileOut=full[idx];
 const otherRivers=sim.players.filter(p=>p.seat!==0).flatMap(p=>p.river);
 const otherMelds=sim.players.filter(p=>p.seat!==0).flatMap(p=>p.melds.flatMap(m=>m.tiles));
 const allPubRiver=otherRivers.concat(otherMelds,u.river,u.melds.flatMap(m=>m.tiles));
 const missingTiles=full.filter(t=>Math.floor(t/9)===u.missing);

 // 教练评估（严格基于桌面全部可见牌！）
 let step;
 if(missingTiles.length){
  const ok=Math.floor(tileOut/9)===u.missing;
  step={
   turn:sim.round,hand:sortHand(full.slice()),discard:tileOut,bestTile:missingTiles[0],
   ok,clearedMissing:true,
   note:ok?'先清缺门，节奏正确':'手里还有缺门牌 '+missingTiles.map(label).join('、')+'，应优先清缺'
  };
 }else if(!u.melds.length){
  const ranked=analyze(full,u.missing,allPubRiver);
  const bestRow=ranked[0], myRow=ranked.find(r=>r.tile===tileOut);
  const ok=myRow.sh===bestRow.sh&&myRow.total===bestRow.total;
  const dead=myRow.sh===0&&myRow.total===0;
  step={
   turn:sim.round,hand:sortHand(full.slice()),discard:tileOut,bestTile:bestRow.tile,
   sh:myRow.sh,bestSh:bestRow.sh,myTotal:myRow.total,bestTotal:bestRow.total,ok,
   note:dead?'注意：虽然结构上已听牌（可保叫），但听口在桌面已无未见牌（死听）'
    :ok?'最优切牌（'+shText(myRow)+'，'+myRow.total+'张进张）'
    :myRow.sh>bestRow.sh?'打 '+label(tileOut)+' 退了 '+(myRow.sh-bestRow.sh)+' 向听，推荐打 '+label(bestRow.tile)+'（'+shText(bestRow)+'，'+bestRow.total+'张）'
    :'向听相同，打 '+label(tileOut)+' 少了 '+(bestRow.total-myRow.total)+' 张有效进张，推荐打 '+label(bestRow.tile)+'（'+bestRow.total+'张）'
  };
  if(myRow.sh===0&&sim.tenpaiTurn==null)sim.tenpaiTurn=sim.round;
 }else{
  // 副露后同样同时评估向听与有效进张数（修复仅比向听不比进张宽度的盲区）
  const suitsLeft=[0,1,2].filter(s=>s!==u.missing);
  const visAll=allVisibleTiles(full);
  const seenAll=tally(visAll);
  const evalD=t=>{
   const cc=tally(without(full,t));
   const calcSh=cArr=>{
    const [s0,s1]=suitsLeft.map(s=>suitScore(cArr.slice(s*9,s*9+9)));
    const need=(4-u.melds.length)*2+1;
    let keep=0;for(let i=0;i<=need;i++)if(i<10&&need-i<10)keep=Math.max(keep,s0[i]+s1[need-i]);
    return (13-u.melds.length*3)-keep;
   };
   const sh=calcSh(cc);
   let draws=0;
   for(let x=0;x<27;x++){
    if(seenAll[x]>=4||Math.floor(x/9)===u.missing)continue;
    cc[x]++;if(calcSh(cc)<sh)draws+=4-seenAll[x];cc[x]--;
   }
   return {t,sh,draws};
  };
  const scored=[...new Set(full)].map(evalD).sort((a,b)=>a.sh-b.sh||b.draws-a.draws);
  const myR=scored.find(x=>x.t===tileOut), bestR=scored[0];
  const ok=myR.sh===bestR.sh&&myR.draws===bestR.draws;
  step={
   turn:sim.round,hand:sortHand(full.slice()),discard:tileOut,bestTile:bestR.t,ok,
   note:ok?'副露后最优切牌（'+bestR.sh+'向听，'+bestR.draws+'张进张）'
    :myR.sh>bestR.sh?'副露后打 '+label(tileOut)+' 退到 '+myR.sh+' 向听，推荐打 '+label(bestR.t)+'（'+bestR.sh+'向听，'+bestR.draws+'张）'
    :'副露后向听相同，打 '+label(tileOut)+' 少 '+(bestR.draws-myR.draws)+' 张进张，推荐打 '+label(bestR.t)+'（'+bestR.draws+'张）'
  };
  if(myR.sh===0&&sim.tenpaiTurn==null)sim.tenpaiTurn=sim.round;
 }
 // 额外检查是否向对手 2 副同花色清一色警戒放了危险生张
 const dangerOpp=sim.players.find(p=>p.seat!==0&&!p.won&&p.melds.length>=2&&new Set(p.melds.map(m=>Math.floor(m.tiles[0]/9))).size===1);
 if(dangerOpp&&Math.floor(tileOut/9)===Math.floor(dangerOpp.melds[0].tiles[0]/9)&&!dangerOpp.river.includes(tileOut)&&!missingTiles.length){
  step.note+='（⚠ 对手'+dangerOpp.name+'疑似清一色，此牌是生张！）';
 }
 step.melds=u.melds.map(m=>({type:m.type,tiles:m.tiles.slice()}));
 step.missing=u.missing;
 step.river=allPubRiver.slice();
 step.loss=step.ok?0:((step.sh!=null&&step.bestSh!=null)?(step.sh>step.bestSh?(step.sh-step.bestSh)*100:(step.bestTotal-step.myTotal)):0);
 sim.history.push(step);
 sim.lastTip=step;
 full.splice(idx,1);
 u.hand=sortHand(full);
 u.drawn=null;
 u.river.push(tileOut);
 sim.selectedIdx=null;
 resolveAfterDiscard(0,tileOut);
}
function simFinish(reason){
 if(sim.settled)return;
 sim.settled=true;
 sim.phase='done';
 sim.endReason=reason;
 const lines=[];
 if(reason==='wall'){
  // 流局：查花猪 + 查大叫
  const alive=sim.players.filter(p=>!p.won);
  const status=alive.map(p=>{
   const isPig=p.hand.some(t=>Math.floor(t/9)===p.missing);
   const ws=!isPig?playerClosedWaits(p):[];
   const sh=!isPig?playerStructSh(p):9;
   const maxMult=ws.length?Math.max(...ws.map(w=>evalPlayerWin(p,w.t,false).mult)):1;
   return {p,isPig,hasCall:!isPig&&sh===0,deadWait:!isPig&&sh===0&&!ws.length,maxMult};
  });
  for(const st of status){
   if(st.isPig){
    for(const o of status)if(o!==st&&!o.isPig){st.p.score-=8;o.p.score+=8;}
    lines.push(st.p.name+' 未清缺（花猪），赔其余未胡各 8 倍！');
   }
  }
  const nonPig=status.filter(s=>!s.isPig);
  const callers=nonPig.filter(s=>s.hasCall);
  const nonCallers=nonPig.filter(s=>!s.hasCall);
  for(const c of callers){
   for(const nc of nonCallers){
    nc.p.score-=c.maxMult;c.p.score+=c.maxMult;
   }
   if(nonCallers.length)lines.push(c.p.name+' 流局有叫'+(c.deadWait?'（死听）':'')+'，查无叫赔 '+c.maxMult+' 倍/家');
  }
  if(!lines.length)lines.push('流局无人查叫或无人花猪。');
 }
 sim.summaryText=lines;
 const u=sim.players[0];
 const totalMoves=sim.history.length;
 const okMoves=sim.history.filter(h=>h.ok).length;
 // 仅将正常完局（胡牌/流局/全胡）计入长期沙盘战绩，避免中途点“结算复盘”污染胜率与均倍
 if(reason!=='manual'){
  simLogs.unshift({
   time:Date.now(),score:u.score,won:u.won,dealtIn:sim.dealtInCount>0,
   tenpaiTurn:sim.tenpaiTurn,acc:totalMoves?Math.round(okMoves/totalMoves*100):100,
   tags:u.winInfo?u.winInfo.tags:(reason==='wall'?'流局':'结束'),rounds:sim.round
  });
  saveSimLogs();
  // 自动将本局最严重的 1 道门清牌效失误沉淀进错题本，练自己真犯过的错
  const worstClosed=sim.history.filter(h=>!h.ok&&!h.clearedMissing&&(!h.melds||!h.melds.length)&&h.hand.length===14).sort((a,b)=>(b.loss||0)-(a.loss||0))[0];
  if(worstClosed&&worstClosed.loss>=4&&typeof logs!=='undefined'){
   const entry={
    q:{mode:0,level:2,hand:worstClosed.hand.slice(),missing:worstClosed.missing,river:worstClosed.river.slice(),fromSim:true},
    choice:worstClosed.discard,ok:false,time:Date.now(),id:Date.now()+Math.floor(Math.random()*999),retry:false,assisted:false
   };
   logs=[entry,...logs].slice(0,500);
   try{localStorage.setItem('quetang-v1',JSON.stringify(logs))}catch{saved=false}
  }
 }
 render();
}
function simAction(a,i){
 if(a==='simstart')return startSim();
 if(a==='simmiss')return simChooseMissing(i);
 if(a==='simcoach'){if(sim){sim.coach=!sim.coach;render()}return}
 if(a==='simend'){if(sim&&(sim.phase==='play'||sim.phase==='claim'))simFinish('manual');return}
 if(a==='simswap'){
  if(!sim||sim.phase!=='exchange')return;
  const u=sim.players[0];
  let picks=sim.swapPicked.slice();
  const suit=Math.floor(u.hand[i]/9);
  if(picks.length&&Math.floor(u.hand[picks[0]]/9)!==suit)picks=[];
  if(picks.includes(i))picks=picks.filter(x=>x!==i);
  else if(picks.length<3)picks.push(i);
  sim.swapPicked=picks.sort((x,y)=>x-y);
  render();return;
 }
 if(a==='simexok')return simConfirmExchange();
 if(a==='simwin')return simHandleClaim('win');
 if(a==='simpong')return simHandleClaim('pong');
 if(a==='simgang')return simHandleClaim('gang');
 if(a==='simpass')return simHandleClaim('pass');
 if(a==='simselfwin')return simUserSelfAction('selfwin');
 if(a==='siman')return simUserSelfAction('angang',i);
 if(a==='simbu')return simUserSelfAction('bugang',i);
 if(a==='simpick'){
  if(!sim||sim.phase!=='play'||sim.turnSeat!==0)return;
  if(sim.selectedIdx===i){simDiscard(i);return}
  sim.selectedIdx=i;render();return;
 }
 if(a==='simtoaz'){
  const m=sim?.history[i];
  if(m&&typeof loadAnalyzerSnapshot==='function')return loadAnalyzerSnapshot(m);
  return;
 }
 if(a==='simdi'){
  const d=sim?.dealInEvents[i];
  if(d&&typeof loadAnalyzerSnapshot==='function')return loadAnalyzerSnapshot(d);
  return;
 }
 if(a==='simplay'){
  if(!sim||sim.phase!=='play'||sim.turnSeat!==0||sim.selectedIdx==null)return;
  simDiscard(sim.selectedIdx);
 }
}
// 渲染失误巡手牌时，仅高亮 1 张最佳牌与 1 张实打牌，修复同名重复牌全亮的 Bug！
function simReplayHand(hand,bestTile,discardTile){
 let bestMarked=false, badMarked=false;
 return hand.map(t=>{
  let cls='mini';
  if(!bestMarked&&t===bestTile){cls+=' lit';bestMarked=true;}
  else if(!badMarked&&t===discardTile){cls+=' bad';badMarked=true;}
  return tile(t,cls);
 }).join('');
}
function simView(){
 if(!sim)startSim();
 const u=sim.players[0];
 if(sim.phase==='exchange'){
  const dirLabel=['顺时针','逆时针','对家互换'][sim.swapDir];
  const pickedSuit=sim.swapPicked.length?suits[Math.floor(u.hand[sim.swapPicked[0]]/9)]:'';
  return '<section class="desk"><div class="meta"><span>4人血战沙盘 · 换三张（'+dirLabel+'）</span>'+button('simstart',icon('swap')+'重开','mini-btn')+'</div>'
   +'<div class="exercise"><h2>开局 13 张，先选 3 张同花色换出</h2>'
   +'<div class="sub">完整模拟换三张 → 定缺 → 碰/杠/荣胡 → 刮风下雨 → 查花猪/查大叫。'+(sim.swapPicked.length?' 已选 '+sim.swapPicked.length+'/3（'+pickedSuit+'子）':'')+'</div>'
   +'<div class="hand sim-hand">'+u.hand.map((t,i)=>{
    const gap=i>0&&Math.floor(u.hand[i-1]/9)!==Math.floor(t/9)?' suit-gap':'';
    return button('simswap'+i,face(t),'tile'+gap+(sim.swapPicked.includes(i)?' selected':''),'title="'+label(t)+'" aria-label="'+label(t)+'"');
   }).join('')+'</div>'
   +'<div class="actions">'+button('simexok','确认换出 '+sim.swapPicked.length+'/3 '+icon('arrow'),'primary',sim.swapPicked.length!==3?'disabled':'')+'</div></div></section>';
 }
 if(sim.phase==='missing'){
  const counts=[0,1,2].map(s=>u.hand.filter(t=>Math.floor(t/9)===s).length);
  return '<section class="desk"><div class="meta"><span>4人血战沙盘 · 换后定缺</span>'+button('simstart',icon('swap')+'重开','mini-btn')+'</div>'
   +'<div class="exercise"><h2>收到新牌！选定本局缺门</h2>'
   +'<div class="chain-banner"><span>换出：'+u.sent.map(label).join(' ')+'</span><span>新收到：'+u.received.map(label).join(' ')+'</span></div>'
   +'<div class="river">'+handTiles(u.hand,[],u.received)+'</div>'
   +'<div class="options">'+[0,1,2].map(s=>button('simmiss'+s,'缺'+suits[s]+'（'+counts[s]+'张）')).join('')+'</div></div></section>';
 }
 if(sim.phase==='play'||sim.phase==='claim'){
  const opps=sim.players.slice(1).map(p=>'<div class="seat-card'+(p.won?' won':'')+'">'
   +'<div class="seat-head"><b>'+p.name+'</b><em>缺'+suits[p.missing]+'</em>'+(p.won?'<span class="won-tag">已胡 '+p.winInfo.tags[0]+'</span>':'<span>'+(p.score>=0?'+':'')+p.score+'倍</span>')+'</div>'
   +(p.melds.length?'<div class="seat-melds">'+p.melds.map(m=>'<span class="meld-xs">'+m.tiles.map(t=>tile(t,'xs')).join('')+'</span>').join('')+'</div>':'')
   +'<div class="seat-river">'+(p.river.length?p.river.map(t=>tile(t,'xs'+(sim.pendingDiscard?.seat===p.seat&&t===sim.pendingDiscard.tile?' lit':''))).join(''):'<small>暂无弃牌</small>')+'</div></div>').join('');

  const curSh=playerStructSh(u);
  const ws=curSh===0&&!u.hand.some(t=>Math.floor(t/9)===u.missing)?playerClosedWaits(u):[];
  const kongs=u.drawn!=null?canSelfKongTiles(u,u.drawn):{an:[],bu:[]};
  const canWinSelf=u.drawn!=null&&canSelfWin(u,u.drawn);
  const fullHtml=u.hand.map((t,i)=>{
   const gap=i>0&&Math.floor(u.hand[i-1]/9)!==Math.floor(t/9)?' suit-gap':'';
   const miss=Math.floor(t/9)===u.missing?' miss-tile':'';
   return button('simpick'+i,face(t),'tile'+gap+miss+(sim.selectedIdx===i?' selected':''),'title="'+label(t)+'" aria-label="'+label(t)+'"');
  }).join('')+(u.drawn!=null?button('simpick'+u.hand.length,face(u.drawn),'tile drawn-tile'+(Math.floor(u.drawn/9)===u.missing?' miss-tile':'')+(sim.selectedIdx===u.hand.length?' selected':''),'title="刚摸到 '+label(u.drawn)+'" aria-label="刚摸到 '+label(u.drawn)+'"'):'');

  const claimBar=sim.phase==='claim'&&sim.pendingDiscard
   ?'<div class="claim-bar"><span>'+sim.players[sim.pendingDiscard.seat].name+(sim.pendingDiscard.isRobKong?' 尝试补杠 ':' 打出 ')+label(sim.pendingDiscard.tile)+'</span>'
    +(sim.pendingDiscard.win?button('simwin',sim.pendingDiscard.isRobKong?'抢杠胡！':'胡（荣胡）','primary'):'')
    +(sim.pendingDiscard.gang?button('simgang','明杠','primary'):'')
    +(sim.pendingDiscard.pong?button('simpong','碰','primary'):'')
    +button('simpass','过','outline')+'</div>':'';

  const selfBar=(sim.phase==='play'&&sim.turnSeat===0&&(canWinSelf||kongs.an.length||kongs.bu.length))
   ?'<div class="claim-bar">'
    +(canWinSelf?button('simselfwin','自摸胡牌！','primary'):'')
    +kongs.an.map(t=>button('siman'+t,'暗杠 '+label(t),'outline')).join('')
    +kongs.bu.map(t=>button('simbu'+t,'补杠 '+label(t),'outline')).join('')+'</div>':'';

  return '<section class="desk sim-desk"><div class="meta"><span>第 <b>'+sim.round+'</b> 巡 <em>定缺 · '+suits[u.missing]+'</em> <em>余牌 '+sim.wall.length+'</em> <em>战绩 '+(u.score>=0?'+':'')+u.score+'倍</em></span>'
   +'<span class="meta-btns">'+button('simcoach',sim.coach?'教练：开':'教练：关','mini-btn'+(sim.coach?' on':''))+button('simend','结算复盘','mini-btn')+button('simstart',icon('swap')+'重开','mini-btn')+'</span></div>'
   +(sim.lastEvent?'<div class="sim-event">'+sim.lastEvent+'</div>':'')
   +'<div class="seat-grid">'+opps+'</div>'
   +(u.melds.length?'<div class="river compact-river"><small>我的副露</small>'+u.melds.map(m=>'<span class="meld">'+m.tiles.map(t=>tile(t,'mini')).join('')+'</span>').join('')+'</div>':'')
   +'<div class="river compact-river"><small>我的舍牌（全部可见）</small>'+(u.river.length?u.river.map(t=>tile(t,'xs')).join(''):'<small>暂无</small>')+'</div>'
   +(curSh===0&&!u.hand.some(t=>Math.floor(t/9)===u.missing)?'<div class="tenpai-bar">'+(ws.length?'<b>当前听口：</b>'+miniDraws(ws.map(w=>[w.t,w.n]))+'<span>共 '+countOuts(ws)+' 张未见</span>':'<b>死听（有叫但桌面已无未见胡张）</b>')+'</div>':'')
   +claimBar+selfBar
   +'<div class="hand sim-hand">'+fullHtml+'</div>'
   +(sim.phase==='play'?'<div class="actions">'+button('simplay','打出选中牌 '+icon('arrow'),'primary',sim.selectedIdx==null?'disabled':'')+'</div>':'')
   +(sim.coach&&sim.lastTip?'<div class="coach-tip '+(sim.lastTip.ok?'ok':'warn')+'">第 '+sim.lastTip.turn+' 巡：'+(sim.lastTip.ok?'✓ ':'⚠ ')+sim.lastTip.note+'</div>':'')
   +'</section>';
 }
 // phase === 'done': 完整战报 + 失误复盘
 const totalMoves=sim.history.length;
 const okMoves=sim.history.filter(h=>h.ok).length;
 const acc=totalMoves?Math.round(okMoves/totalMoves*100):100;
 const mistakesList=sim.history.filter(h=>!h.ok);
 return '<section class="desk"><div class="meta"><span>4人血战结算 · 共 '+sim.round+' 巡 <em>定缺 · '+suits[u.missing]+'</em></span>'+button('simstart',icon('swap')+'再来一局','mini-btn')+'</div>'
  +'<div class="exercise">'
  +'<h2>'+(u.won?'本局胡牌！'+u.winInfo.tags.join(' + ')+'（'+u.winInfo.fan+'番·×'+u.winInfo.mult+'）':'本局结束 · 净盈亏 '+(u.score>=0?'+':'')+u.score+' 倍')+'</h2>'
  +'<div class="river">'+handTiles(u.won?sortHand([...u.hand,u.winTile]):u.hand,false)+'</div>'
  +'<div class="feedback sim-report">'
  +'<div class="sim-stats">'
  +'<div><b>'+(u.score>=0?'+':'')+u.score+'倍</b><small>本局净盈亏</small></div>'
  +'<div><b>'+acc+'%</b><small>牌效最优率（'+okMoves+'/'+totalMoves+'手）</small></div>'
  +'<div><b>'+(sim.tenpaiTurn?'第 '+sim.tenpaiTurn+' 巡':'未听牌')+'</b><small>首次听牌</small></div>'
  +'</div>'
  +'<div class="seat-scores">'+sim.players.map(p=>'<span class="'+(p.score>=0?'pos':'neg')+'">'+p.name+' '+(p.score>=0?'+':'')+p.score+'倍（'+(p.won?p.winInfo.tags.join('·'):'未胡')+'）</span>').join('')+'</div>'
  +(sim.summaryText.length?'<div class="lesson"><b>流局结算</b><ul>'+sim.summaryText.map(s=>'<li>'+s+'</li>').join('')+'</ul></div>':'')
  +(sim.missingFeedback?'<p><b>换后定缺：</b>'+sim.missingFeedback.text+'</p>':'')
  +(sim.dealInEvents.length
   ?'<div class="lesson"><b>点炮复盘（少输钱必看 · 共 '+sim.dealInEvents.length+' 次）</b>'+sim.dealInEvents.map((d,idx)=>'<div class="sim-miss-item dealin-item"><b>第 '+d.turn+' 巡</b> · 点炮 '+label(d.tile)+' 给 '+d.winner+'（'+d.tags.join('·')+' −'+d.mult+'倍）'+(d.safeAlts.length?'<div class="safe-alt">当时手里可安全弃出：'+d.safeAlts.map(x=>label(x.t)+'（'+x.why+'）').join('、')+'</div>':'<div class="safe-alt">当时手里无绝对安全牌，需结合壁与牌效判断。</div>')+'<div class="mini-hand">'+simReplayHand(d.hand,-1,d.tile)+'</div>'+button('simdi'+idx,'送入复盘台 →','mini-btn send-az')+'</div>').join('')+'</div>':'')
  +(mistakesList.length
   ?'<div class="lesson"><b>关键失误巡复盘（共 '+mistakesList.length+' 手可改进）</b>'+mistakesList.map(m=>'<div class="sim-miss-item"><b>第 '+m.turn+' 巡</b> · '+m.note+'<div class="mini-hand">'+simReplayHand(m.hand,m.bestTile,m.discard)+'</div>'+button('simtoaz'+sim.history.indexOf(m),'送入复盘台 →','mini-btn send-az')+'</div>').join('')+'</div>'
   :'<p class="pro-tip">整局零失误！每一手都打出了最高牌效或正确清缺。</p>')
  +'</div>'
  +'<div class="actions">'+button('simstart','再来一局 '+icon('arrow'),'primary')+button('page2','查看沙盘战绩','outline')+button('page0','返回训练场','outline')+'</div>'
  +'</div></section>';
}

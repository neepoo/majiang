'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=['engine','art','lessons','course','reader','strategy','real','analyzer','routes','replay','live','growth']
 .map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n');
const game=new Function('Math',src+`
 let logs=[],page=0,saved=true;
 const localStorage={setItem(){}},render=()=>{},shText=r=>r.sh?r.sh+' 向听':'已听牌';
 const rand=seeded(23);
 Math.random=()=>rand(4294967296)/4294967296;
 return {get sim(){return sim},get simLogs(){return simLogs},get logs(){return logs},
  simScorecard,simDecision,repKeyFrames,repPlayOptions,repValidChoice,validReplays,repCoach,repActionName,simSnapshot,repReceived,
  get replays(){return replays},replayAction,get repSession(){return repSession},get checks(){return growth.checks},
  startSim,simConfirmExchange,simChooseMissing,simFinish,simHandleClaim,simUserSelfAction,simDiscard,simAction,
  aiPickExchange,rankMissingSuits,canSelfWin,canSelfKongTiles,legalSimDiscard,allVisibleTiles,
  analyze,analyzeOpenHand,parseTileInput,tally,splitWin,waits,without,defenseTask,distance};
`)(Object.create(Math));
const {parseTileInput:read,tally,allVisibleTiles,analyze,analyzeOpenHand}=game;
const suit=t=>Math.floor(t/9);
const meldTiles=p=>p.melds.flatMap(m=>m.tiles);
function checkState(){
 const {wall,players,phase,turnSeat}=game.sim;
 const table=players.flatMap(p=>p.hand.concat(p.river,meldTiles(p),
  p.drawn==null?[]:[p.drawn],p.won&&p.winFrom===p.seat?[p.winTile]:[]));
 assert.equal(table.length+wall.length,108);
 assert.deepEqual(tally(table.concat(wall)),Array(27).fill(4));
 assert.equal(players.reduce((sum,p)=>sum+p.score,0),0);
 if(phase==='play'){
  const p=players[turnSeat];
  assert.equal(p.hand.length+(p.drawn==null?0:1)+3*p.melds.length,14);
 }
}
function checkSnapshot(s){
 assert.equal(s.hand.length+s.melds.length*3,14);
 assert(Math.max(...tally(s.hand.concat(s.river,meldTiles(s))))<=4);
}
// 动作走真实状态机。自摸留下独立的胡张，荣胡则共用放炮者牌河中的一张。
const outcomes=new Set();
let forced=0,open=0;
for(let i=0;i<32;i++){
 game.startSim();checkState();
 const {sim}=game,u=sim.players[0];
 const swap=game.aiPickExchange(u.hand);
 sim.swapPicked=u.hand.flatMap((t,j)=>{
  const k=swap.indexOf(t);
  if(k<0)return [];
  swap.splice(k,1);return j;
 });
 game.simConfirmExchange();checkState();
 for(const p of sim.players){
  assert.equal(p.sent.length,3);
  assert.equal(new Set(p.sent.map(suit)).size,1);
 }
 game.simChooseMissing(game.rankMissingSuits(u.hand)[0].s);
 for(let j=0;sim.phase!=='done';j++){
  assert(j<100,'沙盘未正常结束');
  checkState();
  if(sim.phase==='claim'){
   const d=sim.pendingDiscard;
   game.simHandleClaim(d.win?'win':d.gang?'gang':d.pong?'pong':'pass');
   continue;
  }
  if(u.drawn!=null){
   if(game.canSelfWin(u,u.drawn)){game.simUserSelfAction('selfwin');continue}
   const {an,bu}=game.canSelfKongTiles(u,u.drawn);
   if(an.length||bu.length){game.simUserSelfAction(an.length?'angang':'bugang',an[0]??bu[0]);continue}
  }
  const full=u.drawn==null?u.hand.slice():u.hand.concat(u.drawn);
  const river=allVisibleTiles([],u);
  const miss=full.findIndex(t=>suit(t)===u.missing);
  let idx=miss;
  if(miss>=0){
   const illegal=full.findIndex(t=>suit(t)!==u.missing);
   if(illegal!==-1){
    const before=JSON.stringify(sim);
    game.simAction('simpick',illegal);game.simDiscard(illegal);
    assert.equal(JSON.stringify(sim),before,'带缺时不能打别门');
    forced++;
   }
  }else if(i%4===0)idx=0;
  else{
   const ranked=u.melds.length?analyzeOpenHand(full,u.melds,u.missing,river).ranked:analyze(full,u.missing,river);
   idx=full.indexOf(ranked[0].tile);
  }
  assert(game.legalSimDiscard(u,full[idx]));
  game.simDiscard(idx);
  const step=sim.history.at(-1);
  assert.deepEqual(step.river,river);
  assert.equal(step.discard,full[idx]);
  if(step.melds.length)open++;
 }
 checkState();
 assert(sim.players.filter(p=>!p.won).length<=1||!sim.wall.length);
 assert.equal(game.simLogs.length,i+1);
 const g=game.replays[0];
 assert(sim.replaySaved&&game.validReplays(game.replays),'每局公开快照应可保存');
 assert.equal(g.time,game.simLogs[0].time);
 assert.equal(g.frames.length,sim.frames.length);
 assert(g.keys.length>=Math.min(3,g.frames.length)&&g.keys.length<=5);
 assert.deepEqual(game.repReceived(g),u.received);
 assert.equal(g.frames.filter(f=>f.kind==='play'&&f.choice<27).length,sim.history.length);
 const stat=game.simLogs[0];
 assert.equal(stat.version,23);
 assert.equal(stat.decisions,sim.history.filter(h=>typeof h.ok==='boolean').length);
 assert.equal(stat.hits,sim.history.filter(h=>h.ok===true).length);
 assert(sim.history.every(h=>!h.clearedMissing||h.ok==null));
 for(const f of g.frames){
  assert(f.players.every(p=>!('hand' in p||'drawn' in p)));
  assert(game.repValidChoice(f,f.choice));
  assert(game.repCoach(f,f.choice).text);
  assert(!game.repActionName(f,f.choice).includes('undefined'));
  if(f.kind==='play')checkSnapshot(game.simSnapshot(f));
 }
 outcomes.add(sim.endReason);
 for(const snap of sim.history.concat(sim.dealInEvents))checkSnapshot(snap);
}
assert(forced&&open);
assert(outcomes.has('allwon')&&outcomes.has('wall'));
assert(game.logs.length>0&&game.logs.every(l=>l.q.fromSim&&l.q.hand.length===14&&!l.ok));
assert(game.replays.length>=10&&JSON.stringify(game.replays).length<1000000);
const archive=JSON.stringify(game.replays);
const bad=JSON.parse(archive);bad[0].frames[0].players[1].hand=[1];
assert(!game.validReplays(bad));
game.replayAction('repquick',0);
const index=game.repSession.index,cur=game.replays[0].frames[index];
for(const t of [].concat(cur.choice))game.replayAction('reppick',t);
game.replayAction('repconfirm');
assert(game.repSession.answered);
assert(game.validReplays(game.replays));
assert.equal(game.replays[0].attempts.length,1);
// 看过战报后即使重新进入关键巡也只能算复习。旧回放缺少新版标记仍能读取。
const old=JSON.parse(archive);
for(const g of old){delete g.mode;delete g.recall;delete g.revealed}
assert(game.validReplays(old));
const startN=game.checks.length;
game.replayAction('repopen',1);
game.replayAction('repreveal');
game.replayAction('repopen',1);
game.replayAction('repbegin');
for(const i of game.replays[1].keys){
 const f=game.replays[1].frames[i];
 for(const t of [].concat(f.choice))game.replayAction('reppick',t);
 game.replayAction('repconfirm');
 game.replayAction('repnext');
}
assert.equal(game.checks.length,startN);
assert(game.replays[1].revealed&&game.replays[1].attempts.every(a=>a.blind===false));
const reviewed=JSON.stringify(game.replays);
game.startSim();
game.simFinish('manual');
assert.equal(JSON.stringify(game.replays),reviewed);
assert.equal(game.simLogs.length,32,'中途结算不能计入战绩');

// 自己的副露已经锁死三张，剩余一张不可能再配将。108 张真实分布，另三家均无叫。
game.startSim();
const end=game.sim;
const hands=['123456789万 2条','114477万 1135589筒','225588万 1346699条','336699万 2446678筒'].map(read);
for(let i=0;i<4;i++)Object.assign(end.players[i],{hand:hands[i],missing:[2,1,2,1][i],melds:i===0?[{type:'pong',tiles:[10,10,10]}]:[]});
const left=tally(hands.flat().concat([10,10,10])).flatMap((n,t)=>Array(4-n).fill(t));
left.forEach((t,i)=>end.players[i%4].river.push(t));end.wall=[];
game.simFinish('wall');checkState();
assert.deepEqual(end.players.map(p=>p.score),[0,0,0,0]);
assert.equal(analyzeOpenHand(hands[0],end.players[0].melds,2,[]).sh,1);
// 换牌点评与建议同源。
const opening=read('578万 12456条 12469筒');
assert(game.aiPickExchange(opening).every(t=>suit(t)===game.rankMissingSuits(opening).find(r=>r.cnt>=3).s));

// 我补 7 万被抢杠。2 万是此前的荣胡牌，1 万是另一家已展示的自摸牌。
game.startSim();
const s=game.sim,[user,robber,self,ron]=s.players;
s.phase='play';s.round=5;
Object.assign(user,{hand:read('123456万 1122条'),drawn:6,missing:2,melds:[{type:'pong',tiles:[6,6,6]}],river:[1]});
Object.assign(robber,{hand:read('89万 11234456999条'),missing:2});
Object.assign(self,{won:true,winFrom:self.seat,winTile:0});
Object.assign(ron,{won:true,winFrom:0,winTile:1});
game.simUserSelfAction('bugang',6);
assert.equal(s.dealInEvents.length,1);
const snap=s.dealInEvents[0];
assert(snap.tags.includes('抢杠胡'));
checkSnapshot(snap);
assert.deepEqual(snap.river,[1,0]);
assert.equal(tally(allVisibleTiles())[6],4);
assert.equal(s.players.reduce((v,p)=>v+p.score,0),0);

// 残局只剩一张边听，另一打法确实退回一向听。三种可碰牌都能碰后保叫。
for(let k=0;k<4;k++){
 const rolls=[0,0,0,k?2:1,k-1,0];
 const d=game.defenseTask(()=>rolls.shift(),'endgame');
 if(!k){
  const rows=analyze(d.hand,d.missing,d.river);
  assert.deepEqual(rows.find(r=>r.tile===6).draws,[[15,1]]);
  assert.equal(rows.find(r=>r.tile===17).sh,1);
 }else{
  assert.equal(game.distance(tally(d.hand),[0,1]),1);
  assert(!game.splitWin(d.hand.concat(d.t)));
  const closed=[d.t,d.t,8].reduce((h,t)=>game.without(h,t),d.hand);
  assert.deepEqual(game.waits(closed,d.hand.concat(d.t,d.river),d.missing).map(w=>w.t),[17]);
 }
}
console.log('32 seeded games OK: 108 tiles, zero sum, '+forced+' forced clears, '+open+' open moves, robbed kong and endgame');

// 固定种子检测牌墙偏差；每张牌第一摸概率均为 1/27，同门相邻约为 35/107。
const first=Array(27).fill(0);
let same=0;
for(let i=0;i<10000;i++){
 game.startSim();
 const wall=game.sim.wall;
 assert.equal(wall.length,56);
 first[wall.at(-1)]++;
 for(let j=1;j<wall.length;j++)same+=Number(suit(wall[j])===suit(wall[j-1]));
}
for(const n of first)assert(Math.abs(n-10000/27)<100,'首摸牌型分布异常');
const distribution=[0,1,2].map(s=>first.slice(s*9,s*9+9).reduce((a,b)=>a+b,0));
assert(distribution.every(n=>n>3100&&n<3550));
assert(Math.abs(same/550000-35/107)<.008,'余墙连续同门偏差');

// 清缺后首次听牌必须记录；本巡只有清缺，不得算速度答对。
game.startSim();
const forcedSim=game.sim;
forcedSim.phase='play';forcedSim.round=3;forcedSim.wall=[];
for(const p of forcedSim.players.slice(1)){p.hand=read('1234567788899筒');p.missing=1}
Object.assign(forcedSim.players[0],{hand:read('2234455689万 888筒'),drawn:9,missing:1});
game.simDiscard(13);
assert.equal(forcedSim.tenpaiTurn,3);
assert.equal(game.simLogs[0].decisions,0);
assert.equal(game.simLogs[0].hits,0);
const demo=structuredClone(forcedSim.frames[0]);
demo.left=30;demo.drawn=23;demo.players[1].river=[6,6];demo.players[3].river=[6,6];
for(const t of [23,8]){
 const review=game.simDecision(demo,t);
 assert.equal(review.ok,null);
 assert(review.trade&&review.note.includes('保叫'));
 assert.equal(review.loss,0);
}
demo.players[1].river=[];demo.players[3].river=[];
demo.players[1].melds=[[0,0,0],[2,2,2]];
assert.equal(game.simDecision(demo,8).ok,null);
assert(game.simDecision(demo,8).risk);
console.log('10000 first draws by suit:',distribution,'adjacent same suit:',(100*same/550000).toFixed(2)+'%');
console.log('Public replay snapshots, blind retries, no manual save, dead wait and forced clear scoring OK');

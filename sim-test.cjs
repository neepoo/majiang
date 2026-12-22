'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=['engine','art','lessons','course','reader','strategy','real','analyzer']
 .map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n');
const game=new Function('Math',src+`
 let logs=[],page=0,saved=true;
 const localStorage={setItem(){}},render=()=>{},shText=r=>r.sh?r.sh+' 向听':'已听牌';
 const rand=seeded(23);
 Math.random=()=>rand(4294967296)/4294967296;
 return {get sim(){return sim},get simLogs(){return simLogs},get logs(){return logs},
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
 outcomes.add(sim.endReason);
 for(const snap of sim.history.concat(sim.dealInEvents))checkSnapshot(snap);
}
assert(forced&&open);
assert(outcomes.has('allwon')&&outcomes.has('wall'));
assert(game.logs.length>0&&game.logs.every(l=>l.q.fromSim&&l.q.hand.length===14&&!l.ok));
game.startSim();
game.simFinish('manual');
assert.equal(game.simLogs.length,32,'中途结算不能计入战绩');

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

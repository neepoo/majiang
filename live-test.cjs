'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=['engine','art','lessons','course','reader','strategy','real','analyzer','routes','replay','live','growth']
 .map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n');
const boot=new Function('Math','seed',src+`
 const roll=seeded(seed);
 Math.random=()=>roll(4294967296)/4294967296;
 let page=0,saved=true,logs=[];
 const localStorage={setItem(){}},render=()=>{},button=(a,v)=>'<button data-action="'+a+'">'+v+'</button>';
 const shText=r=>r.sh?r.sh+' 向听':'已听牌';
 return {get sim(){return sim},get game(){return replays[0]},get stat(){return simLogs[0]},
  get checks(){return growth.checks},get session(){return repSession},
  simView,simAction,simHandleClaim,simDiscard,simUserSelfAction,canSelfWin,aiPickExchange,rankMissingSuits,
  tally,allVisibleTiles,liveMemory,validLiveRecall,repCoach,replayAction,validReplays};
`);
const kinds=new Set(),skills=new Set();
let pauses=0,questions=0;
function fullGame(seed,mode,speed){
 const api=boot(Object.create(Math),seed);
 const act=api.simAction;
 act('simstart');act('simmode',mode);act('simspeed',speed);
 const {sim}=api,u=sim.players[0];
 assert.equal(sim.coach,mode===0);
 assert.equal(sim.mode,mode);
 const ex=api.aiPickExchange(u.hand),tiles=u.hand.slice();
 for(const t of ex){const i=tiles.indexOf(t);tiles[i]=-1;act('simswap',i)}
 act('simexok');act('simmiss',api.rankMissingSuits(u.hand)[0].s);
 if(mode===2){act('simcoach');assert.equal(sim.coach,false)}
 let step=0,cursor=0;
 while(sim.phase!=='done'){
  assert(++step<300,'沙盘必须收束');
  const used=sim.players.flatMap(p=>p.hand.concat(p.river,p.melds.flatMap(m=>m.tiles),
   p.won&&p.winFrom===p.seat?[p.winTile]:[],p.drawn==null?[]:[p.drawn]));
  assert.deepEqual(api.tally(used.concat(sim.wall)),Array(27).fill(4));
  assert.equal(sim.players.reduce((n,p)=>n+p.score,0),0);
  if(sim.phase==='watch'){
   assert(speed>0);
   assert(sim.events.length>cursor);
   cursor=sim.events.length;pauses++;
   const [s,k,t]=sim.events.at(-1);
   if(k==='discard')assert.equal(sim.players[s].river.at(-1),t);
   const view=api.simView();
   assert(view.includes('simstep')&&!view.includes('data-action="simplay"'));
   act('simstep');continue;
  }
  if(sim.phase==='quiz'){
   assert(speed>0);
   const q=sim.live.quiz,events=sim.events.length,wall=sim.wall.length;
   assert(q.opts[q.answer]!=null);
   const view=api.simView();
   assert(!view.includes('seat-river')&&!view.includes('data-action="simpick')&&!view.includes('live-event'));
   if(q.kind==='count'){
    const recent=sim.events.filter(e=>e[0]&&e[1]==='discard').slice(-3);
    const t=recent[sim.round%recent.length][2];
    assert.equal(q.answer,4-api.tally(api.allVisibleTiles(u.hand))[t]);
   }
   kinds.add(q.kind);questions++;
   if(questions%5===0){act('simskip');assert.equal(sim.live.recall.at(-1).ok,null)}
   else{
    const correct=questions%3>0;
    act('simanswer',(q.answer+Number(!correct))%q.opts.length);
    act('simanswer',q.answer);
    assert.equal(sim.live.recall.at(-1).ok,correct);
    assert(api.simView().includes(q.note));
    assert.equal(sim.events.length,events);assert.equal(sim.wall.length,wall);
    act('simresume');
   }
   continue;
  }
  if(sim.phase==='claim'){
   const d=sim.pendingDiscard;
   api.simHandleClaim(d.win?'win':d.gang?'gang':d.pong?'pong':'pass');continue;
  }
  assert.equal(sim.phase,'play');assert.equal(sim.turnSeat,0);
  assert.equal(u.hand.length+Number(u.drawn!=null)+u.melds.length*3,14);
  assert(!api.simView().includes('undefined'));
  if(u.drawn!=null&&api.canSelfWin(u,u.drawn)){api.simUserSelfAction('selfwin');continue}
  const hand=u.hand.concat(u.drawn==null?[]:[u.drawn]);
  const clear=hand.findIndex(t=>Math.floor(t/9)===u.missing);
  api.simDiscard(Math.max(0,clear));
 }
 assert(sim.replaySaved);assert.equal(api.stat.mode,mode);
 assert.deepEqual(api.game.recall,api.stat.recall);
 assert(api.validLiveRecall(api.game.recall)&&api.validReplays([api.game]));
 assert(api.simView().includes('遮河抽问'));
 assert.equal(api.game.revealed,mode===0);
 const g=api.game,rep=api.replayAction;
 if(!speed)assert.equal(g.recall.length,0);
 for(const f of g.frames){
  const c=api.repCoach(f,f.choice);
  if(typeof c.ok==='boolean')skills.add(c.skill);
 }
 // 每局仅首次未揭晓的关键巡能计入盲练。重做、查看战报后和普通手牌均不得重复累计。
 const repeat=()=>{
  rep('repquick',0);
  for(const k of g.keys){
   const f=g.frames[k];
   for(const t of [].concat(f.choice))rep('reppick',t);
   rep('repconfirm');rep('repnext');
  }
 };
 repeat();
 const n=api.checks.length;
 assert.equal(n,g.attempts.filter(a=>a.blind).length);
 if(mode===0)assert.equal(n,0);
 repeat();assert.equal(api.checks.length,n);
 const other=g.frames.findIndex((f,i)=>!g.keys.includes(i)&&typeof api.repCoach(f,f.choice).ok==='boolean');
 if(other>=0){
  rep('repview',other);
  for(const t of [].concat(g.frames[other].choice))rep('reppick',t);
  rep('repconfirm');assert.equal(api.checks.length,n);
 }
 return {events:g.events,final:g.final};
}
for(let i=0;i<12;i++){
 // 同一随机初值下播放、抽问、快进均不得改变摸牌结果。
 const mode=i%3;
 assert.deepEqual(fullGame(240+i,mode,3),fullGame(240+i,mode,0));
}
assert.equal(kinds.size,5);assert(pauses>150&&questions>20);
assert(skills.has(3)&&skills.has(5));
console.log('V2.4 live OK: 12 paired matches, '+pauses+' public actions, '+questions+' masked quizzes across '+kinds.size+' topics, blind scoring, modes and zero sum');

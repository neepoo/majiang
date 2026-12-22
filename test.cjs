const {question, distance, tally, analyze, evaluateFan}=require('./public/engine');
const assert=require('node:assert/strict');
// 独立递归拆牌，核实所有听牌方案的胡张。
function wins(c,pair=false){
 if(!pair && c.reduce((a,b)=>a+b,0)===14 && c.every(n=>n%2===0))return true;
 const i=c.findIndex(n=>n);
 if(i<0)return pair;
 function consume(ts,hasPair){
  ts.forEach(t=>c[t]--);
  const ok=wins(c,hasPair);
  ts.forEach(t=>c[t]++);
  return ok;
 }
 return (!pair&&c[i]>=2&&consume([i,i],true))||
 (c[i]>=3&&consume([i,i,i],pair))||
 !!(i%9<7&&c[i+1]&&c[i+2]&&consume([i,i+1,i+2],pair));
}
assert.equal(distance(tally([0,0,0,0,2,2,4,4,6,6,8,8,10,10]),[0,1]),-1);
assert.equal(distance(tally([0,1,2,3,4,5,6,7,8,10,10,10,11,11]),[0,1]),-1);
// 验证四川麻将番型估算（含清一色、七对、龙七对、对对胡、根；不含带幺九、将对）
const fQingQiDui=evaluateFan([0,0,0,0,1,1,2,2,3,3,4,4,5,5]);
assert.equal(fQingQiDui.fan,5); // 清一色(2) + 龙七对(2) + 1根(1)
assert.deepEqual(fQingQiDui.tags,['清一色','龙七对','1根']);
const fDuiDui=evaluateFan([1,1,1,4,4,4,7,7,7,10,10,10,13,13]); // 258 全刻对对胡（不计将对）
assert.equal(fDuiDui.fan,1);
assert.deepEqual(fDuiDui.tags,['对对胡']);
const fPingHu=evaluateFan([0,1,2,6,7,8,9,10,11,15,16,17,0,0]); // 全含1/9平胡（不计带幺九）
assert.equal(fPingHu.fan,0);
assert.deepEqual(fPingHu.tags,['平胡']);
const top=analyze(question(0,0,true).hand,1)[0];
assert.deepEqual([top.tile,top.sh,top.total],[26,1,40]);
let checks=0;
for(let i=0;i<120;i++){
 const level=i%3;
 for(let mode=0;mode<3;mode++){
 const q=question(mode,level);
 const all=[...(q.hand||[]),...q.river];
 assert(Math.max(...tally(all))<=4);
 if(mode===1)assert.equal(q.answer,q.river.filter(t=>t===q.target).length);
 else if(mode===2)assert.equal(q.answer,q.targets.length*4-all.filter(t=>q.targets.includes(t)).length);
 else{
 const seen=tally(all);
 assert.equal(q.hand.length,14);
 const ranked=analyze(q.hand,q.missing,q.river);
 assert(ranked[0].total>0,'mode 0 should not deal dead wait');
 for(const r of ranked){
 assert.equal(r.total,r.draws.reduce((a,[t,n])=>a+n,0));
 const c=tally(q.hand);
 c[r.tile]--;
 for(let t=0;t<27;t++){
 if(seen[t]===4||Math.floor(t/9)===q.missing)continue;
 c[t]++;
 assert.equal(wins(c),r.sh===0&&r.draws.some(([a,n])=>a===t&&n===4-seen[t]));
 c[t]--;
 checks++;
 }
 }
 }
 }
}
console.log('360 questions + Sichuan fan rules OK;',checks,'draws verified');


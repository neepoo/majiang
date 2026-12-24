'use strict';
// 备份只接受训练页生成的纯文本与结构化数据；所有检查都在覆盖现有数据前完成。
function plainRecord(x){return !!x&&typeof x==='object'&&!Array.isArray(x)}
function safeTree(x,depth=0){
 if(depth>18)return false;
 if(typeof x==='string')return x.length<4096&&!/</.test(x);
 if(Array.isArray(x))return x.length<=500&&x.every(v=>safeTree(v,depth+1));
 if(plainRecord(x))return Object.entries(x).every(([k,v])=>/^[a-zA-Z0-9_]+$/.test(k)&&!['__proto__','constructor','prototype'].includes(k)&&safeTree(v,depth+1));
 return x===null||typeof x==='boolean'||Number.isFinite(x);
}
const indexIn=(n,len)=>Number.isInteger(n)&&n>=0&&n<len;
const tileList=arr=>Array.isArray(arr)&&arr.length<=108&&arr.every(t=>indexIn(t,27));
const uniqueChoices=(v,max,size)=>{
 if(typeof v!=='string'||!/^\d{1,2}(,\d{1,2})*$/.test(v))return false;
 const picks=v.split(',').map(Number);
 return (size==null||picks.length===size)&&new Set(picks).size===picks.length&&picks.every(i=>indexIn(i,max));
};
const validWaits=a=>Array.isArray(a)&&a.every(w=>plainRecord(w)&&indexIn(w.t,27)&&indexIn(w.n-1,4)&&Array.isArray(w.groups)&&w.groups.every(g=>tileList(g)&&[2,3].includes(g.length)));
const validTime=t=>Number.isSafeInteger(t)&&t>=0&&t<8640000000000000;
function validEntry(l){
 if(!plainRecord(l)||!safeTree(l)||!validTime(l.time)||!validTime(l.id)||typeof l.ok!=='boolean'||!plainRecord(l.q))return false;
 const {q:x,choice:v}=l,m=x.mode;
 if(l.review!=null&&(!plainRecord(l.review)||!indexIn(l.review.step,4)||!indexIn(l.review.due,1000000)))return false;
 if(l.elapsed!=null&&!validTime(l.elapsed))return false;
 if([l.retry,l.assisted,l.timedOut,x.fromSim,x.kong,x.exchange,x.chained,x.flush].some(f=>f!=null&&typeof f!=='boolean'))return false;
 if(!indexIn(m,28)||!indexIn(x.level,3)||!tileList(m===6?x.river??[]:x.river)||!tileList(x.hand||[]))return false;
 if(x.stage!=null&&(!indexIn(x.stage,stages.length)||stages[x.stage][0]!==m))return false;
 if(x.extension!=null&&(x.extension!==true||x.day==null))return false;
 if(x.day!=null&&(!indexIn(x.day,1000000)||x.stage!=null||(x.extension?m!==10+(x.day+3)%18:![0,1,2,3,4,5,8].includes(m))))return false;
 if(x.filter!=null&&!indexIn(x.filter,4))return false;
 if(x.missing!=null&&!indexIn(x.missing,3))return false;
 if(![1,3,7].includes(m)&&!indexIn(x.missing,3))return false;
 if(m>=15)return (isReading24(m)?validRead24:validAdv)(x,v);
 if(m>=13)return validTable(x,v);
 if(m>=10)return validSequence(x,v);
 const h=x.hand||[];
 if(Math.max(...tally(h.concat(x.river||[])))>4)return false;
 if([0,4,5,6,9].includes(m)&&h.some(t=>Math.floor(t/9)===x.missing))return false;
 switch(m){
 case 0:return h.length===14&&h.includes(v);
 case 1:return indexIn(x.target,27)&&indexIn(v,5)&&indexIn(x.answer,5);
 case 2:return h.length===13&&tileList(x.targets)&&[1,2].includes(x.targets.length)&&indexIn(v,9)&&indexIn(x.answer,9);
 case 3:
  if(h.length!==13||!indexIn(x.answer,3))return false;
  if(x.exchange&&x.recSwap)return !x.chained&&tileList(x.recSwap)&&x.recSwap.length===3&&uniqueChoices(v,13,3)&&new Set(v.split(',').map(i=>Math.floor(h[+i]/9))).size===1;
  return indexIn(v,3)&&(!x.chained||(Array.isArray(x.evals)&&x.evals.every(plainRecord)&&tileList(x.sent)&&tileList(x.received)&&tileList(x.bestSuits)));
 case 4:return h.length===13&&validWaits(x.outs)&&x.outs.length>0&&uniqueChoices(v,27)&&typeof x.answer==='string';
 case 5:return h.length===13&&indexIn(x.t,27)&&indexIn(v,2)&&indexIn(x.answer,2)&&plainRecord(x.after)&&validWaits(x.before)&&validWaits(x.after.outs);
 case 6:return h.length===13&&indexIn(v,5)&&indexIn(x.answer,5);
 case 7:return [x.fast,x.big].every(r=>plainRecord(r)&&[r.win,r.gain,r.loss].every(Number.isFinite))&&Array.isArray(x.scores)&&x.scores.length===2&&x.scores.every(Number.isFinite)&&indexIn(v,3)&&indexIn(x.answer,3);
 case 8:return ['avoid','endgame','pushpull'].includes(x.kind)&&Array.isArray(x.options)&&x.options.every(o=>plainRecord(o)&&typeof o.label==='string'&&(x.kind!=='avoid'||indexIn(o.t,27)))&&indexIn(v,x.options.length)&&indexIn(x.answer,x.options.length)&&Array.isArray(x.reason)&&x.reason.every(r=>typeof r==='string')&&(x.kind==='endgame'||(Array.isArray(x.oppMelds)&&x.oppMelds.every(tileList)&&tileList(x.oppRiver)));
 case 9:return h.length===14&&tileList(x.routes)&&x.routes.length===2&&x.routes[0]!==x.routes[1]&&x.routes.every(t=>h.includes(t))&&indexIn(v,2)&&indexIn(x.answer,2);
 }
}
const validSim=x=>plainRecord(x)&&safeTree(x)&&(x.mode==null||indexIn(x.mode,3))&&(x.recall==null||validLiveRecall(x.recall))&&
 (x.version!==23||(indexIn(x.decisions,109)&&indexIn(x.hits,x.decisions+1)))&&validTime(x.time)&&Number.isFinite(x.score)&&Number.isFinite(x.acc)&&typeof x.won==='boolean'&&typeof x.dealtIn==='boolean'&&(x.tenpaiTurn==null||Number.isInteger(x.tenpaiTurn));
const validMap=(x,n,predicate)=>plainRecord(x)&&Object.entries(x).every(([k,v])=>String(Number(k))===k&&indexIn(Number(k),n)&&predicate(v));
const validCourse=x=>validMap(x,stages.length,v=>Array.isArray(v)&&v.length<=5&&v.every(b=>typeof b==='boolean'));
const validReads=x=>validMap(x,chapters.length,b=>typeof b==='boolean');
function validGrowth(d){
 return plainRecord(d)&&safeTree(d)&&Array.isArray(d.checks)&&d.checks.length<=200&&
 d.checks.every(c=>plainRecord(c)&&indexIn(c.skill,8)&&typeof c.ok==='boolean'&&validTime(c.time))&&
 Array.isArray(d.carry)&&d.carry.length<=200&&d.carry.every(validEntry);
}
function parseBackup(txt){
 const d=JSON.parse(txt);
 if(!plainRecord(d)||![1,2,3].includes(d.v)||!safeTree(d)||!Array.isArray(d.logs)||!d.logs.every(validEntry)||!validCourse(d.progressData)||!validReads(d.reads))throw Error('invalid');
 if(d.v===1&&d.simLogs==null)d.simLogs=simLogs.slice(0,100);
 if(!Array.isArray(d.simLogs)||d.simLogs.length>100||!d.simLogs.every(validSim))throw Error('invalid');
 if(d.v===3){
  if(!validGrowth(d.growth)||!validReplays(d.replays))throw Error('invalid');
 }else{
  // 老版没有这两个字段。导入旧记录时不清空已保存的新版对局。
  delete d.growth;delete d.replays;
 }
 return d;
}
function commitBackup(d,store,legacyGrowth=null){
 const next={'quetang-v1':d.logs,'quetang-course':d.progressData,'quetang-reader':d.reads,'quetang-sims':d.simLogs};
 if(d.v===3){next['quetang-replays']=d.replays;next['quetang-growth']=d.growth}
 else if(legacyGrowth)next['quetang-growth']=legacyGrowth;
 const old=new Map();
 try{
  for(const [key,value] of Object.entries(next)){
   const previous=store.getItem(key);
   store.setItem(key,JSON.stringify(value));
   old.set(key,previous);
  }
 }catch(err){
  for(const [k,v] of [...old].reverse())if(v===null)store.removeItem(k);else store.setItem(k,v);
  throw err;
 }
}
async function importBackup(file){
 let data;
 try{
  if(file.size>8*1024*1024)throw Error('too large');
  data=parseBackup(await file.text());
 }catch{
  alert('备份不完整或格式有误，未更改当前记录。请使用本站导出的 JSON。');return;
 }
 if(!confirm('将替换当前浏览器的学习数据。\n练习 '+logs.length+' → '+data.logs.length+' 条，沙盘 '+simLogs.length+' → '+data.simLogs.length+' 局。\n另将恢复 '+Object.keys(data.progressData).length+' 关进度和 '+Object.keys(data.reads).length+' 节课堂记录。'+(data.v===3?'恢复 '+data.replays.length+' 局复盘和间隔复习进度。':'旧版备份不含对局回放，将保留现有回放及盲练记录。')+'确认覆盖？'))return;
 const restoredGrowth=data.v===3?data.growth:{checks:growth.checks,carry:[]};
 try{commitBackup(data,localStorage,restoredGrowth)}catch{alert('写入失败，请检查浏览器存储空间和权限。');return}
 logs=data.logs;progressData=data.progressData;reads=data.reads;simLogs=data.simLogs;
 if(data.v===3)replays=data.replays;
 growth=restoredGrowth;
 saved=true;mistakeFilter=-1;start();page=2;render();
}
function checkLocalData(){
 if(!Array.isArray(logs)){logs=[];saved=false}
 if(!Array.isArray(simLogs)){simLogs=[];saved=false}
 const valid=logs.filter(validEntry),games=simLogs.filter(validSim);
 if(valid.length!==logs.length||games.length!==simLogs.length)saved=false;
 logs=valid;simLogs=games;
 if(!validGrowth(growth)){growth=growthDefaults();saved=false}
 if(!Array.isArray(replays)||!safeTree(replays)||!validReplays(replays)){replays=[];saved=false}
 if(!validCourse(progressData)){progressData={};saved=false}
 if(!validReads(reads)){reads={};saved=false}
}
// 旧题保留原始作答记录。对已失效的题目只提供同类新题，不把旧分数套到新题上。
function outdated(x){
 if(x.mode===3){
  if(x.chained)return new Set(x.received.map(t=>Math.floor(t/9))).size!==1;
  if(x.exchange)return !x.recSwap||rankMissingSuits(x.hand)[0].s!==x.answer;
 }
 if(x.mode===5&&x.kong){
  const seen=tally(x.hand.concat(x.t));
  return !!splitWin(x.hand.concat(x.t))||x.before.some(w=>w.n!==4-seen[w.t]);
 }
 return x.mode===14&&!x.tableVersion||x.mode===8&&x.defenseVersion!==2||x.mode===7&&!x.evVersion;
}

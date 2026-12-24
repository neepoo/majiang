'use strict';
importScripts('engine.js','lessons.js','rollout.js');
self.onmessage=e=>{
 try{
  const run=mcStart(e.data);
  const target=Math.min(2000,Math.max(1,e.data.samples));
  while(run.n<target)self.postMessage(mcBatch(run,Math.min(40,target-run.n)));
 }catch{self.postMessage({error:true})}
};

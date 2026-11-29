import { sampleTerrainTile } from './terrain-sampling.mjs';
import { gameFileUrl } from '../launch-paths.mjs';

/**
 * Bridge native terrain request cancellation to a bounded pool of workers.
 * A running worker cannot interrupt its synchronous sampling, so its slot
 * stays busy until the stale reply arrives; its stream promise settles
 * immediately and an abandoned queued request is never sent.
 */
export function createTerrainSampler({WorkerClass=globalThis.Worker,workers=1,limit=256,onFallback=()=>{}}={}){
  let retired=false,serial=0,failed=false,cancelled=0;
  const pending=new Map(),queue=[],pool=[];
  function detach(job){
    pending.delete(job.id);
    job.signal?.removeEventListener('abort',job.abort);
  }
  function settle(job,value){detach(job);job.resolve(value);}
  function reject(job,error){detach(job);job.reject(error);}
  function abort(job){
    if(!pending.has(job.id))return;
    job.cancelled=true;
    const index=queue.indexOf(job);
    if(index>=0)queue.splice(index,1);
    cancelled++;
    settle(job,undefined);
    pump();
  }
  function fallback(error){
    if(failed||retired)return;
    failed=true;pool.forEach(p=>p.worker.terminate());pool.length=0;
    onFallback(error);
    const jobs=[...pending.values()];queue.length=0;
    for(const job of jobs){
      if(job.signal?.aborted){abort(job);continue;}
      try{settle(job,sampleTerrainTile(job.tx,job.tz));}catch(error){reject(job,error);}
    }
  }
  function pump(){
    if(failed||retired)return;
    for(const p of pool){
      if(p.busy||!queue.length)continue;
      const job=queue.shift();p.busy=job;
      try{p.worker.postMessage({id:job.id,tx:job.tx,tz:job.tz});}
      catch(error){fallback(error);return;}
    }
  }
  if(WorkerClass)try{
    for(let i=0;i<workers;i++){
      const worker=new WorkerClass(gameFileUrl('src/view3d/terrain-worker.mjs'),{type:'module'}),p={worker,busy:null};pool.push(p);
      worker.addEventListener('message',({data})=>{
        if(retired||failed)return;
        const job=p.busy;
        if(!job||data.id!==job.id){fallback(new Error('Unexpected terrain worker response'));return;}
        p.busy=null;
        if(job.cancelled){pump();return;}
        if(data.error){fallback(new Error(data.error));return;}
        if(!(data.heights instanceof Float32Array)||!(data.tint instanceof Float32Array)){fallback(new Error('Invalid terrain samples'));return;}
        settle(job,{heights:data.heights,tint:data.tint});pump();
      });
      worker.addEventListener('error',ev=>fallback(new Error(ev.message??'Terrain worker unavailable')));
    }
  }catch(error){fallback(error);}else failed=true;
  return {
    get usingWorker(){return !failed&&!retired&&pool.length>0;},
    get cancelled(){return cancelled;},
    request(tx,tz,signal){
      if(retired)return Promise.reject(new Error('Terrain sampler closed'));
      if(signal?.aborted)return undefined;
      // Preserve the deterministic synchronous mode on unavailable workers.
      if(failed||!pool.length||pending.size>=limit)return sampleTerrainTile(tx,tz);
      return new Promise((resolve,reject)=>{
        const job={id:++serial,tx,tz,resolve,reject,signal,abort:null};
        job.abort=()=>abort(job);
        pending.set(job.id,job);queue.push(job);
        signal?.addEventListener('abort',job.abort);
        if(signal?.aborted)abort(job);else pump();
      });
    },
    dispose(){
      if(retired)return;
      retired=true;
      for(const p of pool)p.worker.terminate();
      pool.length=0;queue.length=0;
      for(const job of pending.values())settle(job,undefined);
    }
  };
}

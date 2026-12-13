// Character bytes can already be cached when Start is tapped. A promise-only
// fan-out then runs several synchronous GLB mesh decodes in one browser task.
// Normally overlap image work. On memory-constrained devices also wait for
// each complete GLB, including its asynchronous image decodes, before the next.
async function browserTurn(){
  if(typeof globalThis.scheduler?.yield==='function'){
    await globalThis.scheduler.yield();
    return;
  }
  await new Promise(resolve=>setTimeout(resolve,0));
}

/** Per-stage FIFO of decode starts; each promise owns its own eventual result. */
export function createFigureDecodeQueue({yieldTask=browserTurn, serial=false}={}){
  const pending=[];
  let draining=false;
  async function drain(){
    draining=true;
    try{
      while(pending.length){
        const item=pending.shift();
        try{
          await yieldTask();
          if(serial)item.resolve(await item.start());
          else Promise.resolve(item.start()).then(item.resolve,item.reject);
        }catch(error){
          item.reject(error);
        }
      }
    }finally{
      draining=false;
    }
  }
  return start=>new Promise((resolve,reject)=>{
    pending.push({start,resolve,reject});
    if(!draining)void drain();
  });
}

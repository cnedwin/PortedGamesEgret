// Character bytes can already be cached when Start is tapped. A promise-only
// fan-out then runs several synchronous GLB mesh decodes in one browser task.
// Yield before each launch, but do not serialize the asynchronous image decode.
async function browserTurn(){
  if(typeof globalThis.scheduler?.yield==='function'){
    await globalThis.scheduler.yield();
    return;
  }
  await new Promise(resolve=>setTimeout(resolve,0));
}

/** Per-stage FIFO of decode starts; each promise owns its own eventual result. */
export function createFigureDecodeQueue({yieldTask=browserTurn}={}){
  const pending=[];
  let draining=false;
  async function drain(){
    draining=true;
    try{
      while(pending.length){
        const item=pending.shift();
        try{
          await yieldTask();
          Promise.resolve(item.start()).then(item.resolve,item.reject);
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

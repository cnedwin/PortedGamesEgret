import {Texture3D,CubeTexture3D} from '@egret/engine/world3d';

// Only the production bundle has a self-contained worker. Source mode, blocked
// workers and failed fetches all fall back to the same generator on this thread.
export function prepareSurfaces(signal){
  if(typeof STATION_WORKER==='undefined'||typeof Worker!=='function'||signal.aborted)return;
  return new Promise(resolve=>{
    let worker,timer;
    const finish=value=>{
      signal.removeEventListener('abort',cancel);
      clearTimeout(timer);
      worker?.terminate();
      resolve(value);
    };
    const cancel=()=>finish();
    try{
      worker=new Worker(new URL(STATION_WORKER,import.meta.url),{type:'module'});
      signal.addEventListener('abort',cancel,{once:true});
      timer=setTimeout(cancel,18000);
      worker.onmessageerror=cancel;
      worker.onerror=e=>{e.preventDefault();cancel();};
      worker.onmessage=({data})=>{
        try{
          const surfaces={};
          const options={wrapS:'repeat',wrapT:'repeat',mipmaps:true,anisotropy:4};
          for(const [name,[color,normal]] of Object.entries(data.surfaces)){
            surfaces[name]={
              map:new Texture3D(color,{...options,colorSpace:'srgb'}),
              normalMap:new Texture3D(normal,{...options,colorSpace:'linear'}),
            };
          }
          finish({sky:new CubeTexture3D(data.faces,{mipmaps:true}),surfaces});
        }catch{cancel();}
      };
    }catch{cancel();}
  });
}

// Do not hold the main thread for an entire station build. Yield after an
// expensive module, not on every tiny decoration. Play keeps presenting its UI.
export async function assemble(steps,advance,onProgress,now=()=>performance.now(),present=()=>new Promise(resolve=>requestAnimationFrame(resolve))){
  let start=now();
  for(;;){
    const result=advance(()=>steps.next());
    if(result.done)return result.value;
    if(now()-start<20)continue;
    onProgress(result.value);
    await present();
    start=now();
  }
}

// A reload can start a second renderer while the old document is still alive.
// Play owns the scene, models and renderer via its scope. A cached document
// keeps that same scope when the user navigates back.
export function bindStationLifetime(target,game,job){
  function leave(event){
    if(event.persisted)return;
    target.removeEventListener('pagehide',leave);
    job.abort();
    void game.dispose().catch(error=>console.warn('Station cleanup failed',error));
  }
  target.addEventListener('pagehide',leave);
}

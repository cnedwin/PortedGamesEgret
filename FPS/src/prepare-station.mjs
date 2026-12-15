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

// Play disposes renderer objects, but the old document can still retain
// CPU-side typed arrays while Safari builds the replacement scene. Snapshot
// only this standalone station's own mesh and pixel buffers, never the cache.
function retiringStation({scene,renderer}){
  const buffers=new Set();
  function collect(array){
    const buffer=array?.buffer;
    if(buffer instanceof ArrayBuffer&&buffer.byteLength>=8192)buffers.add(buffer);
  }
  function materialMaps(material){
    for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap'])
      collect(material?.[key]?.source?.data);
  }
  scene?.traverse(node=>{
    if(!node.geometry?.attributes)return;
    for(const attr of node.geometry.attributes.values())collect(attr.data);
    collect(node.geometry.index?.data);
    if(Array.isArray(node.material))node.material.forEach(materialMaps);
    else materialMaps(node.material);
  });
  return ()=>{
    // Never detach arrays while the renderer could still access them.
    // Older engines and non-transferable storage fall back to normal GC.
    for(const buffer of buffers){
      try{buffer.transfer?.(0);}catch{/* non-transferable backing store */}
    }
    buffers.clear();
    const gl=renderer?.context;
    gl?.getExtension?.('WEBGL_lose_context')?.loseContext();
  };
}

// A reload can start a second renderer while the old document is still alive.
// Play owns the scene, models and renderer via its scope. A cached document
// keeps that same scope when the user navigates back.
export function bindStationLifetime(target,game,job,station={}){
  function leave(event){
    if(event.persisted)return;
    target.removeEventListener('pagehide',leave);
    const release=retiringStation(station);
    job.abort();
    const closing=game.dispose();
    // pagehide is the last synchronous turn in a discarded document.
    const closed=game.scope?.state==='closed';
    if(closed)release();
    void closing.then(()=>{if(!closed)release();}).catch(error=>console.warn('Station cleanup failed',error));
  }
  target.addEventListener('pagehide',leave);
}

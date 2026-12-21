// GLBs in this game are self-contained. Egret owns decoding, ImageBitmap
// lifetime and GPU resource disposal. Only idempotent reads are retried.
async function digest(bytes){
  const result=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(result),v=>v.toString(16).padStart(2,'0')).join('');
}

// A fetch may resolve at the headers and then stall. Bound the body as well,
// even if a storage provider or transport does not honor its abort signal.
async function timedRead(owner,ms,read){
  if(owner.aborted)throw owner.reason;
  const job=new AbortController(),{signal}=job;
  const cancel=()=>job.abort(owner.reason);
  const timeout=()=>job.abort(new DOMException('Art read stalled','TimeoutError'));
  let timer;
  function reset(){
    clearTimeout(timer);
    if(!signal.aborted)timer=setTimeout(timeout,ms);
  }
  const stopped=new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
  owner.addEventListener('abort',cancel,{once:true});
  reset();
  try{return await Promise.race([read(signal,reset),stopped]);}
  finally{clearTimeout(timer);owner.removeEventListener('abort',cancel);}
}

function retryDelay(error){
  if(!error)return null;
  if(!error.response){
    return ['TypeError','NetworkError','TimeoutError'].includes(error.name)?600:null;
  }
  const {status,headers}=error.response;
  if(![408,429,500,502,503,504].includes(status))return null;
  const after=headers?.get('Retry-After');
  if(after==null)return 600;
  // If the server requests a longer wait, leave retry to the player.
  const ms=/^\d+$/.test(after)?Number(after)*1000:
    after.endsWith(' GMT')?Math.max(0,Date.parse(after)-Date.now()):NaN;
  return Number.isFinite(ms)&&ms<=3000?ms:null;
}

function wait(ms,signal){
  return new Promise((resolve,reject)=>{
    if(signal.aborted)return reject(signal.reason);
    const timer=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve();},ms);
    function cancel(){clearTimeout(timer);reject(signal.reason);}
    signal.addEventListener('abort',cancel,{once:true});
  });
}

export async function readArt(url,{signal,request=fetch,idleMs=20000,read,onRetry}){
  const name=url.pathname.split('/').at(-1);
  for(let attempt=0;;attempt++){
    try{
      return await timedRead(signal,idleMs,async(child,reset)=>{
        const init={signal:child};
        if(attempt||name==='index.json')init.cache='reload';
        const response=await request(url,init);
        if(!response.ok||child.aborted){
          void response.body?.cancel().catch(()=>{});
          if(child.aborted)throw child.reason;
          const kind=name==='index.json'?'Visual model index':'GLB';
          throw Object.assign(Error(kind+' HTTP '+response.status),{response});
        }
        reset();
        return read(response,child,reset);
      });
    }catch(error){
      if(signal.aborted)throw signal.reason;
      const delay=retryDelay(error);
      if(attempt||delay===null)throw error;
      onRetry?.();
      globalThis.egretLaunch?.retrying?.(name,attempt+1);
      await wait(delay,signal);
    }
  }
}

async function download(response,size,signal,progress){
  if(!response.body?.getReader){
    const data=new Uint8Array(await response.arrayBuffer());
    if(signal.aborted)throw signal.reason;
    if(data.length!==size)throw Error('Invalid model length');
    progress(size);
    return data;
  }
  // Count decoded bytes against the build manifest, including Pages gzip streams.
  const data=new Uint8Array(size),reader=response.body.getReader();
  const cancel=()=>{void reader.cancel().catch(()=>{});};
  signal.addEventListener('abort',cancel,{once:true});
  let received=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(signal.aborted)throw signal.reason;
      if(done)break;
      if(value.length>size-received){
        cancel();
        throw Error('Invalid model length');
      }
      if(!value.length)continue;
      data.set(value,received);
      received+=value.length;
      progress(received);
    }
  }finally{
    signal.removeEventListener('abort',cancel);
    reader.releaseLock();
  }
  if(received!==size)throw Error('Invalid model length');
  return data;
}

export function createArtTransport({files,decode,cache,progress=()=>{},request=fetch,idleMs,cacheMs=2000}){
  const verify=!!globalThis.crypto?.subtle;
  const storage=Promise.resolve(cache).catch(()=>undefined).then(store=>{
    if(!verify||!store)return;
    void Promise.resolve().then(()=>store.prune(Object.values(files).map(f=>f.sha))).catch(()=>{});
    return store;
  });
  const stats={hits:0,cachedBytes:0,downloads:0,downloadBytes:0,invalid:0,retries:0};
  let useCache=!!(verify&&cache);
  async function load(url,{onActivity,...options}){
    const name=url.pathname.split('/').at(-1),spec=files[name];
    if(!Object.hasOwn(files,name))throw Error('Unknown model '+name);
    const {size,sha}=spec;
    if(size>options.maxBytes)throw Error('Model size over configured limit');
    const {signal}=options;
    if(signal.aborted)throw signal.reason;
    let data,store;
    if(useCache){
      try{
        // A locked cache must not cost another timeout for every queued file.
        const match=await timedRead(signal,cacheMs,async child=>{
          const opened=await storage;
          if(child.aborted)throw child.reason;
          return {opened,bytes:await opened?.match(sha)};
        });
        store=match.opened;
        data=match.bytes;
        if(data&&(data.length!==size||await digest(data)!==sha)){stats.invalid++;data=undefined;}
      }catch{
        if(signal.aborted)throw signal.reason;
        useCache=false;
        data=undefined;
      }
    }
    if(signal.aborted)throw signal.reason;
    if(data){
      stats.hits++;
      stats.cachedBytes+=size;
      progress(name,size);
    }else{
      stats.downloads++;
      let published=0;
      data=await readArt(url,{signal,request,idleMs,onRetry:()=>stats.retries++,
        read:(response,child,reset)=>download(response,size,child,n=>{
          reset();
          if(n<=published)return;
          published=n;
          onActivity?.();
          progress(name,n);
        })});
      if(verify&&await digest(data)!==sha)throw Error('Invalid model digest '+name);
      if(signal.aborted)throw signal.reason;
      stats.downloadBytes+=data.length;
      if(store)void Promise.resolve().then(()=>store.put(sha,data)).catch(()=>{});
    }
    return decode(url.href,{...options,bytes:data});
  }
  load.stats=stats;
  return load;
}

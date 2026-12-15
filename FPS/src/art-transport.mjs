// GLBs in this game are self-contained. Egret still owns model decoding,
// texture colour space, ImageBitmap lifetime and GPU resource disposal.
async function digest(bytes){
  const result=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(result),v=>v.toString(16).padStart(2,'0')).join('');
}

async function download(response,size,progress){
  if(!response.ok)throw Error('GLB HTTP '+response.status);
  if(!response.body?.getReader){
    const data=new Uint8Array(await response.arrayBuffer());
    if(data.length!==size)throw Error('Invalid model length');
    progress(size);
    return data;
  }
  // The Content-Length of an HTTP-compressed GLB is its wire size. Count
  // decoded bytes against the build manifest, even on a chunked response.
  const data=new Uint8Array(size),reader=response.body.getReader();
  let received=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(value.length>size-received){
        await reader.cancel().catch(()=>{});
        throw Error('Invalid model length');
      }
      data.set(value,received);
      received+=value.length;
      progress(received);
    }
  }finally{reader.releaseLock();}
  if(received!==size)throw Error('Invalid model length');
  return data;
}

// A temporary Pages outage should not force another whole-station download.
// Retry a single GET only, within the existing phase deadline.
async function fetchModel(request,url,signal){
  const response=await request(url,{signal});
  if(![502,503,504].includes(response.status))return response;
  const retry=response.headers?.get('Retry-After');
  const ms=retry==null?600:Number(retry)*1000;
  if(!Number.isFinite(ms)||ms<0||ms>3000)return response;
  await response.body?.cancel().catch(()=>{});
  if(signal.aborted)throw signal.reason;
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve();},ms);
    function cancel(){clearTimeout(timer);reject(signal.reason);}
    signal.addEventListener('abort',cancel,{once:true});
  });
  return request(url,{signal});
}

export function createArtTransport({files,decode,cache,progress=()=>{},request=fetch}){
  // Insecure LAN previews lack SubtleCrypto. Never reuse persistent bytes
  // there. Storage refusal or a full cache must also leave the game playable.
  const verify=!!globalThis.crypto?.subtle;
  const storage=Promise.resolve(cache).catch(()=>undefined).then(store=>{
    if(!verify||!store)return;
    void store.prune(Object.values(files).map(f=>f.sha)).catch(()=>{});
    return store;
  });
  const stats={hits:0,cachedBytes:0,downloads:0,downloadBytes:0,invalid:0};
  async function load(url,options){
    const name=url.pathname.split('/').at(-1),spec=files[name];
    if(!Object.hasOwn(files,name))throw Error('Unknown model '+name);
    const {size,sha}=spec;
    if(size>options.maxBytes)throw Error('Model size over configured limit');
    const {signal}=options;
    if(signal.aborted)throw signal.reason;
    const store=await storage;
    let data=await store?.match(sha).catch(()=>undefined);
    if(data&&(data.length!==size||await digest(data)!==sha)){stats.invalid++;data=undefined;}
    if(signal.aborted)throw signal.reason;
    if(data){
      stats.hits++;
      stats.cachedBytes+=size;
      progress(name,size);
    }else{
      stats.downloads++;
      const response=await fetchModel(request,url,signal);
      data=await download(response,size,n=>progress(name,n));
      if(verify&&await digest(data)!==sha)throw Error('Invalid model digest '+name);
      if(signal.aborted)throw signal.reason;
      stats.downloadBytes+=data.length;
      if(store)void store.put(sha,data).catch(()=>{});
    }
    const blob=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));
    try{return await decode(blob,options);}
    finally{URL.revokeObjectURL(blob);}
  }
  load.stats=stats;
  return load;
}

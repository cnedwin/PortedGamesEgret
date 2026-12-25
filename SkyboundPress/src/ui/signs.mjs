import {box,lozenge,cinnabar,paper} from './woodcut.mjs';

// Both signs are smaller than 256 KiB. Bound the transfer even without a
// Content-Length. The engine still validates and decodes the original bytes.
const limit=1024*1024;
async function readSign(response) {
  if(!response.ok||!response.body)throw new Error('HTTP '+response.status);
  const reader=response.body.getReader(),chunks=[];
  let size=0;
  try {
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>limit)throw new Error('Press sign too large');
      chunks.push(value);
    }
    return new Blob(chunks,{type:'image/png'});
  } finally {
    reader.releaseLock();
  }
}

// loadTexture accepts only a URL, so keep the network request cancellable
// and pass a short-lived local URL to the same decoder. A late decode owns
// no place on the page and must give its lease back to the overlay.
async function attempt(game,url,request,cache,timeout) {
  const owner=game.scope.signal;
  const stop=new AbortController(),signal=stop.signal;
  const cancel=()=>stop.abort();
  const interrupted=new Promise((_,reject)=>{
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  });
  owner.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(cancel,timeout);
  let local;
  async function load(){
    const image=await readSign(await request(url,{signal,cache}));
    if(signal.aborted)throw signal.reason;
    local=URL.createObjectURL(image);
    const texture=await game.loadTexture(local);
    if(signal.aborted){
      texture.release();
      throw signal.reason;
    }
    return texture;
  }
  try {
    return await Promise.race([load(),interrupted]);
  } finally {
    clearTimeout(timer);
    owner.removeEventListener('abort',cancel);
    stop.abort();
    if(local)URL.revokeObjectURL(local);
  }
}

export async function loadSign(game,file,{
  base=document.baseURI,request=fetch,timeout=5000,
  retrying=globalThis.egretLaunch?.retrying,warn=()=>{},
}={}) {
  const url=new URL('./assets/press/'+file,base);
  const owner=game.scope.signal;
  for(let retry=0;retry<=1;retry++){
    if(owner.aborted)throw owner.reason;
    if(retry){
      retrying?.(file,retry);
      url.searchParams.set('retry',String(retry));
    }
    try {
      return await attempt(game,url.href,request,retry?'reload':'default',timeout);
    } catch(error) {
      if(owner.aborted)throw owner.reason;
      if(retry)warn(file+' fallback: '+(error?.code||error?.message||error));
    }
  }
  return null;
}

// Upload only decoded signs. A full cache falls back to normal bitmap
// submission, while a missing sign keeps its vector replacement.
export async function prepareSigns(game,title,seal) {
  const leases=[title,seal].filter(Boolean);
  if(leases.length)await game.prepareTextures(leases);
}

export function drawSign(stage,parent,image,x,y,w) {
  if(image==='title'){
    return stage.label(parent,stage.t('title'),x+w/2,y+w/9,w*.155,undefined,w,'center',true).slot;
  }
  const seal=stage.group(parent,x,y);
  box(seal.graphics,0,0,w,w,cinnabar);
  lozenge(seal.graphics,w/2,w/2,w*.39,paper);
  lozenge(seal.graphics,w/2,w/2,w*.25,cinnabar);
  return seal;
}

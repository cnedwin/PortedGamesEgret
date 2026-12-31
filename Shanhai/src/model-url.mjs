// Browser builds stream GLBs from their regular paths. In the self-contained
// edition each model has a single inert base64 payload, never a multi-MB URL
// in the source code. Keep the Egret GLB loader in charge of all decoding.
// Chromium can report ERR_ABORTED after a stream reader consumed all GLB
// bytes. Let the browser finish the response, then pass the checked bytes
// to Egret. Keep fetch so the published build still verifies packed assets.
export async function creatureBytes(url,{signal,maxBytes}){
  signal.throwIfAborted();
  const response=await fetch(url,{signal});
  if(!response.ok||Number(response.headers.get('content-length'))>maxBytes){
    void response.body?.cancel().catch(()=>{});
    throw Error(response.ok?'Creature exceeds size limit':'Creature HTTP '+response.status);
  }
  const blob=await response.blob();
  signal.throwIfAborted();
  if(!blob.size||blob.size>maxBytes)throw Error('Invalid creature size');
  const bytes=new Uint8Array(await blob.arrayBuffer());
  signal.throwIfAborted();
  return bytes;
}

export async function withModelURL(file,load,signal){
  if(typeof INLINE_MODELS==='undefined'||!INLINE_MODELS){
    return load(new URL('./'+file,document.baseURI).href);
  }
  signal?.throwIfAborted();
  const source=document.getElementById('model-'+file)?.textContent;
  if(!source)throw Error('Missing model '+file);
  let bytes;
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(source);
  else{
    const text=atob(source);
    bytes=new Uint8Array(text.length);
    for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i);
  }
  const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
  try{return await load(url)}
  finally{URL.revokeObjectURL(url)}
}

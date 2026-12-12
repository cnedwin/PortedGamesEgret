// Browser builds stream GLBs from their regular paths. In the self-contained
// edition each model has a single inert base64 payload, never a multi-MB URL
// in the source code. Keep the Egret GLB loader in charge of all decoding.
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

// Play attaches the resulting bitmap to its native image node asynchronously.
// On-demand views can sleep between the first paint and that attachment, even
// when the texture was already cached. Observe the node, without acquiring the
// texture a second time or keeping the renderer awake while a download waits.
export function createImagePresentation({invalidate,schedule=setTimeout,cancel=clearTimeout}){
  let timer;
  const images=new Map();
  function stop(){
    if(timer!==undefined)cancel(timer);
    timer=undefined;
  }
  function check(){
    timer=undefined;
    let pending=false,changed=false;
    for(const item of images.values()){
      if(item.ready||item.node.isDisposed)continue;
      const child=item.node.numChildren?item.node.getChildAt(0):null;
      if(child&&child!==item.previous){
        item.ready=true;
        item.previous=child;
        changed=true;
      }else if(item.attempts++<40)pending=true;
    }
    if(changed)invalidate();
    if(pending)timer=schedule(check,100);
  }
  function sync(view,records){
    const keep=new Set();
    for(const [name,{src}] of Object.entries(records)){
      if(!src)continue;
      keep.add(name);
      const node=view.get(name),old=images.get(name);
      if(old?.node===node&&old.src===src)continue;
      const previous=old?.node===node?old.previous:null;
      images.set(name,{src,node,previous,attempts:0});
    }
    for(const name of images.keys())if(!keep.has(name))images.delete(name);
    if(timer===undefined&&[...images.values()].some(item=>!item.ready&&item.attempts<=40))
      timer=schedule(check,50);
  }
  return {sync,dispose(){stop();images.clear();}};
}

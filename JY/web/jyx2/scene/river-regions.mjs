import { chunkSize as size } from './world-terrain-stream.mjs';

// Reject a whole region only when all its corners are outside one side
// of the camera. A footprint and its projected shadow can extend past the
// anchor cell. Keep those margins separate from the ground used by picking.
export function regionInView(view, left, top, padding = 0) {
  const radius = size*.5+padding;
  const x = left+size*.5, z = top+size*.5;
  const h = padding ? 4 : 1, vertical = padding ? 6 : 1.5;
  for (let axis=0; axis<2; axis++) for (let sign=-1; sign<=1; sign+=2) {
    const a = view[3]+sign*view[axis], b = view[7]+sign*view[axis+4];
    const c = view[11]+sign*view[axis+8], d = view[15]+sign*view[axis+12];
    const outside = a*x+b*h+c*z+d + radius*(Math.abs(a)+Math.abs(c)) + vertical*Math.abs(b);
    if (outside < -.001) return false;
  }
  return true;
}

const yieldTask = () => globalThis.scheduler?.yield?.() ?? new Promise(resolve=>setTimeout(resolve,0));

export function createRiverRegions(scene,terrain,scenery) {
  const chunks = new Map(), staged = new Map();
  const levels = [0,0,0];
  const variants = [...scenery.templates.keys()];
  let column,row,closed=false,periods=0,drawn=0,prepared=0;
  function targets(x,y) {
    const list=[];
    const a=Math.floor(x/size), b=Math.floor(y/size);
    for(let j=b-2;j<=b+1;j++) for(let i=a-2;i<=a+1;i++){
      const id=i+','+j;
      if(chunks.has(id)) continue;
      const distance=((i+.5)*size-x)**2+((j+.5)*size-y)**2;
      list.push({id,i,j,distance});
    }
    return list.sort((u,v)=>u.distance-v.distance);
  }
  const propsAt=(x,z)=>scenery.chunk(x,z,x+size,z+size);
  function mount({id,i,j}) {
    if(closed||chunks.has(id)) return;
    const left=i*size, top=j*size;
    const land=terrain.chunk(left,top);
    let props;
    try {
      props=staged.get(id)??propsAt(left,top);
      staged.delete(id);
      scene.addChild(land.mesh);
      scene.addChild(props.root);
      chunks.set(id,{land,props,i,j});
    } catch (error) {
      for (const undo of [()=>land.mesh.removeFromParent(),()=>props?.dispose(),()=>land.dispose()]) {
        try { undo(); } catch (secondary) { console.warn('Region rollback failed',secondary); }
      }
      throw error;
    }
  }
  function remove({land,props}) {
    try { land.mesh.removeFromParent(); } finally {
      try { props.dispose(); } finally { land.dispose(); }
    }
  }
  // Enter the map with a complete, pickable ground. Yield to the loading
  // screen between small batches, including when the page is backgrounded.
  async function prepare({x,y},pause=yieldTask) {
    const queue = targets(x,y);
    while(!closed && (queue.length || variants.length)) {
      ++periods;
      const start=performance.now();
      for(let i=0;i<3 && variants.length;i++) scenery.prepare(variants.shift());
      for(let i=0;i<2 && queue.length;i++) {
        mount(queue.shift());
        if(performance.now()-start>4) break;
      }
      if(queue.length || variants.length) await pause();
    }
  }
  function track(x,z) {
    const a=Math.floor(x/size), b=Math.floor(z/size);
    if(closed || (column===a && row===b)) return false;
    const additions=targets(x,z);
    try { for(const next of additions) mount(next); }
    catch(error) {
      for(const {id} of additions) {
        const entry=chunks.get(id);
        if(!entry)continue;
        chunks.delete(id);
        try { remove(entry); } catch(secondary) { console.warn('Region rollback failed',secondary); }
      }
      throw error;
    }
    for(const [key,entry] of chunks) {
      if(entry.i>=a-2 && entry.i<=a+1 && entry.j>=b-2 && entry.j<=b+1) continue;
      chunks.delete(key);
      // The new window is complete. One failed release must not strand the rest of the outgoing strip.
      try { remove(entry); } catch(error) { console.warn('Region eviction failed',key,error); }
    }
    column=a;row=b;
    return true;
  }
  // The terrain streamer owns the look-ahead direction. Stage one block
  // of CPU placements per frame. No invisible instances reach the GPU.
  function stage(incoming) {
    if(closed || !incoming) return;
    for(const [key,props] of staged) if(!incoming.some(cell=>cell.id===key)) {
      staged.delete(key);
      props.dispose();
    }
    const next=incoming.find(cell=>!staged.has(cell.id) && !chunks.has(cell.id));
    if(next) {
      const {i,j,id}=next;
      staged.set(id,propsAt(i*size,j*size));
      prepared++;
    }
  }
  function reveal(camera) {
    const matrix=camera.viewProjectionMatrix;
    levels.fill(0);drawn=0;
    for(const {i,j,land,props} of chunks.values()) {
      const left=i*size, top=j*size;
      land.mesh.visible = regionInView(matrix,left,top);
      props.root.visible = regionInView(matrix,left,top,9);
      if(!props.root.visible) continue;
      props.update(camera);
      for(let k=0;k<3;k++) levels[k]+=props.levels[k];
      ++drawn;
    }
  }
  function dispose() {
    if(closed)return;
    closed=true;
    const errors=[];
    for(const props of staged.values()) {
      try { props.dispose(); } catch(error) { errors.push(error); }
    }
    for(const entry of chunks.values()) {
      try { remove(entry); } catch(error) { errors.push(error); }
    }
    staged.clear();
    chunks.clear();
    if(errors.length) throw new AggregateError(errors,'Failed to release world regions');
  }
  return {chunks,levels,prepare,track,stage,reveal,dispose,
    get periods(){return periods;},get drawn(){return drawn;},
    get staged(){return staged.size;},get prepared(){return prepared;}};
}

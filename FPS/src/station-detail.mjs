import {Geometry3D, decodeMeshopt3D, mat4Multiply} from '@egret/engine/world3d';
import {splitStationInstances, stationColourBatch} from './static-batches.mjs';
import {isStationColourMesh} from './station-objects.mjs';
import {stationLayoutHash} from './asset-models.mjs?v=20261128-tripo-scene';

// The original meshes always stay usable, including during a failed or slow fetch.
// A layout id covers the assembled geometry (after wall and panel cuts).
export function readIndexPack(bytes) {
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(bytes.length<8||view.getUint32(0)!==0x434c4431)throw Error('Unexpected station detail header');
  const base=8+view.getUint32(4,true);
  if(base>bytes.length||base>65536)throw Error('Invalid station detail table');
  const rows=JSON.parse(new TextDecoder().decode(bytes.subarray(8,base)));
  return rows.map(row=>{
    const {offset,length,count,stride,original,vertices,error,names}=row;
    if(![offset,length,count,original,vertices].every(Number.isSafeInteger)||offset<0||length<=0||
        base+offset+length>bytes.length||count<3||count%3||count>=original||count>2000000||
        ![2,4].includes(stride)||!(error>0&&error<1)||!Array.isArray(names))throw Error('Invalid station detail range');
    const stream=bytes.subarray(base+offset,base+offset+length);
    return {...row,decode(){
      const output=decodeMeshopt3D(stream,count,stride,'TRIANGLES');
      const Type=stride===2?Uint16Array:Uint32Array;
      return new Type(output.buffer,output.byteOffset,count);
    }};
  });
}

// Authored station instances are rigid transforms with orthogonal scale axes.
// Compare the nearest edge of every remaining sphere with the projected error
// distance. The default range checks a complete unpartitioned batch.
export function farEnough(matrices,count,sphere,view,distance,first=0) {
  const [x,y,z,r]=sphere;
  for(let i=first*16;i<(first+count)*16;i+=16){
    const m=matrices;
    const cx=m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12];
    const cy=m[i+1]*x+m[i+5]*y+m[i+9]*z+m[i+13];
    const cz=m[i+2]*x+m[i+6]*y+m[i+10]*z+m[i+14];
    const depth=-(view[2]*cx+view[6]*cy+view[10]*cz+view[14]);
    const scale=Math.sqrt(Math.max(m[i]**2+m[i+1]**2+m[i+2]**2,
      m[i+4]**2+m[i+5]**2+m[i+6]**2,m[i+8]**2+m[i+9]**2+m[i+10]**2));
    if(!(depth>(distance+r)*scale))return false;
  }
  return count>0;
}

export function installStationDetail(batches,rows,canvas,objects){
  const cache=new Map(),restore=[],props=[],modelView=new Float32Array(16);
  function dispose(){
    if(objects?.refresh===refresh)delete objects.refresh;
    for(const reset of props)reset();
    for(const reset of restore)reset();
    for(const item of cache.values())item?.far.dispose();
    props.length=restore.length=0;cache.clear();
  }
  function install(mesh,name,resets){
    const full=mesh.geometry;
    if(!full.index||full.groups.length||full.morphTargets.length)return;
    if(!cache.has(full)){
      const candidates=rows.filter(r=>r.names.includes(name)&&r.vertices===full.vertexCount&&r.original===full.drawCount);
      const hash=candidates.length?stationLayoutHash(full):null;
      const row=candidates.find(r=>r.hash===hash);
      if(!row){cache.set(full,null);return;}
      const far=new Geometry3D();
      // Attribute3D objects, their typed arrays and the original materials stay shared.
      for(const [key,value] of full.attributes)far.setAttribute(key,value);
      far.setIndex(row.decode());
      cache.set(full,{far,error:row.error});
    }
    const pair=cache.get(full);
    if(!pair)return;
    const {far,error}=pair,previous=mesh.beforeRender,states=new WeakMap();
    const sphere=full.boundingSphere;
    let state,distance;
    function prepare(camera){
      state=states.get(camera);
      if(!state)states.set(camera,state=new Uint8Array(mesh.capacity??1));
      if(mesh.isInstanced)mat4Multiply(modelView,camera.viewMatrix,mesh.matrixWorld);
      // The rough wet-ground reflection samples a separate 432px oblique view.
      // Each camera and original placement gets its own switching hysteresis.
      const height=camera.customProjection ? 432*.65 : canvas.height;
      const focal=height*Math.abs(camera.projectionMatrix[5])/2;
      distance=camera.projectionKind==='perspective'?error*focal:0;
    }
    function isFar(matrices,index,count=1){
      const limit=state[index] ? .95 : .75;
      const useFar=distance>0&&farEnough(matrices,count,sphere,modelView,distance/limit,index);
      state[index]=useFar;
      return useFar;
    }
    const detach=splitStationInstances(mesh,far,prepare,isFar);
    if(detach){resets.push(detach);return;}
    mesh.beforeRender=camera=>{
      previous?.call(mesh,camera);
      prepare(camera);
      const limit=state[0] ? .95 : .75;
      const useFar=distance>0&&(mesh.isInstanced
        ? farEnough(mesh.instanceMatrices,mesh.count,sphere,modelView,distance/limit)
        : farEnough(mesh.matrixWorld,1,sphere,camera.viewMatrix,Math.max(4,distance/limit)));
      state[0]=useFar;
      mesh.geometry=useFar?far:full;
    };
    resets.push(()=>{mesh.beforeRender=previous;mesh.geometry=full;});
  }
  // Auto-instancing is left to Egret. Attach only to opaque colour meshes.
  // On restart, release the removed crate nodes but keep shared indices.
  function refresh(){
    for(const reset of props)reset();
    props.length=0;
    function visit(roots,name){
      for(const root of roots)root.traverse(mesh=>{
        if(mesh.kind==='mesh'&&!mesh.castShadow&&isStationColourMesh(mesh)&&!mesh.isInstanced&&!mesh.material.isTransparent)
          install(mesh,name,props);
      });
    }
    visit(objects.terminals,'terminal');
    visit(objects.crates,'supply-crate');
  }
  try{
    // Report source cells covered, even when many share two colour streams.
    const targets=new Map();
    for(const mesh of batches){
      const colour=stationColourBatch(mesh);
      targets.set(colour,(targets.get(colour)??0)+1);
    }
    let matched=0;
    for(const [mesh,count] of targets){
      const previous=restore.length;
      install(mesh,mesh.name,restore);
      if(restore.length!==previous)matched+=count;
    }
    if(objects){objects.refresh=refresh;refresh();}
    return {matched,get objectCount(){return props.length;},dispose};
  }catch(error){dispose();throw error;}
}

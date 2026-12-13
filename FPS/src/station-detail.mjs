import {Geometry3D, decodeMeshopt3D, mat4Multiply} from '@egret/engine/world3d';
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
// distance. A single near instance keeps its complete batch at full detail.
export function farEnough(matrices,count,sphere,view,distance) {
  const [x,y,z,r]=sphere;
  for(let i=0;i<count*16;i+=16){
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

export function installStationDetail(batches,rows,canvas){
  const cache=new Map(),restore=[],modelView=new Float32Array(16);
  function dispose(){
    for(const reset of restore)reset();
    for(const item of cache.values())item?.far.dispose();
    restore.length=0;cache.clear();
  }
  try{
    for(const mesh of batches){
      const full=mesh.geometry;
      if(!full.index||full.groups.length||full.morphTargets.length)continue;
      if(!cache.has(full)){
        const candidates=rows.filter(r=>r.names.includes(mesh.name)&&r.vertices===full.vertexCount&&r.original===full.drawCount);
        const hash=candidates.length?stationLayoutHash(full):null;
        const row=candidates.find(r=>r.hash===hash);
        if(!row){cache.set(full,null);continue;}
        const far=new Geometry3D();
        // Attribute3D objects, their typed arrays and the original materials stay shared.
        for(const [name,value] of full.attributes)far.setAttribute(name,value);
        far.setIndex(row.decode());
        cache.set(full,{far,error:row.error});
      }
      const pair=cache.get(full);
      if(!pair)continue;
      const {far,error}=pair,previous=mesh.beforeRender,states=new WeakMap();
      const sphere=full.boundingSphere;
      mesh.beforeRender=camera=>{
        previous?.call(mesh,camera);
        // Mirrors render through a separate camera. Hysteresis is per camera so
        // that the reflection never switches the main view across the threshold.
        const limit=states.get(camera) ? .95 : .75;
        const distance=error*canvas.height*Math.abs(camera.projectionMatrix[5])/(2*limit);
        const useFar=camera.projectionKind==='perspective'&&distance>0&&
          farEnough(mesh.instanceMatrices,mesh.count,sphere,mat4Multiply(modelView,camera.viewMatrix,mesh.matrixWorld),distance);
        states.set(camera,useFar);
        mesh.geometry=useFar?far:full;
      };
      restore.push(()=>{mesh.beforeRender=previous;mesh.geometry=full;});
    }
    return {matched:restore.length,dispose};
  }catch(error){dispose();throw error;}
}

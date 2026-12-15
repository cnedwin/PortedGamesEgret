import {Attribute3D,Geometry3D} from '@egret/engine/world3d';

/**
 * Spatially batch an existing, static, indexed triangle surface. Retain every
 * triangle's complete vertex attributes, winding and interpolation endpoints;
 * do not resample, simplify, clip or recalculate normals at cell boundaries.
 * The caller assigns the original material and render state to each returned
 * mesh, allowing the renderer's ordinary frustum culling to reject far batches.
 * Non-static/grouped/morph geometry is deliberately left alone.
 */
export function partitionStaticTriangles(geometry,{cellSize=128}={}){
  if(!Number.isFinite(cellSize)||cellSize<=0)throw new RangeError('Invalid spatial geometry cell size');
  const position=geometry.getAttribute('position'),sourceIndex=geometry.index?.data;
  const attrs=[...geometry.attributes];
  if(geometry.topology!=='triangles'||!sourceIndex||sourceIndex.length===0||sourceIndex.length%3||
    !position||position.itemSize!==3||position.normalized||geometry.groups.length||geometry.morphTargets.length||
    attrs.some(([,a])=>a.dynamic||a.count!==geometry.vertexCount))return [geometry];
  const xyz=position.data;
  const cells=new Map();
  function local(cell,index){
    const found=cell.remap.get(index);
    if(found!==undefined)return found;
    const next=cell.source.length;
    cell.remap.set(index,next);cell.source.push(index);
    return next;
  }
  for(let i=0;i<sourceIndex.length;i+=3){
    const a=sourceIndex[i],b=sourceIndex[i+1],c=sourceIndex[i+2];
    const x=Math.floor((xyz[3*a]+xyz[3*b]+xyz[3*c])/(3*cellSize)),
      z=Math.floor((xyz[3*a+2]+xyz[3*b+2]+xyz[3*c+2])/(3*cellSize)),key=x+','+z;
    let cell=cells.get(key);
    if(!cell){cell={remap:new Map(),source:[],indices:[]};cells.set(key,cell);}
    cell.indices.push(local(cell,a),local(cell,b),local(cell,c));
  }
  if(cells.size<=1)return [geometry];
  const parts=[];
  try{
    for(const cell of cells.values()){
      const g=new Geometry3D();
      parts.push(g);
      for(const [name,attribute] of attrs){
        const source=attribute.data,size=attribute.itemSize,copy=new source.constructor(cell.source.length*size);
        // Preserve even floating-point bit patterns without allocating a
        // short-lived subarray for each vertex.
        const input=source instanceof Float32Array?new Uint32Array(source.buffer,source.byteOffset,source.length):source,
          output=copy instanceof Float32Array?new Uint32Array(copy.buffer,copy.byteOffset,copy.length):copy;
        let at=0;
        for(const ix of cell.source)for(let k=0;k<size;k++)output[at++]=input[ix*size+k];
        g.setAttribute(name,new Attribute3D(copy,size,attribute.normalized));
      }
      g.setIndex(cell.source.length>65535?new Uint32Array(cell.indices):new Uint16Array(cell.indices));
    }
  }catch(error){for(const part of parts)part.dispose();throw error;}
  return parts;
}

/** This source geometry is owned by the caller, not an asset shared elsewhere. */
export function spatialGeometryBatches(geometry,enabled,cellSize){
  if(!geometry)return [];
  if(!enabled)return [geometry];
  const parts=partitionStaticTriangles(geometry,{cellSize});
  if(parts.length>1)geometry.dispose();
  return parts;
}

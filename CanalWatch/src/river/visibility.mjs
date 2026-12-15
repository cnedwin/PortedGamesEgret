// A street stays one draw, even when the player zooms all the way in.
// Only the index stream changes. Egret shares the immutable vertex attributes
// between the color view, the reflection and the shadow caster.
import { Geometry3D, InstancedMesh3D, frustumIntersectsBox, frustumIntersectsSphere } from '@egret/engine/world3d';
import { put } from './workshop.mjs';

function shadowGeometry(source) {
  // The depth hook reads positions and wind coordinates, never the split
  // normals or colors. Weld only exact matches. A hash collision simply
  // misses a possible weld and cannot change the rendered triangle.
  const geometry=new Geometry3D();
  const position=source.getAttribute('position'), uv=source.getAttribute('uv');
  geometry.setAttribute('position',position);
  geometry.setAttribute('uv',uv);
  const p=position.data, u=uv.data, index=source.index.data.slice();
  const table=new Int32Array(4096).fill(-1);
  for(let i=0;i<index.length;i++) {
    const a=index[i], x=p[a*3], y=p[a*3+1], z=p[a*3+2];
    const key=(x*571+y*107+z*31)&4095, b=table[key];
    if(b>=0 && p[b*3]===x && p[b*3+1]===y && p[b*3+2]===z &&
       u[b*2]===u[a*2] && u[b*2+1]===u[a*2+1]) index[i]=b;
    else table[key]=a;
  }
  return geometry.setIndex(index);
}

// Both camera and sun still see double-sided surfaces. Even nominally
// hidden box faces can contribute individual MSAA samples at shared edges.
function cameraStream(geometry,reflected=false) {
  const index=geometry.index, full=index.data, active=full.slice();
  const p=geometry.getAttribute('position').data, blocks=[];
  for(let start=0;start<full.length;start+=96) {
    const stop=Math.min(start+96,full.length);
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    for(let i=start;i<stop;i++){
      const j=full[i]*3;
      x0=Math.min(x0,p[j]); y0=Math.min(y0,p[j+1]); z0=Math.min(z0,p[j+2]);
      x1=Math.max(x1,p[j]); y1=Math.max(y1,p[j+1]); z1=Math.max(z1,p[j+2]);
    }
    // Tide height stays between -8 and 0. The reflection displaces x/z
    // by under one unit. The strongest gust displaces silk by under eight.
    const bounds=reflected ? [x0-2,-17-y1,z0-2,x1+2,1-y0,z1+2] :
      [x0-10,y0-1,z0-10,x1+10,y1+1,z1+10];
    blocks.push({start,stop,bounds,visible:true});
  }
  return function update(frustum) {
    let changed=false;
    for(const block of blocks) {
      const visible=frustumIntersectsBox(frustum,block.bounds);
      if(visible!==block.visible)changed=true;
      block.visible=visible;
    }
    if(!changed)return;
    let count=0;
    for(const block of blocks) {
      if(!block.visible)continue;
      for(let i=block.start;i<block.stop;i++)active[count++]=full[i];
    }
    index.data=active.subarray(0,count);
    index.touch();
  };
}

// Preserve the complete grove for the moving sun. Only compact the camera
// stream, retaining original instance order and the extreme wind/tide range.
function groveStream(scene,mesh,items,reflected) {
  const g=mesh.geometry, source=mesh.instanceMatrices.slice();
  if(mesh.castShadow) {
    const shade=new InstancedMesh3D(g,mesh.material,items.length);
    shade.instanceMatrices=source;
    shade.layers=0;
    shade.name=mesh.name+' shadow';
    scene.addChild(shade);
    mesh.castShadow=false;
  }
  const s=g.boundingSphere, radius=Math.hypot(s[0],s[1],s[2])+s[3];
  const bounds=items.map(({x,z,size})=>[x,reflected?-8:0,z,size*radius+11]);
  const included=new Uint8Array(items.length).fill(1);
  mesh.frustumCulled=false;
  return function update(frustum) {
    let changed=false,count=0;
    for(let i=0;i<items.length;i++) {
      const visible=frustumIntersectsSphere(frustum,bounds[i])?1:0;
      if(visible!==included[i])changed=true;
      included[i]=visible;
      if(!visible)continue;
      if(changed)for(let k=0;k<16;k++)mesh.instanceMatrices[count*16+k]=source[i*16+k];
      count++;
    }
    if(!changed)return;
    mesh.visible=count>0;
    mesh.count=count;
    mesh.instanceVersion++;
  };
}

export function streetViews(scene,lighting) {
  const streams=[];
  let version=-1;
  function add(m,name,cast=true,reflection) {
    const geometry=m.geometry();
    put(scene,geometry,lighting.solid,name,false);
    if(cast) {
      // RenderList3D gathers casters before applying the camera layer mask.
      // Full geometry stays visible to the sun, including off-screen houses.
      put(scene,shadowGeometry(geometry),lighting.solid,name+' shadow').layers=0;
    }
    if(reflection) {
      const under=new Geometry3D();
      for(const [key,attr] of geometry.attributes)under.setAttribute(key,attr);
      under.setIndex(geometry.index.data);
      put(scene,under,lighting.mirror,reflection,false);
      streams.push(cameraStream(under,true));
    }
    streams.push(cameraStream(geometry));
  }
  function grove(mesh,items,reflected) {
    streams.push(groveStream(scene,mesh,items,reflected));
  }
  function update(camera,lens) {
    if(version===lens.version)return;
    for(const refresh of streams)refresh(camera.frustum);
    version=lens.version;
  }
  return {add,grove,update};
}

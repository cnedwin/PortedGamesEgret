import { createGeometry3D, createUnlitMaterial3D, Mesh3D } from '@egret/engine/world3d';
import { rgb } from './shapes.mjs';
import { findApexes } from './sim-apex.mjs';

// Two thin jade inlays converge on the brass keystone. They follow the
// measured width, slope and radius rather than floating above a bend.
export function markApexes(scene,track) {
  const positions=[],colors=[],indices=[];
  for(const {s,direction} of findApexes(track)){
    const half=track.halfWidth[Math.round(s/track.step)%track.count];
    const tile=(distance,x,length,width,color)=>{
      const base=positions.length/3;
      for(const [ds,dx] of [[-length,0],[0,width],[length,0],[0,-width]]){
        const at=track.sample(s+distance+ds,(x+dx)*direction,{});
        positions.push(at.x,at.y+.053,at.z);
        colors.push(...color);
      }
      indices.push(base,base+1,base+2,base,base+2,base+3);
    };
    for (const d of [-10,-6.8,-3.6,3.6,6.8,10]){
      tile(d,half-1.16-Math.abs(d)*.14,1.49,.28,rgb(0x48d3c9));
      tile(d,half-.42,1.49,.13,rgb(0xffdf9a));
    }
    // Broken wet rim, in the same unlit geometry even on low quality.
    if(track.id!=='longjing')for(const d of [-30,-24,-18,-13,13,18,24,30]){
      const edge=track.halfWidth[track.sample(s+d,0,{}).index];
      tile(d,edge-.65,2.15,.34,rgb(0xbee3ed));
      tile(d-.4,edge-1.19,1.3,.10,rgb(0x74aeba));
    }
    tile(0,half*.64,1.95,1.33,rgb(0xf5bc54));
    tile(0,half*.64,1,.68,rgb(0x2f7474));
  }
  if(!positions.length)return;
  const mesh=new Mesh3D(createGeometry3D({positions,colors,indices}),
    createUnlitMaterial3D({color:0xffffff,vertexColors:true,side:'double',alphaMode:'blend',opacity:.9,depthWrite:false}));
  mesh.name='Bend inlays';
  mesh.castShadow=mesh.receiveShadow=false;
  mesh.renderOrder=2;
  scene.addChild(mesh);
}

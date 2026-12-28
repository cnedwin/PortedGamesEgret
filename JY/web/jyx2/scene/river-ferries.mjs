import { InstancedMesh3D } from '@egret/engine/world3d';
import { createDetailBatch } from './dream-craft.mjs';

// One junk hull with two stitched sails. Distant enough that the dark
// gunwale, bright cloth, two masts and waterline carry the silhouette.
function ferry() {
  const b=createDetailBatch();
  for (const s of [-1,1]) {
    const edge=(x,y,z)=>[x,y,z*s];
    b.face(0x2a3938,edge(-1.06,.0,.17),edge(1.17,.0,.13),edge(1.53,.39,.02),edge(-1.36,.28,.12),0x802e19);
    b.face(0x52241b,edge(-1.36,.28,.12),edge(1.53,.39,.02),edge(1.52,.45,.02),edge(-1.35,.34,.12),0xffcb73);
  }
  b.board(-.52,.27,0,.95,.33,.44,0x4a3c2f);
  b.board(-.52,.60,0,1.08,.064,.51,0x153837);
  for(const [x,y,h,w,tone] of [[.098,.52,2.44,1.13,0xffe1a0],[-.97,.69,1.32,.67,0xebae72]]) {
    b.board(x,.304,0,.044,h+y-.22,.047,0x37251e);
    for(let i=0;i<5;i++) {
      const panel=(v,side)=>[x+w*((side ? .75 : -.25)*(1-.36*v*v)), y+h*v, .031];
      const lo=i/5,hi=(i+.91)/5;
      b.face(0xcc8959,panel(lo,0),panel(lo,1),panel(hi,1),panel(hi,0),tone);
    }
    b.triangle(0x8a341b,[x,h+y,0],[x,h+y+.18,0],[x-.417,h+y+.09,0],0xd07832);
  }
  return b.finish('Fishing junks');
}

// The 5x5 clearance includes the full swing of the mooring line. No
// anchorage can land on an island tip or a bridge in a narrow channel.
export function openWater(data, world, x, z) {
  if (x<2 || z<2 || x>=data.width-2 || z>=data.height-2) return false;
  for(let y=z-2;y<=z+2;y++) for(let a=x-2;a<=x+2;a++) {
    const i = y*data.width+a;
    if (data.biomes[4*i]!==255 || world.layers.surface[i]>0 || world.layers.building[i]>0) return false;
  }
  return true;
}

const smooth = x => {
  const f=Math.min(1,Math.max(x,0));
  return f*f*(3-2*f);
};
export function createFishingFleet(scene,data,world) {
  // A fixed chart prevents boats jumping sideways when the playing window
  // recycles a chunk. Each lattice cell gets its own offset and bearing.
  const chart=[];
  let seed=702;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let z=6;z<data.height;z+=18) for(let x=7;x<data.width;x+=19) {
    const a=x+Math.floor(next()*11), b=z+Math.floor(next()*10), phase=next()*6.28;
    if (openWater(data,world,a,b)) chart.push({x:a,z:b,phase,size:.51+.32*next()});
  }
  const {geometry,material} = ferry();
  material.alphaMode='blend';
  material.depthWrite=false;
  material.touch();
  const batch = scene.addChild(new InstancedMesh3D(geometry,material,32,4));
  batch.name='Fishing junks';
  batch.castShadow=batch.receiveShadow=batch.pickable=batch.visible=false;
  const p = new Float32Array(3), q = new Float32Array(4);
  return { batch,
    update(x,z,time) {
      let count=0;
      for (const site of chart) {
        const dx=site.x-x,dz=site.z-z;
        const depth = -dx*.566-dz*.824;
        const across=Math.abs(.824*dx-.566*dz);
        if(depth<10 || depth>42 || across>27 || count===batch.capacity) continue;
        const fade = smooth((depth-10)/8)*smooth((42-depth)/12)*smooth((27-across)/6);
        if(fade<.065) continue;
        const t=site.phase+time*.25, angle=.31+.44*Math.sin(site.phase)+.069*Math.sin(t);
        p[0]=site.x+.388*Math.sin(t);
        p[1]=-.266+.011*Math.sin(t*4);
        p[2]=site.z+.25*Math.cos(t);
        q[1]=Math.sin(angle/2);q[3]=Math.cos(angle/2);
        batch.setTransformAt(count,p,q,site.size);
        batch.setColorAt(count,1,.89+.11*Math.cos(site.phase),.83,fade*.90);
        count++;
      }
      batch.visible=count>0;
      batch.count=count;
      return count;
    },
    dispose() { batch.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}

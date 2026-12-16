// The east garden occupies the strip between the last buildable row and
// the north wall. Bind the landmark to the ground without another material.
import { LANDMARK_AT } from '../core/seat-layout.mjs';
import { BOX, ROD, TAPER, SPIKE, grad, shade } from './shapes.mjs';
import { STONE, WOOD, BRONZE } from './craft.mjs';
import { pondWater } from './seat-garden.mjs';

export function gardenPath(parts,region,lit) {
  const {x,z}=LANDMARK_AT;
  const dock=region.id==='caobang';
  const slab=(dx,dz,w,d,y,color,material=STONE)=>parts.push([BOX,[x+dx,y-.059,z+dz],[w,.118,d],color,null,material]);
  if(dock){
    // A short gangway over the little harbour.
    for(let i=0;i<9;i++)slab(0,2.79+i*.46,2.28,.44,.423-i*.04,i%2?0x765337:0x8a6449,WOOD);
  }else {
    // Split joints between successive rows for an aged stone apron.
    const radius=region.id==='wudang'?5.2:3.75;
    for(let j=-2;j<=2;j++){
      const half=6-.36*j*j;
      const cols=j%2?6:7;
      for(let i=0;i<cols;i++){
        slab(((2*i+1)/cols-1)*half,j*radius*.4,half*2/cols-.027,radius*.4-.028,.041,shade(region.slate,.95+.058*Math.cos(7*i+2*j)));
      }
    }
    for(let i=0;i<(radius>5?2:4);i++)slab(0,radius+.373+.73*i,2.65,.7,.062,region.slate);
  }
  // Stone lanterns light either side of the approach.
  for(const sign of [-1,1]){
    const at=(shape,y,r,h,c,cell=STONE)=>parts.push([shape,[x+sign*3.97,y,z+4.26],[r,h,r],c,null,cell]);
    at(TAPER,.2,.555,.37,region.slate);
    at(ROD,.68,.19,.73,grad(region.border));
    at(BOX,1.06,.89,.115,region.slate);
    lit.push([BOX,[x+sign*3.97,1.35,z+4.26],[.536,.51,.536],0xffc670]);
    for(const i of [-1,1])for(const j of [-1,1]){
      parts.push([BOX,[x+sign*3.97+i*.279,1.35,z+4.26+j*.279],[.074,.53,.074],region.border,null,STONE]);
    }
    at(BOX,1.646,.906,.086,region.border);
    at(SPIKE,1.92,.658,.536,region.slate);
    at(ROD,2.143,.067,.252,region.accent,BRONZE);
  }
}

export function gardenWater(node,region,parts,lamps,shadows){
  const {x,z}=LANDMARK_AT;
  for(const s of [-1,1]){
    lamps.push([x+s*3.97,1.35,z+4.26]);
    shadows.push([x+s*3.97,z+4.26,1.53,1.46]);
  }
  if(region.id!=='caobang'){
    shadows.push([x,z,8.8,5.45,.055,.89]);
    return;
  }
  const rx=7.45,rz=4.8;
  for(let i=0;i<35;i++){
    const a=i*Math.PI*2/35;
    if(Math.sin(a)>.94)continue;
    const dx=Math.cos(a)*rx,dz=Math.sin(a)*rz;
    parts.push([TAPER,[x+dx,.01,z+dz],[.47+.25*Math.sin(i*5),.39+.27*Math.cos(i*4),.58],grad(shade(region.slate,1+.28*Math.sin(i))),[.17,a,-.25]]);
  }
  return pondWater(node,{x,z,rx,rz});
}

import {createGrovePlan3D,linearColor3D} from '@egret/engine/world3d';
import {TAU} from './batch.mjs';

// Sample eight one-metre patches once. Taller reeds favour the damp centre,
// short sedges the drier edges. Keep the strongest eight plants per patch
// and bake them into the island's existing relief mesh, even on low detail.
function wetland(){
  const ages=[{age:1,weight:3},{age:2,weight:5},{age:3,weight:2}];
  const plan=createGrovePlan3D({
    seed:1718,version:'1',layer:'liubo',cellCm:20,
    sample:(_x,z)=>({heightCm:0,density:1000,damp:Math.max(0,100-2*Math.abs(z-50))}),
    species:[
      {kind:'rush',spacingCm:14,weight:4,ages,habitat:{damp:[18,75,120]}},
      {kind:'sedge',spacingCm:12,weight:3,ages,habitat:{damp:[-25,20,88]}},
    ]
  });
  return Array.from({length:8},(_,tile)=>plan.tile(tile,0,1)
    .sort((a,b)=>b.rank-a.rank).slice(0,8).map(p=>{
      const rush=p.kind==='rush',theta=p.heading*TAU/3600;
      const tip=linearColor3D(rush?(p.age===3?0xd8b575:0x9ead68):0x71945b);
      return {
        x:(p.x-100*tile-50)*.009,z:(p.z-50)*.007,
        sway:.15*Math.sin(theta),spread:.36*Math.cos(theta),
        size:(rush?.84:.56)*(.76+.2*p.age)*p.scale/1000,
        width:rush?.048:.085,root:rush?0x4b593b:0x213d34,
        tip:tip.map(v=>v*p.tint/1000),
      };
    }));
}

let patches;
export function reeds(b,x,z,h,rng){
  patches??=wetland();
  const patch=patches[(Math.floor(x*17)+Math.floor(z*23))&7];
  // Keep the island generator's one gust and five rolls per blade. Rocks,
  // lamps and adjacent vegetation must not move when the plant art changes.
  const lean=.13+rng()*.31;
  for(const blade of patch){
    const a=x+h*(blade.x+(rng()-.5)*.036),c=z+h*(blade.z+(rng()-.5)*.03);
    const top=h*blade.size*(.88+.24*rng());
    const dx=top*(lean+blade.sway+.12*rng()),dz=top*(blade.spread+.12*(rng()-.5));
    b.face(blade.root,[[a,-.03,c],[a+h*blade.width,0,c+h*.022],[a+dx,top,c+dz]]);
    // A pale tip and a dark root read as one brushstroke near the water.
    b.tint.set(blade.tip,(b.vertices-1)*3);
  }
}

// Broad, layered needle fans follow a swept trunk. The existing relief
// shader cuts their edges and moves the tips when green exceeds one.
const russet=[.28,1.12,.03],jade=[.02,1.05,.031];
export function pine(b,x,y,z,h,rng,red=false){
  const bend=rng()-.53,wind=Math.sin(.22*x+.31*z),azimuth=x*1.74-z*.85;
  let p=[x,y,z];
  for(let k=1;k<=6;k++){
    const t=k/6;
    const q=[x+h*((Math.sin(k*.81)+.36*k)*bend*.35+.11*t*t*wind),
      y+h*t,z+.052*h*Math.cos(k*1.22+wind)];
    b.bar(k<3?0x302825:0x493830,p,q,h*(.052-k*.0065));
    if(k>1)for(let j=0;j<3;j++){
      const a=azimuth+TAU*(j/3+k*.22),ca=Math.cos(a),sa=Math.sin(a);
      const reach=h*(.5-k*.068)*(.6+rng()*.54)*(1+.27*wind*ca);
      const lift=h*(.038+.086*rng()+.05*t);
      const branch=[q[0],q[1]-.087*h,q[2]];
      const tip=[q[0]+reach*ca,branch[1]+lift,q[2]+reach*sa];
      b.bar(j===0?0x594237:0x382d29,branch,tip,h*(.016-k*.0013));
      for(let u=0;u<4;u++){
        const size=h*(.115+rng()*.085)*(1.14-.30*t);
        const v=u===0?.41:.73+rng()*.46;
        const X=branch[0]+v*reach*ca,Y=branch[1]+v*lift,Z=branch[2]+v*reach*sa;
        const angle=a+u*1.96,rx=size*Math.cos(angle),rz=size*Math.sin(angle);
        const rise=(.28+.49*rng())*size,sweep=size*.49*wind;
        b.face(red?russet:jade,[[X-rx,Y-rise*.23,Z-rz],[X+rx,Y-rise*.35,Z+rz],
          [X+rx-rz*.55+sweep,Y+rise,Z+rz+rx*.55],[X-rx-rz*.44+sweep,Y+rise*.82,Z-rz+rx*.44]]);
      }
    }
    p=q;
  }
}

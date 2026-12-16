// One indexed mesh per tree style. Swept wood, uneven tiers of foliage and
// the small broken edges all take light, cast shadows and need no alpha pass.
import { createGeometry3D } from '@egret/engine/world3d';
import { toon, mix, rgb, scatter, shade } from './shapes.mjs';

const canopy = new WeakSet();
const tau = 2 * Math.PI;
const around = ([x,y,z], angle, width, rise) => [x + width*Math.cos(angle), y + rise, z + width*Math.sin(angle)];

function tree(seed, bark) {
  const positions=[], normals=[], colors=[], uvs=[], indices=[];
  const random=scatter(seed);
  function vertex([x,y,z], nx,ny,nz, color, u,v) {
    const id=positions.length/3, length=Math.hypot(nx,ny,nz);
    positions.push(x,y,z);
    normals.push(nx/length,ny/length,nz/length);
    colors.push(...rgb(color));
    uvs.push(u,v);
    return id;
  }

  // Cross sections perpendicular to each segment, even on horizontal twigs.
  function twig(a,b,base,tip,sides=5,tint=bark) {
    let dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
    const length=Math.hypot(dx,dy,dz);
    dx/=length; dy/=length; dz/=length;
    const flat=Math.hypot(dx,dz);
    const ux=flat ? -dz/flat : 1, uz=flat ? dx/flat : 0;
    const start=positions.length/3;
    for(let i=0;i<sides;i++){
      const angle=i*tau/sides, c=Math.cos(angle), s=Math.sin(angle);
      const nx=c*ux-s*uz*dy, ny=s*(uz*dx-ux*dz), nz=c*uz+s*ux*dy;
      const tone=shade(tint,.79+.42*random());
      vertex([a[0]+nx*base,a[1]===0 ? 0 : a[1]+ny*base,a[2]+nz*base],nx,ny,nz,tone,i/sides,0);
      vertex([b[0]+nx*tip,b[1]+ny*tip,b[2]+nz*tip],nx,ny,nz,tone,i/sides,length);
      const p=start+2*i,q=start+2*((i+1)%sides);
      indices.push(p,p+1,q,q,p+1,q+1);
    }
  }

  // One broken canopy per twig: dense, shaded inner growth under a skirt
  // of folded sprays. The alternate short bays keep air between the leaves.
  function spray([x,y,z], radius, depth, tone, sides) {
    const skew=.69+random()*.41,tilt=random()*.4-.2,spin=tau*random();
    const bright=mix(tone,0xfff3b8,.19),curl=depth/radius;
    const base=vertex([x,y-depth*.46,z],0,-1,0,shade(tone,.58),.16,.12);
    const top=vertex([x+radius*.09,y+depth*.83,z],0,1,0,bright,.27,.52);
    const n=sides*2;
    for(let i=0;i<n;i++){
      const a=tau*i/n+spin,dx=Math.cos(a),dz=Math.sin(a);
      const r=radius*(i%2 ? .68+random()*.24 : .84+random()*.28);
      const h=depth*(random()*.77-.25)+tilt*dx*r;
      const value=shade(tone,.79+random()*.32);
      const color=i%2 ? shade(value,.8) : mix(value,bright,random()*.65);
      vertex([x+r*dx,y+h,z+r*dz*skew],dx*curl,.46,dz*curl,color,.25+dx*.23,.24+dz*.19);
      const p=top+1+i,q=top+1+(i+1)%n;
      indices.push(base,p,q,p,top,q);
    }
    // Split the outer rim into tiny secondary fans. Each fan shares the
    // central stem; the raised tip also reads against a bright background.
    for(let i=0;i<sides-2;i++){
      const a=tau*(i+.1)/sides+spin,dx=Math.cos(a),dz=Math.sin(a);
      const tip=1.01+.25*random(),base=.45+.24*random(),h=depth*(random()-.2);
      const color=mix(tone,bright,random());
      const blade=(d,s,l,c)=>vertex([x+radius*(dx*d-dz*s),y+h+l*depth,z+radius*skew*(dz*d+dx*s)],
        dx+s,.98+l,dz-s,c,.22+d*.19,.32+s*.36);
      const p=blade(base,0,0,shade(tone,.77));
      blade(tip*.77,-.24,.22,color);
      blade(tip,0,.16+.54*random(),bright);
      blade(tip*.71,.19,-.08,tone);
      indices.push(p,p+1,p+2,p,p+2,p+3);
    }
  }
  // Small satellite clusters soften the angular outline, with closed
  // faces so a reverse camera still sees the same blossom silhouettes.
  function bud([x,y,z],size,color){
    const cap=vertex([x,y+size,z],0,1,0,mix(color,0xfff6dc,.43),.5,.8);
    for(let j=0;j<3;j++){
      const a=tau*j/3+x*17;
      vertex(around([x,y,z],a,size*1.3,-size*.54),Math.cos(a),.24,Math.sin(a),color,
        .5+.22*Math.cos(a),.42+.22*Math.sin(a));
      indices.push(cap+j+1,cap,cap+(j+1)%3+1);
    }
    indices.push(cap+1,cap+2,cap+3);
  }
  function finish() {
    // Scale all axes together. Different species have distinct spreads.
    let height=0;
    for(let i=1;i<positions.length;i+=3)height=Math.max(height,positions[i]);
    for(let i=0;i<positions.length;i++)positions[i]/=height;
    return createGeometry3D({positions,normals,colors,uvs,indices});
  }
  return {random, twig, spray, bud, vertex, indices, finish};
}

export function courtyardTree(name,palette) {
  const pine=name.startsWith('pine'), index=Number(name.at(-1));
  const {random,twig,spray,bud,finish}=tree(127+index*71+(pine?133:0),palette.trunk);
  const spine=[[0,0,0]], lean=pine ? .092:.125;
  const width=pine ? .31:.36+index*.027;
  const count=pine?9:8;
  for(let i=0;i<6;i++){
    const a=i*tau/6;
    twig([0,.093,0],around([0,.008,0],a,.073+.036*random(),0),.034,.006,4);
  }
  for(let i=1;i<=count;i++){
    const t=i/count;
    const point=[lean*(t+Math.sin(t*6+index)*.62),.93*t,lean*Math.sin(t*8)*.62];
    twig(spine.at(-1),point,i===1 ? .065:.033*(1-t)+.01,.033*(1-t)+.006,7);
    spine.push(point);
  }
  for(let i=0;i<count;i++){
    const t=i/count, a=index+2.4*i+random()*.45;
    const base=spine[Math.floor((pine?1:2)+(count-(pine?1:2))*t)];
    const spread=width*(pine?1-t*.78:1-t*t*.82)*(.68+.38*random());
    const joint=around(base,a,spread*.52,pine ? .092:.125);
    const end=around(joint,a+random()-.5,spread*.48,pine ? .046:.13);
    twig(base,joint,.021-t*.013,.014-t*.009);
    twig(joint,end,.014-t*.009,.004);
    const color=mix(palette.leaves_dark,palette.leaves,.28+t*.61);
    const size=width*(pine ? .59-t*.25:.51-t*.08);
    spray(end,size,size*(pine ? .34:.56),color,8);
    for(const side of [-1,1]){
      const fork=around(joint,a+side*(.73+random()*.45),spread*(.39+.28*random()),.06+random()*.06);
      twig(joint,fork,.009,.002,4);
      const tone=mix(color,palette.leaves,random());
      spray(fork,size*.83,size*(pine ? .32:.53),tone,7);
      if(palette.weeping&&!pine){
        // Tapered strands bend down from the outer branches of river willows.
        for(let j=0;j<2;j++){
          const b=a+side*(.52+j*.77);
          const edge=around(fork,b,size*.77,0);
          const elbow=around(edge,b,.03,-.08);
          const tip=around(elbow,b+.72,.016,-Math.min(edge[1]-.12,.12+random()*.174));
          twig(edge,elbow,.017,.012,3,tone);
          twig(elbow,tip,.012,.002,3,palette.leaves);
        }
      }else if(!pine)for(let j=0;j<3;j++){
        const dir=a+side*(.5+j*.8);
        bud(around(fork,dir,size*(j===1 ? .73:.62),size*(j===1 ? .18:.32)),size*(j===2 ? .15:.23),tone);
      }
      spray(around(fork,a+side*1.3,size*.57,.048),size*.49,size*.31,mix(tone,0xffe9b5,.16),6);
    }
  }
  spray(spine.at(-1),width*.35,.118,palette.leaves,8);
  const shape=finish();
  canopy.add(shape);
  return shape;
}

// Bend local up, keeping each trunk's foot fixed. Read only the visible
// matrices after mobile frustum compaction, never the shared tree geometry.
export function canopyBreeze(node,low){
  let batches,last=-1;
  return time=>{
    const frame=Math.floor(time*(low?21:32));
    if(frame===last)return;
    last=frame;
    batches??=node.children.filter(mesh=>mesh.instanceMatrices && canopy.has(mesh.geometry));
    for(const mesh of batches){
      if(!mesh.count)continue;
      const m=mesh.instanceMatrices;
      for(let i=0;i<mesh.count;i++){
        const j=i*16,phase=m[j+12]*.212+m[j+14]*.162;
        const gust=.017*Math.sin(1.71*time+phase)+.008*Math.sin(2.94*time+2*phase);
        m[j+4]=m[j+5]*gust;
        m[j+6]=m[j+5]*.009*Math.sin(time*1.59-phase);
      }
      mesh.instanceVersion++;
    }
  };
}

// Foliage in silhouette. Use a bent trunk and separate fans, so the
// valleys show through instead of forming rows of nested cones.
function ridgeTree(pine) {
  const {random,twig,vertex,indices,finish}=tree(pine?512:109,0x656059);
  const stem=[.049,.48,.01];
  twig([0,-.25,0],stem,.041,.031,3);
  twig(stem,[-.04,.96,.009],.031,.009,3);
  for(let i=0;i<4;i++){
    const t=i/3,angle=2.4*i,dx=(.35-.25*t)*Math.cos(angle),dz=(.35-.25*t)*Math.sin(angle);
    const start=[.04-.066*t,.31+.42*t,.013];
    const end=[dx,.48+.44*t,dz];
    twig(start,end,.023,.008,3);
    const base=vertex([dx,end[1]-.081,dz],0,-1,0,0x747b7b,.5,.3);
    const h=pine?.19:.29;
    const top=vertex([dx-.03,end[1]+h,dz],0,1,0,0xffffff,.5,1);
    for(let j=0;j<5;j++){
      const a=tau*j/5+angle,ux=Math.cos(a),uz=Math.sin(a);
      const reach=(.47-.17*t)*(.81+random()*.34);
      vertex(around(end,a,reach,(random()-.5)*.13),ux,.16,uz,0xaeaeae,.5+ux*.5,.26+uz*.28);
      vertex(around(end,a,reach*.55,h*(.48+.3*random())),ux,1.4,uz,0xe4e9e4,.5+ux*.33,.72+uz*.28);
      const left=top+1+j*2,right=top+1+2*((j+1)%5);
      indices.push(base,left,right,left,left+1,right,right,left+1,right+1,left+1,top,right+1);
    }
  }
  return finish();
}
export const forest=[ridgeTree(true),ridgeTree(false)];
export const ridgeLeaves=toon({grain:'leafed',normalScale:.2});

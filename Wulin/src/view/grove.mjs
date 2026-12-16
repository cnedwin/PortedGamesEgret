// One indexed mesh per tree style. Swept wood, uneven tiers of foliage and
// the small broken edges all take light, cast shadows and need no alpha pass.
import { createGeometry3D } from '@egret/engine/world3d';
import { toon, mix, rgb, scatter, shade } from './shapes.mjs';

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
  function twig(a,b,base,tip,sides=5) {
    let dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
    const length=Math.hypot(dx,dy,dz);
    dx/=length; dy/=length; dz/=length;
    const flat=Math.hypot(dx,dz);
    const ux=flat ? -dz/flat : 1, uz=flat ? dx/flat : 0;
    const start=positions.length/3;
    for(let i=0;i<sides;i++){
      const angle=i*tau/sides, c=Math.cos(angle), s=Math.sin(angle);
      const nx=c*ux-s*uz*dy, ny=s*(uz*dx-ux*dz), nz=c*uz+s*ux*dy;
      const tone=shade(bark,.79+.42*random());
      vertex([a[0]+nx*base,a[1]===0 ? 0 : a[1]+ny*base,a[2]+nz*base],nx,ny,nz,tone,i/sides,0);
      vertex([b[0]+nx*tip,b[1]+ny*tip,b[2]+nz*tip],nx,ny,nz,tone,i/sides,length);
      const p=start+2*i,q=start+2*((i+1)%sides);
      indices.push(p,p+1,q,q,p+1,q+1);
    }
  }

  // Vary both the height and the silhouette of each group of leaves.
  // Offset the texture coordinates vertically as well as across the crown
  // so side-on leaves don't smear into streaks in a shallow camera.
  function spray([x,y,z], radius, depth, tone, sides) {
    const skew=.64+random()*.47, tilt=random()*.38-.19, spin=tau*random();
    const light=mix(tone,0xffedb2,.21);
    const base=vertex([x,y-depth*.66,z],0,-1,0,shade(tone,.62),.5,.1);
    const top=vertex([x+radius*.16,y+depth,z],0,1,0,light,.6,.97);
    for(let i=0;i<sides;i++){
      const a=tau*i/sides+spin, dx=Math.cos(a), dz=Math.sin(a);
      const r=radius*(.82+random()*.43), tiltY=tilt*dx*r;
      const h=depth*(random()*.47-.16)+tiltY;
      const value=shade(tone,.83+random()*.26);
      vertex([x+r*dx*.81,y+h-depth*.37,z+r*dz*skew*.81],dx,-.43,dz,shade(value,.76),
        dx*.42+.5,.34+dz*.27);
      vertex([x+r*dx,y+h,z+r*dz*skew],dx,.47,dz,value,
        dx*.58+.5,.57+dz*.32);
      const shoulder=radius*(.49+random()*.34);
      vertex([x+shoulder*dx,y+h*.7+depth*.62,z+shoulder*dz*skew],dx,1.42,dz,
        mix(value,light,random()*.85),dx*.38+.5,.79+dz*.22);
      const p=top+1+3*i,q=top+1+3*((i+1)%sides);
      indices.push(base,p,q,p,p+1,q,q,p+1,q+1,p+1,p+2,q+1,q+1,p+2,q+2,p+2,top,q+2);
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
  const spine=[[0,0,0]], lean=pine ? .045:.115;
  const width=pine ? .29:.36+index*.027;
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
    const size=width*(pine ? .55-t*.25:.43-t*.09);
    spray(end,size,size*(pine ? .42:.64),color,8);
    for(const side of [-1,1]){
      const fork=around(joint,a+side*(.73+random()*.45),spread*(.39+.28*random()),.06+random()*.06);
      twig(joint,fork,.009,.002,4);
      const tone=mix(color,palette.leaves,random());
      spray(fork,size*.83,size*(pine ? .37:.52),tone,7);
      if(!pine)for(let j=0;j<3;j++){
        const dir=a+side*(.5+j*.8);
        bud(around(fork,dir,size*(j===1 ? .73:.62),size*(j===1 ? .18:.32)),size*(j===2 ? .15:.23),tone);
      }
      spray(around(fork,a+side*1.3,size*.57,.048),size*.49,size*.31,mix(tone,0xffe9b5,.16),6);
    }
  }
  spray(spine.at(-1),width*.35,.118,palette.leaves,8);
  return finish();
}

// Each ring of branches folds back into a shaded, narrower ring. One
// continuous surface keeps layers connected on a steep slope or in profile.
function ridgeTree(pine) {
  const {random,twig,vertex,indices,finish}=tree(pine?512:109,0x524334);
  twig([0,-.2,0],[.043,.61,0],.035,.014,3);
  const sides=pine?6:7, tiers=pine?5:4;
  let base=vertex([0,pine ? .16:.24,0],0,-1,0,0x14372f,.5,0), first;
  for(let i=0;i<tiers;i++){
    const t=i/tiers, drift=i*2.4;
    const radius=pine ? .42-.32*t:.345+.092*Math.sin(t*4);
    const y=pine ? .19+.70*t:.265+.61*t;
    const center=around([.06*y,y,0],drift,pine ? .031:.054,0);
    const color=mix(0x1d4740,pine?0x376858:0x6a895a,t);
    for(let j=0;j<sides;j++){
      const a=tau*j/sides, dx=Math.cos(a),dz=Math.sin(a);
      const r=radius*(.75+.48*random());
      const h=(random()-.5)*.091+.038*Math.sin(a+drift);
      const k=vertex(around(center,a,r,h),dx,.21,dz,shade(color,.74+.35*random()),.5+dx*r,y+h);
      vertex(around(center,a,r*(pine ? .57:.75),h*.69+.093),dx,1,dz,
        mix(color,0x97ad73,.16+random()*.12),.5+dx*r*.47,y+.12+h);
      if(j===0)first=k;
    }
    for(let j=0;j<sides;j++){
      const p=first+2*j,q=first+2*((j+1)%sides);
      if(i===0)indices.push(base,p,q);
      else indices.push(p-2*sides+1,p,q-2*sides+1,q-2*sides+1,p,q);
      indices.push(p,p+1,q,q,p+1,q+1);
    }
  }
  const top=vertex([.081,pine ? .925:.885,0],0,1,0,pine?0x70947a:0x78945b,.55,1);
  for(let j=0;j<sides;j++)indices.push(first+2*j+1,top,first+2*((j+1)%sides)+1);
  return finish();
}
export const forest=[ridgeTree(true),ridgeTree(false)];
export const ridgeLeaves=toon({grain:'leafed',normalScale:.2});

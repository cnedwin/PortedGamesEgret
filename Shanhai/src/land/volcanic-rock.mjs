import {createRockGeometry3D,linearColor3D} from '@egret/engine/world3d';

// The chapter uses one flat-shaded relief batch. Read back the original
// mineral colours and topology once, then release the source geometries.
const templates=new Map();
function outcropTemplate(kind,seed){
  const key=kind+seed;
  if(templates.has(key))return templates.get(key);
  const g=createRockGeometry3D({kind,seed,detail:0});
  try{
    const p=g.getAttribute('position').data, c=g.getAttribute('color').data;
    const box=g.boundingBox, vertices=[];
    let radius=0;
    for(let i=0;i<p.length;i+=3)radius=Math.max(radius,Math.hypot(p[i],p[i+2]));
    for(let i=0;i<p.length;i+=3){
      const up=(p[i+1]-box[1])/(box[4]-box[1]);
      vertices.push([p[i]/radius,up,p[i+2]/radius,(c[i]+2*c[i+1]+c[i+2])*.25]);
    }
    const shape={vertices,indices:g.index.data.slice()};
    templates.set(key,shape);
    return shape;
  }finally{g.dispose()}
}

// Follow a mineral seam around the widest part of the engine rock. Only
// the tint is transferred to playable ledges, never their shape or normals.
export function mineralSeam(kind,variant){
  const shape=outcropTemplate(kind,31+variant);
  if(!shape.seam){
    shape.seam=shape.vertices.filter(([,t])=>t>.25&&t<.75)
      .sort((a,b)=>Math.atan2(a[2],a[0])-Math.atan2(b[2],b[0]))
      .map(([u,,v,k])=>.34+.72*k+.17*Math.hypot(u,v));
  }
  return shape.seam;
}

// Preserve the five strata and two samples per sector of the authored
// cliff. The following trees and outcrops share this exact random stream.
export function volcanicRock(batch,x,y,z,r,h,rng,far,tone,yaw,tilt){
  const sides=far?8:10, cuts=[];
  for(let i=0;i<5*sides;i++)cuts.push([.78+.22*rng(),rng()-.5]);
  const rgb=linearColor3D(tone);
  const seed=31+Math.floor(yaw*3/Math.PI/2);
  function layer(kind,width,rise,angle,offset){
    const {vertices,indices}=outcropTemplate(kind,seed), points=[], light=[];
    const cs=Math.cos(angle),sn=Math.sin(angle);
    for(const [a,t,b,pigment] of vertices){
      const sector=Math.round(Math.atan2(b,a)*sides/(2*Math.PI)+sides)%sides;
      const [cut,notch]=cuts[Math.round(4*t)*sides+sector];
      const u=width*cut*(1-.26*t-.32*t**6);
      const X=offset+u*(a*cs-b*sn)+tilt*t*rise, Z=u*(a*sn+b*cs);
      const Y=y+h*rise*(t+.052*notch*t*(1-t));
      points.push([x+r*X,Y,z+r*Z]);
      const dry=Math.min(1,Math.max(0,(Y+.17)*2.1));
      light.push((.62+.67*t)*(.62+.38*dry)*(.48+.83*pigment));
    }
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      const k=(light[a]+light[b]+light[c])/3;
      batch.face([rgb[0]*k,rgb[1]*k,rgb[2]*k],[points[a],points[b],points[c]]);
    }
  }
  // 48 triangles for a distant ridge, 84 for a split near outcrop.
  layer('granite',1,1,yaw,0);
  if(!far)layer('basalt',.48,.72,yaw+.81,tilt<0?.4:-.4);
}

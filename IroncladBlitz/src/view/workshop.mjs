// Original hard-surface meshes. Each independent joint gets one indexed vertex-colour batch.
// Profiles are ordered along +Y, with the lower rim shaded to suggest recessed joins.
import { createGeometry3D, linearColor3D } from '@egret/engine/world3d';

export const TAU = Math.PI * 2;
export const SIDES = [-1, 1];

export function metalwork() {
  const positions = [], uvs = [], colors = [], indices = [];
  const palette = new Map();
  function face(points, paint, light = 1) {
    const start = positions.length / 3;
    if (!palette.has(paint)) palette.set(paint, linearColor3D(paint));
    const rgb = palette.get(paint);
    for (const [x,y,z] of points) {
      positions.push(x,y,z);
      uvs.push(x+y*0.48,z+y*0.86);
      colors.push(rgb[0]*light,rgb[1]*light,rgb[2]*light);
    }
    for (let i=2; i<points.length; i++) indices.push(start,start+i-1,start+i);
  }

  // Turn a series of convex outlines into a capped, flat-shaded solid.
  function loft(rings, paint, shades = []) {
    face(rings[0],paint,0.5);
    for (let k=1; k<rings.length; k++) {
      const a = rings[k-1], b = rings[k];
      for (let i=0; i<a.length; i++) {
        const j = (i+1)%a.length;
        face([a[i],b[i],b[j],a[j]],paint,shades[k-1] ?? 1);
      }
    }
    face(rings.at(-1).slice().reverse(),paint);
  }

  // Rotation is about local Z, then Y. The optional clipped corner and lip
  // give wide armour plates distinct silhouettes even without normal maps.
  function plate(paint,x,y,z,w,h,d,clip=0,tilt=0,yaw=0,lip=0) {
    const c=Math.cos(tilt),s=Math.sin(tilt),u=Math.cos(yaw),v=Math.sin(yaw);
    function ring(level,inset) {
      const a=w/2-inset,b=d/2-inset,r=Math.min(clip,a*0.96,b*0.96);
      const outline=r>0 ? [[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]]
        : [[-a,-b],[a,-b],[a,b],[-a,b]];
      return outline.map(([dx,dz])=>{
        const tx=dx*c-level*s;
        return [x+tx*u+dz*v,y+dx*s+level*c,z+dz*u-tx*v];
      });
    }
    const e=Math.min(lip,h*0.42,w*0.3,d*0.3);
    if (e>0) loft([ring(-h/2,e),ring(-h/2+e,0),ring(h/2-e,0),ring(h/2,e)],paint,[0.62,0.84,1.35]);
    else loft([ring(-h/2,0),ring(h/2,0)],paint);
  }

  function drum(paint,x,y,z,r,h,axis='y',n=12,end=r) {
    const ring=(a,t)=>Array.from({length:n},(_,i)=>{
      const b=TAU*(i+0.5)/n, dx=a*Math.cos(b), dz=a*Math.sin(b);
      if (axis==='x') return [x+t,y-dx,z+dz];
      if (axis==='z') return [x+dx,y-dz,z+t];
      return [x+dx,y+t,z+dz];
    });
    loft([ring(r,-h/2),ring(end,h/2)],paint);
  }

  function arc(paint,x,y,z,r,width,from=0,to=TAU,n=48) {
    const pt=(a,d)=>[x+d*Math.cos(a),y,z+d*Math.sin(a)];
    for (let i=0; i<n; i++) {
      const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n;
      face([pt(a,r),pt(b,r),pt(b,r+width),pt(a,r+width)],paint);
    }
  }

  function finish() {
    return createGeometry3D({ positions, colors, indices, uvs });
  }
  return { face, loft, plate, drum, arc, finish };
}

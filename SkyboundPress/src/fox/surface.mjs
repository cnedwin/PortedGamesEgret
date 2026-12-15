// Curved surfaces in bind space. Every strip is one indexed patch, sewn along
// the first parameter unless the two edges are separate (eg. the mantle).
import { Attribute3D, Mesh3D, colorFromHex, createGeometry3D, createStandardMaterial3D } from '@egret/engine/world3d';

export const tau = Math.PI * 2;
export const mix = (a,b,t) => a + (b-a)*t;
export const sat = x => Math.max(0, Math.min(1,x));
export function smooth(a,b,x) {
  const u=sat((x-a)/(b-a));
  return u*u*(3-2*u);
}
export const lerp3 = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const colors = new Map();
export function rgb(c) {
  if (typeof c !== 'number') return c;
  if (!colors.has(c)) colors.set(c,colorFromHex([0,0,0],c));
  return colors.get(c);
}
export const tint = (a,b,t) => lerp3(rgb(a),rgb(b),sat(t));
export const mul = (a,t) => rgb(a).map(x=>x*t);

// Cubic interpolation of hand-shaped cross sections (including their radii).
export function curve(points,t) {
  const p=sat(t)*(points.length-1), i=Math.min(points.length-2,Math.floor(p)), u=p-i;
  const a=points[Math.max(0,i-1)], b=points[i], c=points[i+1], d=points[Math.min(points.length-1,i+2)];
  return b.map((v,k)=>v+.5*u*((c[k]-a[k])+u*((2*a[k]-5*v+4*c[k]-d[k])+u*(3*(v-c[k])+d[k]-a[k]))));
}
export const skin = (a,b,u) => [a,b,sat(u)];
export function chain(ids,t) {
  const v=sat(t)*(ids.length-1), i=Math.min(ids.length-2,Math.floor(v));
  return skin(ids[i],ids[i+1],v-i);
}

export class Surface {
  positions=[]; colors=[]; indices=[]; joints=[]; weights=[]; uvs=[]; seams=[];
  patch(n,m,vertex,{open=false,reverse=false,sew=false}={}) {
    const base=this.positions.length/3, width=n+Number(open);
    for(let j=0;j<=m;j++) {
      const row=base+j*width;
      if(sew) this.seams.push([row,row+n]);
      for(let i=0;i<width;i++) {
        const [position,pigment,joint,s=0,t=0]=vertex(i/n,j/m,i,j);
        this.positions.push(...position);
        this.uvs.push(s,t);
        this.colors.push(...rgb(pigment));
        const [a,b,u]=typeof joint==='number'?[joint,0,0]:joint;
        this.joints.push(a,b,0,0);
        this.weights.push(1-u,u,0,0);
        if (!j || i===n) continue;
        const h=row+i, k=row+((i+1)%width), l=h-width, r=k-width;
        if (reverse) this.indices.push(l,r,h,h,r,k);
        else this.indices.push(l,h,r,h,k,r);
      }
    }
  }
  // A profile [x,y,z,radiusX,radiusZ] running from low to high.
  loft(bone,rows,color,n=16,m=rows.length-1,warp) {
    this.patch(n,m,(u,t)=>{
      const [x,y,z,w,d]=curve(rows,t), a=u*tau;
      const point=[x+Math.sin(a)*Math.max(.0001,w),y,z-Math.cos(a)*Math.max(.0001,d)];
      if (warp) warp(point,a,t);
      return [point,typeof color==='function'?color(a,t,point):color,typeof bone==='function'?bone(t,point):bone];
    });
  }
  // Parallel-transport a frame along an arbitrary sweep, so a curling strand
  // keeps its outer side when the tangent crosses a coordinate axis.
  sweep(bone,points,color,n=10,m=points.length*2,axis=[1,0,0]) {
    const unit=([x,y,z])=>{ const len=Math.hypot(x,y,z)||1; return [x/len,y/len,z/len]; };
    const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i];
    let last=-1,r,p,q;
    this.patch(n,m,(u,t)=>{
      if(last!==t) {
        last=t;
        const a=curve(points,t-.0005), b=curve(points,t+.0005);
        const dir=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
        q=unit(cross(dir,axis));
        p=axis=unit(cross(q,dir));
        r=curve(points,t);
      }
      const a=u*tau, w=Math.max(.0001,r[3])*Math.sin(a), h=Math.max(.0001,r[4]??r[3])*Math.cos(a);
      return [p.map((v,i)=>r[i]+w*v+h*q[i]),typeof color==='function'?color(a,t):color,typeof bone==='function'?bone(t):bone];
    });
  }
  build(root,skeleton,name,opts) {
    const geometry=createGeometry3D(this);
    geometry.setAttribute('joints',new Attribute3D(new Uint16Array(this.joints),4));
    geometry.setAttribute('weights',new Attribute3D(new Float32Array(this.weights),4));
    const normals=geometry.getAttribute('normal').data;
    for (const [a,b] of this.seams) {
      const x=normals[3*a]+normals[3*b], y=normals[3*a+1]+normals[3*b+1], z=normals[3*a+2]+normals[3*b+2];
      const l=Math.hypot(x,y,z)||1;
      normals.set([x/l,y/l,z/l],3*a);
      normals.set([x/l,y/l,z/l],3*b);
    }
    const mesh=new Mesh3D(geometry,createStandardMaterial3D({
      color:0xffffff, vertexColors:true, roughness:.88, name,...opts,
    })).bind(skeleton);
    mesh.name=name;
    return root.addChild(mesh);
  }
}

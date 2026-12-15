// Parametric surfaces and joined timbers share the same indexed geometry.
// The authoring palette is sRGB. Vertices carry linear radiance and baked occlusion.
import { createGeometry3D } from '@egret/engine/world3d';

export const TAU = Math.PI * 2;
export const signs = [-1, 1];
export const clamp = x => Math.max(0, Math.min(1, x));
export const randomSource = seed => () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
const palette = new Map();
export function rgb(hex) {
  if (typeof hex !== 'number') return hex;
  if (!palette.has(hex)) palette.set(hex, [16, 8, 0].map(k => (((hex >> k) & 255) / 255) ** 2.2));
  return palette.get(hex);
}
export function tint(color, scale) {
  const c = rgb(color);
  return [c[0]*scale, c[1]*scale, c[2]*scale];
}
export function mix(a,b,t) {
  const x = rgb(a), y = rgb(b);
  return [x[0]+(y[0]-x[0])*t, x[1]+(y[1]-x[1])*t, x[2]+(y[2]-x[2])*t];
}
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(v) {
  const n = Math.hypot(...v) || 1;
  return [v[0]/n,v[1]/n,v[2]/n];
}

export class Brush {
  positions = [];
  indices = [];
  colors = [];
  uvs = [];
  surface = 0;
  vertex(p,c,uv) {
    const i = this.positions.length / 3;
    this.positions.push(p[0],p[1],p[2]);
    if(uv) this.uvs.push(this.surface*100+uv[0],uv[1]);
    else this.uvs.push(this.surface*100+p[0]+.46*p[2],p[1]+p[2]*.16);
    const k = rgb(c);
    this.colors.push(k[0],k[1],k[2]);
    return i;
  }
  quad(a,b,c,d,col,col2=col) {
    const i = this.vertex(a,col);
    this.vertex(b,col);
    this.vertex(c,col2);
    this.vertex(d,col2);
    this.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  // A grid callback supplies [position, colour]. Shared normals keep the
  // curved eaves continuous even where one span crosses several tile ribs.
  sheet(cols,rows,sample) {
    for (let j=0; j<=rows; j++) {
      for (let i=0; i<=cols; i++) {
        const p = sample(i/cols,j/rows,i,j);
        const a = this.vertex(p[0],p[1],p[2]);
        if (i && j) this.indices.push(a-cols-2,a-cols-1,a,a-cols-2,a,a-1);
      }
    }
  }
  box(x,y,z,w,h,d,color) {
    const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;
    const lo=tint(color,.73);
    this.quad([a,c,g],[b,c,g],[b,e,g],[a,e,g],lo,color);
    this.quad([b,c,f],[a,c,f],[a,e,f],[b,e,f],lo,color);
    this.quad([b,c,g],[b,c,f],[b,e,f],[b,e,g],lo,color);
    this.quad([a,c,f],[a,c,g],[a,e,g],[a,e,f],lo,color);
    this.quad([a,e,g],[b,e,g],[b,e,f],[a,e,f],color);
    this.quad([a,c,f],[b,c,f],[b,c,g],[a,c,g],lo);
  }
  rod(a,b,r,color,r2=r,segments=6) {
    const dir=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
    const u=unit(cross(dir,Math.abs(dir[1])>.95 ? [0,0,1] : [0,1,0]));
    const v=cross(dir,u);
    const start=this.positions.length/3;
    for (let j=0;j<2;j++) {
      const p=j?b:a, rad=j?r2:r, col=j?color:tint(color,.78);
      for(let i=0;i<segments;i++) {
        const s=Math.cos(TAU*i/segments)*rad,t=Math.sin(TAU*i/segments)*rad;
        this.vertex([p[0]+u[0]*s+v[0]*t,p[1]+u[1]*s+v[1]*t,p[2]+u[2]*s+v[2]*t],col);
      }
    }
    for(let i=0;i<segments;i++) {
      const j=(i+1)%segments, a=start+i,b=start+j;
      this.indices.push(a,b,b+segments,a,b+segments,a+segments);
      if(i>0 && j) this.indices.push(start,b,a,start+segments,a+segments,b+segments);
    }
  }
  oval(x,y,z,w,h,d,color,n=8,m=5) {
    this.sheet(n,m,(u,v)=>{
      const r=Math.sin(Math.PI*v), t=TAU*u;
      return [[x+w*r*Math.cos(t),y+h*Math.cos(Math.PI*v),z+d*r*Math.sin(t)],tint(color,1.08-.61*v)];
    });
  }
  ring(radius,thickness,z,color,n=52) {
    this.sheet(n,7,(u,v)=>{
      const t=u*TAU, r=radius+thickness*Math.cos(v*TAU);
      return [[Math.cos(t)*r,Math.sin(t)*r,z+thickness*Math.sin(v*TAU)],color];
    });
  }
  finish() {
    return createGeometry3D(this);
  }
}

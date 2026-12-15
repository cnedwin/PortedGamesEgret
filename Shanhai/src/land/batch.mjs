// Flat normals for cut stone, tile, bronze and split timber. Emit one indexed mesh per
// architectural unit. World-space colour is linear, and UVs carry the local carving axes.
import {Attribute3D, Geometry3D, linearColor3D, Mesh3D} from '@egret/engine/world3d';

export const TAU = Math.PI * 2;
export function random(seed) {
  let n = seed >>> 0;
  return () => ((n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296);
}

const shades = new Map();
function rgb(tone) {
  if (typeof tone !== 'number') return tone;
  if (!shades.has(tone)) shades.set(tone, linearColor3D(tone));
  return shades.get(tone);
}
const standard = [[0,0],[1,0],[1,1],[0,1]];
const corners = [[-1,-1],[1,-1],[1,1],[-1,1]];
const ring = ([x,y,z],l,m) => [
  [x+l[0]+m[0],y+l[1]+m[1],z+l[2]+m[2]],
  [x-l[0]+m[0],y-l[1]+m[1],z-l[2]+m[2]],
  [x-l[0]-m[0],y-l[1]-m[1],z-l[2]-m[2]],
  [x+l[0]-m[0],y+l[1]-m[1],z+l[2]-m[2]]
];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross = (a,b) => [a[1]*b[2]-b[1]*a[2], a[2]*b[0]-b[2]*a[0], a[0]*b[1]-b[0]*a[1]];
const norm = (v,s=1) => {
  const k=s/(Math.hypot(...v)||1);
  return [v[0]*k,v[1]*k,v[2]*k];
};

// Egret 7.2.5 keys static GPU buffers by Attribute3D identity. Within one
// chapter, panels and ornament runs often have identical surface streams.
// Keep one candidate per layout on the short-lived material, compare every
// bit on a hit (including signed zeros), and never share mutable positions.
const surfaces=new WeakMap();
function surface(material,key,data,size){
  let layouts=surfaces.get(material);
  if(!layouts){
    layouts=new Map();
    surfaces.set(material,layouts);
    material.onDispose(()=>surfaces.delete(material));
  }
  const id=key+data.length,prior=layouts.get(id);
  if(prior){
    const a=new Uint32Array(prior.data.buffer,prior.data.byteOffset,data.length);
    const b=new Uint32Array(data.buffer,data.byteOffset,data.length);
    let i=0;
    while(i<b.length&&a[i]===b[i])i++;
    if(i===b.length)return prior;
  }
  const result=new Attribute3D(tight(data),size);
  if(!prior)layouts.set(id,result);
  return result;
}
const tight=data=>data.byteLength>=data.buffer.byteLength*.98?data:data.slice();

export class Batch {
  // Write the final float precision only after construction and normal
  // calculation. Public views also support createGeometry3D(batch) for props.
  vertices=0; count=0;
  constructor(capacity=64){
    this.reserve(capacity);
  }
  reserve(capacity){
    const grow=(Type,size,old)=>{
      const data=new Type(size);
      if(old)data.set(old);
      return data;
    };
    this.capacity=capacity;
    this.pos=grow(Float32Array,capacity*3,this.pos);
    this.nrm=grow(Float32Array,capacity*3,this.nrm);
    this.tint=grow(Float32Array,capacity*3,this.tint);
    this.tex=grow(Float32Array,capacity*2,this.tex);
    // A polygon fan always has fewer than three indices per vertex.
    this.idx=grow(capacity>65535?Uint32Array:Uint16Array,capacity*3,this.idx);
  }
  get positions(){return this.pos.subarray(0,this.vertices*3)}
  get normals(){return this.nrm.subarray(0,this.vertices*3)}
  get colors(){return this.tint.subarray(0,this.vertices*3)}
  get uvs(){return this.tex.subarray(0,this.vertices*2)}
  get indices(){
    // createGeometry3D reads this property for every index it validates.
    if(this.indexView?.length!==this.count)this.indexView=this.idx.subarray(0,this.count);
    return this.indexView;
  }
  face(tone, points, uv=standard, normal=null) {
    const c=rgb(tone), base=this.vertices;
    this.vertices+=points.length;
    if(this.vertices>this.capacity)this.reserve(Math.max(this.vertices,this.capacity*2));
    let nx,ny,nz;
    if(normal){
      nx=normal[0];ny=normal[1];nz=normal[2];
    }else{
      const a=points[0],b=points[1],d=points[2];
      const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
      const u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2];
      nx=y*w-v*z;ny=z*u-w*x;nz=x*v-u*y;
      const k=1/(Math.hypot(nx,ny,nz)||1);
      nx*=k;ny*=k;nz*=k;
    }
    let j=base*3,k=base*2;
    for(let i=0;i<points.length;i++){
      const p=points[i];
      this.pos[j]=p[0];this.pos[j+1]=p[1];this.pos[j+2]=p[2];
      this.nrm[j]=nx;this.nrm[j+1]=ny;this.nrm[j+2]=nz;
      this.tint[j]=c[0];this.tint[j+1]=c[1];this.tint[j+2]=c[2];
      this.tex[k]=uv?uv[i][0]:0;this.tex[k+1]=uv?uv[i][1]:0;
      j+=3;k+=2;
      if(i>=2){
        this.idx[this.count++]=base;
        this.idx[this.count++]=base+i-1;
        this.idx[this.count++]=base+i;
      }
    }
  }
  // Join clockwise rings around +y, incl. weather-worn or irregular sections.
  band(tone,lower,upper) {
    for(let i=0;i<lower.length;i++) {
      const j=(i+1)%lower.length;
      this.face(tone,[lower[i],upper[i],upper[j],lower[j]]);
    }
  }
  column(tone,x,y,z,r,h,cap=r,sides=8,angle=0) {
    const a=[], b=[], base=y-h*.5, top=y+h*.5;
    for(let i=0;i<sides;i++){
      const yaw=angle+i*TAU/sides, c=Math.cos(yaw), s=Math.sin(yaw);
      a.push([x+c*r,base,z+s*r]);
      b.push([x+c*cap,top,z+s*cap]);
    }
    this.band(tone,a,b);
    this.face(tone,b.reverse(),null);
  }
  block(tone,x,y,z,w,h,d,yaw=0) {
    const c=Math.cos(yaw),s=Math.sin(yaw), a=[],b=[];
    for(const [u,v] of corners) {
      const px=x+(u*w*c+v*d*s)*.5, pz=z+(v*d*c-u*w*s)*.5;
      a.push([px,y-h*.5,pz]);
      b.push([px,y+h*.5,pz]);
    }
    this.band(tone,a,b);
    this.face(tone,b.reverse());
    this.face(tone,a);
  }
  bar(tone,a,b,r,t=r) {
    const dir=norm(sub(b,a)), l=norm(cross(dir,Math.abs(dir[1])>.95?[0,0,1]:[0,1,0]),r*.5);
    const m=norm(cross(l,dir),t*.5);
    this.band(tone,ring(a,l,m),ring(b,l,m));
  }
  mesh(parent,material,name,shadow=false) {
    if (!this.vertices) return;
    // Hand the engine a tight buffer. Large, nearly full streams can stay
    // in place. Copy the others once to release unused growth capacity.
    const geometry=new Geometry3D()
      .setAttribute('position',new Attribute3D(tight(this.positions),3))
      .setAttribute('uv',surface(material,'uv',this.uvs,2))
      .setAttribute('color',surface(material,'color',this.colors,3))
      .setIndex(this.vertices<=65535&&this.idx instanceof Uint32Array?new Uint16Array(this.indices):tight(this.indices))
      .setAttribute('normal',surface(material,'normal',this.normals,3));
    const mesh=new Mesh3D(geometry,material);
    mesh.name=name; mesh.castShadow=shadow; mesh.pickable=false;
    return parent.addChild(mesh);
  }
}

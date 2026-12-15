// Small indexed surfaces. A district, a boat or a whole stand of reeds is uploaded
// as one geometry. UV.x identifies the finish, UV.y is the profile coordinate.
import { Geometry3D, Attribute3D, Mesh3D, srgbToLinear } from '@egret/engine/world3d';

export const TAU = Math.PI * 2;
export const both = [-1, 1];
export const F = { timber: 0, tile: 1, wall: 2, leaf: 3, light: 4, silk: 5,
  land: 6, road: 7, window: 8, water: 9, stride: 10, fire: 11, hill: 12, livery: 13, bed: 14 };
const linear = Float32Array.from({length: 256}, (_, i) => srgbToLinear(i / 255));
export function tint(hex, amount) {
  return Math.min(255, (hex >> 16) * amount) << 16 |
    Math.min(255, (hex >> 8 & 255) * amount) << 8 | Math.min(255, (hex & 255) * amount);
}
export function random(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) >>> 8) / 16777216;
}

export function workshop() {
  // Grow in chunks during construction. Only the used ranges stay on the GPU.
  let capacity=512, cursor=0, n=0;
  let pos=new Float32Array(capacity*3), colors=new Float32Array(capacity*3);
  let uv=new Float32Array(capacity*2), indices=new Uint32Array(capacity*2);
  function grow(a){
    const b=new a.constructor(a.length*2);
    b.set(a);
    return b;
  }
  let ox = 0, oy = 0, oz = 0, c = 1, s = 0, scale = 1;
  function at(x, y, z, angle, make, size = 1) {
    const prev = [ox, oy, oz, c, s, scale];
    ox += scale * (c * x - s * z); oy += scale * y; oz += scale * (s * x + c * z);
    const a = Math.cos(angle), b = Math.sin(angle);
    [c, s] = [c * a - s * b, c * b + s * a];
    scale *= size;
    make();
    [ox, oy, oz, c, s, scale] = prev;
  }
  function point(x, y, z) {
    return [ox + scale * (c * x - s * z), oy + scale * y, oz + scale * (s * x + c * z)];
  }
  function vertex(v, color, finish) {
    const x = v[0], z = v[2];
    if(cursor===capacity) {
      capacity*=2;
      pos=grow(pos); colors=grow(colors); indices=grow(indices); uv=grow(uv);
    }
    const j=cursor*3, k=cursor*2;
    pos[j]=ox+scale*(c*x-s*z); pos[j+1]=oy+scale*v[1]; pos[j+2]=oz+scale*(s*x+c*z);
    uv[k]=finish; uv[k+1]=v[3]??0;
    colors[j]=linear[color>>16];colors[j+1]=linear[color>>8&255];colors[j+2]=linear[color&255];
    cursor++;
  }
  function tri(color, a, b, d, finish = 0) {
    const i=cursor;
    vertex(a, color, finish); vertex(b, color, finish); vertex(d, color, finish);
    indices[n++]=i;indices[n++]=i+1;indices[n++]=i+2;
  }
  function face(color, a, b, d, e, finish = 0) {
    const i=cursor;
    vertex(a, color, finish); vertex(b, color, finish); vertex(d, color, finish); vertex(e, color, finish);
    indices[n++]=i;indices[n++]=i+1;indices[n++]=i+2;
    indices[n++]=i;indices[n++]=i+2;indices[n++]=i+3;
  }
  function box(color, x, y, z, w, h, d, finish, closed = false) {
    const l=x-w/2, r=x+w/2, a=y-h/2, b=y+h/2, f=z+d/2, k=z-d/2;
    const A=[l,a,f], B=[r,a,f], C=[r,b,f], D=[l,b,f], E=[l,a,k], H=[l,b,k], G=[r,b,k], J=[r,a,k];
    face(color,A,B,C,D,finish); face(color,D,C,G,H,finish);
    face(color,E,A,D,H,finish); face(color,B,J,G,C,finish); face(color,J,E,H,G,finish);
    if (closed) face(color,E,J,B,A,finish);
  }
  // A tapered beam, pillar, vessel or mast. Ring axes follow the segment.
  function beam(color, a, b, r, end = r, sides = 4, finish = 0) {
    let x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2];
    const len = Math.hypot(x,y,z);
    if (len < .001) return;
    x /= len; y /= len; z /= len;
    const flat = Math.hypot(x,z), u = flat ? z/flat : 1, v = flat ? -x/flat : 0;
    let p, q;
    for (let i = 0; i <= sides; i++) {
      const angle = TAU * (i+.5) / sides, cs = Math.cos(angle), sn = Math.sin(angle);
      const dx = u*cs + y*v*sn, dy = (z*u - x*v)*sn, dz = v*cs - y*u*sn;
      const P=[a[0]+r*dx,a[1]+r*dy,a[2]+r*dz,a[3]], Q=[b[0]+end*dx,b[1]+end*dy,b[2]+end*dz,b[3]];
      if (i) {
        if (end) {
          face(color,p,P,Q,q,finish);
          if(end>1 || Math.abs(y)>.96) tri(color,b,q,Q,finish);
        } else tri(color,p,P,b,finish);
      }
      p=P; q=Q;
    }
  }
  function geometry() {
    const g = new Geometry3D();
    g.setAttribute('position',new Attribute3D(pos.slice(0,cursor*3),3));
    g.setAttribute('color',new Attribute3D(colors.slice(0,cursor*3),3));
    g.setAttribute('uv',new Attribute3D(uv.slice(0,cursor*2),2));
    g.setIndex(cursor>65535 ? indices.slice(0,n) : new Uint16Array(indices.subarray(0,n)));
    g.computeNormals();
    return g;
  }
  return { at, point, tri, face, box, beam, geometry };
}

export function put(scene, geometry, material, name, cast = true) {
  const mesh = new Mesh3D(geometry,material);
  mesh.name = name;
  mesh.castShadow = cast;
  scene.addChild(mesh);
  return mesh;
}

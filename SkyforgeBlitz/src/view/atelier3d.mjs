// Each rigid part becomes one indexed, vertex-painted mesh. The finish is stored
// in UV.x, so brass trim, leather and enamel can share the same draw.
import {
  Attribute3D, Geometry3D, Mesh3D, Object3D, createCustomShader3D,
  createStandardMaterial3D, createUnlitMaterial3D, linearColor3D
} from '@egret/engine/world3d';

export const TAU = Math.PI * 2;
export const gold = 0xd58527, gild = 0xffc86b, copper = 0xa64723, iron = 0x293041, ink = 0x171829;
const metal = new Set([gold, gild, copper, iron, 0x67788a, 0xabbac3]);
const cross = ([a,b,c], [x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const unit = a => {
  const m = Math.hypot(...a) || 1;
  return a.map(v => v/m);
};

export function joint(parent, x = 0, y = 0, z = 0) {
  const obj = new Object3D();
  obj.setPosition(x, y, z);
  parent.addChild(obj);
  return obj;
}

export function enamel() {
  const mat = createStandardMaterial3D({ vertexColors: true, roughness: 0.53, metallic: 0.12 });
  // A wide studio bounce and two glancing reflections on polished brass.
  mat.shader = createCustomShader3D({
    key: 'skyforge-enamel-v1',
    glsl: `
vec4 customFragment(vec4 base, vec3 p, vec3 n, vec2 uv) {
  float rim = pow(1.0 - clamp(abs(n.z), 0.0, 1.0), 3.0);
  float strip = pow(max(0.0, 1.0 - abs(n.y - 0.4)), 17.0);
  float glint = pow(max(dot(n, normalize(vec3(-0.42,0.5,0.79))),0.0), 68.0);
  vec3 c = base.rgb * (0.91 + uv.x * (strip * 0.85 + 0.15));
  c += rim * vec3(0.9,0.46,0.12) * (0.045 + 0.31 * max(0.0,-n.x));
  c += uv.x * (vec3(1.6,1.4,1.1) * glint + vec3(0.16,0.15,0.13) * strip);
  return vec4(c,base.a);
}`,
    wgsl: `
fn customFragment(base: vec4f, p: vec3f, n: vec3f, uv: vec2f) -> vec4f {
  let rim = pow(1.0 - clamp(abs(n.z), 0.0, 1.0), 3.0);
  let strip = pow(max(0.0, 1.0 - abs(n.y - 0.4)), 17.0);
  let glint = pow(max(dot(n, normalize(vec3f(-0.42,0.5,0.79))),0.0), 68.0);
  var c = base.rgb * (0.91 + uv.x * (strip * 0.85 + 0.15));
  c += rim * vec3f(0.9,0.46,0.12) * (0.045 + 0.31 * max(0.0,-n.x));
  c += uv.x * (vec3f(1.6,1.4,1.1) * glint + vec3f(0.16,0.15,0.13) * strip);
  return vec4f(c,base.a);
}`
  });
  return mat;
}

export const painted = () => createUnlitMaterial3D({ vertexColors: true });

export class Cast {
  constructor(detail = 1) {
    this.detail = detail;
    this.p = [];
    this.n = [];
    this.rgb = [];
    this.uv = [];
    this.idx = [];
  }

  vertex(x,y,z, nx,ny,nz, color, light = 1) {
    const k = this.p.length / 3;
    this.p.push(x,y,z);
    this.n.push(nx,ny,nz);
    const c = typeof color === 'number' ? linearColor3D(color) : color;
    this.rgb.push(c[0]*light, c[1]*light, c[2]*light);
    this.uv.push(metal.has(color) ? 1 : 0, 0);
    return k;
  }

  bridge(k, n) {
    for (let i=0; i<n; i++) {
      const a = k+i, b = k+(i+1)%n;
      this.idx.push(a,b,b+n, a,b+n,a+n);
    }
  }

  // Ellipsoid with optional roll. Gradient tint bakes a soft contact shadow.
  orb(c,x,y,z,w,h=w,d=w,roll=0,steps=12) {
    const n = Math.max(6,Math.round(steps*this.detail));
    const rows = Math.max(4,Math.round(n*0.62));
    const k = this.p.length / 3, co = Math.cos(roll), si = Math.sin(roll);
    for (let j=0; j<=rows; j++) {
      const t = (j/rows - 0.5)*Math.PI, v = Math.sin(t);
      for (let i=0; i<n; i++) {
        const a = i*TAU/n, u = Math.cos(t)*Math.cos(a), r = -Math.cos(t)*Math.sin(a);
        const nx = u/w, ny = v/h, nz = r/d, inv = 1/Math.hypot(nx,ny,nz);
        this.vertex(x+u*w*co-v*h*si,y+v*h*co+u*w*si,z+r*d,
          (nx*co-ny*si)*inv,(ny*co+nx*si)*inv,nz*inv,c,0.87+0.13*v);
      }
      if (j) this.bridge(k+(j-1)*n,n);
    }
  }

  // Cap both ends of a tapered tube swept between arbitrary points.
  rod(c, from, to, radius, end = radius, steps = 12) {
    const axis = to.map((v,i)=>v-from[i]);
    const len = Math.hypot(...axis);
    if (!len) return;
    const n = Math.max(5,Math.round(steps*this.detail)), k = this.p.length/3;
    const up = unit(axis), u = unit(cross(up, Math.abs(up[2])>0.9 ? [0,1,0] : [0,0,1]));
    const v = cross(up,u), slope = (radius-end)/len;
    for (let i=0; i<n; i++) {
      const a = i*TAU/n;
      const r = u.map((s,j)=>s*Math.cos(a)+v[j]*Math.sin(a));
      const side = unit(r.map((s,j)=>s+up[j]*slope));
      const p = from.map((s,j)=>s+radius*r[j]), q = to.map((s,j)=>s+end*r[j]);
      this.vertex(...p,...side,c,0.86);
      this.vertex(...q,...side,c);
      this.vertex(...p,-up[0],-up[1],-up[2],c,0.82);
      this.vertex(...q,...up,c);
      const a0 = k+i*4, a1 = k+((i+1)%n)*4;
      this.idx.push(a0,a1,a1+1, a0,a1+1,a0+1);
      if (i && i<n-1) this.idx.push(k+2,a1+2,a0+2, k+3,a0+3,a1+3);
    }
  }

  // A convex XY plate with authored bevel highlights around the edge.
  plate(c, poly, z, depth) {
    let area = 0;
    for (let i=0; i<poly.length; i++) {
      const [x,y] = poly[i], [a,b] = poly[(i+1)%poly.length];
      area += x*b-y*a;
    }
    if (area<0) poly = poly.slice().reverse();
    const k = this.p.length/3;
    for (let i=0; i<poly.length; i++) {
      const [x,y] = poly[i], [a,b] = poly[(i+1)%poly.length];
      const norm = unit([b-y,x-a,0]), l = z-depth/2, h = z+depth/2;
      this.vertex(x,y,h,0,0,1,c);
      this.vertex(x,y,l,0,0,-1,c);
      this.vertex(x,y,l,...norm,c,0.6);
      this.vertex(a,b,l,...norm,c,0.6);
      this.vertex(a,b,h,...norm,c);
      this.vertex(x,y,h,...norm,c);
      const m = k+i*6;
      this.idx.push(m+2,m+3,m+4, m+2,m+4,m+5);
      if (i>1) this.idx.push(k,m-6,m,k+1,m+1,m-5);
    }
  }

  box(c,x,y,z,w,h,d,angle=0) {
    const co = Math.cos(angle)/2, si = Math.sin(angle)/2;
    this.plate(c,[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>
      [x+a*co-b*si,y+b*co+a*si]),z,d);
  }

  mesh(parent, material, shadow = false) {
    const geo = new Geometry3D();
    for (const [name, list, size] of [
      ['position',this.p,3],['normal',this.n,3],['color',this.rgb,3],['uv',this.uv,2]
    ]) geo.setAttribute(name, new Attribute3D(new Float32Array(list),size));
    geo.setIndex(this.p.length/3>65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx));
    const obj = new Mesh3D(geo,material);
    obj.castShadow = shadow;
    obj.receiveShadow = shadow;
    parent.addChild(obj);
    return obj;
  }
}

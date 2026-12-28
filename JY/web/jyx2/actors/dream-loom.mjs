import { Attribute3D, Bone3D, Object3D, Skeleton3D, Mesh3D, createGeometry3D } from '@egret/engine/world3d';
import { surfaceMaterial, releaseSurface } from './dream-surfaces.mjs';

export const turn = 2 * Math.PI;
export const sides = [-1, 1];
export const side = s => s < 0 ? 'Right' : 'Left';
export const mix = (a,b,t) => a + (b-a)*t;
export const clamp = t => Math.max(0, Math.min(1,t));
export const smooth = t => clamp(t) ** 2 * (3 - 2*clamp(t));
export const blend = (a,b,t) => t <= 0 ? a : t >= 1 ? b : [a,b,t];
export const jade = 0x68b9aa, porcelain = 0xf4e7ca, leather = 0x362b32;
export function dye(a,b,t) {
  return (Math.round(mix(a>>16,b>>16,t))<<16) |
    (Math.round(mix(a>>8&255,b>>8&255,t))<<8) | Math.round(mix(a&255,b&255,t));
}
const linear = Array.from({length:256}, (_,i) => i < 11 ? i/3294.6 : ((i/255+.055)/1.055)**2.4);

const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function unit(v) {
  const length = Math.hypot(...v) || 1;
  return v.map(c => c/length);
}
export function curve(points,t) {
  const f = clamp(t)*(points.length-1);
  const i = Math.min(points.length-2,Math.floor(f)), k = f-i;
  const a = points[i-1] ?? points[i], b = points[i], c = points[i+1], d = points[i+2] ?? c;
  return b.map((v,j) => v + .5*k*(c[j]-a[j]+k*(2*a[j]-5*v+4*c[j]-d[j]+k*(3*(v-c[j])+d[j]-a[j]))));
}

// All tailoring and joint landmarks are in centimetres, in the same bind space.
// Only the output vertices, joints and translation tracks are converted to metres.
export function loom(name,scale,reserve=false) {
  const scene = new Object3D(), bones = [], anchors = {}, index = {};
  scene.name = name;
  const positions = [], colors = [], uvs = [], weights = [], joints = [];
  const panels = new Map();
  // Unorm16 keeps subtle dark gradients. Store joint influences in an exact
  // partition of 255 so decoded weights always sum to one on both backends.
  const pigment = value => Math.round(clamp(value)*65535);
  let partition = reserve ? 'reserve' : 'cloth';
  function surface(name) { partition = name; }
  function joint(name,parent,x,y,z) {
    const bone = new Bone3D(), [px,py,pz] = anchors[parent] ?? [0,0,0];
    bone.name = name;
    bone.setPosition((x-px)*scale,(y-py)*scale,(z-pz)*scale);
    (bones[index[parent]] ?? scene).addChild(bone);
    anchors[name] = [x,y,z];
    index[name] = bones.length;
    bones.push(bone);
  }

  // Sample each surface once. Weld the circumferential seam, but retain separate
  // normals where the cloth turns back at a hem, embroidery or a raised ridge.
  function grid(cols,rows,sample,wrap=true,flip=false) {
    if (!panels.has(partition)) panels.set(partition, []);
    const indices = panels.get(partition);
    const width = wrap ? cols : cols+1;
    for (let j=0; j<=rows; j++) {
      const start = positions.length/3;
      for (let i=0; i<width; i++) {
        const [[x,y,z],color,skin,light=1] = sample(i/cols,j/rows,i,j);
        positions.push(x*scale,y*scale,z*scale);
        // A continuous bind-space projection avoids a torn texture on the
        // welded seam. Bias the side and top planes away from zero area.
        uvs.push((x+.63*z)/16,(y+.29*z)/16);
        colors.push(pigment(linear[color>>16]*light),pigment(linear[color>>8&255]*light),pigment(linear[color&255]*light));
        if (typeof skin === 'string') {
          joints.push(index[skin],0,0,0);
          weights.push(255,0,0,0);
        } else {
          const [a,b,t,c,d=0] = skin;
          joints.push(index[a],index[b],index[c] ?? 0,0);
          const outer = Math.round(d*255), inner = Math.round(t*(255-outer));
          weights.push(255-outer-inner,inner,outer,0);
        }
        if (j && i<cols) {
          const a=start+i,b=start+(i+1)%width;
          if (flip) indices.push(a-width,a,b-width,b-width,a,b);
          else indices.push(a-width,b-width,a,b-width,b,a);
        }
      }
    }
  }

  // Section: y, width radius, depth radius, z, x, occlusion, optional dye.
  function loft(sections,color,skin,n=16,shape) {
    grid(n,sections.length-1,(u,t,i,j) => {
      const [y,w,d,z=0,x=0,l=1,c=color] = sections[j], a=turn*u;
      const p=[x+w*Math.sin(a),y,z+d*Math.cos(a)];
      const bind = typeof skin === 'function' ? skin(y,t,a) : skin;
      return shape ? shape(p,a,j,c,bind,l) : [p,c,bind,l];
    },true,sections[0][0]>sections.at(-1)[0]);
  }
  function jewel(x,y,z,w,h,d,color,skin,n=8,rows=5) {
    grid(n,rows,(u,v) => {
      const a=u*turn,b=(v-.5)*3.105,r=Math.cos(b);
      return [[x+w*r*Math.sin(a),y+h*Math.sin(b),z+d*r*Math.cos(a)],color,skin,.68+.43*v];
    });
  }
  // Parallel-transport an elliptical section along a spline. A broad section
  // forms a lock of hair, a narrow section forms piping or an ink stroke.
  function strand(path,color,skin,n=6,steps=(path.length-1)*2,depth=1,axis=[0,0,1]) {
    let across,front,p;
    grid(n,steps,(u,t,i) => {
      if (!i) {
        p = curve(path,t);
        const l=curve(path,t-.002), r=curve(path,t+.002);
        const tangent=unit([r[0]-l[0],r[1]-l[1],r[2]-l[2]]);
        if (!front && Math.abs(tangent[0]*axis[0]+tangent[1]*axis[1]+tangent[2]*axis[2])>.98) axis=[1,0,0];
        across=unit(cross(tangent,front ?? axis));
        front=unit(cross(across,tangent));
      }
      const a=u*turn, w=Math.max(.008,p[3]), x=w*Math.sin(a), z=w*depth*Math.cos(a);
      const pos=[p[0]+across[0]*x+front[0]*z,p[1]+across[1]*x+front[1]*z,p[2]+across[2]*x+front[2]*z];
      const bind=typeof skin==='function' ? skin(t,p) : skin;
      return [pos,typeof color==='function' ? color(t,u) : color,bind,.88+.18*Math.cos(a)+.09*Math.sin(a)];
    });
  }

  function finish(animations) {
    const indices = new Uint16Array([...panels.values()].reduce((n, panel) => n+panel.length, 0));
    let offset = 0;
    for (const panel of panels.values()) { indices.set(panel,offset); offset+=panel.length; }
    const geometry = createGeometry3D({positions,indices,uvs});
    geometry.setAttribute('color',new Attribute3D(Uint16Array.from(colors),3,true));
    geometry.setAttribute('joints', new Attribute3D(Uint8Array.from(joints),4));
    geometry.setAttribute('weights', new Attribute3D(Uint8Array.from(weights),4,true));
    const materials = [];
    let start = 0;
    for (const [name, panel] of panels) {
      if (panels.size > 1) geometry.addGroup(start,panel.length,materials.length);
      materials.push(surfaceMaterial(name));
      start += panel.length;
    }
    const material = materials.length === 1 ? materials[0] : materials;
    const mesh=scene.addChild(new Mesh3D(geometry,material));
    mesh.name = name+' · 彩塑';
    scene.updateWorldMatrices();
    mesh.bind(new Skeleton3D(bones));
    mesh.skeleton.update(-2);
    return template(scene,animations,geometry,materials);
  }
  return {surface,joint,grid,loft,jewel,strand,finish,scale,anchors};
}

// Keep the disposer outside the builder's closure: a live template needs only
// the packed buffers, never the temporary JS arrays used to construct them.
function template(scene,animations,geometry,materials) {
  return {scene,animations,dispose() {
    try { geometry.dispose(); }
    finally { materials.forEach(releaseSurface); }
  }};
}

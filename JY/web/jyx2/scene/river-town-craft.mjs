import { Mesh3D, colorFromHex, createGeometry3D, createLambertMaterial3D } from '@egret/engine/world3d';

export const signs = [-1, 1];
export const ink = 0x23313b, tile = 0x415766, celadon = 0x758d91, frost = 0xacb9af;
export const shade = 0x39242a, wood = 0x774233, red = 0xb8442b, bronze = 0xba7847, gold = 0xf5c780;
export const rock = 0x555e63, stone = 0x929b9c, chalk = 0xd2cfc1;
export const mix = (a, b, t) => a + (b - a) * t;
export const polar = (angle, radius, y) => [radius * Math.sin(angle), y, radius * Math.cos(angle)];

// GLB bounds already use Float32. For higher precision inputs round an
// outward endpoint one representable step inward before filling the buffer.
function endpoint(value, direction) {
  const f = new Float32Array([value]);
  if ((f[0]-value)*direction < 0) {
    const bits = new Uint32Array(f.buffer);
    bits[0] += value < 0 ? -direction : direction;
  }
  return f[0];
}

// Author in local carpentry units. Bake the fit before computing normals so
// that a thin wall and a tall tower can use the very same construction tools.
export function workshop() {
  const positions = [], indices = [], colors = [], palette = new Map();
  function vertex([x, y, z], tone) {
    let rgb = palette.get(tone);
    if (!rgb) {
      rgb = colorFromHex([], tone);
      palette.set(tone, rgb);
    }
    colors.push(...rgb);
    positions.push(x, y, z);
    return positions.length / 3 - 1;
  }
  function join(a, b, c, d) {
    indices.push(a, b, c);
    if (d !== undefined) indices.push(a, c, d);
  }
  function face(a, b, c, d, base, top = base) {
    join(vertex(a, base), vertex(b, base), vertex(c, top), d ? vertex(d, top) : undefined);
  }
  function box(x, y, z, width, height, depth, tone, foot = tone, bottom = false) {
    const l = x-width/2, r = x+width/2, f = z+depth/2, b = z-depth/2, h = y+height;
    face([l,h,f], [r,h,f], [r,h,b], [l,h,b], tone);
    if (!height) return;
    face([l,y,f], [r,y,f], [r,h,f], [l,h,f], foot, tone);
    face([r,y,b], [l,y,b], [l,h,b], [r,h,b], foot, tone);
    face([l,y,b], [l,y,f], [l,h,f], [l,h,b], foot, tone);
    face([r,y,f], [r,y,b], [r,h,b], [r,h,f], foot, tone);
    if (bottom) face([l,y,b], [r,y,b], [r,y,f], [l,y,f], foot);
  }
  // Radius zero closes a profile with a fan, avoiding coincident pole vertices.
  function turn(x, y, z, count, rings, phase = 0) {
    let last, apex;
    for (const [h, radius, tone] of rings) {
      const row = positions.length / 3;
      if (!radius) vertex([x,y+h,z], tone);
      else for (let i=0; i<count; i++) {
        const a = phase + i*2*Math.PI/count;
        vertex([x+radius*Math.sin(a),y+h,z+radius*Math.cos(a)], tone);
      }
      if (last !== undefined) for (let i=0; i<count; i++) {
        const j = (i+1)%count;
        if (apex) join(last,row+j,row+i);
        else if (!radius) join(last+i,last+j,row);
        else join(last+i,last+j,row+j,row+i);
      }
      last = row;
      apex = !radius;
    }
  }
  // A strip of timber following an arbitrary straight rail in plan.
  function beam(a, b, width, height, tone, foot = tone) {
    const dx = b[0]-a[0], dz = b[2]-a[2], k = width / (2*Math.hypot(dx,dz));
    const at = ([x,y,z], side, h) => [x-side*k*dz, y+h, z+side*k*dx];
    for (const s of signs) {
      const [p,q] = s > 0 ? [a,b] : [b,a];
      face(at(p,s,0), at(q,s,0), at(q,s,height), at(p,s,height), foot, tone);
    }
    face(at(a,1,height), at(b,1,height), at(b,-1,height), at(a,-1,height), tone);
  }

  function finish(name, bounds) {
    for (let axis=0; axis<3; axis++) {
      const lo = endpoint(bounds[axis],1), hi = endpoint(bounds[axis+3],-1);
      let min = Infinity, max = -Infinity;
      for (let i=axis; i<positions.length; i+=3) {
        min = Math.min(min, positions[i]);
        max = Math.max(max, positions[i]);
      }
      for (let i=axis; i<positions.length; i+=3) {
        positions[i] = positions[i] === max ? hi : mix(lo, hi, (positions[i]-min)/(max-min));
      }
    }
    const geometry = createGeometry3D({ positions, indices, colors });
    const material = createLambertMaterial3D({ vertexColors:true, side:'double' });
    const mesh = new Mesh3D(geometry, material);
    mesh.name = name;
    mesh.pickable = false;
    return mesh;
  }
  return { vertex, join, face, box, turn, beam, finish };
}

// Coordinates along an outward-facing facade, starting at its centre.
export function facade(b, x, z, angle = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const at = (u, h, d = 0) => [x+c*u+s*d, h, z-s*u+c*d];
  function panel(u, h, d, w, height, foot, top = foot) {
    b.face(at(u-w/2,h,d), at(u+w/2,h,d), at(u+w/2,h+height,d), at(u-w/2,h+height,d), foot, top);
  }
  function lozenge(u, h, d, w, height, tone) {
    b.face(at(u-w,h,d), at(u,h-height,d), at(u+w,h,d), at(u,h+height,d), tone);
  }
  return { at, panel, lozenge };
}

export function lamp(b, x, y, z, r) {
  b.turn(x,y,z,6, [
    [-2.05*r,.08*r,red], [-1.28*r,.15*r,red], [-1.1*r,.47*r,bronze],
    [-.72*r,.9*r,0xec5725], [.2*r,r,0xffd776], [.91*r,.73*r,0xff8136],
    [1.07*r,.38*r,bronze], [1.58*r,.09*r,shade],
  ]);
}

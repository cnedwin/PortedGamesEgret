import { Mesh3D, colorFromHex, createGeometry3D, createLambertMaterial3D } from '@egret/engine/world3d';

export const turn = 2 * Math.PI;
export const along = (p, d, s) => [p[0]+s*d[0], p[1]+s*d[1], p[2]+s*d[2]];
const delta = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function unit(v) {
  const d = Math.hypot(...v);
  return [v[0]/d, v[1]/d, v[2]/d];
}

// Fit the silhouette in source space. For trees keep the centre of the foot
// at its measured fraction of the old box, even with a one-sided crown.
function fit(points, guides, box, foot) {
  for (const axis of [0,2,1]) {
    let lo = Infinity, hi = -Infinity, left = Infinity, right = -Infinity;
    for (const p of points) {
      lo = Math.min(lo, p[axis]);
      hi = Math.max(hi, p[axis]);
      if (foot && p[1] === 0) {
        left = Math.min(left,p[axis]);
        right = Math.max(right,p[axis]);
      }
    }
    // Solve for the pivot that sends the midpoint of the foot's two
    // extremes to the requested fraction after both half-spans are scaled.
    const pivot = !foot || axis === 1 ? undefined
      : (2*foot[axis/2]-right/hi)/(2-left/lo-right/hi);
    const a = box[axis], b = box[axis+3];
    for (const [i,p] of points.entries()) {
      const x = p[axis];
      const t = pivot === undefined ? (x-lo)/(hi-lo)
        : x < 0 ? pivot*(1-x/lo) : pivot + (1-pivot)*x/hi;
      if (guides[i]) {
        const span = pivot === undefined ? hi-lo : x < 0 ? -lo/pivot : hi/(1-pivot);
        guides[i][axis] *= span/(b-a);
      }
      // Engine boxes are float32. Round synthetic double bounds inward too.
      let value = Math.fround(a + (b-a)*t);
      if (value < a) value = Math.fround(a + Math.abs(a)*1e-7);
      if (value > b) value = Math.fround(b - Math.abs(b)*1e-7);
      p[axis] = value;
    }
  }
}

// Split sharp folds after fitting so normals agree with the actual triangles.
// A long cliff face must not drown out the small ledge that meets it.
function shade(points, tones, guides, faces, crease) {
  const groups = points.map(() => []);
  const positions = [], colors = [], indices = [], normals = [];
  const radial = guides.map(v => v && unit(v));
  for (let i=0; i<faces.length; i+=3) {
    const a = points[faces[i]], b = points[faces[i+1]], c = points[faces[i+2]];
    const n = unit(cross(delta(b,a), delta(c,a)));
    for (let k=i; k<i+3; k++) {
      const id = faces[k];
      const list = groups[id];
      // A tapered limb has an analytic normal. Keep the flat root cap and
      // the inside of tight bends separate from the smooth bark.
      const guide = radial[id];
      const smooth = guide && dot(guide,n) > .1;
      let group = list.find(g => g.smooth === smooth && (smooth || dot(g.first,n) >= crease));
      if (!group) {
        group = { first:n, sum:smooth ? guide : [0,0,0], smooth, index:positions.length/3 };
        list.push(group);
        positions.push(...points[id]);
        colors.push(...tones[id]);
      }
      if (!smooth) group.sum = along(group.sum,n,1);
      indices.push(group.index);
    }
  }
  for (const list of groups) for (const {index,sum} of list) {
    const n = unit(sum);
    for (let i=0; i<3; i++) normals[3*index+i] = n[i];
  }
  return createGeometry3D({ positions, colors, indices, normals });
}

export function form() {
  const points = [], tones = [], guides = [], faces = [];
  function vertex(p, hex, light = 1, guide) {
    const rgb = colorFromHex([],hex);
    guides.push(guide);
    tones.push(rgb.map(v => Math.min(1,v*light)));
    return points.push(p)-1;
  }
  function triangle(a,b,c) { faces.push(a,b,c); }
  // Rings advance from +X towards +Z. Wind the outer wall and lid outwards.
  function join(low, high, gap = -1) {
    for (let i=0; i<low.length; i++) {
      if (i === gap) continue;
      const j = (i+1)%low.length;
      triangle(low[i],high[i],high[j]);
      triangle(low[i],high[j],low[j]);
    }
  }
  function cap(ring, center, top = true) {
    for (let i=0; i<ring.length; i++) {
      const a = ring[i], b = ring[(i+1)%ring.length];
      if (top) triangle(a,center,b);
      else triangle(a,b,center);
    }
  }
  function finish(name, bounds, foot, crease = .36) {
    fit(points,guides,bounds,foot);
    const geometry = shade(points,tones,guides,faces,crease);
    const material = createLambertMaterial3D({ name, side:'double', vertexColors:true });
    const mesh = new Mesh3D(geometry,material);
    mesh.name = name;
    mesh.pickable = false;
    return mesh;
  }
  return { vertex, triangle, join, cap, finish };
}

// Carry one radial axis along the bent limb to avoid twisting across a fork.
// The first cross section of a rooted trunk sits flat on the ground.
export function limb(b, path, sides = 3) {
  let axis, ring;
  for (let i=0; i<path.length; i++) {
    const [x,y,z,r,color] = path[i];
    const p = [x,y,z];
    if (r === 0) {
      b.cap(ring,b.vertex(p,color));
      break;
    }
    const tangent = y === 0 && i === 0 ? [0,1,0]
      : unit(delta(path[i+1] ?? p, path[i-1] ?? p));
    axis ??= Math.abs(tangent[0]) > .8 ? [0,0,1] : [1,0,0];
    const lateral = unit(cross(axis,tangent));
    axis = cross(tangent,lateral);
    const slope = (r-path[i+1][3])/Math.hypot(...delta(path[i+1],p));
    const next = [];
    for (let j=0; j<sides; j++) {
      const a = turn*j/sides+.36;
      const outward = along(axis.map(x => x*Math.cos(a)),lateral,Math.sin(a));
      const normal = along(outward,tangent,slope);
      next.push(b.vertex(along(p,outward,r),color,j === 0 ? 1.24 : j === 1 ? .75 : 1,normal));
    }
    if (ring) b.join(ring,next);
    else if (y === 0) b.cap(next,b.vertex(p,color),false);
    ring = next;
  }
}

// Each scallop has a long outer spray and a shorter cleft. The upper ring
// follows the sprays while a separate dark belly meets the branch below.
export function crown(b, p, width, depth, height, angle, lobes, palette, seed, snow = false) {
  const [shade,leaf,lit,gleam] = palette;
  const [x,y,z] = p, c = Math.cos(angle), s = Math.sin(angle);
  function at(u,v,h) {
    return [x+c*u*width-s*v*depth, y+(h+u*.19-v*.09)*height, z+s*u*width+c*v*depth];
  }
  const rim = [], shoulder = [];
  for (let i=0; i<2*lobes; i++) {
    const wave = Math.sin(seed+2.31*i);
    const a = (i+.14*wave)*Math.PI/lobes;
    const u = Math.cos(a), v = Math.sin(a);
    const r = (i%2 ? .74 : 1.03) + .12*Math.cos(i*1.75+seed);
    const lift = .21*wave + (i%2 ? .12 : -.13);
    rim.push(b.vertex(at(u*r,v*r,lift), i%2 ? shade : leaf,.95+.24*wave));
    if (i%2 === 0) {
      const h = snow ? .76+.13*wave : .58+.13*wave;
      shoulder.push(b.vertex(at(h*u-.09,h*v,.55+lift*.8),
        wave > .49 ? gleam : lit, .96+.2*Math.cos(seed-i)));
    }
  }
  const bottom = b.vertex(at(-.17,.05,-.61),shade,.72);
  const peak = b.vertex(at(-.16,.12,1.03),gleam);
  b.cap(rim,bottom,false);
  b.cap(shoulder,peak);
  for (let i=0; i<lobes; i++) {
    const j = (i+1)%lobes;
    const a = rim[2*i], cleft = rim[2*i+1], c = rim[2*j];
    b.triangle(a,shoulder[i],cleft);
    b.triangle(cleft,shoulder[i],shoulder[j]);
    b.triangle(cleft,shoulder[j],c);
  }
}

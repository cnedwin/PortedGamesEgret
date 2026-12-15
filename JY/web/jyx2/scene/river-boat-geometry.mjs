import { Mesh3D, colorFromHex, createGeometry3D, createLambertMaterial3D } from '@egret/engine/world3d';

const cross = ([a,b,c], [x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];
const unit = v => {
  const length = Math.hypot(...v);
  return v.map(x => x / length);
};

// Keep the mesh transform at identity. Fit before normal generation so even
// the shallow draft of the moored boat gets the correct surface normals.
function fitPositions(positions, bounds) {
  for (let k = 0; k < 3; k++) {
    let lo = Infinity, hi = -Infinity;
    for (let i = k; i < positions.length; i += 3) {
      lo = Math.min(lo, positions[i]);
      hi = Math.max(hi, positions[i]);
    }
    const scale = (bounds[k+3] - bounds[k]) / (hi - lo);
    for (let i = k; i < positions.length; i += 3) {
      positions[i] = bounds[k] + (positions[i] - lo) * scale;
    }
  }
}

// Share vertices within a curved surface, split them at a hard chine or seam.
// UVs also distinguish plain trim (-1), lamp paper (-2) and streamers (-3)
// from the sail (0..1) and the grain running along each plank (2..6).
export function boatBuilder() {
  const positions = [], colors = [], uvs = [], indices = [];
  const palette = new Map();
  function vertex(p, tone, u = -1, v = 0) {
    if (!palette.has(tone)) palette.set(tone, colorFromHex([], tone));
    positions.push(...p);
    colors.push(...palette.get(tone));
    uvs.push(u, v);
  }
  function patch(cols, rows, sample, reverse = false, wrap = false) {
    const base = positions.length / 3, stride = wrap ? cols : cols + 1;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) vertex(...sample(i, j));
      if (!j) continue;
      for (let i = 0; i < cols; i++) {
        const a = base + (j-1)*stride + i, b = a + (i+1 === stride ? 1-stride : 1);
        if (reverse) indices.push(a, a+stride, b, b, a+stride, b+stride);
        else indices.push(a, b, a+stride, b, b+stride, a+stride);
      }
    }
  }
  function face(a,b,c,d,tone,top = tone) {
    const i = positions.length/3;
    vertex(a,tone);
    vertex(b,tone);
    vertex(c,top);
    vertex(d,top);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function triangle(a,b,c,tone) {
    const i = positions.length/3;
    vertex(a,tone);
    vertex(b,tone);
    vertex(c,tone);
    indices.push(i,i+1,i+2);
  }
  // Transport the section frame along each spar, including bent battens.
  function spar(path, radius, tone, sides = 5, endRadius = radius, capped = false) {
    const last = path.length-1;
    const ends = capped ? [[],[]] : undefined;
    let across, around, r;
    patch(sides, last, (i,j) => {
      const p = path[j];
      if (!i) {
        const a = path[Math.max(0,j-1)], b = path[Math.min(last,j+1)];
        const forward = unit(b.map((x,k) => x-a[k]));
        across ??= Math.abs(forward[1]) > .9 ? [1,0,0] : [0,1,0];
        around = unit(cross(forward, across));
        across = cross(around, forward);
        r = radius + (endRadius-radius)*j/last;
      }
      const angle = i*2*Math.PI/sides, c = r*Math.cos(angle), s = r*Math.sin(angle);
      const point = p.map((x,k) => x + c*across[k] + s*around[k]);
      if (ends && (!j || j === last)) ends[j ? 1 : 0].push(point);
      return [point, tone];
    }, false, true);
    if (ends) {
      for (const ring of [ends[0].reverse(),ends[1]]) {
        for (let i=2; i<sides; i++) triangle(ring[0],ring[i-1],ring[i],tone);
      }
    }
  }
  function beam(a,b,r,tone,sides,tip,capped) {
    spar([a,b],r,tone,sides,tip,capped);
  }
  function geometry(bounds) {
    if (bounds) fitPositions(positions, bounds);
    return createGeometry3D({ positions, colors, indices, uvs: bounds ? undefined : uvs });
  }
  return { patch, face, triangle, spar, beam, geometry };
}

const dark = 0x482821, cedar = 0x9d5733, lacquer = 0x943820, gold = 0xe2ae62;
const planks = [0xb57b49, 0xc28a54, 0xad7042, 0xba8050, 0xd19a60];

// A broad counter stern, round bilges and a fine entry at +Z. Each station
// carries the same offsets for the outside, cap, inner wall and laid deck.
function station(t) {
  const q = t*t;
  const width = .793 * (1 - .35*q - (t > 0 ? .59 : .271)*q*q);
  const rise = t > 0 ? .27 * Math.max(0,(t-.50)*2)**2 : .14 * Math.max(0,(-t-.7)/.3)**2;
  return { z: 1.75*t, width, rise };
}

export function buildHull(b, open = false) {
  const n = open ? 12 : 18;
  const frames = Array.from({ length: n+1 }, (_,i) => station(2*i/n-1));
  const floor = open ? -.005 : .32, inside = open ? .72 : .89;
  const section = [
    // Half breadth, height, lower and upper colour of the next strake.
    [.12,-.39,0x241d1c,0x392622], [.62,-.24,0x332222,0x69372a],
    [.86,-.06,0x3d2923,0x7a442c], [.93,.075,dark,cedar],
    [.965,.177,0x642f20,0xb76b39], [.99,.287,0x3c2823,0x482b20],
    [1,.319,0xaa6938,gold], [1.009,.345,0x762c20,lacquer],
    [1.009,.407,0xa16a3e,0xffd087], [.91,.424,0x663525,dark],
    [inside,floor],
  ];
  const inner = section.length-1;
  const point = (i,side,k) => {
    const { width, rise, z } = frames[i];
    const [x,y] = section[k];
    return [side*x*width, y+rise, z];
  };
  for (let k = 0; k < inner; k++) {
    for (const side of [-1,1]) {
      b.patch(n,1,(i,j) => {
        const p = point(i,side,k+j);
        return [p,section[k][2+j],4+p[2],k+j];
      }, side > 0);
    }
  }
  b.patch(n,1,(i,j) => [point(i,1-2*j,0),dark]);
  // Close the two ends up to the deck, including the sloping inner faces.
  for (const i of [0,n]) {
    const top = open ? 2 : 6;
    b.patch(1,top,(j,k) => [point(i,2*j-1,k),section[k][2]], !i);
    const at = (side,k) => point(i,side,k);
    const left = at(-1,inner), right = at(1,inner);
    b.face(at(-1,top),at(1,top),right,left,dark,cedar);
    for (const side of [-1,1]) {
      for (let k = top; k < inner-1; k++) b.triangle(at(side,inner),at(side,k),at(side,k+1),lacquer);
    }
  }
  const boards = open ? 6 : 10;
  for (let k = 0; k < boards; k++) {
    b.patch(n,1,(i,j) => {
      const { width, rise, z } = frames[i];
      const x = inside * width * (2*(k+j)/boards - 1);
      return [[x, floor+rise, z], planks[k%planks.length], 4+z, k+j];
    });
  }
  if (open) return;
  const port = [];
  for (const side of [-1,1]) {
    // Timber knees support a raised handrail, leaving the foredeck open.
    const rail = side < 0 ? port : [];
    for (let i = 1; i <= n-2; i++) {
      const { width, z, rise } = frames[i], x = side*width*.955;
      const y = .532+rise+.031*Math.cos(z*3.2);
      rail.push([x,y,z]);
      if ((i-1)%3 === 0) b.beam([x,.406+rise,z],[x,y,z],.026,cedar,6);
    }
    b.spar(rail,.027,0xbc6632,6,.027,true);
  }
  b.beam([-.299,.553,-1.75],[.299,.553,-1.75],.034,cedar,6,.034,true);
  b.spar([[0,.245,1.747],[0,.59,1.75],[0,.723,1.74],[0,.817,1.684]],.048,lacquer,7,.031);
  b.beam([0,.778,1.708],[0,.83,1.677],.042,gold,7,.026,true);
  return { aft:port[6], fore:port.at(-1) };
}

// A low open ferry with three thwarts, a sculling oar and a coiled painter.
export function buildMooredBoat(bounds) {
  const b = boatBuilder();
  buildHull(b,true);
  for (const z of [-.96,-.19,.72]) {
    const w = station(z/1.75).width*.88;
    const a = [-w,.253,z-.103], c = [w,.253,z+.103];
    b.face(a,[-w,.253,c[2]],c,[w,.253,a[2]],0xbc814c,0xe2ae70);
    for (const d of [-1,1]) {
      const v = z+d*.103;
      b.face([-w,.189,v],[w,.189,v],[w,.253,v],[-w,.253,v],dark,cedar);
    }
  }
  b.beam([-.48,.29,-1.12],[.28,.29,.88],.032,0xd8a65e,6,.043,true);
  b.patch(2,3,(i,j) => {
    const r = [.036,.093,.086,.064][j], x = [.28,.30,.338,.32][j];
    return [[x+r*(i-1),i === 1 ? .32 : .28,[.86,.97,1.17,1.23][j]],i === 1 ? gold : cedar];
  });
  const coil = Array.from({length: 25},(_,i) => {
    const a = .58*i, r = .046 + i*.004;
    return [.17+Math.cos(a)*r,.273,-.96+Math.sin(a)*r*.61];
  });
  b.spar(coil,.016,0xe8c68b,4);
  const mesh = new Mesh3D(b.geometry(bounds),createLambertMaterial3D({ vertexColors:true, side:'double' }));
  mesh.name = 'boat';
  return mesh;
}

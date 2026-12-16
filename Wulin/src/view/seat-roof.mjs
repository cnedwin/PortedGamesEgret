// The four pitches meet at the same sampled hip line. Edge courses, timber
// soffits and ridge caps follow that line, including the lift at the corners.
import { Mesh3D, Object3D, createGeometry3D } from '@egret/engine/world3d';
import { BOX, TAPER, SPIKE, TOON, beam, model, rgb, shade } from './shapes.mjs';

function panelMesh() {
  const positions = [], normals = [], colors = [], uvs = [], indices = [];
  function panel(nx, ny, sample, pigment, tiles = false) {
    const start = positions.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny, p = sample(u, v);
      const a = sample(Math.max(0, u - .001), v), b = sample(Math.min(1, u + .001), v);
      const c = sample(u, Math.max(0, v - .001)), d = sample(u, Math.min(1, v + .001));
      const x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2];
      const dx = d[0]-c[0], dy = d[1]-c[1], dz = d[2]-c[2];
      const X = y*dz-z*dy, Y = z*dx-x*dz, Z = x*dy-y*dx, length = Math.hypot(X,Y,Z) || 1;
      positions.push(...p);
      normals.push(X / length, Y / length, Z / length);
      colors.push(...rgb(pigment(u, v)));
      // Local UVs orient the tile channels downhill on *each* pitch.
      uvs.push((Math.abs(x) > Math.abs(z) ? p[0] : p[2]) * .62, tiles ? v * ny * .34 : p[1] * .62);
      if (i && j) {
        const k = start + j * (nx + 1) + i;
        indices.push(k-nx-2, k-nx-1, k-1, k-1, k-nx-1, k);
      }
    }
  }
  return { panel, finish(material) {
    const mesh = new Mesh3D(createGeometry3D({positions, normals, colors, uvs, indices}), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  } };
}

export function seatRoof(w, d, rise, tile, y, {curl, wood, trim, material, main, low}) {
  const roof = new Object3D(), slopes = panelMesh(), edges = panelMesh(), parts = [];
  const x = w / 2, z = d / 2, ridge = Math.max(x * .14, x - z * .76);
  const ink = shade(tile,.53), cap = shade(tile,1.32), bronze = main ? 0xe1b467 : 0x948267;
  const lift = (u,v) => rise * (v * (.26 + .74 * v) + .44 * curl * Math.abs(2*u-1)**4 * (1-v)**3);
  const steps = main ? 9 : low ? 4 : 6;
  // Each face runs counter-clockwise, from the eave up to the central ridge.
  for (const side of [-1,1]) for (const end of [false,true]) {
    const cols = main ? 24 : low ? 10 : 16;
    function at(u,v) {
      const t = side * (2*u-1), width = x + (ridge-x)*v;
      return end ? [side*width, lift(u,v), -t*z*(1-v)] : [t*width, lift(u,v), side*z*(1-v)];
    }
    // Stop the triangular sides under the hip cap before the apex to keep valid tangents.
    slopes.panel(cols, steps, (u,v) => at(u, end ? v*.998 : v), (u,v) =>
      shade(tile, (.79 + .47*v - .14*v**8) * (end ? .92 : 1) + (Math.round(u*cols)%2)*.05), true);
    const courses = [[0,.055,cap],[.055,.19,ink],[.19,.225,bronze],[.225,.30,trim]];
    for (const [a,b,tone] of courses) {
      edges.panel(cols,1,(u,v) => {
        const p = at(u,0);
        p[1] -= b-(b-a)*v;
        return p;
      }, () => tone);
    }
    edges.panel(cols,1,(u,v) => {
      const p = at(u,0);
      return [p[0]*(.72 + .28*v), p[1]*v - .30 + (1-v)*.06, p[2]*(.72 + .28*v)];
    }, (_,v) => shade(wood,.44+.28*v));
    if (end) continue;
    // Folded glazed caps on the hips, with a brass fillet and a kicked-up end.
    for (const corner of [0,1]) {
      const point = (v) => at(corner,v);
      const strip = [[-.16,0,ink],[-.083,.12,cap],[0,.16,cap],[.083,.12,ink],[.16,0,ink]];
      const sx = side * (2*corner-1);
      for (let k=1; k<strip.length; k++) {
        const [a,lo] = strip[k-1], [b,hi,tone] = strip[k];
        edges.panel(1,steps,(u,v) => {
          const [px,py,pz] = point(v), off = a+(b-a)*u;
          return [px+off*side,py+lo+(hi-lo)*u-.015,pz-off*sx];
        }, () => tone);
      }
      const [cx,cy,cz] = point(0);
      const tip = [cx+sx*.26,cy+.52,cz+side*.22];
      parts.push(beam([cx,cy-.14,cz],tip,.16,ink,BOX), [TAPER,tip,[.086,.22,.086],bronze]);
      if (main) for (const v of [.09,.16,.23]) {
        const [px,py,pz] = point(v);
        parts.push([TAPER,[px,py+.21,pz],[.073,.18,.073], bronze]);
      }
    }
  }
  parts.push([BOX,[0,-.25,0],[w*.73,.09,d*.73],shade(wood,.50)],
    [BOX,[0,rise+.07,0],[ridge*2+.44,.26,.35],ink],
    [BOX,[0,rise+.21,0],[ridge*2+.54,.06,.23],bronze]);
  for (const s of [-1,1]) {
    parts.push([TAPER,[s*(ridge+.15),rise+.29,0],[.22,.62,.18],ink,[0,0,-s*.43]],
      [SPIKE,[s*(ridge+.24),rise+.64,0],[.13,.4,.12],bronze,[0,0,s*.65]]);
  }
  roof.addChild(slopes.finish(material));
  roof.addChild(edges.finish(TOON));
  roof.addChild(model(parts));
  roof.setPosition(0,y,0);
  return roof;
}

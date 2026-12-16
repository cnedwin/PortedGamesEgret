// The four pitches meet at the same sampled hip line. Edge courses, timber
// soffits and ridge caps follow that line, including the lift at the corners.
import { Mesh3D, Object3D, createGeometry3D } from '@egret/engine/world3d';
import { BOX, TAPER, SPIKE, beam, rgb, shade } from './shapes.mjs';

import { BRONZE, WOOD, atlasUV, crafted, joinery } from './craft.mjs';

function panelMesh() {
  const positions = [], normals = [], colors = [], uvs = [], indices = [];
  function panel(nx, ny, sample, pigment, tileChannels = 0, cell = WOOD) {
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
      if (tileChannels) {
        const across = Math.abs(x)>Math.abs(z) ? p[0] : p[2];
        uvs.push(across*tileChannels, v*2.65);
      } else atlasUV(uvs,uvs.length,cell,u,v);
      if (i && j) {
        const k = start + j * (nx + 1) + i;
        indices.push(k-nx-2, k-nx-1, k-1, k-1, k-nx-1, k);
      }
    }
  }
  // Shallow ceramic bosses on the ends of the barrel tiles. Only a visible
  // face is needed here. Its rim sits directly on the dark fascia.
  function endCap(p,side,end,center,rim) {
    const start=positions.length/3;
    const nx=end?side:0, nz=end?0:side;
    const crown=rgb(center), edge=rgb(rim);
    const sides=8;
    for(let j=-1;j<sides;j++){
      const angle=j*Math.PI*2/sides;
      const a=j<0?0:Math.cos(angle),b=j<0?0:Math.sin(angle);
      const depth=j<0?.044:.019;
      positions.push(p[0]+nx*depth+nz*a*.069,p[1]-.067+b*.08,p[2]+nz*depth-nx*a*.069);
      const forward=j<0?1:.8;
      normals.push(nx*forward+nz*a*.6,b*.6,nz*forward-nx*a*.6);
      colors.push(...(j<0?crown:edge));
      atlasUV(uvs,uvs.length,BRONZE,.5+a*.48,.5+b*.48);
      if(j>=0) indices.push(start,start+1+j,start+1+(j+1)%sides);
    }
  }
  return { panel, endCap, finish(material) {
    const mesh = new Mesh3D(createGeometry3D({positions, normals, colors, uvs, indices}), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  } };
}

export function seatRoof(w, d, rise, tile, y, {curl, wood, trim, material, main, low, overhang}) {
  const roof = new Object3D(), slopes = panelMesh(), edges = panelMesh(), parts = [];
  const x = w / 2, z = d / 2, ridge = Math.max(x * .14, x - z * .76);
  const ink = shade(tile,.47), cap = shade(tile,1.15), bronze = main ? 0xe1b467 : 0x948267;
  const lift = (u,v) => rise * (v * (.26 + .74 * v) + .44 * curl * Math.abs(2*u-1)**4 * (1-v)**3);
  const steps = main ? 9 : low ? 4 : 6;
  // Each face runs counter-clockwise, from the eave up to the central ridge.
  for (const side of [-1,1]) for (const end of [false,true]) {
    const cols = main ? 24 : low ? 10 : 16;
    function at(u,v) {
      const t = side * (2*u-1), width = x + (ridge-x)*v;
      return end ? [side*width, lift(u,v), -t*z*(1-v)] : [t*width, lift(u,v), side*z*(1-v)];
    }
    const half=end?z:x;
    const channels=Math.round(half/.294);
    // Stop the triangular sides under the hip cap before the apex to keep valid tangents.
    slopes.panel(cols,steps,(u,v)=>at(u,end?v*.998:v),(u,v)=>{
      // The upper roof occludes the sky above the lower courses. Bake
      // this cavity falloff where the phone has no shadow pass.
      const inset=overhang?Math.min(1,v*2.15):v**6;
      const base=(main?.79:.88)+.23*v-(overhang&&low?.45:.23)*inset;
      const variation=(Math.round(u*cols)%2)*.05+.025*Math.sin(u*14+v*4);
      return shade(tile,base*(end?.9:1)+variation);
    },channels/(4*half));
    if(main || !low)for(let i=0;i<channels*2;i++){
      edges.endCap(at((i+.5)/(channels*2),0),side,end,cap,shade(tile,.63));
    }
    const courses = [[0,.055,cap],[.055,.19,ink],[.19,.225,bronze],[.225,.30,trim]];
    for (const [a,b,tone] of courses) {
      edges.panel(cols,1,(u,v) => {
        const p = at(u,0);
        p[1] -= b-(b-a)*v;
        return p;
      }, () => tone,0,tone===bronze?BRONZE:WOOD);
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
  roof.addChild(edges.finish(joinery()));
  for (const part of parts)if(part[3]===bronze)part[5]=BRONZE;
  roof.addChild(crafted(parts));
  roof.setPosition(0,y,0);
  return roof;
}

import { Mesh3D, createGeometry3D, createLambertMaterial3D, createStandardMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';

const oak = 0x593628, bronze = 0xa97444, gilt = 0xe9bd7a, ink = 0x213036;

// Colour each surface in linear light and submit the whole assembly in one draw.
export function createDetailBatch() {
  const positions = [], colors = [], indices = [];
  const palette = new Map();
  function vertex(x,y,z,tone) {
    let rgb = palette.get(tone);
    if (!rgb) {
      rgb = [tone >> 16, tone >> 8 & 255, tone & 255].map(v => (v / 255) ** 2.2);
      palette.set(tone, rgb);
    }
    positions.push(x,y,z);
    colors.push(...rgb);
  }
  function face(color, a, b, c, d, edge = color) {
    const start = positions.length / 3;
    vertex(...a, color);
    vertex(...b, color);
    vertex(...c, edge);
    vertex(...d, edge);
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  function triangle(color, a, b, c, tip = color) {
    const start = positions.length / 3;
    vertex(...a, color);
    vertex(...b, color);
    vertex(...c, tip);
    indices.push(start, start + 1, start + 2);
  }
  function board(x, y, z, w, h, d, color, foot = color) {
    const a = x - w/2, b = x + w/2, c = z - d/2, e = z + d/2, t = y + h;
    face(color, [a,t,c], [a,t,e], [b,t,e], [b,t,c]);
    if (!h) return;
    face(foot, [a,y,e], [b,y,e], [b,t,e], [a,t,e], color);
    face(foot, [b,y,c], [a,y,c], [a,t,c], [b,t,c], color);
    face(foot, [a,y,c], [a,y,e], [a,t,e], [a,t,c], color);
    face(foot, [b,y,e], [b,y,c], [b,t,c], [b,t,e], color);
  }
  // Neighbouring bands share both their rim and its normals. The small cups
  // need fewer segments than the lanterns, freeing triangles for the street.
  function turn(x, y, z, segments, rings) {
    let previous;
    for (const [h, r, color] of rings) {
      const base = positions.length / 3;
      if (!r) vertex(x, y+h, z, color);
      for (let i = 0; i < segments; i++) {
        const angle = 2*Math.PI*i/segments;
        if (r) vertex(x + r*Math.cos(angle), y+h, z + r*Math.sin(angle), color);
        if (previous === undefined) continue;
        const j = (i+1)%segments;
        if (!r) indices.push(previous+i, base, previous+j);
        else indices.push(previous+i, base+i, base+j, previous+i, base+j, previous+j);
      }
      previous = base;
    }
  }
  function lantern(x,y,z) {
    turn(x,y,z,8, [[-.55,.036,0x8e271b],[-.265,.018,0xcd462b],[-.205,.126,bronze],
      [-.085,.233,0xf15c22],[.095,.239,0xff994b],[.24,.128,0x9b4924],[.25,0,gilt]]);
  }
  function rug(x,y,z,w,d,color) {
    for (const [trim,tone] of [[0,ink],[.05,bronze],[.11,color],[.21,gilt],[.245,color]]) {
      board(x,y,z,w-2*trim,0,d-2*trim,tone);
      y += .004;
    }
    for (let i=-1; i<=1; i++) {
      const cz = z + i*d*.27;
      for (const [r,tone] of [[.31,gilt],[.235,ink],[.17,bronze],[.115,color]]) {
        face(tone,[x-r,y,cz],[x,y,cz+r],[x+r,y,cz],[x,y,cz-r]);
        y += .003;
      }
    }
  }
  function tea(x,y,z) {
    board(x,y,z,.72,.03,.39,oak);
    turn(x-.14,y+.03,z,6, [[0,.09,0x24585d],[.12,.14,0x39777b],[.205,.08,0x8ac9bc],[.23,.085,gilt],[.26,0,0xbfe6d8]]);
    for (const dz of [-.105,.105]) {
      turn(x+.15,y+.03,z+dz,7, [[0,.048,0x648b8c],[.11,.09,0xfff0cf],[.12,.071,0x98cfc4],[.117,0,0x582914]]);
    }
  }
  // The upper surface has chipped corners. Only the two edges facing the
  // fixed camera need a lip where the stone meets the terrain.
  function stone(x,y,z,w,d,k) {
    const i = positions.length / 3;
    const top = y + .043;
    vertex(x-w, top, z-d*(.83-k), 0x515e54);
    vertex(x-w*.87, top, z+d*.63, 0x606d61);
    vertex(x-w*(.54+k), top, z+d, 0x686b5f);
    vertex(x+w*.92, top, z+d*(.76-k), 0x656d65);
    vertex(x+w*(.85-k), top, z-d*.79, 0x596459);
    vertex(x+w*k, top, z-d, 0x747869);
    vertex(x-w*(.54+k), y, z+d, 0x323b35);
    vertex(x+w*.92, y, z+d*(.76-k), 0x323b35);
    vertex(x+w*(.85-k), y, z-d*.79, 0x323b35);
    for (let j = 1; j < 5; j++) indices.push(i, i+j, i+j+1);
    for (let j = i+2; j < i+4; j++) indices.push(j, j+4, j+1, j+1, j+4, j+5);
  }
  function finish(name, unlit = false, paving) {
    const uvs = paving ? [] : undefined;
    if (uvs) for (let i=0;i<positions.length;i+=3) uvs.push(positions[i]/3.1, positions[i+2]/3.1);
    const material = paving ? createStandardMaterial3D({ map:paving, vertexColors:true, side:'double', roughness:.96 })
      : unlit ? createUnlitMaterial3D({vertexColors:true, side:'double', fog:false})
      : createLambertMaterial3D({vertexColors:true, side:'double'});
    const mesh = new Mesh3D(createGeometry3D({positions, colors, indices, uvs}), material);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.pickable = false;
    return mesh;
  }
  return { face, triangle, board, turn, stone, lantern, rug, tea, finish, get empty() { return !indices.length; } };
}

// A wall can face either visible side of the isometric view. Coordinates
// along a wall are measured from its centre, heights from the ground tile.
export function wallFrame(batch, x, y, z, alongZ = false) {
  const at = (s, h, depth = 0) => alongZ ? [x + depth, y + h, z - s] : [x + s, y + h, z + depth];
  const beam = (s, h, depth, w, height, thickness, tone, base) =>
    batch.board(...at(s, h, depth), alongZ ? thickness : w, height, alongZ ? w : thickness, tone, base);
  const panel = (s, h, depth, w, height, tone, top) =>
    batch.face(tone, at(s-w/2,h,depth), at(s+w/2,h,depth), at(s+w/2,h+height,depth), at(s-w/2,h+height,depth), top);
  return { at, beam, panel };
}

// Slate ridge, curved pans, shaded soffit and a rolled lip. The raised
// ends taper over the final two tiles, not over each one-unit wall cell.
export function tileEaves(b, frame, width, h, overhang, flare = 0, snow = false) {
  const { at, beam } = frame;
  const count = Math.ceil(width * 5), step = width / count;
  const lift = s => flare * Math.max(0, 1 - (width/2 - Math.abs(s)) / .75) ** 2;
  const dark = snow ? 0x546773 : 0x233c40, light = snow ? 0xc9dce0 : 0x526c6d;
  const top = snow ? 0xf0f3ef : 0x738986;
  for (let i = 0; i < count; i++) {
    const a = i*step - width/2, c = a + step;
    for (const dir of [-1,1]) {
      const e = overhang * dir;
      const p = (s, t, rise) => at(s, h + lift(s) + rise, e * t);
      const rim = i % 3 ? light : top;
      b.face(dark, p(a,1,-.065), p(c,1,-.065), p(c,1,0), p(a,1,0), rim);
      b.face(rim, p(a,1,0), p(c,1,0), p(c,0,.18), p(a,0,.18), dark);
      b.face(top, p(a,1,.008), p(a+step*.23,1,.016), p(a+step*.23,0,.2), p(a,0,.19), light);
    }
  }
  beam(0,h+.17,0,width+(flare ? .09 : 0),.073,.125,light,dark);
  beam(0,h-.108,0,width,.105,overhang*1.9,oak,0x311f1b);
  if (flare) for (const side of [-1,1]) {
    const s = side * width/2;
    beam(s,h+.16,0,.09,flare+.13,.14,light,dark);
    beam(s,h+.24+flare,0,.13,.063,.17,bronze);
  }
}

export function screenWindow(frame, center, sill, depth, span, height) {
  const { panel } = frame;
  panel(center,sill,depth,span,height,0x46281c,0x603b28);
  panel(center,sill+.055,depth+.009,span-.105,height-.11,0xb88a58,0xffdf98);
  const ink = 0x5b3020, border = .14;
  for (const sign of [-1,1]) {
    const left = center+sign*(span/2-border);
    panel(left,sill+.06,depth+.018,.032,height-.12,ink);
    panel(center,sill+height/2 + sign*(height/2-border)-.016,depth+.018,span-.11,.032,ink);
    panel(center+sign*span*.108,sill+.11,depth+.022,.038,height-.22,ink);
    panel(center,sill+height/2 + sign*height*.119-.02,depth+.023,span-.22,.04,ink);
  }
}

export function releaseBatch(mesh) {
  mesh.removeFromParent();
  mesh.geometry.dispose();
  mesh.material.dispose();
}

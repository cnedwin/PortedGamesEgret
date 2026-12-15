import { Mesh3D, createGeometry3D, createLambertMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';

// Layouts use the exported floor, tabletop and fence coordinates. Split the
// threshold from the interior so the camera can cull a whole area at once.
const oak = 0x593628, bronze = 0xa97444, gilt = 0xe9bd7a, ink = 0x213036;
function batch() {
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
  function finish(name, unlit = false) {
    const material = unlit ? createUnlitMaterial3D({vertexColors:true, side:'double', fog:false})
      : createLambertMaterial3D({vertexColors:true, side:'double'});
    const mesh = new Mesh3D(createGeometry3D({positions, colors, indices}), material);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.pickable = false;
    return mesh;
  }
  return {face,board,stone,lantern,rug,tea,finish};
}

function interior(home) {
  const b = batch();
  if (home) {
    b.rug(18.28,.092,22.55,3.43,3.47,0x30575a);
    b.tea(18.28,1.118,23.01);
    // Break up the long bamboo partition with dark timber and brass caps.
    for (const x of [14.79,17.52,20.12,22.85,24.82]) {
      b.board(x,.06,17.054,.15,2.29,.16,oak,0x30231d);
      b.board(x,2.23,17.054,.19,.08,.2,bronze);
    }
    for (const y of [.081,2.255]) {
      b.board(22.73,y,16.99,16.11,.103,.199,oak);
      b.board(14.76,y,21.36,.18,.103,8.79,oak);
    }
    // The exposed tops of the cutaway walls carry the same timber cap.
    for (const [x,z,w,d] of [[24.81,19.56,.19,5.04],[26.2,21.97,2.76,.19],
      [30.73,20.89,.19,7.89],[17.98,25.7,6.61,.19],[21.28,27.26,.19,5.04],
      [22.64,24.79,2.8,.19],[28.27,24.79,5.15,.19]]) b.board(x,2.266,z,w,.07,d,oak);
    for (const z of [19.39,22.01,24.43]) {
      b.face(0x302319, [14.85,.08,z+.07],[14.85,.08,z-.07],[14.85,2.3,z-.07],[14.85,2.3,z+.07],oak);
    }
    // Thin ledges under the three small diamond windows catch the sun.
    for (const x of [16.84,20.84]) b.board(x,1.435,17.08,.93,.073,.21,oak);
    b.board(14.88,1.435,21.29,.21,.073,.93,oak);
    for (const x of [15.46,23.96]) {
      b.board(x,2.239,17.29,.085,.085,.64,oak);
      b.lantern(x,1.97,17.55);
    }
  } else {
    b.rug(22.76,.012,23.15,1.76,5.6,0x66372e);
    for (const [x,y,z] of [[19.52,.89,17.6],[19.98,.925,23.59],[26.03,.925,23.34]]) b.tea(x,y,z);
    for (const z of [18.14,20.85]) {
      b.board(17.29,2.16,z,.74,.09,.088,oak);
      b.lantern(17.58,1.89,z);
    }
    // Recessed timber panels and a worn sill beneath the lattice windows.
    for (const y of [.024,.966]) {
      b.board(17.16,y,20.28,.135,.1,10.35,oak,0x452f22);
      b.board(23.35,y,15.12,12.48,.1,.14,oak,0x452f22);
    }
    for (const y of [.045,.818]) {
      b.board(22.3,y,18.67,3.53,.078,.12,0x855439,0x40281e);
      b.board(24.06,y,17.29,.12,.078,2.79,0x855439,0x40281e);
    }
    for (let i=0; i<4; i++) {
      const x = 20.6 + .86*i;
      b.face(0x38251f,[x,.123,18.68],[x+.82,.123,18.68],[x+.82,.81,18.68],[x,.81,18.68],oak);
      b.face(oak,[x+.08,.19,18.69],[x+.74,.19,18.69],[x+.74,.74,18.69],[x+.08,.74,18.69],0x8f5333);
    }
    for (let i=0; i<3; i++) {
      const z = 15.93 + .91*i;
      b.face(0x38251f,[24.07,.123,z+.87],[24.07,.123,z],[24.07,.81,z],[24.07,.81,z+.87],oak);
      b.face(oak,[24.08,.19,z+.79],[24.08,.19,z+.08],[24.08,.74,z+.08],[24.08,.74,z+.79],0x8f5333);
    }
    // Dressed stone threshold under the gap between the folding doors.
    for (let i=0; i<4; i++) b.board(21.43+1.07*i,.006,26.13,1.04,.024,.31,0x665f57,0x434843);
    // Open ledger with a stitched binding on the counter.
    b.board(22,.942,18.33,.59,.06,.34,0x324a52);
    b.board(22,.998,18.33,.55,.012,.31,0xecd9ba);
    b.board(22,1.01,18.33,.034,.006,.32,bronze);
    for (const x of [21.82,21.9,22.1,22.18]) b.board(x,1.014,18.33,.015,0,.21,0x725940);
  }
  return b.finish('Tea service and room fittings');
}

function gateway(home) {
  const b = batch();
  for (const [x,y,z,side] of home ? [[37.12,0,25,1],[37.12,0,28.5,-1]] : [[19.56,-.15,43,1],[23.4,-.15,43.33,-1]]) {
    b.board(x,y,z,.29,.43,.29,0x918975,0x3c423c);
    b.board(x,y+.42,z,.155,2.13,.155,oak,0x382420);
    b.board(x,y+2.48,z,.235,.11,.235,bronze);
    const dx = home ? 0 : side*.48, dz = home ? side*.48 : 0;
    b.board(x+dx/2,y+2.32,z+dz/2,.15+Math.abs(dx),.094,.15+Math.abs(dz),oak);
    b.lantern(x+dx,y+2.045,z+dz);
  }
  // The original terrain under these gates is flat at 0 and -0.133.
  // Continue each worn footpath towards the gate with staggered flagstones.
  const path = home
    ? [[33.5,26.92,.42,.41], [34.37,26.85,.43,.6], [35.33,26.7,.52,.58], [36.39,26.91,.53,.57],
       [37.42,26.8,.49,.63], [38.41,26.57,.5,.51], [39.31,26.58,.39,.42], [40.15,26.67,.41,.39],
       [34.81,27.58,.31,.17], [36.87,26.08,.27,.215]]
    : [[20.45,47.48,.63,.39],[21.54,47.7,.45,.38],[22.27,48.25,.54,.38],[23.13,48.68,.49,.47],
       [23.9,49.42,.43,.43],[24.6,49.98,.36,.37],[25.12,50.69,.33,.34],[25.84,51.23,.34,.23],
       [20.92,48.24,.3,.19],[22.86,49.26,.23,.14]];
  path.forEach(([x,z,w,d], i) => b.stone(x, home ? -.006 : -.139, z, w, d, [.11,.325,.22,-.11][i%4]));
  return b.finish('Lantern gate');
}

// A single stationary bronze-and-jade seal follows the nearest live event.
// Its centre is a second hit target for that event, never a new action.
function seal() {
  const b = batch();
  for (const [r,z,color] of [[.245,0,0x331b14],[.213,.008,0xffc357],[.154,.016,0x144c46],[.076,.024,0xfff3aa]]) {
    b.face(color,[-r,0,z],[0,-r*1.3,z],[r,0,z],[0,r,z]);
  }
  return b.finish('Nearby interaction', true);
}

export function createRoomDetails(scene, sceneId) {
  if (sceneId !== 70 && sceneId !== 61) return;
  const home = sceneId === 70, marker = seal();
  const meshes = [interior(home), gateway(home), marker];
  for (const mesh of meshes) scene.addChild(mesh);
  marker.visible = false;
  let target, best, originX, originY;
  const projected = new Float32Array(3), edge = new Float32Array(3);
  return {
    begin(x,y,active) {
      target = undefined;
      marker.visible = false;
      originX = x;
      originY = y;
      best = active ? 36 : 0;
    },
    offer(event, position, lift) {
      if (!best || !position) return;
      const distance = (event.x-originX)**2 + (event.y-originY)**2;
      if (!(distance < best)) return;
      best = distance;
      target = event;
      marker.setPosition(position[0], position[1]+lift, position[2]);
    },
    align(camera) {
      marker.visible = Boolean(target);
      if (target) marker.setQuaternion(...camera.quaternion);
    },
    pick(camera,nx,ny) {
      if (!target) return;
      camera.worldToScreenPoint(projected, marker.position);
      if (Math.abs(projected[2]) > 1) return;
      // Use the same projection as the camera-facing seal, including the
      // original scene's non-square grid and the taller portrait FOV.
      for (let i = 0; i < 3; i++) edge[i] = marker.position[i] + camera.matrixWorld[i] * .28;
      camera.worldToScreenPoint(edge, edge);
      const radius = Math.abs(edge[0] - projected[0]);
      if (Math.hypot(nx - projected[0], (ny - projected[1]) / camera.aspect) < radius)
        return { x: target.x, y: target.y };
    },
    dispose() {
      for (const mesh of meshes) {
        scene.removeChild(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}

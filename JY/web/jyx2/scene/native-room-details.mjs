import { Mesh3D, createGeometry3D, createLambertMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';

// Layouts use the exported floor, tabletop and fence coordinates. Split the
// threshold from the interior so the camera can cull a whole area at once.
const oak = 0x673622, bronze = 0xba7736, gilt = 0xf1bd6b, ink = 0x213036;
function batch() {
  const positions = [], colors = [], indices = [];
  function face(color, a, b, c, d) {
    const start = positions.length / 3;
    const rgb = [color >> 16, color >> 8 & 255, color & 255].map(v => (v / 255) ** 2.2);
    for (const p of [a, b, c, d]) {
      positions.push(...p);
      colors.push(...rgb);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  function board(x, y, z, w, h, d, color) {
    const a = x - w/2, b = x + w/2, c = z - d/2, e = z + d/2, t = y + h;
    face(color, [a,t,c], [a,t,e], [b,t,e], [b,t,c]);
    if (!h) return;
    face(color, [a,y,e], [b,y,e], [b,t,e], [a,t,e]);
    face(color, [b,y,c], [a,y,c], [a,t,c], [b,t,c]);
    face(color, [a,y,c], [a,y,e], [a,t,e], [a,t,c]);
    face(color, [b,y,e], [b,y,c], [b,t,c], [b,t,e]);
  }
  // Turn a colour-banded profile into a vessel, paper lantern or tassel.
  function turn(x, y, z, rings) {
    let previous;
    for (const [h, r, color] of rings) {
      const ring = Array.from({length: 8}, (_, i) =>
        [x + r * Math.cos(i*Math.PI/4), y+h, z + r * Math.sin(i*Math.PI/4)]);
      if (previous) for (let i=0; i<8; i++) {
        const j = (i+1)%8;
        face(color, previous[i], ring[i], ring[j], previous[j]);
      }
      previous = ring;
    }
  }
  function lantern(x,y,z) {
    turn(x,y,z, [[-.55,.045],[-.28,.018,0xbe3520],[-.22,.12,bronze],[-.18,.14,gilt],
      [-.11,.224,0xc23716],[.09,.245,0xff7424],[.21,.14,0xffb239],[.27,.13,bronze],[.28,.001,gilt]]);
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
    turn(x-.14,y+.03,z, [[0,.09],[.12,.14,0x39777b],[.205,.08,0x8ac9bc],[.23,.085,gilt],[.26,.013,0xbfe6d8]]);
    for (const dz of [-.105,.105]) {
      turn(x+.15,y+.03,z+dz, [[0,.048],[.11,.09,0xfff0cf],[.12,.071,0x98cfc4],[.117,.002,0x79401f]]);
    }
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
  return {face,board,lantern,rug,tea,finish};
}

function interior(home) {
  const b = batch();
  if (home) {
    b.rug(18.28,.092,22.55,3.43,3.47,0x225b61);
    b.tea(18.28,1.118,23.01);
    // Break up the long bamboo partition with dark timber and brass caps.
    for (const x of [14.79,17.52,20.12,22.85,24.82]) {
      b.board(x,.06,17.054,.15,2.29,.16,oak);
      b.board(x,2.23,17.054,.19,.08,.2,bronze);
    }
    for (const y of [.081,2.255]) {
      b.board(19.82,y,16.99,10.23,.103,.199,oak);
      b.board(14.76,y,21.36,.18,.103,8.79,oak);
    }
    for (const x of [15.46,23.96]) {
      b.board(x,2.239,17.29,.085,.085,.64,oak);
      b.lantern(x,1.97,17.55);
    }
  } else {
    b.rug(22.76,.012,23.15,1.76,5.6,0x743125);
    for (const [x,y,z] of [[19.52,.89,17.6],[19.98,.925,23.59],[26.03,.925,23.34]]) b.tea(x,y,z);
    for (const z of [18.14,20.85]) {
      b.board(17.29,2.16,z,.74,.09,.088,oak);
      b.lantern(17.58,1.89,z);
    }
    // Ledger and rolled papers on the host's counter.
    b.board(22,.942,18.33,.59,.06,.34,0x324a52);
    b.board(22,.998,18.33,.55,.012,.31,0xffe0a9);
    b.board(22,1.01,18.33,.034,.006,.32,bronze);
  }
  return b.finish('Tea service and room fittings');
}

function gateway(home) {
  const b = batch();
  for (const [x,y,z,side] of home ? [[37.12,0,25,1],[37.12,0,28.5,-1]] : [[19.56,-.15,43,1],[23.4,-.15,43.33,-1]]) {
    b.board(x,y,z,.29,.43,.29,0x75746a);
    b.board(x,y+.42,z,.155,2.13,.155,oak);
    b.board(x,y+2.48,z,.235,.11,.235,bronze);
    const dx = home ? 0 : side*.48, dz = home ? side*.48 : 0;
    b.board(x+dx/2,y+2.32,z+dz/2,.15+Math.abs(dx),.094,.15+Math.abs(dz),oak);
    b.lantern(x+dx,y+2.045,z+dz);
  }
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

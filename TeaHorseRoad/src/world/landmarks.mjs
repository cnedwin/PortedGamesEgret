// 沿途的地标：起点的牌坊和石碑、三座驿站、峡谷上的吊桥、垭口的白塔和经幡、路边的里程牌。
// 吊桥的桥面是一段段静态碰撞体，缆绳是引擎的 createRope3D；经幡、驿站的旗幡是 createCloth3D，被风吹动。
// 布和绳每帧模拟，只在车队附近才算。
//
// Landmarks along the way: the gateway and stele at the start, the three post stations, the rope bridge over the gorge,
// the white stupa and prayer flags of the pass, and the distance signs by the road. The bridge deck is a row of static
// colliders and its cables the engine's `createRope3D`; prayer flags and the stations' banners are `createCloth3D`,
// moved by the wind. Cloth and rope are simulated each frame, only near the convoy.
import {
  InstancedMesh3D,
  Mesh3D,
  Object3D,
  Texture3D,
  createBoxGeometry3D,
  createCloth3D,
  createGeometryBuilder3D,
  createRope3D,
  createStandardMaterial3D
} from '@egret/engine/world3d';
import { signText } from '../art/font.mjs';
import { flagPixels, woodPixels } from '../art/textures.mjs';
import { archGeometry, hall, lanternMesh, maniGeometry, materials, poleGeometry, signBoard, stableGeometry, stele, stupaGeometry } from '../models/buildings.mjs';
import { bridgeStanchion, gatewayDress, snowStake, teaFence, teaMarket, teaPicker, waterStand, waterWheel } from '../models/roadcraft.mjs';
import { spurOffset } from './geography.mjs';
import { makePiece } from '../play/camp.mjs';
import { LAYER } from './land.mjs';
import { BRIDGE, FORD, PASS, ROAD_HALF_WIDTH, STATIONS, directionAt, geography, pointAt } from './route.mjs';
import { seeded } from './noise.mjs';

/** The names on the stations' boards and steles, Chinese and English. */
export const STATION_NAMES = {
  start: ['普洱茶山', "PU'ER TEA HILLS"],
  creek: ['溪畔驿', 'CREEK POST'],
  gorge: ['峡口驿', 'GORGE POST'],
  plateau: ['高原驿站', 'PLATEAU STATION']
};

const flagCloth = flagPixels();
/** Each line gets its own material, so the five colours repeat every three metres whatever its length. */
function flagMaterialFor(length) {
  const map = new Texture3D(flagCloth, { wrapS: 'repeat', wrapT: 'clamp', mipmaps: true });
  map.repeat[0] = Math.max(1, Math.round(length / 3));
  return createStandardMaterial3D({ map, side: 'double', alphaMode: 'mask', alphaCutoff: 0.5, roughness: 0.92 });
}
const ropeMaterial = createStandardMaterial3D({ color: 0x7a6040, roughness: 0.95 });
const plankMaterial = createStandardMaterial3D({ map: new Texture3D(woodPixels(), { wrapS: 'repeat', wrapT: 'repeat', mipmaps: true }), color: 0xbfa080, roughness: 0.9 });

/** A frame for standing a thing at a point of the road: at distance `s`, `side` metres to the right, facing `face`. */
function frameAt(s, side = 0, { face = 'road' } = {}) {
  const p = pointAt(s),
    [dx, dz] = directionAt(s),
    // The right of the direction of travel.
    rx = -dz,
    rz = dx,
    x = p[0] + rx * side,
    z = p[2] + rz * side;
  // Facing the road means turning +Z toward the road's centre; facing along means +Z against the travel.
  const yaw = face === 'road' ? Math.atan2(-rx * Math.sign(side || 1), -rz * Math.sign(side || 1)) : Math.atan2(-dx, -dz);
  return { x, z, y: geography.heightAt(x, z), yaw, p, dx, dz, rx, rz };
}

function place(node, frame, lift = 0) {
  node.setPosition(frame.x, frame.y + lift, frame.z);
  node.setRotation(0, frame.yaw, 0);
  return node;
}

/** Reject a fitted gate with a post, threshold or other triangle over the central driving lane. */
function gateClearsLane(geometry) {
  const position = geometry.getAttribute('position');
  const indices = geometry.index?.data;
  if (geometry.topology !== 'triangles' || position?.itemSize !== 3 || geometry.drawCount < 3) return false;
  const data = position.data;
  for (let i = 0; i + 2 < geometry.drawCount; i += 3) {
    const a = (indices ? indices[i] : i) * 3,
      b = (indices ? indices[i + 1] : i + 1) * 3,
      c = (indices ? indices[i + 2] : i + 2) * 3;
    if (Math.min(data[a], data[b], data[c]) < 1.7 && Math.max(data[a], data[b], data[c]) > -1.7 &&
        Math.min(data[a + 1], data[b + 1], data[c + 1]) < 4.8 && Math.max(data[a + 1], data[b + 1], data[c + 1]) > -0.05) return false;
  }
  return true;
}

/** A line of prayer flags between two points, as cloth pinned along its top edge. */
function flagLine(scene, from, to, { sag = 0.6, rows = 3, seed = 1 } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]),
    columns = Math.max(8, Math.round(length / 0.6)),
    flagHeight = 0.55;
  const cloth = createCloth3D({
    columns,
    rows,
    origin: from,
    right: [to[0] - from[0], to[1] - from[1], to[2] - from[2]],
    down: [0, -flagHeight, 0],
    damping: 0.04,
    iterations: 6
  });
  // The cord sags between the poles; every point of the top row is tied to it.
  for (let c = 0; c < columns; c++) {
    const t = c / (columns - 1),
      dip = sag * 4 * t * (1 - t),
      i = cloth.indexOf(c, 0);
    cloth.setPoint(i, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - dip, from[2] + (to[2] - from[2]) * t);
    cloth.pin(c, 0);
  }
  const random = seeded(seed);
  cloth.wind.set([1.6 + random(), 0, 0.8 + random() * 0.5]);
  const mesh = cloth.createMesh(flagMaterialFor(length));
  mesh.castShadow = false;
  mesh.name = 'Wind flags';
  scene.addChild(mesh);
  // The loose edges of roadside flags have no collisions. On phones, sweep two waves along
  // the fixed cord instead of solving thousands of distance constraints at the pass.
  const dx = to[0] - from[0], dz = to[2] - from[2], span = Math.hypot(dx, dz) || 1;
  const nx = -dz / span, nz = dx / span;
  function flutter(time, gust) {
    for (let col = 0; col < columns; col++) {
      const at = cloth.indexOf(col, 0) * 3;
      const phase = col * 0.92 - time * 4.1;
      const billow = 0.22 * gust + 0.14 * Math.sin(phase);
      for (let row = 1; row < rows; row++) {
        const v = row / (rows - 1), edge = flagHeight * v;
        const angle = billow + v * 0.19 * Math.sin(phase * 1.8 + v * 2.1 - time);
        const sweep = edge * Math.sin(angle);
        cloth.setPoint(cloth.indexOf(col, row), cloth.points[at] + nx * sweep,
          cloth.points[at + 1] - edge * Math.cos(angle), cloth.points[at + 2] + nz * sweep);
      }
    }
    // Sync mesh, bounds and normals at this pose without advancing the solver.
    cloth.update(0);
  }
  return { sim: cloth, mesh, flutter, x: (from[0] + to[0]) / 2, z: (from[2] + to[2]) / 2, gust: random() * 10 };
}

/**
 * Build every landmark into `scene`, with colliders in `physics`. Returns the stations with their yards, the bridge,
 * and `update(seconds, focus)` to move cloth and rope near `focus`.
 */
export function createLandmarks(scene, physics, { quality = 'medium', hallModel, stationArt = {}, bridgeArt } = {}) {
  const firstLandmark = scene.children.length;
  const animated = [],
    stations = [];
  const painted = materials.painted,
    stable = stationArt.stable ?? { geometry: stableGeometry(), material: painted },
    halls = { start: hallModel, creek: hallModel, gorge: stationArt.gorge, plateau: stationArt.plateau };

  const craft = (geometry, frame, name, lift = 0) => {
    const node = new Mesh3D(geometry, painted);
    node.name = name;
    node.castShadow = quality !== 'low';
    place(node, frame, lift);
    scene.addChild(node);
    return node;
  };
  // ---- The start: a gateway over the road, the tea house of the hills, and a stele with the name.
  {
    const frame = frameAt(STATIONS[0].s + 46, 0, { face: 'along' });
    const model = stationArt.gate;
    const fitted = model && gateClearsLane(model.geometry);
    const gate = fitted ? new Mesh3D(model.geometry, model.material) : new Mesh3D(archGeometry(11), painted);
    gate.castShadow = true;
    place(gate, frame);
    scene.addChild(gate);
    craft(gatewayDress(), frame, 'Paifang silk lanterns');
    if (fitted) {
      // The fitted gate already has a red fascia. Mount the legible game lettering on it.
      const plaque = new Object3D();
      plaque.setPosition(0, 5.76, 0.18);
      const chinese = new Mesh3D(signText('茶马古道', { size: 0.50 }), materials.gilt);
      chinese.setPosition(0, 0.29, 0);
      plaque.addChild(chinese);
      plaque.addChild(new Mesh3D(signText('TEA HORSE ROAD', { size: 0.235 }), materials.gilt));
      gate.addChild(plaque);
    } else {
      const board = signBoard(['茶马古道', 'TEA HORSE ROAD'], { width: 4.6, height: 4.9 });
      place(board, frame, 0.2);
      board.setRotation(0, frame.yaw + Math.PI, 0);
      scene.addChild(board);
    }
  }

  // ---- The stations: a hall facing the road, a stable, lanterns, a banner and a stele with the name.
  for (const station of STATIONS) {
    const side = station.id === 'gorge' ? -1 : 1,
      yard = frameAt(station.s, side * 15),
      back = frameAt(station.s, side * 27),
      node = new Object3D();
    const model = halls[station.id];
    const h = model ? new Mesh3D(model.geometry, model.material) : hall({ width: 12, depth: 7 });
    h.castShadow = h.receiveShadow = true;
    place(h, back);
    scene.addChild(h);
    const stall = new Mesh3D(stable.geometry, stable.material);
    stall.castShadow = true;
    place(stall, frameAt(station.s + 16, side * 22));
    scene.addChild(stall);
    // Face the lantern-lit stalls away from the usable camp yard.
    const opposite = -side, marketS = station.s + (station.id === 'start' ? 7.5 : 0);
    const marketAt = frameAt(marketS + 11, opposite * 10.3);
    const shop = craft(teaMarket(), marketAt, 'Caravan tea market', -0.06);
    shop.setRotation(0, marketAt.yaw + opposite * 0.32, 0);
    const pickerAt = frameAt(marketS + 9.5, opposite * 7.34);
    const worker = craft(teaPicker(), pickerAt, 'Tea carrier');
    worker.setRotation(0, pickerAt.yaw - opposite * 0.67, 0);
    const horse = makePiece('horse');
    place(horse, frameAt(station.s + 15, side * 15.3));
    horse.setRotation(0, yard.yaw + side * 0.42, 0);
    scene.addChild(horse);
    const chests = makePiece('chests');
    place(chests, frameAt(marketS + 13.9, opposite * 7.7));
    scene.addChild(chests);
    const [name, english] = STATION_NAMES[station.id];
    const marker = stele(name, english);
    place(marker, frameAt(station.s - 12, side * (ROAD_HALF_WIDTH + 2.5)));
    scene.addChild(marker);
    // The fitted plateau façade already has lamps either side of its door.
    const lanternSides = station.id === 'plateau' && model ? [] : [-1, 1];
    for (const k of lanternSides) {
      const lantern = lanternMesh();
      if (model && model !== hallModel) {
        lantern.setPosition(k * 3.4, 4.2, Math.max(5.4, model.geometry.boundingBox[5] + 0.14));
        h.addChild(lantern);
      } else {
        const f = frameAt(station.s + k * 3.4, side * 21.6);
        lantern.setPosition(f.x, back.y + 4.2, f.z);
        scene.addChild(lantern);
      }
    }
    // A banner on a tall pole by the road, the station's welcome.
    const pole = new Mesh3D(poleGeometry(9), painted),
      at = frameAt(station.s + 10, side * (ROAD_HALF_WIDTH + 3));
    place(pole, at);
    scene.addChild(pole);
    const banner = flagLine(scene, [at.x + 0.15, at.y + 8.6, at.z], [at.x + 0.15 + at.dx * 3.2, at.y + 8.4, at.z + at.dz * 3.2], { rows: 3, sag: 0.05, seed: stations.length + 3 });
    animated.push(banner);
    stations.push({ ...station, name, english, side, yard: { x: yard.x, y: yard.y, z: yard.z, yaw: yard.yaw }, hall: { x: back.x, y: back.y, z: back.z }, node });
    scene.addChild(node);
  }

  // Openings in the bamboo rail line up with the market, fields and gate.
  for (const [begin, count, side] of [[10, 5, -1], [57, 3, -1], [55, 3, 1],
    [82, 8, -1], [136, 4, 1], [191, 7, -1], [335, 5, 1], [597, 5, -1], [805, 5, 1]]) {
    const rail = new InstancedMesh3D(teaFence(), painted, count);
    rail.name = 'Tea garden bamboo rail';
    rail.castShadow = quality !== 'low';
    for (let i = 0; i < count; i++) {
      const f = frameAt(begin + i * 4.96, side * 7.05);
      rail.setTransformAt(i, [f.x, f.y, f.z], [0, Math.sin(f.yaw / 2), 0, Math.cos(f.yaw / 2)]);
    }
    scene.addChild(rail);
  }
  // A current-driven bamboo waterwheel alongside the ford. The axle stands
  // perpendicular to the stream, with the lower paddles just under the surface.
  const wheelX = pointAt(FORD.s)[0] + 13.3;
  const wheelAt = { x: wheelX, y: FORD.y + 2.46, z: FORD.z(wheelX) - 3.83,
    yaw: -Math.atan2(FORD.z(wheelX + 1) - FORD.z(wheelX - 1), 2) };
  craft(waterStand(), wheelAt, 'Mill trestle');
  const wheel = craft(waterWheel(), wheelAt, 'Ford water wheel');
  // Bright paired standards at the start, then isolated pennants on the
  // outside shoulder. A driver can read the orchard trail without opening a map.
  const banners = [];
  const vermilion = createStandardMaterial3D({ color: 0xaa2213, emissive: 0x4f0f07, roughness: 0.94, side: 'double' });
  const standard = poleGeometry(5.2);
  for (const s of [481, 513, 541, 565, 606, 662, 705]) {
    const f = frameAt(s, s===513?spurOffset(s)-4.15:Math.max(7.9, spurOffset(s) + 4.3), { face: 'along' });
    const pole = craft(standard, f, 'Tea trail standard');
    // Slightly fan the pair at the entrance to keep both flags visible.
    const sign = s === 513 ? 1 : -1;
    const banner = new Mesh3D(createBoxGeometry3D({ width: 1.14, height: 1.94, depth: 0.045 }), vermilion);
    banner.setPosition(sign * 0.59, 3.90, 0);
    pole.addChild(banner);
    const rod = new Mesh3D(createBoxGeometry3D({ width: 1.35, height: 0.06, depth: 0.06 }), ropeMaterial);
    rod.setPosition(sign * 0.56, 4.9, 0);
    pole.addChild(rod);
    const label = new Mesh3D(signText('茶', { size: 0.71 }), materials.gilt);
    label.setPosition(0, -0.29, 0.035);
    banner.addChild(label);
    banners.push({ banner, sign });
  }
  const fork = signBoard(['茶山', 'TEA'], { width: 3.4, height: 1.15, arrow: 1 });
  place(fork, frameAt(438, 6.35, { face: 'along' }));
  scene.addChild(fork);
  // ---- Distance signs: leaving each station, how far the next one is.
  for (let i = 0; i < STATIONS.length - 1; i++) {
    const from = STATIONS[i].s + 70,
      next = STATIONS[i + 1],
      km = ((next.s - from) / 1000).toFixed(1),
      [name] = STATION_NAMES[next.id];
    const board = signBoard([name, `${km} KM`], { width: 3.4, arrow: 1 });
    place(board, frameAt(from, ROAD_HALF_WIDTH + 2.2, { face: 'along' }));
    board.setRotation(0, frameAt(from, 0, { face: 'along' }).yaw + Math.PI + 0.35, 0);
    scene.addChild(board);
  }

  // ---- The rope bridge: towers of logs on both rims, a plank deck, hand cables and the cables it hangs from.
  const bridge = { ...BRIDGE, deck: [] };
  {
    const [dx, dz] = directionAt((BRIDGE.from + BRIDGE.to) / 2),
      rx = -dz,
      rz = dx,
      length = BRIDGE.to - BRIDGE.from,
      halfWidth = 2.6,
      y = BRIDGE.y;
    const a = pointAt(BRIDGE.from - 3),
      b = pointAt(BRIDGE.to + 3);
    // Planks across the deck, each a little uneven.
    const count = Math.round((length + 6) / 0.45),
      random = seeded(5),
      board = bridgeArt?.board,
      planks = new InstancedMesh3D(
        board?.geometry ?? createBoxGeometry3D({ width: halfWidth * 2, height: 0.12, depth: 0.4 }),
        board?.material ?? plankMaterial,
        count
      ),
      yaw = Math.atan2(-dx, -dz);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1),
        x = a[0] + (b[0] - a[0]) * t,
        z = a[2] + (b[2] - a[2]) * t;
      planks.setTransformAt(i, [x, y - 0.06 + (random() - 0.5) * 0.03, z], [0, Math.sin((yaw + (random() - 0.5) * 0.05) / 2), 0, Math.cos((yaw + (random() - 0.5) * 0.05) / 2)], 1);
    }
    planks.count = count;
    planks.castShadow = true;
    planks.receiveShadow = true;
    scene.addChild(planks);
    // Colliders under the planks, in lengths of ten metres, their tops level with the road at the rims.
    const pieces = Math.ceil((length + 6) / 10);
    for (let i = 0; i < pieces; i++) {
      const t = (i + 0.5) / pieces;
      bridge.deck.push(
        physics.createBody({
          type: 'static',
          shape: { type: 'box', halfExtents: [halfWidth, 0.15, (length + 6) / pieces / 2 + 0.05] },
          position: [a[0] + (b[0] - a[0]) * t, y - 0.15, a[2] + (b[2] - a[2]) * t],
          quaternion: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
          layer: LAYER.ground,
          friction: 0.9,
          userData: { kind: 'bridge' }
        })
      );
    }
    // A kerb of logs along each edge of the deck, under the hand ropes, so a wheel that strays is turned back.
    for (const side of [-1, 1]) {
      const kerb = createBoxGeometry3D({ width: 0.3, height: 0.3, depth: length + 4 }),
        mesh = new Mesh3D(kerb, plankMaterial),
        cx = (a[0] + b[0]) / 2 + rx * side * (halfWidth - 0.15),
        cz = (a[2] + b[2]) / 2 + rz * side * (halfWidth - 0.15);
      mesh.setPosition(cx, y + 0.15, cz);
      mesh.setRotation(0, yaw, 0);
      scene.addChild(mesh);
      bridge.deck.push(
        physics.createBody({
          type: 'static',
          shape: { type: 'box', halfExtents: [0.15, 0.7, (length + 4) / 2] },
          position: [cx, y + 0.55, cz],
          quaternion: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
          layer: LAYER.prop,
          friction: 0.3,
          userData: { kind: 'kerb' }
        })
      );
    }
    // Towers: two log posts and a beam over the deck at each end, hung with flags.
    const towerTops = [];
    for (const [end, sign] of [
      [a, -1],
      [b, 1]
    ]) {
      const x = end[0] + dx * sign * 1.5,
        z = end[2] + dz * sign * 1.5,
        tower = bridgeArt?.tower;
      if (tower) {
        const portal = new Mesh3D(tower.geometry, tower.material);
        portal.castShadow = portal.receiveShadow = true;
        portal.setPosition(x, y, z);
        portal.setRotation(0, yaw, 0);
        scene.addChild(portal);
      } else {
        const pole = poleGeometry(6.5);
        for (const s of [-1, 1]) {
          const post = new Mesh3D(pole, painted);
          post.setPosition(x + rx * s * (halfWidth + 0.3), y - 0.3, z + rz * s * (halfWidth + 0.3));
          scene.addChild(post);
        }
        const beam = new Mesh3D(createBoxGeometry3D({ width: halfWidth * 2 + 1.2, height: 0.3, depth: 0.3 }), plankMaterial);
        beam.setPosition(x, y + 6.0, z);
        beam.setRotation(0, yaw, 0);
        scene.addChild(beam);
      }
      for (const s of [-1, 1]) {
        towerTops.push([x + rx * s * (halfWidth + 0.3), y + 6.0, z + rz * s * (halfWidth + 0.3)]);
      }
      animated.push(flagLine(scene, [x + rx * (halfWidth + 0.3), y + 5.6, z + rz * (halfWidth + 0.3)], [x - rx * (halfWidth + 0.3), y + 5.6, z - rz * (halfWidth + 0.3)], { sag: 0.5, seed: 11 + sign }));
    }
    // Pin both long rails to actual stanchions. Between them the rope is still
    // simulated by Egret. One rope replaces eight separate draw calls per side.
    const span = Math.hypot(towerTops[2][0] - towerTops[0][0], towerTops[2][2] - towerTops[0][2]);
    const extra = 0.0025, dip = Math.sqrt(3 * span * span * extra / 8);
    const posts = 32, timbers = new InstancedMesh3D(bridgeStanchion(), painted, (posts - 1) * 2);
    const hangers = createGeometryBuilder3D();
    const tie = createBoxGeometry3D();
    for (const s of [0, 1]) {
      const from = towerTops[s], to = towerTops[2 + s], side = s ? 1 : -1;
      // The loaded cable has a fixed equilibrium curve. Build it once. Only
      // the slack handrails between stanchions need frame-by-frame simulation.
      const cable = createRope3D({ start: from, end: to, segments: 64 });
      const railAt = (t) => [a[0] + rx * side * halfWidth + (b[0] - a[0]) * t, y + 1.1, a[2] + rz * side * halfWidth + (b[2] - a[2]) * t];
      const rail = createRope3D({ start: railAt(0), end: railAt(1), segments: 64, slack: 0.003, pinStart: true, pinEnd: true, damping: 0.55, iterations: 5 });
      for (let i = 1; i < 64; i++) {
        const t = i / 64, height = y + 6 - 4 * dip * t * (1 - t);
        const r = railAt(t);
        // Anchor vertical hangers at the measured rail location, so the cable
        // meets it even where the bridge is slightly skew to the road spline.
        cable.setPoint(i, r[0], height, r[2]);
        if (i % 2) continue;
        rail.pinPoint(i);
        const index = (posts - 1) * s + i / 2 - 1;
        timbers.setTransformAt(index, [r[0], y, r[2]]);
        if (i % 4) continue;
        hangers.add(tie, { position: [r[0], (height + r[1]) / 2, r[2]], scale: [0.089, height - r[1], 0.089], color: 0x654323 });
        hangers.add(tie, { position: [r[0], height, r[2]], scale: [0.22, 0.25, 0.17], color: 0x342b25 });
      }
      for (const line of [cable, rail]) {
        const mesh = line.createMesh(ropeMaterial, line === cable ? 0.096 : 0.053, 6);
        mesh.name = line === cable ? 'Jinsha suspension cable' : 'Jinsha handrail';
        scene.addChild(mesh);
        if (line === rail) animated.push({ sim: line, mesh, x: (from[0] + to[0]) / 2, z: (from[2] + to[2]) / 2 });
      }
    }
    timbers.name = 'Jinsha bridge posts';
    scene.addChild(timbers);
    scene.addChild(new Mesh3D(hangers.build(), painted));
  }

  // ---- The pass: a white stupa above the road, mani piles, and lines of prayer flags across the saddle.
  {
    // Paired stakes recede into the mist before the pass; one instance stream
    // per bend, leaving the road and the shrine unobstructed.
    for (const base of [3210, 3435, 3660, 3885, 4110, 4335]) {
      const stakes = new InstancedMesh3D(snowStake(), painted, 18);
      stakes.name = 'Snow depth markers';
      for (let i = 0; i < 18; i++) {
        const side = i % 2 ? -1 : 1;
        const f = frameAt(base + Math.floor(i / 2) * 25, side * 5.9, { face: 'along' });
        stakes.setTransformAt(i, [f.x, f.y, f.z], [0, Math.sin(f.yaw / 2), 0, Math.cos(f.yaw / 2)]);
      }
      scene.addChild(stakes);
    }
    const stupa = new Mesh3D(stupaGeometry(), painted);
    stupa.castShadow = true;
    place(stupa, frameAt(PASS.s, 17), -0.4);
    scene.addChild(stupa);
    for (const [ds, side, seed] of [
      [-10, -11, 2],
      [14, 12, 3],
      [30, -9, 4]
    ]) {
      const pile = new Mesh3D(maniGeometry(seed), painted);
      pile.castShadow = true;
      place(pile, frameAt(PASS.s + ds, side));
      scene.addChild(pile);
    }
    const marker = stele('雪山垭口', 'SNOW PASS');
    place(marker, frameAt(PASS.s - 20, -(ROAD_HALF_WIDTH + 2.5)));
    scene.addChild(marker);
    // Flag lines strung from poles on either side of the road, high enough for the trucks to pass under.
    const lines = quality === 'low' ? 3 : 5;
    for (let i = 0; i < lines; i++) {
      const s = PASS.s - 24 + i * 12,
        left = frameAt(s, -9),
        right = frameAt(s + 4, 9);
      for (const f of [left, right]) {
        const pole = new Mesh3D(poleGeometry(8), painted);
        place(pole, f, -0.1);
        scene.addChild(pole);
      }
      animated.push(flagLine(scene, [left.x, left.y + 7.6, left.z], [right.x, right.y + 7.4, right.z], { sag: 1.6, seed: 20 + i }));
    }
    // Flags fanned down from the stupa's spire to the ground.
    const top = frameAt(PASS.s, 17);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4,
        foot = [top.x + Math.cos(a) * 9, 0, top.z + Math.sin(a) * 9];
      foot[1] = geography.heightAt(foot[0], foot[2]) + 0.6;
      animated.push(flagLine(scene, [top.x, top.y + 9.5, top.z], foot, { sag: 1.2, seed: 40 + i }));
    }
  }

  // Each station used to submit all its distant carvings even from the
  // opposite end of the road. Cull from the nearest side of each mesh.
  const visibility = quality === 'low' ? 270 : quality === 'high' ? 475 : 360;
  for (let i = firstLandmark; i < scene.children.length; i++) {
    scene.children[i].traverse(node => {
      if (node instanceof Mesh3D) node.cullDistance = visibility;
    });
  }
  let time = 0;
  return {
    stations,
    bridge,
    /** Move the flags and ropes within reach of `focus`; the wind gusts. */
    update(seconds, focus) {
      time += seconds;
      if (Math.abs(focus[2] + 480) < visibility + 180) {
        for (const { banner, sign } of banners) {
          const pitch = 0.12 * Math.sin(1.86 * time + sign) + 0.07 * Math.sin(4.1 * time);
          banner.setRotation(pitch, 0, 0);
          banner.setPosition(sign * 0.59, 3.90, -0.97 * Math.sin(pitch));
        }
      }
      if (Math.abs(focus[2] - wheelAt.z) < visibility + 12) {
        wheel.setRotation(0, wheelAt.yaw, -time * 0.39);
      }
      for (const item of animated) {
        const near = Math.hypot(item.x - focus[0], item.z - focus[2]) < 320;
        item.mesh.visible = near || Math.hypot(item.x - focus[0], item.z - focus[2]) < 900;
        if (!near) continue;
        if (item.gust !== undefined) {
          const gust = 1 + 0.6 * Math.sin(time * 0.7 + item.gust) + 0.3 * Math.sin(time * 2.3 + item.gust * 2);
          if (quality !== 'high') {
            item.flutter(time + item.gust, gust);
            continue;
          }
          item.sim.wind[0] = 2.2 * gust;
          item.sim.wind[2] = 1.1 * gust;
        }
        item.sim.update(Math.min(seconds, 1 / 30));
      }
    }
  };
}

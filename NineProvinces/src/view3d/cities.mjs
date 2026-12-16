// 城池、关隘与渡口的模型，全用代码搭成：城墙按城的六角格范围围成方城，四角有角楼、四面有城门楼，城里是街巷和
// 一片片青瓦民居，正中是官署大殿；关隘是横在路上的一道关墙和高大的关楼；渡口是伸进水里的木码头、几条船和仓房。
// 城头的旗帜按城主的颜色着色，易主时跟着换。离镜头近的才搭起来，搭过的留着。
// The cities, passes and ferries, all made in code: walls around each city's hexes in a square, corner towers at the
// four corners and gate towers on the four sides, streets and blocks of grey-tiled houses inside and the hall of office
// in the middle; a pass is a wall across the road with a tall gate tower; a ferry is a timber pier running out into the
// water with boats and a storehouse. The banners on the walls take the colour of whoever holds the place and change
// when it changes hands. A place is built when the camera first comes near, and kept.
import {
  InstancedMesh3D,
  Mesh3D,
  createConeGeometry3D,
  createGeometry3D,
  createGeometryBuilder3D,
  createCustomShader3D,
  createStandardMaterial3D,
  createSurfaceMaterial3D,
  linearColor3D,
  mat4Compose,
  quatFromEuler
} from '@egret/engine/world3d';
import { ADJACENT, NODES } from '../data/map.mjs';
import { UNIT, pavilion, roofAt } from './city-architecture.mjs';
import { buildCityWards } from './city-wards.mjs';
import { FOOTPRINTS, landAt, noise } from '../sim/land.mjs';
import { cityIdentity, landmarkLayout, buildCityLandmarks, buildCityHarbour, buildOutlyingLandmarks } from './city-landmarks.mjs';
import { createGeometryPrimer } from './geometry-primer.mjs';

const STONE = 0x78674d,
  STONE_DARK = 0x584635,
  ARCH = 0x231d19,
  TIMBER = 0x744237,
  ROOF = 0x293b44,
  PLANK = 0x6b5038,
  PLANK_DARK = 0x4a3726;

// Roof tiles: grooves running down the slope and courses across it, fading where a pixel is larger than a tile.
const ROOF_GLSL = /* glsl */ `
vec4 customFragment(vec4 color, vec3 wp, vec3 n, vec2 uv) {
  float slope = smoothstep(0.15, 0.3, n.y) * (1.0 - smoothstep(0.92, 0.99, n.y));
  float along = abs(n.x) > abs(n.z) ? wp.z : wp.x;
  float pixel = max(length(dFdx(wp)), length(dFdy(wp)));
  float fine = 1.0 - smoothstep(0.025, 0.09, pixel);
  float groove = smoothstep(0.3, 0.5, abs(fract(along * 8.0) - 0.5));
  float course = smoothstep(0.4, 0.5, abs(fract(wp.y * 11.0) - 0.5));
  float k = 1.0 - (groove * 0.23 + course * 0.095) * fine * slope;
  return vec4(color.rgb * k, color.a);
}`;

/** Three builders, one for each material: stone, roof tiles, and timber and plaster. */
function builders() {
  const stone = createGeometryBuilder3D(),
    roof = createGeometryBuilder3D(),
    body = createGeometryBuilder3D();
  return {
    stone,
    roof,
    body,
    add(geometry, part) {
      body.add(geometry, part);
      return this;
    }
  };
}

const LANDMARK_KIT = { UNIT, pavilion };

function walledCity(f, level, flags, proxy = null) {
  const coarse = !!proxy;
  const b = coarse ? { stone: proxy, roof: proxy, body: proxy } : builders();
  const style = cityIdentity(f.id);
  const layout = landmarkLayout(f);
  buildCityWards(b, f, level, style, layout, flags, { coarse });
  b.identity = buildCityLandmarks(b, f, level, LANDMARK_KIT, { coarse, layout, style });
  if (style.harbour) b.harbour = buildCityHarbour(b, f, LANDMARK_KIT, { coarse, flags });
  b.outlying = buildOutlyingLandmarks(b, f, LANDMARK_KIT, { coarse, flags });
  return b;
}

// ——— A pass across the road ———
function passFort(f, level, flags) {
  const b = builders();
  // Across the line between the two places it joins.
  const near = (ADJACENT[f.id] ?? []).map((l) => NODES[l.to]);
  let ax = 1,
    az = 0;
  if (near.length >= 2) {
    ax = near[1].x - near[0].x;
    az = near[1].y - near[0].y;
  } else if (near.length === 1) {
    ax = near[0].x - f.x;
    az = near[0].y - f.z;
  }
  const l = Math.hypot(ax, az) || 1;
  ax /= l;
  az /= l;
  // The wall runs across the road.
  const rot = Math.atan2(ax, az);
  const WH = 1.7,
    T = 1.1,
    span = 9;
  const y0 = level;
  for (const s of [-1, 1]) {
    const cx = f.x + Math.cos(rot) * s * (span / 2 + 1.2),
      cz = f.z - Math.sin(rot) * s * (span / 2 + 1.2);
    b.stone.add(UNIT.box, { position: [cx, y0 + WH / 2 - 0.4, cz], scale: [span, WH + 0.8, T], rotation: [0, rot, 0], color: STONE });
    const n = Math.floor(span / 0.5);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      b.stone.add(UNIT.box, {
        position: [cx + Math.cos(rot) * t * span - Math.sin(rot) * 0.42, y0 + WH + 0.12, cz - Math.sin(rot) * t * span - Math.cos(rot) * 0.42],
        scale: [0.26, 0.24, 0.14],
        rotation: [0, rot, 0],
        color: STONE_DARK
      });
    }
    // Watchtowers at the ends.
    const ex = f.x + Math.cos(rot) * s * (span + 1.4),
      ez = f.z - Math.sin(rot) * s * (span + 1.4);
    b.stone.add(UNIT.box, { position: [ex, y0 + 0.9, ez], scale: [1.6, 2.6, 1.6], color: STONE });
    pavilion(b, [ex, y0 + 2.2, ez], 0.95, 0.95, 0.5);
    flags.push([ex, y0 + 2.2, ez]);
  }
  b.stone.add(UNIT.box, { position: [f.x, y0 + WH / 2 - 0.3, f.z], scale: [3.2, WH + 1.2, T + 0.8], rotation: [0, rot, 0], color: STONE_DARK });
  b.add(UNIT.box, { position: [f.x, y0 + 0.5, f.z], scale: [1.0, 1.1, T + 0.9], rotation: [0, rot, 0], color: ARCH });
  pavilion(b, [f.x, y0 + WH + 0.3, f.z], 2.4, 1.2, 0.8, { tiers: 2, rot });
  // Timber braces and a defended approach distinguish a mountain pass from a small town.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const distance = side * (3 + i * 1.7);
      b.add(UNIT.post, {
        position: [f.x + Math.cos(rot) * distance, y0 + 0.62, f.z - Math.sin(rot) * distance + 0.65],
        rotation: [0.28, rot, 0],
        scale: [0.12, 1.55, 0.12],
        color: PLANK_DARK
      });
    }
    const x = f.x + Math.cos(rot) * side * 2.3,
      z = f.z - Math.sin(rot) * side * 2.3;
    b.add(createConeGeometry3D({ radius: 0.21, height: 0.25, radialSegments: 6 }), {
      position: [x, y0 + WH + 0.16, z],
      rotation: [Math.PI, 0, 0],
      color: 0x777853
    });
  }
  flags.push([f.x + Math.cos(rot) * 1.9, y0 + WH + 0.3, f.z - Math.sin(rot) * 1.9], [f.x - Math.cos(rot) * 1.9, y0 + WH + 0.3, f.z + Math.sin(rot) * 1.9]);
  return b;
}

// ——— A ferry or port ———
function harbour(f, level, flags) {
  const b = builders();
  const s = {};
  // Which way the water lies: the mean of the wet points round about.
  let wx = 0,
    wz = 0;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    for (const r of [4, 7, 10]) {
      landAt(f.x + Math.cos(a) * r, f.z + Math.sin(a) * r, s);
      if (s.water) {
        wx += Math.cos(a) / r;
        wz += Math.sin(a) / r;
      }
    }
  }
  const l = Math.hypot(wx, wz) || 1;
  wx /= l;
  wz /= l;
  const rot = Math.atan2(wx, wz);
  const y0 = level;
  // A storehouse and a hall on the shore, behind a palisade.
  const back = (d, side) => [f.x - wx * d + Math.cos(rot) * side, f.z - wz * d - Math.sin(rot) * side];
  for (const [d, side, w] of [
    [2.2, -1.6, 1.4],
    [2.6, 1.4, 1.1],
    [0.6, 2.6, 0.9]
  ]) {
    const [px, pz] = back(d, side);
    b.add(UNIT.box, { position: [px, y0 + 0.28, pz], scale: [w, 0.56, 0.8], rotation: [0, rot, 0], color: PLANK });
    roofAt(b.roof, [px, y0 + 0.56, pz], w + 0.2, 1, 0.36, ROOF, rot, { gable: true });
  }
  const [px, pz] = back(1.8, 0);
  pavilion(b, [px, y0, pz], 1.1, 0.8, 0.5, { rot });
  b.identity = { identity: cityIdentity(f.id).id, landmarks: [] };
  b.harbour = buildCityHarbour(b, f, LANDMARK_KIT, { flags });
  flags.push([f.x - wx * 0.6, y0, f.z - wz * 0.6]);
  return b;
}

/** The height of the top of a walled place's walls, where defenders stand. */
export function wallTop(f) {
  const level = (f.level ?? landAt(f.x, f.z, {}).height) + 0.02;
  if (f.kind === 'pass') return level + 1.7;
  return level + (f.a >= 3 ? 1.45 : 1.15) + 0.05;
}

/** Folded cloth and split streamers remain part of the single recolourable flag mesh. */
function flagShape() {
  const b = createGeometryBuilder3D();
  b.add(UNIT.box, { position: [0, 0.787, 0], scale: [0.047, 1.575, 0.047], color: 0x352614 });
  const vertices = [];
  function face(a, c, d) {
    vertices.push(...a, ...c, ...d, ...a, ...d, ...c);
  }
  const upper = [
    [0, 1.48, 0],
    [0.37, 1.51, 0.09],
    [0.68, 1.44, 0.04]
  ];
  const lower = upper.map(([x, y, z]) => [x, y - 0.53, z]);
  for (let i = 0; i < 2; i++) {
    face(lower[i], lower[i + 1], upper[i + 1]);
    face(lower[i], upper[i + 1], upper[i]);
  }
  face(upper[2], [0.94, 1.51, -0.06], [0.68, 1.24, 0.04]);
  face(lower[2], [0.94, 1.02, -0.06], [0.68, 1.1, 0.04]);
  const cloth = createGeometry3D({ positions: vertices });
  b.add(cloth, { color: 0xffffff });
  cloth.dispose();
  b.add(createConeGeometry3D({ radius: 0.066, height: 0.15, radialSegments: 4 }), { position: [0, 1.62, 0], color: 0xc9a24a });
  return b.build();
}

/**
 * The places of the map as models. `colourOf(nodeId)` gives the colour of whoever holds a place (or null). Returns
 * `update(x, z, reach)` to build what has come near, and `recolour()` after places change hands.
 */
export function createPlaces(scene, { quality = 'medium', colourOf, renderer, prepareGeometry = true }) {
  const material = createStandardMaterial3D({ vertexColors: true, roughness: 0.86, metallic: 0 });
  const stoneMaterial = createSurfaceMaterial3D({ surface: 'brick', scale: 2.75, strength: 0.32, bump: 0.1, roughness: 0.92, metallic: 0 });
  const roofMaterial = createStandardMaterial3D({ vertexColors: true, roughness: 0.7, metallic: 0 });
  roofMaterial.shader = createCustomShader3D({ key: 'nine-roof', glsl: ROOF_GLSL });
  const built = new Map();
  const levels = new Map();
  const anchors = Object.values(FOOTPRINTS);
  let admissionOrder = anchors, previousFocus = null;
  const proxyMaterial = createStandardMaterial3D({ vertexColors: true, roughness: 0.94, metallic: 0, flatShading: true });
  const stats = {
    detailed: 0,
    proxy: 0,
    hidden: 0,
    triangles: 0,
    cachedDetails: 0,
    pendingDetails: 0,
    preparedDetails: 0,
    preparationFailures: 0,
    lastBuildMs: 0
  };
  const primer = createGeometryPrimer(prepareGeometry ? renderer : undefined, { budgetMs: 4, maxPerSlice: 4 });
  let retired = false;
  const enterDetail = quality === 'low' ? 90 : 125;
  const flagSpots = [];
  const flagCapacity = 1600;
  const flags = new InstancedMesh3D(flagShape(), createStandardMaterial3D({ vertexColors: true, roughness: 0.8, metallic: 0 }), flagCapacity);
  flags.count = 0;
  flags.castShadow = quality !== 'low';
  flags.pickable = false;
  flags.frustumCulled = false;
  scene.addChild(flags);
  const m = new Float32Array(16),
    q = [0, 0, 0, 1];
  function buildDetail(f) {
    const node = NODES[f.id];
    const level = (f.level ?? landAt(f.x, f.z, {}).height) + 0.02;
    const spots = [];
    const parts =
      node.kind === 'city' ? walledCity(f, level, spots) : node.kind === 'pass' ? passFort(f, level, spots) : harbour(f, level, spots);
    const group = [];
    for (const [builder, mat] of [
      [parts.stone, stoneMaterial],
      [parts.roof, roofMaterial],
      [parts.body, material]
    ]) {
      if (!builder.parts) continue;
      const mesh = new Mesh3D(builder.build(), mat);
      mesh.castShadow = quality !== 'low';
      mesh.receiveShadow = true;
      mesh.userData = {
        place: f.id,
        cityIdentity: parts.identity?.identity ?? cityIdentity(f.id).id,
        landmarks: parts.identity?.landmarks ?? [],
        harbour: parts.harbour ?? null,
        outlying: parts.outlying ?? []
      };
      scene.addChild(mesh);
      group.push(mesh);
    }
    built.set(f.id, group);
    return { meshes: group, spots };
  }
  function publishFlags(id, spots) {
    for (const p of spots) {
      if (flags.count >= flagCapacity) break;
      const i = flags.count++;
      quatFromEuler(q, 0, 0.12 + noise(p[0], p[2], 9) * 0.63, 0);
      mat4Compose(m, p, q, [1, 1, 1]);
      flags.setMatrixAt(i, m);
      flagSpots.push({ place: id, i });
      paint(i, id);
    }
  }
  function makeProxy(f) {
    const b = createGeometryBuilder3D();
    const y = (f.level ?? landAt(f.x, f.z, {}).height) + 0.02;
    const style = cityIdentity(f.id);
    let harbour = null,
      outlying = [];
    if (f.kind === 'city') {
      const city = walledCity(f, y, [], b);
      harbour = city.harbour ?? null;
      outlying = city.outlying;
    } else if (f.kind === 'pass') {
      const adjacent = (ADJACENT[f.id] ?? []).map((edge) => NODES[edge.to]);
      const a = adjacent[0] ?? { x: f.x - 1, y: f.z };
      const other = adjacent[1] ?? { x: f.x, y: f.z };
      const rotation = Math.atan2(other.x - a.x, other.y - a.y);
      b.add(UNIT.box, { position: [f.x, y + 0.85, f.z], rotation: [0, rotation, 0], scale: [21, 1.7, 1.1], color: STONE });
      for (const side of [-1, 0, 1]) {
        const x = f.x + Math.cos(rotation) * side * 10.4,
          z = f.z - Math.sin(rotation) * side * 10.4;
        b.add(UNIT.box, { position: [x, y + 2, z], scale: [1.5, 1.25, 1.5], color: TIMBER });
        roofAt(b, [x, y + 2.65, z], 2.2, 2.2, 0.8, ROOF, 0, { coarse: true });
      }
    } else {
      b.add(UNIT.box, { position: [f.x, y + 0.35, f.z], scale: [2.4, 0.7, 1.5], color: PLANK });
      roofAt(b, [f.x, y + 0.7, f.z], 2.8, 1.8, 0.6, ROOF, 0, { coarse: true, gable: true });
      harbour = buildCityHarbour({ stone: b, roof: b, body: b }, f, LANDMARK_KIT, { coarse: true });
    }
    const mesh = new Mesh3D(b.build(), proxyMaterial);
    mesh.userData = { place: f.id, lod: 'proxy', cityIdentity: style.id, landmarks: style.landmarks.slice(), harbour, outlying };
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    scene.addChild(mesh);
    return mesh;
  }
  function paint(i, id) {
    const c = colourOf(id);
    const [r, g, b] = c === null || c === undefined ? [0.55, 0.53, 0.5] : linearColor3D(c);
    flags.setColorAt(i, r, g, b);
  }
  return {
    meshes: built,
    stats,
    /** Build the places within `reach` of (x, z). */
    update(x, z, reach, zoom = 70, forceDetail = false, focusId = null) {
      if (retired) return;
      let made = 0,
        detailed = 0,
        flagsChanged = false;
      stats.detailed = stats.proxy = stats.hidden = stats.triangles = 0;
      // A jump to another city should show that city first even when it sits
      // late in the atlas. Retain the three-proxy, one-detail per frame limit.
      if (focusId !== previousFocus) {
        previousFocus = focusId;
        const first = FOOTPRINTS[focusId];
        admissionOrder = first ? [first, ...anchors.filter((f) => f !== first)] : anchors;
      }
      for (const f of admissionOrder) {
        // LOD is measured from immutable place anchors, never from whichever mesh is currently visible.
        const distance = Math.hypot(f.x - x, f.z - z);
        const inRange = distance < reach + Math.hypot(f.halfX, f.halfZ);
        let record = levels.get(f.id);
        if (!record && inRange && made < 3) {
          record = { proxy: makeProxy(f), detail: null, near: false, prepared: false, showing: false, spots: [] };
          levels.set(f.id, record);
          made++;
        }
        if (!record) continue;
        const metric = Math.hypot(distance, zoom);
        const near = forceDetail || f.id === focusId || metric < enterDetail + (record.near ? 24 : 0);
        if (near && inRange && !record.detail && detailed < 1) {
          const started = performance.now();
          const detail = buildDetail(f);
          record.detail = detail.meshes;
          stats.lastBuildMs = performance.now() - started;
          // Keep the actual existing proxy visible while the native renderer
          // cooperatively uploads the detailed city's real geometries. Its
          // first detailed draw then uses the same resident buffer cache.
          for (const mesh of record.detail) mesh.visible = false;
          const geometries = [...record.detail.map((mesh) => mesh.geometry), flags.geometry];
          record.spots = detail.spots;
          primer.enqueue(geometries, () => {
            if (!retired) record.prepared = true;
          });
          detailed++;
        }
        record.near = near;
        const showDetail = inRange && near && Boolean(record.detail) && record.prepared;
        if (record.showing !== showDetail) {
          record.showing = showDetail;
          flagsChanged = true;
        }
        record.proxy.visible = inRange && !showDetail;
        for (const mesh of record.detail ?? []) mesh.visible = showDetail;
        if (showDetail) {
          stats.detailed++;
          for (const mesh of record.detail) stats.triangles += mesh.geometry.drawCount / 3;
        } else if (inRange) {
          stats.proxy++;
          stats.triangles += record.proxy.geometry.drawCount / 3;
        } else stats.hidden++;
      }
      stats.cachedDetails = built.size;
      stats.pendingDetails = primer.pending;
      stats.preparedDetails = primer.prepared;
      stats.preparationFailures = primer.failed;
      // Only publish standards for visible, prepared places. Cached detail from
      // another city must not leave a floating flag in a coarse or distant view.
      if (flagsChanged) {
        flags.count = 0;
        flagSpots.length = 0;
        for (const [id, record] of levels) if (record.showing) publishFlags(id, record.spots);
      }
      flags.visible = flags.count > 0;
    },
    recolour() {
      for (const s of flagSpots) paint(s.i, s.place);
    },
    dispose() {
      if (retired) return;
      retired = true;
      primer.dispose();
      // These merged place geometries and shared materials belong to this
      // realm. Module-level primitive templates are borrowed, not disposed.
      for (const record of levels.values()) {
        record.proxy.removeFromParent();
        record.proxy.geometry.dispose();
        for (const mesh of record.detail ?? []) {
          mesh.removeFromParent();
          mesh.geometry.dispose();
        }
      }
      flags.removeFromParent();
      flags.geometry.dispose();
      flags.material.dispose();
      for (const mat of [material, stoneMaterial, roofMaterial, proxyMaterial]) mat.dispose();
      levels.clear();
      built.clear();
      flagSpots.length = 0;
    }
  };
}

export { STONE, ROOF };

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
import { roofFinish, stoneFinish, woodFinish, weathering } from './city-finishes.mjs';
import { createCityLife } from './city-life.mjs';
import { createGeometryPrimer } from './geometry-primer.mjs';

const STONE = 0x78674d,
  STONE_DARK = 0x584635,
  ARCH = 0x231d19,
  TIMBER = 0x744237,
  ROOF = 0x293b44,
  PLANK = 0x6b5038,
  PLANK_DARK = 0x4a3726;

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
  const ornament = createConeGeometry3D({ radius: 0.21, height: 0.25, radialSegments: 6 });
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
    b.add(ornament, {
      position: [x, y0 + WH + 0.16, z],
      rotation: [Math.PI, 0, 0],
      color: 0x777853
    });
  }
  ornament.dispose();
  flags.push(
    [f.x + Math.cos(rot) * 1.9, y0 + WH + 0.3, f.z - Math.sin(rot) * 1.9],
    [f.x - Math.cos(rot) * 1.9, y0 + WH + 0.3, f.z + Math.sin(rot) * 1.9]
  );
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
  // Alternate raised warp and shadowed folds, with a dark sewn hem. All
  // the colours are relative to the owner's existing instance tint.
  const vertices = [],
    colors = [];
  function face(a, b, c, v) {
    vertices.push(...a, ...b, ...c, ...a, ...c, ...b);
    for (let i = 0; i < 6; i++) colors.push(v, v, v * 0.95);
  }
  const top = [
    [0, 1.488, 0],
    [0.081, 1.463, 0.032],
    [0.227, 1.445, 0.109],
    [0.421, 1.477, 0.076],
    [0.574, 1.427, -0.01],
    [0.698, 1.439, -0.031]
  ];
  const bands = [0, 0.033, 0.056, 0.463, 0.484, 0.521];
  const shades = [0.115, 0.74, 0.414, 0.735, 0.418];
  const point = (i, v) => [top[i][0] + v * i * 0.009, top[i][1] - v, top[i][2] - v * i * 0.011];
  for (let i = 0; i < top.length - 1; i++) {
    for (let j = 1; j < bands.length; j++) {
      const a = point(i, bands[j - 1]),
        d = point(i + 1, bands[j - 1]),
        b = point(i, bands[j]),
        c = point(i + 1, bands[j]);
      const k = shades[i] * [0, 0.18, 1.23, 1, 1.23, 0.18][j];
      face(a, b, c, k);
      face(a, c, d, k);
    }
  }
  // A lozenge woven across the fold, on both faces of the standard.
  // The centre and both edges follow the original piecewise cloth profile.
  for (const offset of [-0.007, 0.007]) {
    const weave = (u, v) => {
      const i = Math.floor(u),
        a = point(i, v),
        b = point(i + 1, v);
      return a.map((d, j) => d + (b[j] - d) * (u - i) + (j === 2 ? offset : 0));
    };
    for (const side of [-1, 1]) {
      const corner = weave(3 + side * 0.879, 0.262),
        core = weave(3 + side * 0.43, 0.262);
      for (const sign of [-1, 1]) {
        const edge = weave(3, 0.262 + sign * 0.172),
          inner = weave(3, 0.262 + sign * 0.081);
        face(edge, corner, core, 0.121);
        face(inner, edge, core, 0.121);
        face(weave(3, 0.262), inner, core, 1.37);
      }
    }
  }
  face(point(5, 0), [1.045, 1.482, 0.07], point(5, 0.158), 0.492);
  face(point(5, 0.204), [0.891, 1.203, 0.022], point(5, 0.315), 0.363);
  face(point(5, 0.521), [0.979, 0.971, 0.052], point(5, 0.369), 0.51);
  const cloth = createGeometry3D({ positions: vertices, colors });
  const tip = createConeGeometry3D({ radius: 0.058, height: 0.162, radialSegments: 6 });
  b.add(cloth, { keepColors: true, color: 0xffffff });
  b.add(tip, { position: [0, 1.62, 0], color: 0xb68b48 });
  cloth.dispose();
  tip.dispose();
  return b.build();
}

/**
 * The places of the map as models. `colourOf(nodeId)` gives the colour of whoever holds a place (or null). Returns
 * `update(x, z, reach)` to build what has come near, and `recolour()` after places change hands.
 */
export function createPlaces(scene, { quality = 'medium', colourOf, renderer, prepareGeometry = true }) {
  const tile = weathering();
  const material = woodFinish(tile),
    stoneMaterial = stoneFinish(tile),
    roofMaterial = roofFinish(tile);
  const built = new Map();
  const levels = new Map();
  const anchors = Object.values(FOOTPRINTS);
  let admissionOrder = anchors,
    previousFocus = null;
  const proxyMaterial = createStandardMaterial3D({ vertexColors: true, roughness: 0.94, metallic: 0, flatShading: true });
  const stats = {
    market: null,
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
  // Weave follows each standard's own bearing. The instance tint still
  // belongs to its owner and the low preset keeps the painted folds alone.
  const fabric = { vertexColors: true, roughness: 0.8, metallic: 0 };
  const flagMaterial = quality === 'low' ? createStandardMaterial3D(fabric) :
    createSurfaceMaterial3D({ ...fabric, surface: 'cloth', space: 'object', scale: 5.3, strength: .58, bump: .27 });
  const flags = new InstancedMesh3D(flagShape(), flagMaterial, flagCapacity);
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
    const parts = node.kind === 'city' ? walledCity(f, level, spots) : node.kind === 'pass' ? passFort(f, level, spots) : harbour(f, level, spots);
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
    return { meshes: group, spots, hearths: parts.hearths ?? [] };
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
  let life = null;
  function leave() {
    life?.dispose();
    life = stats.market = null;
    material.shader.uniforms[0] = 0;
  }
  function visit(view, state, dt, reduced, camera) {
    if (retired) return;
    const town = view?.kind === 'tour' && (view.frame === 0 || view.frame === 1 || view.frame === 3) ? FOOTPRINTS[view.id] : null;
    if (town?.kind !== 'city' || !levels.get(town.id)?.showing) {
      if (life) leave();
      return;
    }
    const day = Math.floor(state?.day ?? 0);
    // The campaign clock is stopped during a visit. Sample its market and
    // siege records once, including a newly started visit to the same town.
    if (life?.stats.city !== town.id || life.stats.day !== day) {
      leave();
      const order = state?.fair?.records?.[0];
      const fair = !!(
        order?.place === town.id &&
        !order.outcome &&
        !state.over &&
        state.fair.owner === state.player &&
        state.nodes[town.id]?.owner === state.player &&
        state.factions[state.player]?.alive
      );
      const siege = !!(state?.nodes?.[town.id]?.siege || Object.values(state?.armies ?? {}).some((a) => a.troops > 0 && a.besieging === town.id));
      life = createCityLife(scene, town, day, siege, fair, quality === 'low', stoneMaterial, levels.get(town.id).hearths);
      stats.market = life.stats;
    }
    material.shader.uniforms[0] = view.light === 2 ? 0.716 : view.light === 1 ? 0.046 : 0.396;
    life.update(dt, reduced || view.motion === false, camera, view.light ?? 0);
  }
  return {
    meshes: built,
    visit,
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
          record.hearths = detail.hearths;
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
      leave();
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
      tile.dispose();
      levels.clear();
      built.clear();
      flagSpots.length = 0;
    }
  };
}

export { STONE, ROOF };

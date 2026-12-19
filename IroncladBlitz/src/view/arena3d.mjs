// 次世代立体战场渲染器（2×2×2 微体素红砖与钛钢 InstancedMesh3D、createWater3D 实时反射战壕、摇曳隐蔽树林、能量基地核心与几何跳弹激光预瞄线）。
// 3D Battlefield Arena: 2-draw-call InstancedMesh3D sub-block masonry/steel, reflective water canals, stealth forest canopy,
// explosive fuel barrels, 6 floating holographic power-ups, HQ Energy Citadel, and 1-bounce geometric ricochet laser sight.

import {
  InstancedMesh3D,
  Mesh3D,
  Object3D,
  createBoxGeometry3D,
  createCylinderGeometry3D,
  createOctahedronGeometry3D,
  createPlaneGeometry3D,
  createPointLight3D,
  createSdfGeometry3D,
  createSphereGeometry3D,
  createStandardMaterial3D,
  createSurfaceMaterial3D,
  createUnlitMaterial3D,
  createWater3D,
  mat4Compose,
  quatFromEuler,
  sdfBox,
  sdfSphere,
  sdfUnion,
  setColor3D
} from '@egret/engine/world3d';
import {
  COLS,
  HALF_H,
  HALF_W,
  ROWS,
  SUB_SIZE,
  TILE,
  TILE_SIZE,
  subBlockCenterWorld,
  tileCenterWorld,
  tileIndex
} from '../sim/destructible.mjs';
import { POWERUPS } from '../sim/catalog.mjs';
import { predictAimPath } from '../sim/world.mjs';

const MAX_SUB_BLOCKS = COLS * ROWS * 8;
const UNIT_QUAT = new Float32Array([0, 0, 0, 1]);
const TMP_MAT = new Float32Array(16);
const TMP_POS = new Float32Array(3);
const TMP_SCALE = new Float32Array([1, 1, 1]);
const TMP_QUAT = new Float32Array([0, 0, 0, 1]);

export function createArena3D(scene) {
  const root = scene.addChild(new Object3D());
  root.name = 'ironclad-arena';

  // Shared geometries
  const floorGeo = createPlaneGeometry3D({ width: COLS * TILE_SIZE, height: ROWS * TILE_SIZE, widthSegments: 17, heightSegments: 13 });
  const borderWallGeo = createBoxGeometry3D({ width: COLS * TILE_SIZE + 2.4, height: 1.8, depth: 1.2 });
  const sideWallGeo = createBoxGeometry3D({ width: 1.2, height: 1.8, depth: ROWS * TILE_SIZE + 0.2 });

  // Bevelled SDF 1m × 0.72m × 1m masonry & titanium sub-block geometry
  const subBlockGeo = createSdfGeometry3D(sdfBox([0.96, 0.7, 0.96], { round: 0.06, color: 0xffffff }), {
    resolution: 22,
    sharp: true,
    edges: { amount: 0.38 },
    triangles: 420
  });

  // Sculpted stealth bush cluster
  const bushGeo = createSdfGeometry3D(
    sdfUnion(
      [
        sdfSphere(0.68, { at: [0, 0.45, 0], color: 0x2e8b57 }),
        sdfSphere(0.52, { at: [0.42, 0.35, 0.32], color: 0x3cb371 }),
        sdfSphere(0.48, { at: [-0.38, 0.38, -0.28], color: 0x276749 }),
        sdfSphere(0.45, { at: [0.28, 0.32, -0.36], color: 0x48bb78 })
      ],
      { smooth: 0.14 }
    ),
    { resolution: 28, variation: { amount: 0.1, seed: 5 }, triangles: 680 }
  );

  const iceTileGeo = createBoxGeometry3D({ width: TILE_SIZE - 0.04, height: 0.06, depth: TILE_SIZE - 0.04 });
  const barrelGeo = createCylinderGeometry3D({ radiusTop: 0.48, radiusBottom: 0.5, height: 1.18, radialSegments: 14 });
  const mineGeo = createCylinderGeometry3D({ radiusTop: 0.32, radiusBottom: 0.38, height: 0.18, radialSegments: 12 });
  const crystalGeo = createOctahedronGeometry3D({ radius: 0.56, detail: 0 });
  const beamGeo = createBoxGeometry3D({ width: 1, height: 0.06, depth: 0.09 });
  const ringGeo = createCylinderGeometry3D({ radiusTop: 0.72, radiusBottom: 0.72, height: 0.05, radialSegments: 20 });

  // Materials
  const floorMat = createSurfaceMaterial3D({
    surface: 'stone',
    color: 0x362b24,
    scale: 1.5,
    bump: 0.55,
    strength: 0.42,
    roughness: 0.84,
    metallic: 0.08
  });
  const borderMat = createSurfaceMaterial3D({
    surface: 'metal',
    color: 0x384556,
    scale: 2.0,
    bump: 0.65,
    strength: 0.45,
    roughness: 0.38,
    metallic: 0.68
  });
  const brickMat = createSurfaceMaterial3D({
    surface: 'brick',
    color: 0xb94e34,
    vertexColors: true,
    scale: 2.6,
    bump: 0.82,
    strength: 0.58,
    roughness: 0.72,
    metallic: 0.06
  });
  const steelMat = createSurfaceMaterial3D({
    surface: 'metal',
    color: 0x829ab1,
    vertexColors: true,
    scale: 3.0,
    bump: 0.7,
    strength: 0.45,
    roughness: 0.26,
    metallic: 0.82
  });
  const bushMat = createStandardMaterial3D({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.78,
    metallic: 0.02,
    opacity: 0.86,
    alphaMode: 'blend'
  });
  const iceMat = createStandardMaterial3D({
    color: 0x7be0ff,
    roughness: 0.08,
    metallic: 0.18,
    emissive: 0x0088cc,
    emissiveIntensity: 0.22,
    opacity: 0.78,
    alphaMode: 'blend'
  });
  const barrelMat = createStandardMaterial3D({
    color: 0xd93829,
    roughness: 0.34,
    metallic: 0.48,
    emissive: 0xff5500,
    emissiveIntensity: 0.24
  });
  const firePoolMat = createUnlitMaterial3D({
    color: 0xff5722,
    opacity: 0.72,
    alphaMode: 'blend',
    blending: 'additive',
    depthWrite: false,
    toneMapped: false
  });
  const mineMat = createStandardMaterial3D({
    color: 0x263238,
    metallic: 0.7,
    roughness: 0.32,
    emissive: 0xff1744,
    emissiveIntensity: 0.9
  });

  // Floor & armored perimeter fortress walls
  const floor = root.addChild(new Mesh3D(floorGeo, floorMat));
  floor.setRotation(-Math.PI / 2, 0, 0);
  floor.receiveShadow = true;

  const northWall = root.addChild(new Mesh3D(borderWallGeo, borderMat));
  northWall.setPosition(0, 0.75, -HALF_H - 0.6);
  northWall.castShadow = true;
  northWall.receiveShadow = true;

  const southWall = root.addChild(new Mesh3D(borderWallGeo, borderMat));
  southWall.setPosition(0, 0.75, HALF_H + 0.6);
  southWall.castShadow = true;

  const westWall = root.addChild(new Mesh3D(sideWallGeo, borderMat));
  westWall.setPosition(-HALF_W - 0.6, 0.75, 0);
  westWall.castShadow = true;
  westWall.receiveShadow = true;

  const eastWall = root.addChild(new Mesh3D(sideWallGeo, borderMat));
  eastWall.setPosition(HALF_W + 0.6, 0.75, 0);
  eastWall.castShadow = true;
  eastWall.receiveShadow = true;

  // Instanced 2x2x2 sub-blocks (2 draw calls for the entire destructible battlefield!)
  const brickInstances = root.addChild(new InstancedMesh3D(subBlockGeo, brickMat, MAX_SUB_BLOCKS));
  brickInstances.castShadow = true;
  brickInstances.receiveShadow = true;
  brickInstances.count = 0;

  const steelInstances = root.addChild(new InstancedMesh3D(subBlockGeo, steelMat, MAX_SUB_BLOCKS));
  steelInstances.castShadow = true;
  steelInstances.receiveShadow = true;
  steelInstances.count = 0;

  const bushInstances = root.addChild(new InstancedMesh3D(bushGeo, bushMat, COLS * ROWS));
  bushInstances.castShadow = false;
  bushInstances.count = 0;

  const iceInstances = root.addChild(new InstancedMesh3D(iceTileGeo, iceMat, COLS * ROWS));
  iceInstances.receiveShadow = true;
  iceInstances.count = 0;

  // Persistent Scorch Crater Marks & Dual Tank Tread Track Decals (Instanced ring buffer — zero per-frame allocations!)
  const MAX_SCORCH = 96;
  const scorchMat = createUnlitMaterial3D({
    color: 0x10131a,
    opacity: 0.66,
    alphaMode: 'blend',
    depthWrite: false
  });
  const scorchInstances = root.addChild(new InstancedMesh3D(ringGeo, scorchMat, MAX_SCORCH));
  scorchInstances.count = 0;
  let scorchCursor = 0;

  const MAX_TRACKS = 320;
  const trackMat = createUnlitMaterial3D({
    color: 0x141820,
    opacity: 0.36,
    alphaMode: 'blend',
    depthWrite: false
  });
  const trackGeo = createBoxGeometry3D({ width: 0.34, height: 0.02, depth: 0.92 });
  const trackInstances = root.addChild(new InstancedMesh3D(trackGeo, trackMat, MAX_TRACKS));
  trackInstances.count = 0;
  let trackCursor = 0;

  // Reflective Water Trenches container
  const waterGroup = root.addChild(new Object3D());
  let waterTiles = [];

  // HQ Energy Citadel Core
  const hqGroup = root.addChild(new Object3D());
  const hqPedestal = hqGroup.addChild(new Mesh3D(createBoxGeometry3D({ width: 1.75, height: 0.55, depth: 1.75 }), borderMat));
  hqPedestal.setPosition(0, 0.27, 0);
  hqPedestal.castShadow = true;
  const hqCoreMat = createUnlitMaterial3D({ color: 0x00e5ff, toneMapped: false });
  const hqCrystal = hqGroup.addChild(new Mesh3D(crystalGeo, hqCoreMat));
  hqCrystal.setPosition(0, 1.25, 0);
  const hqLight = hqGroup.addChild(createPointLight3D({ color: 0x00e5ff, intensity: 3.4, range: 9 }));
  hqLight.setPosition(0, 1.6, 0);

  // Dynamic entity pools (Fuel Barrels, Mines, Fire Pools, Power-Ups)
  const barrelNodes = new Map();
  const mineNodes = new Map();
  const powerupNodes = new Map();
  const firePoolMeshes = [];
  for (let i = 0; i < 16; i++) {
    const m = root.addChild(new Mesh3D(ringGeo, firePoolMat));
    m.visible = false;
    firePoolMeshes.push(m);
  }

  // 3D Tactical Laser Sight + 1st-Bounce Geometric Ricochet Preview Beams
  const laserMat1 = createUnlitMaterial3D({
    color: 0x40e0ff,
    opacity: 0.55,
    alphaMode: 'blend',
    blending: 'additive',
    depthWrite: false,
    toneMapped: false
  });
  const laserMat2 = createUnlitMaterial3D({
    color: 0xffb74d,
    opacity: 0.72,
    alphaMode: 'blend',
    blending: 'additive',
    depthWrite: false,
    toneMapped: false
  });
  const laserSeg1 = root.addChild(new Mesh3D(beamGeo, laserMat1));
  const laserSeg2 = root.addChild(new Mesh3D(beamGeo, laserMat2));
  const laserReticle = root.addChild(new Mesh3D(ringGeo, laserMat2));
  laserSeg1.visible = false;
  laserSeg2.visible = false;
  laserReticle.visible = false;

  let syncedGridVersion = -1;
  let builtBiome = '';
  let bushCoords = [];

  function clearWater() {
    for (const w of waterTiles) {
      waterGroup.removeChild(w);
      w.dispose?.();
    }
    waterTiles = [];
  }

  function rebuildStaticTerrain(world) {
    const theme = world.biomeTheme;
    if (world.biome !== builtBiome) {
      builtBiome = world.biome;
      setColor3D(floorMat.color, theme.floorColor);
      setColor3D(brickMat.color, theme.brickColor);
      setColor3D(steelMat.color, theme.steelColor);
    }

    clearWater();
    bushCoords = [];
    let iceCount = 0;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = world.grid.tiles[tileIndex(c, r)];
        const center = tileCenterWorld(c, r);
        if (t === TILE.WATER) {
          const water = createWater3D({
            width: TILE_SIZE,
            depth: TILE_SIZE,
            segments: 10,
            color: world.biome === 'foundry' ? 0x0e4d6e : 0x165b7a,
            deepColor: 0x071d2e,
            amplitude: 0.025,
            wavelength: 1.8,
            speed: 1.1,
            roughness: 0.14,
            reflectionSize: 0
          });
          water.setPosition(center.x, 0.04, center.z);
          waterGroup.addChild(water);
          waterTiles.push(water);
        } else if (t === TILE.FOREST) {
          bushCoords.push(center);
        } else if (t === TILE.ICE) {
          TMP_POS[0] = center.x;
          TMP_POS[1] = 0.03;
          TMP_POS[2] = center.z;
          mat4Compose(TMP_MAT, TMP_POS, UNIT_QUAT, TMP_SCALE);
          iceInstances.setMatrixAt(iceCount++, TMP_MAT);
        }
      }
    }
    iceInstances.count = iceCount;
    iceInstances.markInstancesDirty?.();
  }

  function rebuildDestructibleSubBlocks(grid) {
    let bCount = 0;
    let sCount = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = tileIndex(c, r);
        const t = grid.tiles[idx];
        if (t !== TILE.BRICK && t !== TILE.STEEL) continue;
        const mask = grid.subMasks[idx];
        if (mask === 0) continue;
        const target = t === TILE.STEEL ? steelInstances : brickInstances;
        for (let layer = 0; layer < 2; layer++) {
          for (let q = 0; q < 4; q++) {
            const bit = 1 << (q + layer * 4);
            if ((mask & bit) === 0) continue;
            const pos = subBlockCenterWorld(c, r, q, layer);
            TMP_POS[0] = pos.x;
            TMP_POS[1] = pos.y;
            TMP_POS[2] = pos.z;
            mat4Compose(TMP_MAT, TMP_POS, UNIT_QUAT, TMP_SCALE);
            if (t === TILE.STEEL) target.setMatrixAt(sCount++, TMP_MAT);
            else target.setMatrixAt(bCount++, TMP_MAT);
          }
        }
      }
    }
    brickInstances.count = bCount;
    steelInstances.count = sCount;
    brickInstances.markInstancesDirty?.();
    steelInstances.markInstancesDirty?.();
    syncedGridVersion = grid.version;
  }

  function addScorchMark(x, z, radius = 1.2) {
    const idx = scorchCursor % MAX_SCORCH;
    scorchCursor++;
    TMP_POS[0] = x;
    TMP_POS[1] = 0.025;
    TMP_POS[2] = z;
    const s = Math.max(0.7, radius * 0.85);
    const scale = [s, 1, s];
    mat4Compose(TMP_MAT, TMP_POS, UNIT_QUAT, scale);
    scorchInstances.setMatrixAt(idx, TMP_MAT);
    scorchInstances.count = Math.min(MAX_SCORCH, scorchCursor);
    scorchInstances.markInstancesDirty?.();
  }

  function addTrackMark(x, z, hullAngle) {
    const idx = trackCursor % MAX_TRACKS;
    trackCursor++;
    TMP_POS[0] = x;
    TMP_POS[1] = 0.015;
    TMP_POS[2] = z;
    quatFromEuler(TMP_QUAT, 0, -hullAngle, 0);
    mat4Compose(TMP_MAT, TMP_POS, TMP_QUAT, TMP_SCALE);
    trackInstances.setMatrixAt(idx, TMP_MAT);
    trackInstances.count = Math.min(MAX_TRACKS, trackCursor);
    trackInstances.markInstancesDirty?.();
  }

  function placeLaserBeam(mesh, seg, y) {
    const dx = seg.x1 - seg.x0;
    const dz = seg.z1 - seg.z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.15) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    mesh.setPosition((seg.x0 + seg.x1) * 0.5, y, (seg.z0 + seg.z1) * 0.5);
    mesh.setRotation(0, -Math.atan2(dz, dx), 0);
    mesh.setScale(len, 1, 1);
  }

  return {
    root,
    floor,
    addScorchMark,
    addTrackMark,
    loadStage(world) {
      scorchCursor = 0;
      scorchInstances.count = 0;
      trackCursor = 0;
      trackInstances.count = 0;
      for (const node of barrelNodes.values()) root.removeChild(node);
      barrelNodes.clear();
      for (const node of mineNodes.values()) root.removeChild(node);
      mineNodes.clear();
      for (const entry of powerupNodes.values()) {
        root.removeChild(entry.node);
        entry.mat.dispose();
      }
      powerupNodes.clear();
      builtBiome = '';
      rebuildStaticTerrain(world);
      rebuildDestructibleSubBlocks(world.grid);
    },
    sync(world, time, { showLaser = true } = {}) {
      if (world.grid.version !== syncedGridVersion) {
        rebuildDestructibleSubBlocks(world.grid);
      }

      for (const w of waterTiles) {
        w.update?.(1 / 60);
      }

      // Animate swaying stealth bushes & part them when a tank drives through
      for (let i = 0; i < bushCoords.length; i++) {
        const b = bushCoords[i];
        let pushScale = 1.0;
        for (const t of world.tanks) {
          if (!t.alive) continue;
          const d = Math.hypot(t.x - b.x, t.z - b.z);
          if (d < 1.35) pushScale = Math.min(pushScale, 0.76 + d * 0.16);
        }
        const sway = Math.sin(time * 2.2 + b.x * 0.7 + b.z * 0.5) * 0.08;
        TMP_POS[0] = b.x + sway * 0.4;
        TMP_POS[1] = 0.02;
        TMP_POS[2] = b.z;
        quatFromEuler(TMP_QUAT, 0, sway, sway * 0.5);
        mat4Compose(TMP_MAT, TMP_POS, TMP_QUAT, [pushScale, pushScale, pushScale]);
        bushInstances.setMatrixAt(i, TMP_MAT);
      }
      bushInstances.count = bushCoords.length;
      if (bushCoords.length) bushInstances.markInstancesDirty?.();

      // Sync HQ Citadel Crystal
      if (world.hq && world.hq.alive) {
        hqGroup.visible = true;
        hqGroup.setPosition(world.hq.x, 0, world.hq.z);
        hqCrystal.setRotation(0.35, time * 1.9, 0.2);
        hqCrystal.setPosition(0, 1.22 + Math.sin(time * 3.2) * 0.12, 0);
        const fortified = world.hq.fortifyTimer > 0;
        const lowHp = world.hq.hp < world.hq.maxHp * 0.4;
        const col = fortified ? 0xffd54f : lowHp ? 0xff3d00 : 0x00e5ff;
        setColor3D(hqCoreMat.color, col);
        setColor3D(hqLight.color, col);
        hqLight.intensity = 3.2 + Math.sin(time * 6) * 0.8;
      } else {
        hqGroup.visible = false;
      }

      // Sync Explosive Fuel Barrels
      for (const b of world.barrels) {
        let node = barrelNodes.get(b.id);
        if (b.alive && !node) {
          node = root.addChild(new Mesh3D(barrelGeo, barrelMat));
          node.castShadow = true;
          node.receiveShadow = true;
          barrelNodes.set(b.id, node);
        }
        if (node) {
          node.visible = b.alive;
          if (b.alive) node.setPosition(b.x, 0.59, b.z);
        }
      }

      // Sync Proximity Mines
      const activeMineIds = new Set();
      for (const m of world.mines) {
        if (!m.alive) continue;
        activeMineIds.add(m.id);
        let node = mineNodes.get(m.id);
        if (!node) {
          node = root.addChild(new Mesh3D(mineGeo, mineMat));
          mineNodes.set(m.id, node);
        }
        node.visible = true;
        node.setPosition(m.x, 0.09, m.z);
        const blink = m.armTimer <= 0 ? 1 + 0.18 * Math.sin(time * 16) : 0.85;
        node.setScale(blink, 1, blink);
      }
      for (const [id, node] of mineNodes) {
        if (!activeMineIds.has(id)) {
          root.removeChild(node);
          mineNodes.delete(id);
        }
      }

      // Sync Napalm Fire Pools
      for (let i = 0; i < firePoolMeshes.length; i++) {
        const pool = world.firePools[i];
        const mesh = firePoolMeshes[i];
        if (!pool) {
          mesh.visible = false;
          continue;
        }
        mesh.visible = true;
        mesh.setPosition(pool.x, 0.05, pool.z);
        const flicker = pool.radius * (1.28 + 0.12 * Math.sin(time * 19 + i));
        mesh.setScale(flicker, 1, flicker);
      }

      // Sync Floating Holographic Power-Ups
      const activePowIds = new Set();
      for (const p of world.powerups) {
        if (!p.alive) continue;
        activePowIds.add(p.id);
        let entry = powerupNodes.get(p.id);
        if (!entry) {
          const mat = createUnlitMaterial3D({ color: POWERUPS[p.kind]?.color ?? 0xffd54f, toneMapped: false });
          const holder = root.addChild(new Object3D());
          const gem = holder.addChild(new Mesh3D(crystalGeo, mat));
          gem.setScale(0.75, 0.75, 0.75);
          const halo = holder.addChild(new Mesh3D(ringGeo, mat));
          halo.setPosition(0, -0.52, 0);
          const light = holder.addChild(createPointLight3D({ color: POWERUPS[p.kind]?.color ?? 0xffd54f, intensity: 2.2, range: 4.8 }));
          light.setPosition(0, 0.4, 0);
          entry = { node: holder, gem, mat };
          powerupNodes.set(p.id, entry);
        }
        entry.node.setPosition(p.x, 0.72 + Math.sin(time * 4.5) * 0.14, p.z);
        entry.gem.setRotation(0.4, time * 3.0, 0.3);
        entry.node.visible = p.ttl > 3 || Math.sin(time * 22) > -0.2;
      }
      for (const [id, entry] of powerupNodes) {
        if (!activePowIds.has(id)) {
          root.removeChild(entry.node);
          entry.mat.dispose();
          powerupNodes.delete(id);
        }
      }

      // Sync 3D Tactical Laser Sight + 1-Bounce Ricochet Trajectory for Player 1
      const hero = world.hero;
      if (showLaser && hero && hero.alive && world.outcome === 'playing') {
        const segs = predictAimPath(world, hero, hero.turretAngle);
        placeLaserBeam(laserSeg1, segs[0], 0.56);
        if (segs.length >= 2) {
          placeLaserBeam(laserSeg2, segs[1], 0.56);
          const end = segs[1];
          laserReticle.visible = end.hitKind === 'enemy' || end.hitKind === 'barrel';
          if (laserReticle.visible) {
            laserReticle.setPosition(end.x1, 0.08, end.z1);
            const pulse = 0.85 + 0.16 * Math.sin(time * 14);
            laserReticle.setScale(pulse, 1, pulse);
          }
        } else {
          laserSeg2.visible = false;
          const end = segs[0];
          laserReticle.visible = end.hitKind === 'enemy' || end.hitKind === 'barrel';
          if (laserReticle.visible) {
            laserReticle.setPosition(end.x1, 0.08, end.z1);
            laserReticle.setScale(0.85, 1, 0.85);
          }
        }
      } else {
        laserSeg1.visible = false;
        laserSeg2.visible = false;
        laserReticle.visible = false;
      }
    },
    dispose() {
      clearWater();
      floorGeo.dispose();
      borderWallGeo.dispose();
      sideWallGeo.dispose();
      subBlockGeo.dispose();
      bushGeo.dispose();
      iceTileGeo.dispose();
      barrelGeo.dispose();
      mineGeo.dispose();
      crystalGeo.dispose();
      beamGeo.dispose();
      ringGeo.dispose();
      trackGeo.dispose();
      floorMat.dispose();
      borderMat.dispose();
      brickMat.dispose();
      steelMat.dispose();
      bushMat.dispose();
      iceMat.dispose();
      barrelMat.dispose();
      firePoolMat.dispose();
      mineMat.dispose();
      scorchMat.dispose();
      trackMat.dispose();
      hqCoreMat.dispose();
      laserMat1.dispose();
      laserMat2.dispose();
    }
  };
}

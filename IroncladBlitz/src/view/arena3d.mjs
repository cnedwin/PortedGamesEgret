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
  createStandardMaterial3D,
  createUnlitMaterial3D,
  createWater3D,
  mat4Compose,
  quatFromEuler,
  setColor3D
} from '@egret/engine/world3d';
import {
  COLS,
  ROWS,
  TILE,
  TILE_SIZE,
  subBlockCenterWorld,
  tileCenterWorld,
  tileIndex
} from '../sim/destructible.mjs';
import { barricade, factionBrackets, commandPost, foliage, fuelDrum, outpost, pavement, sightRing } from './foundry.mjs';
import { groundStamp, rolledSteel } from './finishes.mjs';
import { POWERUPS, TWIN_OFFSET, effectiveWeaponStats } from '../sim/catalog.mjs';
import { predictAimPath } from '../sim/world.mjs';

const MAX_SUB_BLOCKS = COLS * ROWS * 8;
const UNIT_QUAT = new Float32Array([0, 0, 0, 1]);
const TMP_MAT = new Float32Array(16);
const TMP_POS = new Float32Array(3);
const TMP_SCALE = new Float32Array([1, 1, 1]);
const TMP_QUAT = new Float32Array([0, 0, 0, 1]);

// The warm-up tile and every live canal must share the same material features.
export function createCanalTile(biome) {
  return createWater3D({
    width: TILE_SIZE,
    depth: TILE_SIZE,
    segments: 10,
    color: biome === 'foundry' ? 0x0e4d6e : 0x165b7a,
    deepColor: 0x071d2e,
    amplitude: 0.025,
    wavelength: 1.8,
    speed: 1.1,
    roughness: 0.34,
    clarity: 0.19,
    depthFade: 0.102,
    foamWidth: 0.016,
    caustics: 0.12,
    reflectionSize: 0
  });
}

export function createArena3D(scene) {
  const root = scene.addChild(new Object3D());
  root.name = 'ironclad-arena';

  // Shared geometries
  const floorGeo = createPlaneGeometry3D({ width: COLS * TILE_SIZE, height: ROWS * TILE_SIZE, widthSegments: 17, heightSegments: 13 });
  const borderWallGeo = outpost();
  const subBlockGeo = barricade(false);
  const armorGeo = barricade(true);
  const bushGeo = foliage();
  const barrelGeo = fuelDrum();
  const hqGeo = commandPost();
  const haloGeo = sightRing();
  const iceTileGeo = createBoxGeometry3D({ width: TILE_SIZE - 0.04, height: 0.06, depth: TILE_SIZE - 0.04 });
  const mineGeo = createCylinderGeometry3D({ radiusTop: 0.32, radiusBottom: 0.38, height: 0.18, radialSegments: 12 });
  const crystalGeo = createOctahedronGeometry3D({ radius: 0.56, detail: 0 });
  const beamGeo = createBoxGeometry3D({ width: 1, height: 0.06, depth: 0.09 });
  const ringGeo = createCylinderGeometry3D({ radiusTop: 0.72, radiusBottom: 0.72, height: 0.05, radialSegments: 20 });

  // Materials
  const slab = pavement();
  const grain = rolledSteel();
  const floorMat = createStandardMaterial3D({ map:slab, roughness:0.9, metallic:0.03 });
  const borderMat = createStandardMaterial3D({ vertexColors:true, roughness:0.77, metallic:0.34 });
  const brickMat = createStandardMaterial3D({ map:grain, vertexColors:true, roughness:0.86, metallic:0.03 });
  const steelMat = createStandardMaterial3D({ vertexColors:true, roughness:0.41, metallic:0.56 });
  const bushMat = createStandardMaterial3D({ vertexColors:true, roughness:0.88, side:'double' });
  const iceMat = createStandardMaterial3D({
    color: 0x78b8dc,
    roughness: 0.38,
    map:grain,
    metallic: 0.18,
    emissive: 0x0088cc,
    emissiveIntensity: 0.22,
    opacity: 0.78,
    alphaMode: 'blend'
  });
  const barrelMat = createStandardMaterial3D({ vertexColors:true, roughness:0.53, metallic:0.27 });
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

  floor.castShadow=false;
  const perimeter = root.addChild(new Mesh3D(borderWallGeo, borderMat));
  perimeter.receiveShadow = true;
  // Instanced 2x2x2 sub-blocks (2 draw calls for the entire destructible battlefield!)
  const brickInstances = root.addChild(new InstancedMesh3D(subBlockGeo, brickMat, MAX_SUB_BLOCKS));
  brickInstances.castShadow = true;
  brickInstances.receiveShadow = true;
  brickInstances.count = 0;

  const steelInstances = root.addChild(new InstancedMesh3D(armorGeo, steelMat, MAX_SUB_BLOCKS));
  steelInstances.castShadow = true;
  steelInstances.receiveShadow = true;
  steelInstances.count = 0;
  // Allocate the per-cell tint channel before program preparation. Live
  // cells receive their terrain colors in loadStage, starting at slot zero.
  for (const batch of [brickInstances, steelInstances]) batch.setColorAt(0, 1, 1, 1);

  const bushInstances = root.addChild(new InstancedMesh3D(bushGeo, bushMat, COLS * ROWS));
  bushInstances.castShadow = true;
  bushInstances.receiveShadow = true;
  bushInstances.count = 0;

  const iceInstances = root.addChild(new InstancedMesh3D(iceTileGeo, iceMat, COLS * ROWS));
  iceInstances.receiveShadow = true;
  iceInstances.count = 0;

  // Persistent Scorch Crater Marks & Dual Tank Tread Track Decals (Instanced ring buffer — zero per-frame allocations!)
  // One contact batch for the destructible cover, another for moving actors.
  // Keep circular team brackets clear of the laser path and unseen enemies.
  const softMask = groundStamp();
  const soot = groundStamp(true);
  const stampGeo = createPlaneGeometry3D({width:1,height:1});
  const down = new Float32Array([ -Math.SQRT1_2,0,0,Math.SQRT1_2 ]);
  const shadowMat = createUnlitMaterial3D({
    color:0x090d18,map:softMask,opacity:0.59,alphaMode:'blend',depthWrite:false
  });
  const tileShadows=root.addChild(new InstancedMesh3D(stampGeo,shadowMat,MAX_SUB_BLOCKS/2));
  const contacts=root.addChild(new InstancedMesh3D(stampGeo,shadowMat,COLS*ROWS));
  const bracketGeo=factionBrackets();
  const bracketMat=createUnlitMaterial3D({color:0xffffff,toneMapped:false});
  const badges=root.addChild(new InstancedMesh3D(bracketGeo,bracketMat,COLS*ROWS));
  badges.setColorAt(0, 1, 1, 1);
  for(const batch of [tileShadows,contacts,badges]) {
    batch.count=0;
    batch.castShadow=false;
  }

  const MAX_SCORCH = 96;
  const scorchMat = createUnlitMaterial3D({
    color: 0x10131a,
    map: soot,
    opacity: 0.81,
    alphaMode: 'blend',
    depthWrite: false
  });
  const scorchInstances = root.addChild(new InstancedMesh3D(stampGeo, scorchMat, MAX_SCORCH));
  scorchInstances.castShadow=false;
  scorchInstances.count = 0;
  let scorchCursor = 0;

  const MAX_TRACKS = 320;
  const trackMat = createUnlitMaterial3D({
    color: 0x141820,
    opacity: 0.36,
    alphaMode: 'blend',
    depthWrite: false
  });
  const trackGeo = createBoxGeometry3D({ width: 0.19, height: 0.012, depth: 0.33 });
  const trackInstances = root.addChild(new InstancedMesh3D(trackGeo, trackMat, MAX_TRACKS));
  trackInstances.castShadow=false;
  trackInstances.count = 0;
  let trackCursor = 0;

  // Reflective Water Trenches container
  const waterGroup = root.addChild(new Object3D());
  let waterTiles = [];

  // HQ Energy Citadel Core
  const hqGroup = root.addChild(new Object3D());
  const hqPedestal = hqGroup.addChild(new Mesh3D(hqGeo, borderMat));
  hqPedestal.receiveShadow = true;
  hqPedestal.castShadow = true;
  const hqCoreMat = createUnlitMaterial3D({ color: 0x00e5ff, toneMapped: false });
  const hqCrystal = hqGroup.addChild(new Mesh3D(crystalGeo, hqCoreMat));
  hqCrystal.setScale(0.694, 0.983, 0.694);
  const hqHalo = hqGroup.addChild(new Mesh3D(haloGeo,hqCoreMat));
  hqHalo.setPosition(0,0.809,0);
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
    opacity: 0.79,
    alphaMode: 'blend',
    blending: 'additive',
    depthWrite: false,
    toneMapped: false
  });
  const laserMat2 = createUnlitMaterial3D({
    color: 0xffb74d,
    opacity: 0.89,
    alphaMode: 'blend',
    blending: 'additive',
    depthWrite: false,
    toneMapped: false
  });
  // Pool both sights even before the second barrel is unlocked.
  const sights = [0, 1].map(() => {
    const direct = root.addChild(new Mesh3D(beamGeo, laserMat1));
    const rebound = root.addChild(new Mesh3D(beamGeo, laserMat2));
    const reticle = root.addChild(new Mesh3D(haloGeo, laserMat2));
    direct.visible = rebound.visible = reticle.visible = false;
    return { direct, rebound, reticle };
  });
  const bankMark = root.addChild(new Object3D());
  const bankRing = bankMark.addChild(new Mesh3D(haloGeo, laserMat2));
  const elbows = [laserMat1,laserMat2].map(mat => bankMark.addChild(new Mesh3D(beamGeo,mat)));
  bankMark.visible = false;
  function markBounce(segments, time, until) {
    const [hit,bounce] = segments;
    if (!bounce || hit.hitKind !== 'steel') return;
    bankMark.visible = true;
    bankMark.setPosition(hit.x1,1.54,hit.z1);
    bankRing.visible = time < until;
    if (bankRing.visible) bankRing.setScale(.93,1,.93);
    // Only the two short rays at the point of impact clear the wall cap.
    for (let i=0;i<2;i++) {
      const dx=(i ? bounce.x1 : hit.x0)-hit.x1;
      const dz=(i ? bounce.z1 : hit.z0)-hit.z1;
      const a=Math.atan2(dz,dx), length=Math.min(1.07,Math.hypot(dx,dz));
      const arm=elbows[i];
      arm.setPosition(Math.cos(a)*length*.5,.01,Math.sin(a)*length*.5);
      arm.setRotation(0,-a,0);
      arm.setScale(length,2,2.2);
    }
  }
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
      setColor3D(floorMat.color, world.biome==='refinery'?0xaba69f:world.biome==='foundry'?0x859ab3:0xb0c0d2);
      setColor3D(brickMat.color, world.biome==='refinery'?0xa9644d:theme.brickColor);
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
          const water = createCanalTile(world.biome);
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
    let shadows = 0;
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
            if (layer===0) tileShadows.setTransformAt(shadows++,[pos.x-0.14,0.012,pos.z-0.13],down,1.985);
            TMP_POS[0] = pos.x;
            TMP_POS[1] = pos.y;
            TMP_POS[2] = pos.z;
            mat4Compose(TMP_MAT, TMP_POS, UNIT_QUAT, TMP_SCALE);
            const slot=t===TILE.STEEL?sCount++:bCount++;
            target.setMatrixAt(slot,TMP_MAT);
            const grade = ((idx*37+q*17+c*r)%13)/12;
            const shade = (layer===0 ? 0.58 : 0.78)+grade*0.28;
            const fired = t === TILE.BRICK ? (grade-0.45)*0.34 : 0;
            target.setColorAt(slot,shade,shade+fired,shade+fired*0.76);
          }
        }
      }
    }
    tileShadows.count = shadows;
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
    scorchInstances.setTransformAt(idx,TMP_POS,down,Math.max(1.27,radius*2.14));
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
    mesh.setScale(len, 1.2, 1.42);
  }

  return {
    root,
    floor,
    badges,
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

      let shadowCount=0, badgeCount=0;
      const shadow=(item,scale)=>{
        if (shadowCount>=contacts.capacity) return;
        TMP_POS[0]=item.x-0.072;
        TMP_POS[1]=0.013;
        TMP_POS[2]=item.z-0.075;
        contacts.setTransformAt(shadowCount++,TMP_POS,down,scale);
      };
      for(const t of world.tanks) {
        if(!t.alive) continue;
        shadow(t,t.isBoss?5.25:2.81);
        if ((t.concealed && t.team==='enemy') || badgeCount>=badges.capacity) continue;
        const ally=t.team==='ally';
        TMP_POS[0]=t.x;
        TMP_POS[1]=0.108;
        TMP_POS[2]=t.z;
        quatFromEuler(TMP_QUAT,0,-t.hullAngle,0);
        badges.setTransformAt(badgeCount,TMP_POS,TMP_QUAT,t.isBoss?1.965:1);
        if(ally) badges.setColorAt(badgeCount,0.072,1,t.id==='p1'?1:0.313);
        else badges.setColorAt(badgeCount,1,0.068,0.044);
        badgeCount++;
      }
      for(const barrel of world.barrels) if(barrel.alive) shadow(barrel,1.727);
      for(const bush of bushCoords) shadow(bush,2.542);
      if(world.hq?.alive) shadow(world.hq,3.231);
      contacts.count=shadowCount;
      badges.count=badgeCount;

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
        quatFromEuler(TMP_QUAT, 0, sway+i*1.976, sway * 0.5);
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
        hqHalo.setRotation(0,time*0.59,0);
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
          const halo = holder.addChild(new Mesh3D(haloGeo, mat));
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
      bankMark.visible = false;
      const active = showLaser && hero?.alive && world.outcome === 'playing';
      const twin = active && effectiveWeaponStats(hero).twinShot;
      for (let i = 0; i < sights.length; i++) {
        const {direct, rebound, reticle} = sights[i];
        if (!active || (i && !twin)) {
          direct.visible = rebound.visible = reticle.visible = false;
          continue;
        }
        const offset = twin ? (i ? TWIN_OFFSET : -TWIN_OFFSET) : 0;
        const segs = predictAimPath(world, hero, hero.turretAngle, 40, offset);
        if (!bankMark.visible) markBounce(segs, time, world.bankHintUntil);
        placeLaserBeam(direct, segs[0], .64);
        if (segs[1]) placeLaserBeam(rebound, segs[1], .64);
        else rebound.visible = false;
        const end = segs.at(-1);
        reticle.visible = end.hitKind === 'enemy' || end.hitKind === 'barrel';
        if (reticle.visible) {
          reticle.setPosition(end.x1, .1, end.z1);
          const radius = twin ? .58 : .85;
          reticle.setScale(radius, 1, radius);
        }
      }
    },
    dispose() {
      clearWater();
      floorGeo.dispose();
      borderWallGeo.dispose();
      armorGeo.dispose();
      hqGeo.dispose();
      haloGeo.dispose();
      grain.dispose();
      slab.dispose();
      stampGeo.dispose();
      soot.dispose();
      softMask.dispose();
      shadowMat.dispose();
      bracketGeo.dispose();
      bracketMat.dispose();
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

// 欧美潮玩重装战车与「铁砧号」陆地巡洋舰 SDF 硬表面倒角三维模型库：
// 使用白鹭 7.3.0 createSdfGeometry3D(sharp + edges 掉漆磨损高光) + 双语(GLSL/WGSL)菲涅尔边缘光与受击闪白着色器。
// Western stylized heavy tank & Landcruiser Anvil Boss 3D models sculpted via Egret 7.3.0 SDF bevelled hard-surface fields.

import {
  Mesh3D,
  Object3D,
  createBoxGeometry3D,
  createCustomShader3D,
  createCylinderGeometry3D,
  createPointLight3D,
  createSdfGeometry3D,
  createSphereGeometry3D,
  createStandardMaterial3D,
  createUnlitMaterial3D,
  sdfBox,
  sdfCylinder,
  sdfMirror,
  sdfSphere,
  sdfSubtract,
  sdfUnion,
  setColor3D
} from '@egret/engine/world3d';

const ARMOR_GLSL = `
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
  vec3 viewDir = normalize(uCameraPosition.xyz - worldPosition);
  float fresnel = pow(1.0 - clamp(dot(normalize(normal), viewDir), 0.0, 1.0), 2.6);
  float flash = uCustom[0].x;
  float overclock = uCustom[0].y;
  float cloak = uCustom[0].z;
  vec3 rimColor = uCustom[1].rgb;
  vec3 c = color.rgb + rimColor * fresnel * (0.34 + overclock * 0.55);
  c += rimColor * overclock * 0.18;
  c = mix(c, vec3(2.2, 2.1, 1.9), clamp(flash, 0.0, 0.88));
  float alpha = mix(color.a, 0.35 + fresnel * 0.45, cloak);
  return vec4(c, alpha);
}
`;

const ARMOR_WGSL = `
fn customFragment(color: vec4f, worldPosition: vec3f, normal: vec3f, uv: vec2f) -> vec4f {
  let viewDir = normalize(frame.cameraPosition.xyz - worldPosition);
  let fresnel = pow(1.0 - clamp(dot(normalize(normal), viewDir), 0.0, 1.0), 2.6);
  let flash = material.custom[0].x;
  let overclock = material.custom[0].y;
  let cloak = material.custom[0].z;
  let rimColor = material.custom[1].xyz;
  var c = color.rgb + rimColor * fresnel * (0.34 + overclock * 0.55);
  c += rimColor * overclock * 0.18;
  c = mix(c, vec3f(2.2, 2.1, 1.9), clamp(flash, 0.0, 0.88));
  let alpha = mix(color.a, 0.35 + fresnel * 0.45, cloak);
  return vec4f(c, alpha);
}
`;

function hexToRgbLinear(hex) {
  const out = new Float32Array(3);
  setColor3D(out, hex);
  return out;
}

/** Build and cache shared bevelled SDF tank hull, turret and prop geometries once per renderer session. */
export function createTankGeometryLibrary() {
  // Separate dark gunmetal Track Pods + Roadwheels from painted Faction Armor so every tank pops with 5-tone contrast!
  const wheels = [];
  for (const wx of [-0.48, -0.16, 0.16, 0.48]) {
    wheels.push(
      sdfCylinder(0.14, 0.16, { at: [wx, 0.15, 0.67], rotation: [Math.PI / 2, 0, 0], round: 0.03, color: 0x7c8b9e })
    );
  }
  const singleTrackSide = sdfUnion(
    [
      sdfSubtract(
        sdfBox([1.5, 0.44, 0.34], { at: [0, 0.24, 0.55], round: 0.09, color: 0x262d3a }),
        sdfBox([1.22, 0.2, 0.14], { at: [0, 0.14, 0.68], round: 0.02, color: 0x131720 })
      ),
      ...wheels
    ],
    { smooth: 0.015 }
  );
  const trackGeo = createSdfGeometry3D(sdfMirror(singleTrackSide, { axis: 'z' }), {
    resolution: 44,
    sharp: true,
    edges: { amount: 0.38 },
    triangles: 2200
  });

  const hullCore = sdfUnion(
    [
      sdfBox([1.36, 0.38, 0.8], { at: [-0.04, 0.31, 0], round: 0.08, color: 0xe6eef8 }),
      // Sloped front glacis plate + armored headlight bumper
      sdfBox([0.5, 0.25, 0.76], { at: [0.56, 0.27, 0], rotation: [0, 0, -0.28], round: 0.05, color: 0xffffff }),
      // Rear raised engine deck block
      sdfBox([0.44, 0.16, 0.64], { at: [-0.46, 0.5, 0], round: 0.04, color: 0xaab8c8 })
    ],
    { smooth: 0.03 }
  );
  const standardHullGeo = createSdfGeometry3D(hullCore, {
    resolution: 42,
    sharp: true,
    edges: { amount: 0.46 },
    variation: { amount: 0.06, seed: 3 },
    triangles: 2000
  });

  // Heavy Siege Hull (Mammoth & Juggernaut) with V-Dozer front plow
  const heavyDozer = sdfBox([0.26, 0.36, 1.42], { at: [0.85, 0.22, 0], rotation: [0, 0, 0.24], round: 0.04, color: 0xfff3d1 });
  const heavyHullGeo = createSdfGeometry3D(sdfUnion([hullCore, heavyDozer], { smooth: 0.025 }), {
    resolution: 44,
    sharp: true,
    edges: { amount: 0.48 },
    variation: { amount: 0.07, seed: 9 },
    triangles: 2400
  });

  // Rounded Western Tactical Turret with gun mantlet & commander hatch
  const turretBody = sdfUnion(
    [
      sdfBox([0.88, 0.38, 0.8], { at: [-0.05, 0.2, 0], round: 0.13, color: 0xffffff }),
      sdfBox([0.26, 0.26, 0.46], { at: [0.36, 0.2, 0], round: 0.06, color: 0xd8e4f0 }),
      sdfBox([0.38, 0.26, 0.58], { at: [-0.47, 0.24, 0], round: 0.06, color: 0xb0bfd0 }),
      sdfCylinder(0.19, 0.15, { at: [-0.1, 0.43, 0.16], round: 0.04, color: 0xe2ecf5 })
    ],
    { smooth: 0.035 }
  );
  const standardTurretGeo = createSdfGeometry3D(turretBody, {
    resolution: 40,
    sharp: true,
    edges: { amount: 0.45 },
    triangles: 1800
  });

  // Colossal Boss Landcruiser Anvil Hull
  const bossTracks = sdfMirror(
    sdfBox([3.1, 0.78, 0.68], { at: [0, 0.4, 1.24], round: 0.1, color: 0x1c2029 }),
    { axis: 'z' }
  );
  const bossDeck = sdfUnion(
    [
      sdfBox([2.85, 0.74, 1.88], { at: [-0.1, 0.52, 0], round: 0.1, color: 0x3b4252 }),
      // Massive Frontal Alloy Bulldozer Shield
      sdfBox([0.42, 0.86, 2.95], { at: [1.54, 0.48, 0], rotation: [0, 0, 0.26], round: 0.06, color: 0xf59e0b }),
      // Upper Citadel Superstructure
      sdfBox([1.55, 0.52, 1.32], { at: [-0.22, 1.02, 0], round: 0.08, color: 0x4c566a })
    ],
    { smooth: 0.04 }
  );
  const bossHullGeo = createSdfGeometry3D(sdfUnion([bossDeck, bossTracks], { smooth: 0.03 }), {
    resolution: 54,
    sharp: true,
    edges: { amount: 0.48 },
    variation: { amount: 0.08, seed: 21 },
    triangles: 4800
  });

  const shieldSphereGeo = createSphereGeometry3D({ radius: 1.18, widthSegments: 20, heightSegments: 14 });
  const barrelCylGeo = createCylinderGeometry3D({ radiusTop: 0.085, radiusBottom: 0.105, height: 1.05, radialSegments: 12 });
  const muzzleGeo = createBoxGeometry3D({ width: 0.24, height: 0.22, depth: 0.24 });
  const plateGeo = createBoxGeometry3D({ width: 0.42, height: 0.26, depth: 0.12 });
  const starPipGeo = createSphereGeometry3D({ radius: 0.09, widthSegments: 8, heightSegments: 6 });

  return {
    trackGeo,
    standardHullGeo,
    heavyHullGeo,
    standardTurretGeo,
    bossHullGeo,
    shieldSphereGeo,
    barrelCylGeo,
    muzzleGeo,
    plateGeo,
    starPipGeo,
    dispose() {
      trackGeo.dispose();
      standardHullGeo.dispose();
      heavyHullGeo.dispose();
      standardTurretGeo.dispose();
      bossHullGeo.dispose();
      shieldSphereGeo.dispose();
      barrelCylGeo.dispose();
      muzzleGeo.dispose();
      plateGeo.dispose();
      starPipGeo.dispose();
    }
  };
}

function makeArmorMaterial(baseColorHex, rimColorHex) {
  const rim = hexToRgbLinear(rimColorHex);
  const mat = createStandardMaterial3D({
    color: baseColorHex,
    vertexColors: true,
    metallic: 0.54,
    roughness: 0.36
  });
  mat.shader = createCustomShader3D({
    key: 'ironclad-armor-v1',
    glsl: ARMOR_GLSL,
    wgsl: ARMOR_WGSL,
    uniforms: [0, 0, 0, 0, rim[0], rim[1], rim[2], 1]
  });
  return mat;
}

/** Build an articulated 3D tank actor (root -> suspensionPivot -> hullMesh + eraPlates + turretPivot -> barrelPivot + glowCore). */
export function createTankActor3D(lib, tank) {
  const root = new Object3D();
  root.name = `tank-${tank.id}`;

  const suspension = root.addChild(new Object3D());
  const isHeavy = tank.chassis === 'mammoth' || tank.archetype === 'juggernaut' || tank.archetype === 'siege';
  const armorMat = makeArmorMaterial(tank.color, tank.glow ?? tank.accent);
  const accentMat = createStandardMaterial3D({
    color: tank.accent,
    metallic: 0.65,
    roughness: 0.28,
    emissive: tank.glow ?? tank.accent,
    emissiveIntensity: 0.32
  });
  const glowMat = createUnlitMaterial3D({
    color: tank.glow ?? 0x40c4ff,
    toneMapped: false
  });
  const gunmetalMat = createStandardMaterial3D({
    color: 0xffffff,
    vertexColors: true,
    metallic: 0.62,
    roughness: 0.42
  });
  const darkBarrelMat = createStandardMaterial3D({
    color: 0x2c3545,
    metallic: 0.78,
    roughness: 0.28
  });

  if (!tank.isBoss) {
    const trackMesh = suspension.addChild(new Mesh3D(lib.trackGeo, gunmetalMat));
    trackMesh.castShadow = true;
    trackMesh.receiveShadow = true;
  }

  const hullGeo = tank.isBoss ? lib.bossHullGeo : isHeavy ? lib.heavyHullGeo : lib.standardHullGeo;
  const hullMesh = suspension.addChild(new Mesh3D(hullGeo, armorMat));
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;

  // Front armored twin headlights
  if (!tank.isBoss) {
    for (const side of [-0.26, 0.26]) {
      const lamp = suspension.addChild(new Mesh3D(lib.starPipGeo, glowMat));
      lamp.setPosition(0.74, 0.34, side);
      lamp.setScale(0.7, 0.7, 0.7);
    }
  }

  // Rear glowing plasma engine core vent
  const engineGlow = suspension.addChild(new Mesh3D(lib.muzzleGeo, glowMat));
  if (tank.isBoss) {
    engineGlow.setPosition(-1.38, 0.75, 0);
    engineGlow.setScale(1.2, 1.5, 4.2);
  } else {
    engineGlow.setPosition(-0.7, 0.34, 0);
    engineGlow.setScale(0.45, 0.55, 1.9);
  }

  // Volatile Demo Carrier carries an oversized glowing orange fuel drum on its rear deck!
  if (tank.archetype === 'demo') {
    const drum = suspension.addChild(new Mesh3D(lib.barrelCylGeo, glowMat));
    drum.setPosition(-0.38, 0.62, 0);
    drum.setRotation(Math.PI / 2, 0, 0);
    drum.setScale(2.8, 0.72, 2.8);
  }

  // Detachable ERA Reactive Armor Plates (for 4-tier Juggernaut & Boss!)
  const plateNodes = [];
  const plateCount = tank.maxPlates ?? 0;
  for (let i = 0; i < plateCount; i++) {
    const p = suspension.addChild(new Mesh3D(lib.plateGeo, accentMat));
    const side = i % 2 === 0 ? 1 : -1;
    const xOff = i < 2 ? 0.32 : -0.28;
    const scale = tank.isBoss ? 2.1 : 1.0;
    p.setPosition(xOff * scale, (tank.isBoss ? 0.74 : 0.38), side * (tank.isBoss ? 1.48 : 0.72));
    p.setScale(scale, scale, scale);
    p.castShadow = true;
    plateNodes.push(p);
  }

  // Boss Multi-Part Sub-Components: Left & Right Sponson Turrets + Dorsal Overheat Furnace Core!
  let sponsonLNode = null;
  let sponsonRNode = null;
  let furnaceCore = null;
  let furnaceLight = null;
  if (tank.isBoss) {
    const makeSponson = (zSide) => {
      const sp = suspension.addChild(new Object3D());
      sp.setPosition(0.15, 0.92, zSide * 1.15);
      const body = sp.addChild(new Mesh3D(lib.standardTurretGeo, accentMat));
      body.setScale(0.75, 0.75, 0.75);
      body.castShadow = true;
      const gun = sp.addChild(new Mesh3D(lib.barrelCylGeo, armorMat));
      gun.setPosition(0.55, 0.18, 0);
      gun.setRotation(0, 0, -Math.PI / 2);
      gun.setScale(0.9, 0.85, 0.9);
      return sp;
    };
    sponsonLNode = makeSponson(-1);
    sponsonRNode = makeSponson(1);

    const coreMat = createUnlitMaterial3D({ color: 0xff5500, toneMapped: false });
    furnaceCore = suspension.addChild(new Mesh3D(lib.shieldSphereGeo, coreMat));
    furnaceCore.setPosition(-0.25, 1.32, 0);
    furnaceCore.setScale(0.48, 0.32, 0.48);
    furnaceLight = suspension.addChild(createPointLight3D({ color: 0xff5500, intensity: 0, range: 8.5 }));
    furnaceLight.setPosition(-0.25, 1.8, 0);
  }

  // Independent 360° Turret Pivot
  const turretPivot = suspension.addChild(new Object3D());
  turretPivot.setPosition(0, tank.isBoss ? 1.24 : 0.46, 0);
  const turretMesh = turretPivot.addChild(new Mesh3D(lib.standardTurretGeo, armorMat));
  if (tank.isBoss) turretMesh.setScale(1.65, 1.45, 1.65);
  else if (tank.chassis === 'mammoth') turretMesh.setScale(1.18, 1.08, 1.22);
  else if (tank.chassis === 'phantom') turretMesh.setScale(1.08, 0.86, 0.92);
  turretMesh.castShadow = true;
  turretMesh.receiveShadow = true;

  // Recoiling Cannon Barrel Assembly (local +X points out along aim ray!)
  const barrelPivot = turretPivot.addChild(new Object3D());
  barrelPivot.setPosition(0.32, 0.2, 0);

  if (tank.chassis === 'mammoth' || tank.isBoss) {
    // Twin heavy siege barrels!
    const spread = tank.isBoss ? 0.34 : 0.19;
    const scale = tank.isBoss ? 1.65 : 1.18;
    for (const s of [-1, 1]) {
      const b = barrelPivot.addChild(new Mesh3D(lib.barrelCylGeo, darkBarrelMat));
      b.setPosition(0.46 * scale, 0, s * spread);
      b.setRotation(0, 0, -Math.PI / 2);
      b.setScale(1.3 * scale, scale, 1.3 * scale);
      b.castShadow = true;
      const tip = barrelPivot.addChild(new Mesh3D(lib.muzzleGeo, accentMat));
      tip.setPosition(0.95 * scale, 0, s * spread);
      tip.setScale(scale * 0.85, scale * 0.85, scale * 0.85);
    }
  } else if (tank.chassis === 'phantom') {
    // Split twin electromagnetic rails + glowing cyan plasma core!
    for (const s of [-0.11, 0.11]) {
      const rail = barrelPivot.addChild(new Mesh3D(lib.muzzleGeo, darkBarrelMat));
      rail.setPosition(0.58, 0, s);
      rail.setScale(5.2, 0.42, 0.38);
      rail.castShadow = true;
    }
    const core = barrelPivot.addChild(new Mesh3D(lib.muzzleGeo, glowMat));
    core.setPosition(0.54, 0, 0);
    core.setScale(4.8, 0.24, 0.32);
  } else if (tank.chassis === 'badger') {
    // Wide shrouded flame mortar + rear twin napalm canisters
    const shroud = barrelPivot.addChild(new Mesh3D(lib.barrelCylGeo, accentMat));
    shroud.setPosition(0.42, 0, 0);
    shroud.setRotation(0, 0, -Math.PI / 2);
    shroud.setScale(1.65, 0.88, 1.65);
    shroud.castShadow = true;
    const tip = barrelPivot.addChild(new Mesh3D(lib.muzzleGeo, darkBarrelMat));
    tip.setPosition(0.86, 0, 0);
    tip.setScale(0.75, 0.95, 0.95);
  } else {
    // Precision AP Ricochet Cannon with gunmetal barrel, amber collar & dark muzzle brake
    const barrel = barrelPivot.addChild(new Mesh3D(lib.barrelCylGeo, darkBarrelMat));
    barrel.setPosition(0.48, 0, 0);
    barrel.setRotation(0, 0, -Math.PI / 2);
    barrel.castShadow = true;
    const collar = barrelPivot.addChild(new Mesh3D(lib.muzzleGeo, accentMat));
    collar.setPosition(0.18, 0, 0);
    collar.setScale(0.85, 0.85, 0.95);
    const brake = barrelPivot.addChild(new Mesh3D(lib.muzzleGeo, darkBarrelMat));
    brake.setPosition(0.98, 0, 0);
    brake.setScale(0.85, 0.78, 0.92);
  }
  // Turret glowing optics visor
  const visor = turretPivot.addChild(new Mesh3D(lib.muzzleGeo, glowMat));
  visor.setPosition(0.4, 0.33, -0.18);
  visor.setScale(0.35, 0.28, 0.55);

  // Weapon Tier Star Pips floating neatly on turret bustle (1★..3★ visual feedback)
  const starPips = [];
  if (tank.team === 'ally' || tank.isHumanVersus) {
    for (let i = 0; i < 3; i++) {
      const pip = turretPivot.addChild(new Mesh3D(lib.starPipGeo, glowMat));
      pip.setPosition(-0.42, 0.44, (i - 1) * 0.22);
      starPips.push(pip);
    }
  }

  // Translucent Aegis Energy Shield Bubble
  const shieldMat = createUnlitMaterial3D({
    color: tank.team === 'ally' ? 0x40e0d0 : 0xff7043,
    opacity: 0.24,
    alphaMode: 'blend',
    blending: 'additive',
    depthWrite: false,
    toneMapped: false
  });
  const shieldMesh = root.addChild(new Mesh3D(lib.shieldSphereGeo, shieldMat));
  shieldMesh.setPosition(0, tank.isBoss ? 0.9 : 0.48, 0);
  if (tank.isBoss) shieldMesh.setScale(2.1, 1.4, 2.1);

  return {
    id: tank.id,
    root,
    suspension,
    turretPivot,
    barrelPivot,
    armorMat,
    accentMat,
    glowMat,
    shieldMat,
    shieldMesh,
    plateNodes,
    starPips,
    sponsonLNode,
    sponsonRNode,
    furnaceCore,
    furnaceLight,
    sync(state, time) {
      root.visible = state.alive;
      if (!state.alive) return;

      root.setPosition(state.x, 0, state.z);
      // In Egret World3D right-handed coordinates (+X right, +Y up, +Z toward viewer),
      // yaw around +Y by `-angle` rotates local +X (1, 0, 0) onto (cos(angle), 0, sin(angle))!
      root.setRotation(0, -state.hullAngle, 0);

      // Apply 2nd-order spring suspension pitch (around local Z) and roll (around local X)
      suspension.setRotation(state.roll, 0, state.pitch);

      // Independent turret yaw relative to hull
      const relTurret = state.turretAngle - state.hullAngle;
      turretPivot.setRotation(0, -relTurret, 0);

      // Hydraulic cannon recoil kickback along local -X
      barrelPivot.setPosition(0.32 - state.barrelRecoil * 0.36, 0.2, 0);

      // Custom shader uniforms: flash, overclock, cloak
      const u = armorMat.shader.uniforms;
      u[0] = state.hitFlash;
      u[1] = state.overclockTimer > 0 ? 0.85 + 0.25 * Math.sin(time * 16) : state.empTimer > 0 ? 0.5 : 0;
      const cloak = state.concealed ? 0.72 : 0;
      if ((u[2] > 0.01) !== (cloak > 0.01)) {
        armorMat.alphaMode = cloak > 0.01 ? 'blend' : 'opaque';
        armorMat.touch();
      }
      u[2] = cloak;

      // ERA reactive armor plates visibility & Juggernaut tier tint
      for (let i = 0; i < plateNodes.length; i++) {
        plateNodes[i].visible = i < state.plates;
      }
      setColor3D(accentMat.color, state.accent);

      // Weapon tier star pips
      for (let i = 0; i < starPips.length; i++) {
        starPips[i].visible = i < (state.stars ?? 1);
      }

      // Shield bubble pulse
      shieldMesh.visible = state.shieldTimer > 0;
      if (shieldMesh.visible) {
        const pulse = 1 + 0.045 * Math.sin(time * 11);
        const s = state.isBoss ? 2.05 * pulse : 1.04 * pulse;
        shieldMesh.setScale(s, state.isBoss ? 1.35 * pulse : 0.88 * pulse, s);
        shieldMat.opacity = state.shieldTimer < 0.8 ? 0.1 + 0.16 * Math.abs(Math.sin(time * 18)) : 0.24;
      }

      // Boss multi-part state
      if (state.isBoss) {
        if (sponsonLNode) sponsonLNode.visible = Boolean(state.sponsonL?.alive);
        if (sponsonRNode) sponsonRNode.visible = Boolean(state.sponsonR?.alive);
        if (furnaceCore && furnaceLight) {
          furnaceCore.visible = true;
          const openScale = state.ventOpen ? 0.74 + 0.08 * Math.sin(time * 18) : 0.26;
          furnaceCore.setScale(openScale, openScale * 0.65, openScale);
          furnaceLight.intensity = state.ventOpen ? 5.5 + 1.5 * Math.sin(time * 20) : 0.4;
        }
      }
    },
    dispose() {
      armorMat.dispose();
      accentMat.dispose();
      glowMat.dispose();
      gunmetalMat.dispose();
      darkBarrelMat.dispose();
      shieldMat.dispose();
    }
  };
}

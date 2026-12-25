// Articulated rig, shared indexed geometry, dual-backend armour lighting.
import {
  Mesh3D, InstancedMesh3D, Object3D, createBoxGeometry3D, createCustomShader3D, createPointLight3D,
  createSphereGeometry3D, createStandardMaterial3D, createUnlitMaterial3D, setColor3D
} from '@egret/engine/world3d';
import { rolledSteel } from './finishes.mjs';
import { shoeCount, syncShoes, trackShoe, vehicleParts } from './armor.mjs';

const ARMOR_GLSL = `
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
  vec3 viewDir = normalize(uCameraPosition.xyz - worldPosition);
  float fresnel = pow(1.0 - clamp(dot(normalize(normal), viewDir), 0.0, 1.0), 2.6);
  float flash = uCustom[0].x;
  float overclock = uCustom[0].y;
  float cloak = uCustom[0].z;
  vec3 rimColor = uCustom[1].rgb;
  vec3 c = color.rgb + rimColor * fresnel * (0.046 + overclock * 0.55);
  if (overclock > 0.0) {
    float band = abs(fract(1.65 * (objectPosition.z - abs(objectPosition.x) * 0.56) - uCustom[0].w) - 0.5);
    c += rimColor * overclock * (0.08 + 0.54 * (1.0 - smoothstep(0.03, 0.16, band)));
  }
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
  var c = color.rgb + rimColor * fresnel * (0.046 + overclock * 0.55);
  if (overclock > 0.0) {
    let band = abs(fract(1.65 * (objectPosition.z - abs(objectPosition.x) * 0.56) - material.custom[0].w) - 0.5);
    c += rimColor * overclock * (0.08 + 0.54 * (1.0 - smoothstep(0.03, 0.16, band)));
  }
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

export function createTankGeometryLibrary() {
  const cache = new Map();
  const paint = rolledSteel();
  const shieldSphereGeo = createSphereGeometry3D({ radius: 1.18, widthSegments: 20, heightSegments: 14 });
  const plateGeo = createBoxGeometry3D({ width: 0.434, height: 0.251, depth: 0.162 });
  const starPipGeo = createBoxGeometry3D({ width: 0.052, height: 0.015, depth: 0.11 });
  const nearShoe = trackShoe(true), farShoe = trackShoe(false);
  return {
    paint, shieldSphereGeo, plateGeo, starPipGeo,
    model(tank) {
      const close = tank.id === 'hangar-preview';
      const key = [close,tank.chassis,tank.archetype,tank.color,tank.accent,tank.glow].join('/');
      if (!cache.has(key)) cache.set(key, vehicleParts(tank,close));
      return { ...cache.get(key), shoe: close ? nearShoe : farShoe };
    },
    dispose() {
      for (const parts of cache.values()) for (const geo of Object.values(parts)) geo.dispose();
      for (const geo of [nearShoe,farShoe,shieldSphereGeo,plateGeo,starPipGeo]) geo.dispose();
      paint.dispose();
      cache.clear();
    }
  };
}

function makeArmorMaterial(baseColorHex, rimColorHex) {
  const rim = hexToRgbLinear(rimColorHex);
  const mat = createStandardMaterial3D({
    color: baseColorHex,
    vertexColors: true,
    metallic: 0.35,
    roughness: 0.52
  });
  mat.shader = createCustomShader3D({
    key: 'ironclad-armor-v3',
    objectSpace: true,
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
  const parts = lib.model(tank);
  const armorMat = makeArmorMaterial(0xffffff, tank.glow ?? tank.accent);
  armorMat.map=lib.paint;
  const accentMat = createStandardMaterial3D({ color:tank.accent,metallic:0.42,roughness:0.38 });
  const glowMat = createUnlitMaterial3D({ color:tank.glow, toneMapped:false });
  const lamps = createUnlitMaterial3D({ color:0xffffff, vertexColors:true, toneMapped:false });
  const size = tank.isBoss ? 2.03 : tank.chassis==='mammoth' ? 1.067 : tank.archetype==='scout' ? 0.92 : 1;
  const height = tank.isBoss ? 1.76 : size;
  const mount = (parent,geo,mat=armorMat) => {
    const mesh = parent.addChild(new Mesh3D(geo,mat));
    mesh.castShadow = mat===armorMat;
    mesh.receiveShadow = mat===armorMat;
    return mesh;
  };

  mount(suspension,parts.hull).setScale(size,height,size);
  mount(suspension,parts.lights,lamps).setScale(size,height,size);
  const shoes=suspension.addChild(new InstancedMesh3D(parts.shoe,armorMat,shoeCount*2));
  shoes.setScale(size,height,size);
  shoes.castShadow=false;
  shoes.receiveShadow=true;
  let lastPhase=tank.trackPhase??0, lastAngle=tank.hullAngle??0;
  let travel=0, turn=0;
  syncShoes(shoes,travel,turn);

  // Detachable ERA Reactive Armor Plates (for 4-tier Juggernaut & Boss!)
  const plateNodes = [];
  const plateCount = tank.maxPlates ?? 0;
  for (let i = 0; i < plateCount; i++) {
    const p = suspension.addChild(new Mesh3D(lib.plateGeo, accentMat));
    const side = i % 2 === 0 ? 1 : -1;
    const xOff = i < 2 ? 0.32 : -0.28;
    const scale = tank.isBoss ? 2.1 : 1.0;
    p.setPosition(xOff * scale, (tank.isBoss ? 0.74 : 0.38), side * (tank.isBoss ? 1.58 : 0.779));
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
      mount(sp,parts.turret).setScale(0.79,0.86,0.79);
      const gun=mount(sp,parts.gun);
      gun.setPosition(0.22,0.16,0);
      gun.setScale(0.83,0.76,0.79);
      return sp;
    };
    sponsonLNode = makeSponson(-1);
    sponsonRNode = makeSponson(1);

    const coreMat = glowMat;
    furnaceCore = suspension.addChild(new Mesh3D(lib.shieldSphereGeo, coreMat));
    furnaceCore.setPosition(-0.95, 1.68, 0);
    furnaceCore.setScale(0.48, 0.32, 0.48);
    furnaceLight = suspension.addChild(createPointLight3D({ color: 0xff5500, intensity: 0, range: 8.5 }));
    furnaceLight.setPosition(-0.95, 1.95, 0);
  }

  // Independent 360° Turret Pivot
  const turretPivot = suspension.addChild(new Object3D());
  turretPivot.setPosition(-0.063*size,0.573*height,0);
  if (tank.isBoss) turretPivot.setScale(1.66,1.53,1.66);
  else if (tank.chassis === 'mammoth') turretPivot.setScale(1.17,1.11,1.21);
  else if (tank.chassis === 'phantom') turretPivot.setScale(1.04,0.82,0.97);
  mount(turretPivot,parts.turret);
  mount(turretPivot,parts.optics,lamps);
  const barrelPivot = turretPivot.addChild(new Object3D());
  mount(barrelPivot,parts.gun);

  // Weapon Tier Star Pips floating neatly on turret bustle (1★..3★ visual feedback)
  const starPips = [];
  if (tank.team === 'ally' || tank.isHumanVersus) {
    for (let i = 0; i < 3; i++) {
      const pip = turretPivot.addChild(new Mesh3D(lib.starPipGeo, glowMat));
      pip.setPosition(-0.53, 0.373, (i - 1) * 0.17);
      pip.castShadow = false;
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
  shieldMesh.castShadow=false;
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
    sync(state, time, reducedMotion = false) {
      root.visible = state.alive;
      if (!state.alive) return;

      root.setPosition(state.x, 0, state.z);
      // In Egret World3D right-handed coordinates (+X right, +Y up, +Z toward viewer),
      // yaw around +Y by `-angle` rotates local +X (1, 0, 0) onto (cos(angle), 0, sin(angle))!
      root.setRotation(0, -state.hullAngle, 0);

      // Preview rotation moves the entire lift. Only driving turns the links.
      const angle=state.hullAngle;
      if (tank.id!=='hangar-preview' && (state.trackPhase!==lastPhase || angle!==lastAngle)) {
        const forward=state.vx*Math.cos(angle)+state.vz*Math.sin(angle);
        travel+=(state.trackPhase-lastPhase)*(forward<0?-1:1)/(1.6*size);
        // Follow the short arc even where the simulation wraps -pi to +pi.
        turn+=Math.atan2(Math.sin(angle-lastAngle),Math.cos(angle-lastAngle));
        syncShoes(shoes,travel,turn);
        lastPhase=state.trackPhase;
        lastAngle=angle;
      }

      // Apply 2nd-order spring suspension pitch (around local Z) and roll (around local X)
      suspension.setRotation(state.roll, 0, state.pitch);

      // Independent turret yaw relative to hull
      const relTurret = state.turretAngle - state.hullAngle;
      turretPivot.setRotation(0, -relTurret, 0);

      // Hydraulic cannon recoil kickback along local -X
      barrelPivot.setPosition(0.39 - state.barrelRecoil * 0.19, 0.196, 0);

      // Custom shader uniforms: flash, overclock, cloak
      const u = armorMat.shader.uniforms;
      u[0] = state.hitFlash;
      u[1] = state.overclockTimer > 0 ? 0.85 + (reducedMotion ? 0 : 0.25 * Math.sin(time * 16)) : state.empTimer > 0 ? 0.5 : 0;
      const cloak = state.concealed ? 0.72 : 0;
      if ((u[2] > 0.01) !== (cloak > 0.01)) {
        armorMat.alphaMode = cloak > 0.01 ? 'blend' : 'opaque';
        armorMat.touch();
      }
      u[2] = cloak;
      // Run along the armour, even when the hull and turret turn independently.
      u[3] = !reducedMotion && state.overclockTimer > 0 ? (time * 1.2) % 1 : 0;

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
        sponsonLNode.setRotation(0,-relTurret+0.14,0);
        sponsonRNode.setRotation(0,-relTurret-0.14,0);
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
      lamps.dispose();
      shieldMat.dispose();
    }
  };
}

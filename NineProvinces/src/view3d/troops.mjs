// Original figures shared by the realm and the battle. Materials and limbs
// are instanced per silhouette, never allocated per soldier or per frame.
import {
  InstancedMesh3D,
  createStandardMaterial3D,
  createUnlitMaterial3D,
  createGeometry3D,
  mat4Compose,
  quatFromEuler,
  quatMultiply
} from '@egret/engine/world3d';
import { UNITS } from '../data/battle.mjs';
import { siegeFinishes } from './siege-finishes.mjs';
import { siegeRam, siegeRamBeam, carriageWheel, RIM } from './siege-ram.mjs';
import { siegeTower, catapult, catapultBase, catapultArm, catapultStone, towerBoardingDeck } from './siege-tall-equipment.mjs';
import { figureFinishes } from './figure-finishes.mjs';
import { sculpt } from './figure-sculpt.mjs';
import { soldier, boot, thigh, SOLE_DEPTH, SOLE_OFFSET, HIP, KNEE, SADDLE, ELEPHANT_SEAT } from './figure-company.mjs';
import { portrait, mantle } from './figure-portrait.mjs';
import { mount, mountLeg, MOUNT_HIP, MOUNT_WIDTH, MOUNT_SPAN } from './figure-mounts.mjs';
import { boat, standard, breezeFor } from './figure-standards.mjs';

export function figureOf(unit) {
  const u = UNITS[unit];
  if (!u) return 'spear';
  if (u.group === 'navy') return 'boat';
  if (u.group === 'siege') return u.id;
  if (u.group === 'cav') return u.weapon === 'bow' ? 'horsebow' : 'horse';
  if (u.weapon === 'bow') return 'bow';
  if (u.weapon === 'sword') return 'sword';
  return u.weapon === 'halberd' ? 'halberd' : 'spear';
}

// On the strategic map categories determine grid spacing. Only battle
// formations use the larger silhouettes and the separate elite mounts.
export function battleFigureOf(unit) {
  if (unit === 'elephant' || unit === 'louchuan') return unit;
  if (unit === 'baima') return 'whitehorse';
  if (unit === 'heavycav' || unit === 'hubao' || unit === 'xiliang') return 'heavyhorse';
  return figureOf(unit);
}
export const isSiegeFigure = (figure) => figure === 'ram' || figure === 'tower' || figure === 'catapult';
const drapes = { guanyu: [0.012, 0.104, 0.072], huangzhong: [0.174, 0.043, 0.031], commander: [0.212, 0.024, 0.031] };
const riders = new Set(['horse', 'horsebow', 'whitehorse', 'heavyhorse', 'elephant']);
const infantry = new Set(['spear', 'spear-braced', 'halberd', 'bow', 'bow-loose', 'sword']);

// One fading oval at the soles, including on the mobile preset without
// directional shadows. No texture, depth write, second canvas or post pass.
function contactPatch() {
  const positions = [0, 0, 0],
    colors = [0.018, 0.01, 0.006, 0.62],
    indices = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    positions.push(Math.sin(a), 0, Math.cos(a));
    colors.push(0.018, 0.01, 0.006, 0);
    indices.push(0, i + 1, ((i + 1) % 10) + 1);
  }
  return { plain: createGeometry3D({ positions, colors, indices }) };
}

function buildFigure(kind, detail) {
  if (riders.has(kind)) return mount(kind, detail);
  switch (kind) {
    case 'contact':
      return contactPatch();
    case 'thigh':
      return thigh(detail);
    case 'boot':
      return boot(detail);
    case 'fetlock':
    case 'elephant-leg':
      return mountLeg(kind === 'elephant-leg', detail);
    case 'helm':
    case 'topknot':
    case 'commander':
    case 'guanyu':
    case 'huangzhong':
      return portrait(kind, detail);
    case 'mantle':
      return mantle(detail);
    case 'boat':
    case 'louchuan':
      return boat(detail, kind === 'louchuan');
    case 'standard':
      return standard(detail);
    case 'ram':
    case 'ram-frame':
      return siegeRam(detail, kind === 'ram', kind === 'ram-frame');
    case 'ram-wheel':
      return carriageWheel(detail);
    case 'ram-beam':
      return siegeRamBeam(detail);
    case 'tower':
      return siegeTower(detail);
    case 'tower-board':
      return towerBoardingDeck(detail);
    case 'catapult':
      return catapult(detail);
    case 'catapult-base':
      return catapultBase(detail);
    case 'catapult-arm':
      return catapultArm(detail);
    case 'catapult-load':
      return catapultStone(detail);
    default: {
      const b = sculpt();
      soldier(b, kind, detail);
      return b.finish();
    }
  }
}

export function createTroops(scene, { quality = 'medium', capacity = 2400 } = {}) {
  const detail = quality !== 'low';
  const plainMaterial = createStandardMaterial3D({
    vertexColors: true,
    roughness: 0.72,
    metallic: 0.18,
    emissive: 0x543d33,
    emissiveIntensity: 0.19
  });
  const coatMaterial = createStandardMaterial3D({
    vertexColors: true,
    roughness: 0.92,
    metallic: 0,
    emissive: 0x30251f,
    emissiveIntensity: 0.25
  });
  let patina;
  function vehicleSurface(){
    return patina??=createStandardMaterial3D({...siegeFinishes(),vertexColors:true,
      roughness:1,metallic:.71,emissive:0x463829,emissiveIntensity:.34});
  }
  let wardrobe;
  function surface(kind) {
    // Shared by all characters, independent of vehicle materials.
    if (!wardrobe) {
      const finish = figureFinishes();
      wardrobe = {
        metal: createStandardMaterial3D({
          ...finish,
          vertexColors: true,
          roughness: 1,
          metallic: 0.54,
          emissive: 0x433127,
          emissiveIntensity: 0.155
        }),
        cloth: createStandardMaterial3D({
          map: finish.map,
          vertexColors: true,
          roughness: 0.94,
          metallic: 0,
          emissive: 0x30251f,
          emissiveIntensity: 0.17
        })
      };
    }
    return kind === 'mantle' || kind === 'coat' ? wardrobe.cloth : wardrobe.metal;
  }
  const contactMaterial = createUnlitMaterial3D({ vertexColors: true, alphaMode: 'blend', depthWrite: false });
  const kinds = new Map();
  function batch(kind, close) {
    // Most battles have only three or four classes. Never reserve GPU streams
    // or construct high-detail geometry for classes absent from this session.
    // Keep close portraits lazy. Each variation is shared by all nearby
    // guards of that build, with no duplicate head left in the field batch.
    const shape = close ? portrait(kind, detail, close) : buildFigure(kind, detail);
    const legs = kind === 'fetlock' || kind === 'elephant-leg',
      contact = kind === 'contact';
    const cap = close ? Math.min(capacity, 64) : kind === 'ram-wheel' ? 4*Math.ceil(capacity/6) : legs
      ? capacity * 4
      : kind === 'boot' || kind === 'thigh'
        ? capacity * 2
        : riders.has(kind) || infantry.has(kind) || kind === 'helm' || kind === 'topknot' || contact
          ? capacity
          : Math.ceil(capacity / 6);
    function addMesh(geometry, material, suffix) {
      if (!geometry) return null;
      const mesh = new InstancedMesh3D(geometry, material, cap);
      mesh.name = 'troops-' + kind + (close ? '-study' + close : '') + '-' + suffix;
      mesh.count = 0;
      mesh.castShadow = detail && !contact;
      mesh.receiveShadow = !contact;
      mesh.pickable = false;
      mesh.frustumCulled = false;
      scene.addChild(mesh);
      return mesh;
    }
    const dressed =
      infantry.has(kind) ||
      riders.has(kind) ||
      ['helm', 'topknot', 'boot', 'thigh', 'guanyu', 'huangzhong', 'commander', 'mantle'].includes(kind);
    const equipment=isSiegeFigure(kind)||/^(tower|catapult|ram)-/.test(kind);
    const plain = addMesh(shape.plain, contact ? contactMaterial : equipment ? vehicleSurface() : dressed ? surface(kind) : plainMaterial, 'plain');
    const coat = addMesh(shape.coat, equipment ? vehicleSurface() : dressed ? surface('coat') : coatMaterial, 'coat');
    const k = { plain, coat, cap, n: 0, flutter: kind === 'standard' ? breezeFor(shape) : null };
    kinds.set(close ? kind + close : kind, k);
    return k;
  }
  const m = new Float32Array(16),
    q = [0, 0, 0, 1],
    pitch = [0, 0, 0, 1],
    at = [0, 0, 0],
    size = [1, 1, 1];
  function instance(kind, x, y, z, yaw, colour, lean, scale, depth = scale, height = scale, tone = 1, close = 0) {
    let k = kinds.get(close ? kind + close : kind) ?? batch(kind, close);
    // Keep crowded formations complete even when a study stream fills.
    if (close && k.n >= k.cap) k = kinds.get(kind) ?? batch(kind);
    if (k.n >= k.cap) return;
    quatFromEuler(q, 0, yaw, 0);
    if (lean) {
      quatFromEuler(pitch, lean, 0, 0);
      quatMultiply(q, q, pitch);
    }
    size[0] = scale;
    size[1] = height;
    size[2] = depth;
    at[0] = x;
    at[1] = y;
    at[2] = z;
    mat4Compose(m, at, q, size);
    k.plain.setMatrixAt(k.n, m);
    if (kind === 'mantle') k.plain.setColorAt(k.n, colour[0], colour[1], colour[2]);
    else if (kind === 'helm' || kind === 'topknot' || infantry.has(kind))
      k.plain.setColorAt(k.n, tone, tone * 0.94 + 0.04, tone * 0.81 + 0.1);
    if (k.coat) {
      k.coat.setMatrixAt(k.n, m);
      // Vegetable dyes under a warm grazing light. Preserve the faction
      // hue on silk without the full display saturation used by UI markers.
      const silk = kind === 'standard';
      const intensity = silk ? 0.21 : infantry.has(kind) || riders.has(kind) ? 0.24 * tone : 0.2;
      k.coat.setColorAt(k.n, 0.014 + intensity * colour[0], 0.016 + intensity * 0.68 * colour[1], 0.029 + intensity * 0.92 * colour[2]);
    }
    k.n++;
  }

  let subject;
  function add(kind, x, y, z, yaw, colour, lean = 0, scale = 1, phase = 0, travel = 0, leader = null, wind = 0, gaze = 0, seed = 0) {
    const mounted = riders.has(kind),
      tall = kind === 'elephant';
    if (!mounted && !infantry.has(kind)) {
      if (isSiegeFigure(kind) || kind === 'ram-frame' || kind === 'catapult-base') {
        instance('contact', x, y + 0.026, z, yaw, colour, 0, scale * 0.54, scale * 0.72);
      }
      instance(kind, x, y, z, yaw, colour, lean, scale);
      if (kind === 'standard') kinds.get(kind).flutter(phase);
      if (kind === 'ram-frame') {
        const dx=Math.sin(yaw),dz=Math.cos(yaw);
        for(const side of [-1,1])for(const end of [-1,1]){
          const a=side*RIM.x*scale,b=end*RIM.z*scale;
          const wx=x+a*dz+b*dx,wz=z-a*dx+b*dz;
          instance('ram-wheel',wx,y+RIM.radius*scale,wz,yaw+(side<0?Math.PI:0),colour,phase*side,scale);
          instance('contact',wx,y+.02,wz,yaw,colour,0,scale*.133,scale*.187);
        }
      }
      return;
    }
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    const hip = mounted ? MOUNT_HIP : HIP,
      seat = tall ? ELEPHANT_SEAT : mounted ? SADDLE : 0;
    const span = tall ? 0.213 : mounted ? MOUNT_SPAN : 0;
    let pivot;
    const step = Math.sin(phase),
      passing = Math.cos(phase);
    // Personal traits are a function of the immutable formation slot,
    // never the current animation frame or the campaign RNG.
    const bearing = Math.sin(seed * 2.73),
      build = Math.sin(seed * 1.97);
    const dye = leader ? 1.04 : 0.91 + 0.18 * build;
    if (mounted) {
      const width = tall ? 0.128 : MOUNT_WIDTH;
      const swing = 0.046 + step * travel * (tall ? 0.24 : 0.46);
      pivot = hip * scale * Math.cos(swing);
      const lift = passing * travel * scale * 0.065,
        soleDepth = tall ? 0.082 * Math.cos(Math.PI / 6) : 0.051 * Math.SQRT1_2;
      const leg = tall ? 'elephant-leg' : 'fetlock';
      for (let side = -1; side <= 1; side += 2) {
        for (let rank = 1; rank >= -1; rank -= 2) {
          const dx = width * scale * side,
            dz = span * scale * rank,
            sign = side * rank;
          const clearance = Math.sin(swing * sign) * (tall ? 0 : 0.011) + Math.abs(Math.sin(swing)) * soleDepth;
          instance(
            leg,
            x + dx * cos + dz * sin,
            y + pivot + clearance * scale + Math.max(0, -sign * lift),
            z - dx * sin + dz * cos,
            yaw,
            colour,
            sign * swing,
            scale
          );
        }
      }
    } else {
      // The stance foot tracks the ground while the other knee leads
      // the heel forward. Plant the lower sole edge after ankle rotation,
      // then join each knee to the shared pelvis, without a per-frame rig.
      const rest = 1 - travel,
        stagger = leader ? -0.061 : 0.004 + 0.068 * bearing;
      // A longer planted step lowers the pelvis. Bend the trailing knee,
      // leaving the leading foot almost flat under the weight of the body.
      const stance = (leader ? 0.045 : 0.039 + 0.006 * build) * rest + 0.033 * travel;
      const settle = 0.004 + 2.7 * stagger * stagger;
      const height = hip - (0.006 + 0.015 * step * step) * travel - settle * rest;
      pivot = height * scale;
      for (let side = -1; side <= 1; side += 2) {
        const recovery = Math.max(0, side * passing) * travel;
        const dz = side * (rest * stagger + travel * step * 0.111);
        // The shin rolls over the planted toe, then folds sharply on
        // recovery. The second harmonic smooths the heel strike.
        const stride = step * side;
        const planted = 0.008 + Math.max(0, -side * stagger) * 3.9 - Math.max(0, side * stagger) * 0.82;
        const pitch = rest * planted + travel * (0.39 - 0.62 * stride + 0.034 * stride * stride) + 0.4 * recovery;
        const ankle = Math.sin(pitch);
        const clearance = SOLE_OFFSET * ankle + SOLE_DEPTH * Math.abs(ankle);
        const h = KNEE * Math.cos(pitch) + clearance + 0.051 * recovery;
        const kneeZ = dz + KNEE * ankle;
        const angle = yaw + side * (0.045 + 0.13 * rest);
        const hx = x + cos * side * stance * scale,
          hz = z - sin * side * stance * scale;
        instance(
          'boot',
          hx + Math.sin(angle) * kneeZ * scale,
          y + h * scale,
          hz + Math.cos(angle) * kneeZ * scale,
          angle,
          colour,
          pitch,
          scale
        );
        const thighY = height - h;
        const length = Math.sqrt(thighY * thighY + kneeZ * kneeZ);
        instance('thigh', hx, y + pivot, hz, angle, colour, -Math.atan2(kneeZ, thighY), scale, scale, (scale * length) / (HIP - KNEE));
      }
      yaw += travel * step * 0.132 + rest * (leader ? 0 : gaze * 0.42 + bearing * 0.132);
    }
    const bodySin = Math.sin(yaw),
      bodyCos = Math.cos(yaw);
    const shift = -Math.sin(lean) * hip * scale;
    const bx = x + bodySin * shift,
      bz = z + bodyCos * shift,
      by = y + pivot - Math.cos(lean) * hip * scale;
    const breadth = mounted || leader ? 1 : 0.982 + 0.073 * build;
    instance(kind, bx, by, bz, yaw, colour, lean, scale * breadth, scale * (0.6 + 0.4 * breadth), scale, dye);
    const offset = Math.sin(lean) * seat * scale;
    const hx = bx + bodySin * offset,
      hy = by + Math.cos(lean) * seat * scale,
      hz = bz + bodyCos * offset;
    const near = subject && (x - subject.x) ** 2 + (z - subject.z) ** 2 < 2.7 ** 2;
    if (leader) {
      const style = leader === 'guanyu' || leader === 'huangzhong' ? leader : 'commander';
      instance(style, hx, hy, hz, yaw, colour, lean, scale, scale, scale, 1, near ? 1 : 0);
      const trail = (Math.sin(lean) * 0.489 - Math.cos(lean) * 0.035) * scale;
      instance(
        'mantle',
        hx + bodySin * trail,
        hy + (0.489 * Math.cos(lean) + 0.035 * Math.sin(lean)) * scale,
        hz + bodyCos * trail,
        yaw + wind * 0.19,
        drapes[style],
        lean + 0.28 * travel + 0.13 * wind,
        scale
      );
    } else {
      const archer = kind === 'bow' || kind === 'bow-loose' || kind === 'horsebow' || kind === 'whitehorse';
      const light = archer ? bearing > -0.81 : bearing > 0.95;
      // Turn at the collar, keeping both ends of the neck on the same
      // centre line when a leaning guard glances across the formation.
      const look = yaw + gaze - travel * step * 0.09 - bearing * 0.086;
      const neck = (0.505 * Math.sin(lean) + 0.012 * Math.cos(lean)) * scale;
      instance(
        light ? 'topknot' : 'helm',
        hx + (bodySin - Math.sin(look)) * neck,
        hy,
        hz + (bodyCos - Math.cos(look)) * neck,
        look,
        colour,
        lean,
        scale,
        scale,
        scale,
        dye,
        near ? (bearing > 0.5 ? 2 : bearing < -0.5 ? 3 : 1) : 0
      );
    }
    instance('contact', x, y + 0.021, z, yaw, colour, 0, scale * (tall ? 0.33 : mounted ? 0.23 : 0.188), scale * (mounted ? 0.46 : 0.156));
  }

  return {
    begin(inspection) {
      subject = inspection?.portrait ?? inspection;
      for (const k of kinds.values()) k.n = 0;
    },
    add,
    end() {
      for (const k of kinds.values()) {
        k.plain.count = k.n;
        k.plain.visible = k.n > 0;
        if (k.coat) {
          k.coat.count = k.n;
          k.coat.visible = k.n > 0;
        }
      }
    }
  };
}

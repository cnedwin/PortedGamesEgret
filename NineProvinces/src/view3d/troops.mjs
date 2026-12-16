// Original miniatures shared by the realm and the battle. Materials and limbs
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
import { siegeRam, siegeRamBeam } from './siege-ram.mjs';
import { siegeTower, catapult, catapultBase, catapultArm, catapultStone, towerBoardingDeck } from './siege-tall-equipment.mjs';
import { sculpt } from './figure-sculpt.mjs';
import { soldier, boot, SOLE_DEPTH, SOLE_OFFSET, HIP, SADDLE, ELEPHANT_SEAT } from './figure-company.mjs';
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
    case 'cape-guanyu':
    case 'cape-huangzhong':
    case 'cape-commander':
      return mantle(kind.slice(5), detail);
    case 'boat':
    case 'louchuan':
      return boat(detail, kind === 'louchuan');
    case 'standard':
      return standard(detail);
    case 'ram':
    case 'ram-frame':
      return siegeRam(detail, kind === 'ram');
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
  const contactMaterial = createUnlitMaterial3D({ vertexColors: true, alphaMode: 'blend', depthWrite: false });
  const kinds = new Map();
  function batch(kind) {
    // Most battles have only three or four classes. Never reserve GPU streams
    // or construct high-detail geometry for classes absent from this session.
    const shape = buildFigure(kind, detail);
    const legs = kind === 'fetlock' || kind === 'elephant-leg',
      contact = kind === 'contact';
    const cap = legs
      ? capacity * 4
      : kind === 'boot'
        ? capacity * 2
        : riders.has(kind) || infantry.has(kind) || kind === 'helm' || kind === 'topknot' || contact
          ? capacity
          : Math.ceil(capacity / 6);
    function addMesh(geometry, material, suffix) {
      if (!geometry) return null;
      const mesh = new InstancedMesh3D(geometry, material, cap);
      mesh.name = 'troops-' + kind + '-' + suffix;
      mesh.count = 0;
      mesh.castShadow = detail && !contact;
      mesh.receiveShadow = !contact;
      mesh.pickable = false;
      mesh.frustumCulled = false;
      scene.addChild(mesh);
      return mesh;
    }
    const plain = addMesh(shape.plain, contact ? contactMaterial : plainMaterial, 'plain');
    const coat = addMesh(shape.coat, coatMaterial, 'coat');
    const k = { plain, coat, cap, n: 0, flutter: kind === 'standard' ? breezeFor(shape) : null };
    kinds.set(kind, k);
    return k;
  }
  const m = new Float32Array(16),
    q = [0, 0, 0, 1],
    pitch = [0, 0, 0, 1],
    at = [0, 0, 0],
    size = [1, 1, 1];
  function instance(kind, x, y, z, yaw, colour, lean, scale, depth = scale) {
    const k = kinds.get(kind) ?? batch(kind);
    if (k.n >= k.cap) return;
    quatFromEuler(q, 0, yaw, 0);
    if (lean) {
      quatFromEuler(pitch, lean, 0, 0);
      quatMultiply(q, q, pitch);
    }
    size[0] = size[1] = scale;
    size[2] = depth;
    at[0] = x;
    at[1] = y;
    at[2] = z;
    mat4Compose(m, at, q, size);
    k.plain.setMatrixAt(k.n, m);
    if (k.coat) {
      k.coat.setMatrixAt(k.n, m);
      // Vegetable dyes under a warm grazing light. Preserve the faction
      // hue on silk without the full display saturation used by UI markers.
      const silk = kind === 'standard';
      const intensity = silk ? 0.21 : 0.2;
      k.coat.setColorAt(k.n, 0.014 + intensity * colour[0], 0.016 + intensity * 0.68 * colour[1], 0.029 + intensity * 0.92 * colour[2]);
    }
    k.n++;
  }

  function add(kind, x, y, z, yaw, colour, lean = 0, scale = 1, phase = 0, travel = 0, leader = null, wind = 0, gaze = 0) {
    const mounted = riders.has(kind),
      tall = kind === 'elephant';
    if (!mounted && !infantry.has(kind)) {
      if (isSiegeFigure(kind) || kind === 'ram-frame' || kind === 'catapult-base') {
        instance('contact', x, y + 0.026, z, yaw, colour, 0, scale * 0.54, scale * 0.72);
      }
      instance(kind, x, y, z, yaw, colour, lean, scale);
      if (kind === 'standard') kinds.get(kind).flutter(phase);
      return;
    }
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    const hip = mounted ? MOUNT_HIP : HIP,
      seat = tall ? ELEPHANT_SEAT : mounted ? SADDLE : 0;
    const span = tall ? 0.213 : mounted ? MOUNT_SPAN : 0;
    const width = tall ? 0.128 : mounted ? MOUNT_WIDTH : leader ? 0.051 : 0.043;
    // Legs move in opposing pairs around the local hip. The stance side
    // follows the ground while the returning foot clears it.
    const swing =
      (mounted ? 0.046 : 0.115 + 0.064 * Math.sin(phase) * (1 - travel)) + Math.sin(phase) * travel * (tall ? 0.24 : mounted ? 0.46 : 0.53);
    const pivot = hip * scale * Math.cos(swing),
      lift = Math.cos(phase) * travel * scale * (mounted ? 0.065 : 0.053);
    const soleDepth = tall ? 0.082 * Math.cos(Math.PI / 6) : mounted ? 0.051 * Math.SQRT1_2 : SOLE_DEPTH;
    const soleOffset = tall ? 0 : mounted ? 0.011 : SOLE_OFFSET;
    const leg = tall ? 'elephant-leg' : mounted ? 'fetlock' : 'boot';
    for (let side = -1; side <= 1; side += 2) {
      for (let rank = 1; rank >= (mounted ? -1 : 1); rank -= 2) {
        const dx = width * scale * side,
          dz = span * scale * rank,
          sign = side * rank;
        // A pitched toe otherwise penetrates the surface at stride extremes.
        const clearance = Math.sin(swing * sign) * soleOffset + Math.abs(Math.sin(swing)) * soleDepth;
        instance(
          leg,
          x + dx * cos + dz * sin,
          y + pivot + clearance * scale + Math.max(0, -sign * lift),
          z - dx * sin + dz * cos,
          yaw + (mounted ? 0 : side * 0.135 * (1 - 0.72 * travel)),
          colour,
          sign * swing,
          scale
        );
      }
    }
    const shift = -Math.sin(lean) * hip * scale;
    const bx = x + sin * shift,
      bz = z + cos * shift,
      by = y + pivot - Math.cos(lean) * hip * scale;
    instance(kind, bx, by, bz, yaw, colour, lean, scale);
    const offset = Math.sin(lean) * seat * scale;
    const hx = bx + sin * offset,
      hy = by + Math.cos(lean) * seat * scale,
      hz = bz + cos * offset;
    if (leader) {
      const style = leader === 'guanyu' || leader === 'huangzhong' ? leader : 'commander';
      instance(style, hx, hy, hz, yaw, colour, lean, scale);
      const trail = (Math.sin(lean) * 0.474 - Math.cos(lean) * 0.04) * scale;
      instance(
        'cape-' + style,
        hx + sin * trail,
        hy + (0.474 * Math.cos(lean) + 0.04 * Math.sin(lean)) * scale,
        hz + cos * trail,
        yaw + wind * 0.12,
        colour,
        lean + 0.28 * travel + 0.13 * wind,
        scale
      );
    } else {
      const light = kind === 'bow' || kind === 'bow-loose' || kind === 'horsebow' || kind === 'whitehorse';
      instance(light ? 'topknot' : 'helm', hx, hy, hz, yaw + gaze, colour, lean, scale);
    }
    instance('contact', x, y + 0.021, z, yaw, colour, 0, scale * (tall ? 0.33 : mounted ? 0.23 : 0.188), scale * (mounted ? 0.46 : 0.156));
  }

  return {
    begin() {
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

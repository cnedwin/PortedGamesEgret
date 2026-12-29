// A broadside can rake the same station several times. Offsets come from the
// shot's id, so removing an old wound never moves the remaining ones.
import { Attribute3D, Geometry3D, Mesh3D, Texture3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { loft, mould, yardGeometry } from './ship.mjs';
import { noiseField } from './sea-sky.mjs';

const { min, max, sin, cos, PI } = Math;

// Work in the plank's own coordinates: along the grain, across it, out of
// the surface. The black throat, torn bevel and lifted shards are one mesh.
function rupture(b, at, phase, size, depth) {
  const center = b.point(at(0, 0, 0.032), 0x090606);
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6;
    const length = size * (0.79 + 0.24 * sin(5 * a + phase) + 0.14 * cos(2 * a));
    const u = length * cos(a),
      v = depth * sin(a) * (0.93 + 0.09 * cos(4 * a + phase));
    const inner = b.point(at(u * 0.73, v * 0.79, 0.034), 0x110e0d);
    b.point(at(u, v, 0.049 + 0.019 * sin(7 * a + phase)), i % 3 ? 0x40221a : 0x885137);
    const next = i === 11 ? center + 1 : inner + 2;
    b.triangle(center, inner, next);
    b.quad(inner, inner + 1, next + 1, next);
  }
  // One side of each split is blackened. Its exposed end catches the sun.
  for (let j = 0; j < 4; j++) {
    const sign = j % 2 ? 1 : -1,
      w = sin(phase + j * 2.39);
    const root = sign * size * (1.13 + 0.21 * w),
      y = depth * ((j < 2 ? -0.48 : 0.48) + w * 0.25);
    const h = size * (0.37 + 0.17 * w);
    const a = b.point(at(root, y, 0.022), 0x2b1c18),
      p = b.point(at(root * 0.6, y + depth * 0.26, 0.068), 0x58382a),
      q = b.point(at(root * 0.24, y - depth * 0.23, h), 0xffce88),
      r = b.point(at(root * 0.55, y - depth * 0.2, 0.077), 0xaa7147);
    b.triangle(a, p, r);
    b.triangle(r, p, q);
    b.triangle(a, r, q);
  }
}

function scar(b, plan, hit, stage) {
  const { L, B, H, afterdeck, quarter, turtle } = plan;
  const { id, x, z, axial = z, damage } = hit;
  const side = x < 0 ? -1 : 1,
    phase = id * 2.39996;
  const spread = ((id * 0.618034) % 1) - 0.5;
  const u = 0.5 + 0.337 * Math.tanh(1.23 * axial + 0.65 * z + 1.18 * spread);
  const power = min(1, damage / 27);
  const size = (0.24 + 0.049 * B) * (0.79 + 0.43 * power + 0.085 * stage);
  const h = 0.599 + 0.094 * sin(phase);
  const shell = (along, across, lift) =>
    plan.skin(u + along / L, h - (side * across) / H, side, lift + 0.012);
  rupture(b, shell, phase, size, min(0.226 * H, 0.52 * size));

  // Keep the split on a single deck level, following the sheer and the
  // crowned shield of the turtle ship. The broken edges lift above the rail.
  const aft = u >= afterdeck;
  // The battle camera sees very little of the vertical shell. Fan the soot
  // inwards across the teak so a single hit still reads from above.
  const width = min(1.56 * size, 0.83, (L * (aft ? 1 - afterdeck : afterdeck)) / 2.8);
  const margin = (width * 1.4) / L;
  const start = aft ? afterdeck : turtle ? 0.058 : 0;
  const end = aft ? 1 : turtle ? 0.926 : afterdeck;
  const station = max(start + margin, min(u, end - margin));
  const lane = side * (0.558 + 0.064 * cos(phase));
  function deck(along, across, lift) {
    const f = station + along / L;
    const p = plan.rim(f, 1, lift + (aft ? quarter : 0));
    // Taper the split with the narrowing bow and stern planks.
    const v = lane + across / max(p[0], 2.16 * size);
    p[0] *= v;
    if (turtle) {
      p[0] *= 0.979;
      const k = (f - 0.058) / 0.868;
      p[1] += 0.148 + 0.79 * (1 - v * v) * (0.7 + 0.3 * sin(PI * k));
    } else if (aft) {
      p[2] += (0.148 * (f - afterdeck)) / (1 - afterdeck);
    } else {
      p[1] += 0.031 * cos((PI * v) / 2) * sin(PI * f);
    }
    return p;
  }
  rupture(b, deck, phase + 1.2, width, size * 0.746);
  return deck(0, 0, 0.12);
}

const weathering = [
  { id: 1, x: 1, z: 0, damage: 12 },
  { id: 2, x: -1, z: -0.22, damage: 16 },
  { id: 3, x: 1, z: 0.26, damage: 18 },
  { id: 4, x: -1, z: 0.18, damage: 20 },
];

function scars(plan, hits, stage) {
  const b = loft(true);
  const list = hits?.length ? hits : weathering;
  const count = list === weathering ? stage + 1 : list.length;
  let origin, largest = -1;
  for (let i = 0; i < count; i++) {
    const hit = list[i];
    const point = scar(b, plan, hit, stage);
    if (hit.damage > largest) {
      origin = point;
      largest = hit.damage;
    }
  }
  return { geometry: yardGeometry(b), origin };
}

// Use the same colour/opacity stream and shader as the spray. One small
// feathered noise map serves every ship, including the glowing embers.
let haze;
function smokeMaterial() {
  if (haze && !haze.isDisposed) return haze;
  const n = 48,
    data = new Uint8Array(n * n * 4),
    noise = noiseField();
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n,
        v = (y + 0.5) / n;
      const falloff = max(0, 1 - 4 * ((u - 0.5) ** 2 + (v - 0.5) ** 2));
      const grain = 0.72 * noise(5 * u, 5 * v) + 0.28 * noise(17 * u, 17 * v);
      data[i++] = data[i++] = data[i++] = 255;
      data[i++] = 255 * min(1, falloff * (0.43 + 1.28 * grain));
    }
  haze = createUnlitMaterial3D({
    map: new Texture3D({ width: n, height: n, data }),
    side: 'double',
    alphaMode: 'blend',
    depthWrite: false,
    fog: false,
    vertexColors: true,
  });
  return haze;
}

function attach(node, geometry, material, name) {
  const mesh = new Mesh3D(geometry, material);
  mesh.name = name;
  mesh.castShadow = mesh.pickable = false;
  return node.addChild(mesh);
}

function smoke(node) {
  const count = 16;
  const xyz = new Attribute3D(new Float32Array(count * 12), 3);
  const rgba = new Attribute3D(new Float32Array(count * 16), 4);
  const uv = new Float32Array(count * 8),
    indices = new Uint16Array(count * 6);
  for (let i = 0; i < count; i++) {
    const k = 4 * i;
    uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
    indices.set([k, k + 1, k + 2, k, k + 2, k + 3], i * 6);
  }
  xyz.dynamic = rgba.dynamic = true;
  const geometry = new Geometry3D()
    .setAttribute('position', xyz)
    .setAttribute('color', rgba)
    .setAttribute('uv', new Attribute3D(uv, 2))
    .setIndex(indices);
  const mesh = attach(node, geometry, smokeMaterial(), 'Drifting soot and embers');
  mesh.receiveShadow = false;
  let last = -1;
  function update(t, wind, strength, speed) {
    const frame = Math.floor(t * 24);
    if (frame === last) return;
    last = frame;
    const wx = sin(wind),
      wz = -cos(wind) + speed * 0.19;
    // With the wind along the keel the gunwale sheds the smoke outboard,
    // clear of the mast. A crosswind carries it away instead.
    const outward = Math.sign(mesh.position[0]) * 0.49 * (1 - Math.abs(wx));
    for (let i = 0; i < count; i++) {
      const ember = i >= 10;
      const age = (frame / (ember ? 19 : 57) + (i % 10) / (ember ? 6 : 10)) % 1;
      const a = i * 2.39996 + age * 2.2;
      const sa = sin(a),
        ca = cos(a);
      const rise = age * (ember ? 1.37 : 4.3) * strength;
      const drift = rise * (0.32 + age * 0.84);
      const x = wx * drift + (ember ? 0 : outward * rise) + sa * (0.12 + age * 0.25),
        z = wz * drift + ca * (0.12 + age * 0.25);
      const radius = (ember ? 0.247 - 0.19 * age : 0.52 + age * 0.99) * strength;
      const shade = 0.008 + 0.054 * age;
      const alpha = min(1, 0.28 + 7 * age) * (1 - age * age) * (ember ? 1.12 : 0.91);
      // Splayed planes keep some volume even from the near-overhead combat camera.
      for (let j = 0; j < 4; j++) {
        const dx = j === 0 || j === 3 ? -radius : radius,
          dy = j < 2 ? -radius : radius;
        let k = (i * 4 + j) * 3;
        xyz.data[k++] = x + ca * dx - sa * dy * 0.55;
        xyz.data[k++] = rise + dy * (ember ? 1.9 : 1);
        xyz.data[k] = z + sa * dx + ca * dy * 0.55;
        k = (i * 4 + j) * 4;
        rgba.data[k++] = ember ? 2.6 : shade;
        rgba.data[k++] = ember ? 0.51 - 0.43 * age : shade * 0.88;
        rgba.data[k++] = ember ? 0.031 : shade * 0.79;
        rgba.data[k] = min(1, alpha);
      }
    }
    xyz.touch();
    rgba.touch();
    geometry.invalidateBounds();
  }
  function move(origin) {
    mesh.setPosition(...origin);
    last = -1;
  }
  return { mesh, update, move };
}

export function createHullDamage(node, kind, enemy) {
  let plan, wood, plume, owner, previous, latest, length;
  return (ship, t, wind, near = true, smokeScale = ship.hp > 0 ? 1 : 0) => {
    const loss = 1 - ship.hp / ship.maxHp;
    if (!near || !(loss > 0)) {
      if (wood) wood.visible = false;
      if (plume) plume.mesh.visible = false;
      return;
    }
    const stage = loss >= 0.78 ? 3 : loss >= 0.52 ? 2 : loss >= 0.27 ? 1 : 0;
    const hits = ship.impacts;
    const newest = hits?.at(-1);
    // Passive repairs tick every frame. Rebuild only when the visible set
    // changes. No stale geometry if the flotilla pool serves a different ship.
    if (owner !== ship || previous !== stage || latest !== newest || length !== hits?.length) {
      plan ??= mould(kind, enemy);
      const { geometry, origin } = scars(plan, hits, stage);
      if (wood) {
        wood.geometry.dispose();
        wood.geometry = geometry;
      } else {
        const hull = node.children.find((m) => m.name === 'Hull, spars and standing rigging');
        wood = attach(node, geometry, hull.material, 'Splintered planks and shot holes');
      }
      if (stage >= 2) {
        plume ??= smoke(node);
        plume.move(origin);
      }
      owner = ship;
      previous = stage;
      latest = newest;
      length = hits?.length;
    }
    wood.visible = true;
    if (plume) {
      plume.mesh.visible = stage >= 2 && smokeScale > 0;
      plume.mesh.setScale(smokeScale);
      if (plume.mesh.visible) plume.update(t, wind, 0.84 + (loss - 0.52) * 0.97, ship.speed ?? 0);
    }
  };
}

// The channel is charted by the simulation. A circular intertidal shelf
// follows each collision radius exactly. All visible stone recedes from it.
import {
  Attribute3D, Geometry3D, Mesh3D, Object3D, Texture3D, createStandardMaterial3D, createUnlitMaterial3D,
} from '@egret/engine/world3d';
import { loft } from './ship.mjs';
import { noiseField } from './sea-sky.mjs';
import { coastalRock } from './coastal-nature.mjs';

const { sin, cos, PI, max, min, abs, hypot } = Math;
const tau = 2 * PI;
const basalt = [0x455467, 0x565565, 0x534d50, 0x525e62, 0x6b6159];
const wet = 0x253747, salt = 0xb5a186, iron = 0x30272a, cedar = 0x57392a;
const lacquer = 0xb8492d, gilt = 0xefab48, plaster = 0xffedbd;

// A tide line, an eroded bench and a broken crown. The eight submerged
// decimetres keep a passing trough from revealing daylight under the rock.
function shelf(b, { x, z, r, phase }) {
  const levels = [wet, 0x344756, 0x695c55, 0x494a4f], count = 48;
  let last;
  for (let j = 0; j <= count; j++) {
    const a = tau * j / count;
    const k = 0.47 + 0.27 * cos(7 * a + phase) + 0.23 * sin(13 * a - phase);
    const point = (s, h) => [x + r * s * cos(a), h, z + r * s * sin(a)];
    const ring = [point(1, -0.8), point(1, 0), point(0.98 - 0.08 * k, 0.14 + 0.18 * k),
      point(0.81 + 0.09 * k, 0.28 + 0.29 * k), point(0.48, 0.62 + 0.36 * k)];
    if (last) {
      for (let i = 0; i < 4; i++)
        b.panel(last[i], last[i + 1], ring[i + 1], ring[i], levels[i], 0.81 + 0.32 * k);
      b.triangle(b.point([x, 0.8, z], wet), b.point(ring[4], wet), b.point(last[4], wet));
    }
    last = ring;
  }
}

// Interlocking columnar basalt. Split the faces at a slanted mineral vein,
// chip the upper edge and catch the last light on the lichen and flat caps.
function column(b, x, z, radius, h, a, index) {
  const tint = basalt[index % basalt.length], lip = index % 5 ? 0x918070 : 0x87905b;
  const top = b.point([x, h + 0.03, z], lip);
  let last;
  for (let j = 0; j <= 6; j++) {
    const angle = (tau * j) / 6 + 0.11 * sin(a);
    const k = sin(3 * angle + a), r = radius * (1 + 0.08 * k);
    const p = (s, y) => [x + r * s * cos(angle), y, z + r * s * sin(angle)];
    const crest = h + 0.087 * k + 0.05 * sin(2 * angle - a);
    const vein = h * (0.61 + 0.067 * cos(angle + a));
    const ring = [p(1, 0.14), p(0.951, vein), p(0.944, vein + 0.043),
      p(0.94, crest - 0.086), p(0.82, crest)];
    if (last) {
      const tone = 0.85 + 0.16 * sin(angle * 3 + a);
      b.panel(last[0], last[1], ring[1], ring[0], tint, tone * 0.71);
      b.panel(last[1], last[2], ring[2], ring[1], index % 3 ? tint : salt, tone);
      b.panel(last[2], last[3], ring[3], ring[2], tint, tone);
      b.panel(last[3], last[4], ring[4], ring[3], lip, tone * 1.08);
      b.triangle(top, b.point(ring[4], lip, tone), b.point(last[4], lip, tone));
    }
    last = ring;
  }
}

// A windswept coastal pine has an exposed crooked trunk and separate
// horizontal sprays. Split the branch tips against the light.
function pine(b, x, y, z, s, angle) {
  const u = cos(angle), w = sin(angle);
  const p = (side, up, along) => [x + s * (side * w + along * u), y + s * up, z + s * (along * w - side * u)];
  const elbow = p(-0.09, 0.56, 0.21), crown = p(0.07, 1.16, 0.41);
  b.beam(p(0, -0.29, 0), elbow, s * 0.105, cedar, s * 0.066, 5);
  b.beam(elbow, crown, s * 0.067, cedar, s * 0.03, 5);
  for (let j = 0; j < 5; j++) {
    const side = (j % 2 ? -1 : 1) * (0.41 - 0.083 * j);
    const h = 0.62 + 0.16 * j, lean = 0.17 + j * 0.068 - 0.19 * sin(j * 3.8);
    const limb = p(side, h, lean);
    b.beam(j < 2 ? elbow : crown, limb, s * 0.041, cedar, s * 0.017, 4);
    const center = b.point(p(side, h + 0.27, lean + 0.04), 0x65934f);
    const base = b.point(limb, 0x14382b);
    let prev;
    for (let k = 0; k <= 12; k++) {
      const a = tau * k / 12;
      const r = (k % 2 ? 0.48 : 0.34) * (1 + 0.16 * sin(3 * a + j));
      const tip = b.point(p(side + r * sin(a), h + 0.084 + 0.035 * sin(a * 4), lean + r * 1.1 * cos(a)),
        k % 3 ? 0x245641 : 0x438055);
      if (k) {
        b.triangle(center, prev, tip);
        b.triangle(base, tip, prev);
      }
      prev = tip;
    }
  }
}

// Low limewashed daymark, vermilion band, gallery and a bronze-capped
// octagonal lantern. Leave the windows open for the animated light.
function tower(b, rock) {
  const { x, z, base, scale: s } = rock, paint = x < 0 ? lacquer : 0x1e655c;
  const post = (a, h, r) => [x + s * r * cos(a), base + s * h, z + s * r * sin(a)];
  const layer = (lo, hi, r0, r1, color) =>
    b.beam(post(0, lo, 0), post(0, hi, 0), r0 * s, color, r1 * s, 8, true);
  layer(-0.29, 0.1, 0.79, 0.68, 0x837563);
  layer(0.1, 0.19, 0.72, 0.72, salt);
  layer(0.19, 0.74, 0.53, 0.42, plaster);
  layer(0.74, 1.01, 0.426, 0.39, paint);
  layer(1.01, 1.19, 0.39, 0.36, plaster);
  layer(1.19, 1.28, 0.42, 0.65, gilt);
  layer(1.28, 1.36, 0.66, 0.66, iron);
  layer(1.36, 1.42, 0.39, 0.39, paint);
  layer(1.42, 1.95, 0.23, 0.23, 0xffcc67);
  layer(1.95, 2.01, 0.48, 0.56, iron);
  layer(2.01, 2.36, 0.55, 0.085, paint);
  layer(2.36, 2.49, 0.067, 0.022, gilt);
  for (let j = 0; j < 8; j++) {
    const a = tau * j / 8;
    b.beam(post(a, 1.4, 0.335), post(a, 1.99, 0.335), 0.027 * s, iron, 0.027 * s, 4);
    b.line(post(a, 1.35, 0.6), post(a, 1.62, 0.6), 0.021 * s, iron);
    b.line(post(a, 1.62, 0.6), post(a + PI / 4, 1.62, 0.6), 0.022 * s, gilt);
  }
}

function landform(rocks) {
  const b = loft();
  for (const rock of rocks) {
    const { x, z, r, phase, base, scale } = rock;
    shelf(b, rock);
    let index = 0;
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        const u = 0.265 * i, v = 0.306 * (j + 0.5 * (i % 2));
        const d = hypot(u, v);
        if (d > 0.805) continue;
        const a = phase + index++ * 2.39996;
        const px = x + r * (u * cos(phase) - v * sin(phase));
        const pz = z + r * (v * cos(phase) + u * sin(phase));
        const lee = Math.exp(-11 * ((u - 0.43) ** 2 + (v + 0.18) ** 2));
        const h = !d ? base : 0.79 + (base - 0.78) * (1 - d) + 0.43 * sin(a) + 0.48 * u + 0.84 * lee;
        const peak = max(0.78, h);
        // Surf breaks the outer columns into tilted blocks. Keep their full
        // horizontal envelope inside the charted waterline.
        if (d > 0.59 && index % 3) {
          coastalRock(b, index % 4 ? 'basalt' : 'granite', px, 0.09, pz,
            r * 0.191, peak - 0.09, basalt[index % basalt.length], a, 0.94);
        } else column(b, px, pz, r * 0.176, peak, a, index);
        if ((i === -2 && j === 0) || (i === 1 && j === 1) || (i === -1 && j === 1))
          pine(b, px, peak, pz, scale * (0.84 + 0.16 * sin(a)), phase + 0.18 * sin(j));
      }
    }
    tower(b, rock);
  }
  // Project the existing shore relief over cap and cliff together.
  const geo = b.build(), p = b.positions, uv = new Float32Array(geo.vertexCount * 2);
  for (let i = 0, k = 0; i < p.length; i += 3) {
    uv[k++] = 0.27 * p[i] + 0.11 * p[i + 2];
    uv[k++] = 0.24 * p[i + 1] + 0.19 * p[i + 2] - 0.09 * p[i];
  }
  return geo.setAttribute('uv', new Attribute3D(uv, 2));
}

// A porous lip with seams between the bubbles. Reserve the other half
// of the map as opaque white for the lantern and the wayfinding marks.
function sprayMask() {
  const size = 64, width = size * 2, data = new Uint8Array(width * size * 4).fill(255);
  const noise = noiseField();
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) / size, v = (j + 0.5) / size;
      const salt = 0.42 * noise(u * 6, v * 4) + 0.35 * noise(u * 17, v * 11) + 0.23 * noise(u * 36, v * 29);
      const edge = max(0, 1 - 2 * (abs(u - 0.5) + abs(v - 0.5)));
      data[(j * width + i) * 4 + 3] = 255 * min(1, max(0, 9 * (salt - 0.36) * edge ** 0.64));
    }
  }
  return new Texture3D({ width, height: size, data });
}

// One blended draw for all four fires, the broken surf and the approach
// marks. The colour stream is reused across voyages and pauses.
const cloud = [0.78, 0.99, 1], blue = [0.18, 0.72, 0.79], amber = [1.64, 0.42, 0.034];
const hot = [2.16, 1.35, 0.47], pilot = [0.34, 1, 0.82];
function surface(rocks, sea) {
  // Per reef: 36 foam strips, 12 droplets, 4 fans of 10 triangles.
  // The nearest reef alone can show the three pairs of chevrons.
  const count = rocks.length * (36 * 6 + 12 * 3 + 4 * 10 * 3) + 3 * 6;
  const xyz = new Attribute3D(new Float32Array(count * 3), 3);
  const rgba = new Attribute3D(new Float32Array(count * 4), 4);
  xyz.dynamic = rgba.dynamic = true;
  const geo = new Geometry3D().setAttribute('position', xyz).setAttribute('color', rgba);
  // All effects retain their vertex order. Upload the UVs only once.
  const uv = new Float32Array(count * 2).fill(0.75);
  const crest = [0, 0.5, 0.25, 1, 0.25, 0, 0.25, 1, 0.5, 0.5, 0.25, 0];
  for (let i = 0, k = 0; i < rocks.length; i++) {
    for (let j = 0; j < 36; j++) {
      uv.set(crest, k);
      k += j % 3 ? 12 : 18;
    }
    k += 4 * 10 * 3 * 2;
  }
  geo.setAttribute('uv', new Attribute3D(uv, 2));
  let at = 0, previous = 0;
  const height = (x, z) => (sea?.heightAt(x, z) ?? 0) + 0.076;
  function dot(x, y, z, c, alpha) {
    let k = at * 3;
    xyz.data[k++] = x;
    xyz.data[k++] = y;
    xyz.data[k] = z;
    k = at++ * 4;
    rgba.data[k++] = c[0];
    rgba.data[k++] = c[1];
    rgba.data[k++] = c[2];
    rgba.data[k] = alpha;
  }

  function lantern({ x, z, base, scale, phase }, t) {
    const y = base + scale * 1.68;
    const pulse = 0.9 + 0.06 * cos(5.9 * t + phase) + 0.04 * sin(14 * t - phase);
    // Four outward faces let the lit glass show through the mullions
    // from either side, without adding a dynamic light to every ship.
    for (let j = 0; j < 4; j++) {
      const u = cos(j * PI / 2), w = sin(j * PI / 2);
      const px = x + 0.256 * scale * u, pz = z + 0.256 * scale * w;
      const r = scale * pulse * 0.85;
      for (let i = 0; i < 10; i++) {
        const a = i * tau / 10, b = (i + 1) * tau / 10;
        dot(px, y, pz, hot, pulse);
        dot(px + w * r * cos(a), y + r * sin(a) * 0.74, pz - u * r * cos(a), amber, 0);
        dot(px + w * r * cos(b), y + r * sin(b) * 0.74, pz - u * r * cos(b), amber, 0);
      }
    }
  }

  function surf({ x, z, r, phase }, t) {
    for (let i = 0; i < 36; i++) {
      const a = tau * i / 36 + phase, u = cos(a), w = sin(a);
      const beat = 0.5 + 0.5 * sin(2.8 * t + 2 * a + 0.59 * sin(5 * a));
      const grain = 0.5 + 0.5 * cos(i * 2.4 + phase);
      const band = r + 0.19 * grain + 0.23 * beat;
      const span = r * (0.113 + 0.091 * grain);
      const width = 0.28 + 0.36 * beat;
      const px = x + u * band, pz = z + w * band;
      const water = height(px, pz), crest = water + 0.26 * beat * grain;
      const light = grain > 0.24 ? cloud : blue, alpha = 0.33 + 0.54 * beat;
      dot(px + w * span, water, pz - u * span, light, 0.28);
      dot(px - u * width, crest, pz - w * width, light, alpha);
      dot(px + u * width, water, pz + w * width, cloud, 0.41);
      dot(px - u * width, crest, pz - w * width, light, alpha);
      dot(px - w * span, water, pz + u * span, light, 0.39);
      dot(px + u * width, water, pz + w * width, cloud, 0.41);
      if (i % 3) continue;
      const f = (t * (1.16 + 0.61 * grain) + i * 0.38) % 1;
      const h = 4 * f * (1 - f) * (0.31 + grain * 0.49) * beat;
      const sx = px + u * f * 0.24, sz = pz + w * f * 0.24;
      dot(sx, water + h, sz, cloud, 0.93 * beat);
      dot(sx + w * 0.097 - u * 0.13, water + h * 0.43, sz - u * 0.097 - w * 0.13, light, 0.12);
      dot(sx - w * 0.097 - u * 0.13, water + h * 0.43, sz + u * 0.097 - w * 0.13, light, 0.38);
    }
  }

  // The channel runs towards -Z. Mark its open side only for the closest
  // obstruction ahead. Leave half a hull length plus a metre to turn.
  function approach(v, t) {
    const ship = v.ships?.[v.active];
    if (!ship || ship.hp <= 0) return;
    const margin = 1.2 + ship.length * 0.5;
    let nearest = 36, rock;
    for (let i = 0; i < rocks.length; i++) {
      const a = rocks[i], forward = ship.z - a.z;
      if (forward < -a.r || forward >= nearest || abs(a.x - ship.x) > a.r + margin + 4) continue;
      nearest = forward;
      rock = a;
    }
    if (!rock) return;
    const side = rock.x < 0 ? 1 : -1, radius = rock.r + margin;
    for (let j = 0; j < 3; j++) {
      const a = (1 - j) * 0.27, dx = side * sin(a), dz = -cos(a);
      const x = rock.x + side * radius * cos(a), z = rock.z + radius * sin(a);
      const y = height(x, z) + 0.062;
      const opacity = (0.49 + 0.17 * cos(3.6 * t - 1.8 * j)) * min(1, (36 - nearest) / 6);
      for (let s = -1; s <= 1; s += 2) {
        dot(x + dx * 0.46, y, z + dz * 0.46, pilot, opacity);
        dot(x + dx * 0.061, y, z + dz * 0.061, pilot, opacity);
        dot(x - dx * 0.46 + dz * s * 0.55, y, z - dz * 0.46 - dx * s * 0.55, pilot, 0.14);
      }
    }
  }

  function draw(v, t) {
    for (let i = 0; i < rocks.length; i++) {
      surf(rocks[i], t);
      lantern(rocks[i], t);
    }
    approach(v, t);
    if (at < previous) {
      xyz.data.fill(0, at * 3, previous * 3);
      rgba.data.fill(0, at * 4, previous * 4);
    }
    previous = at;
    at = 0;
    xyz.touch();
    rgba.touch();
  }
  return { geo, draw };
}

function matches(rocks, reefs) {
  if (rocks.length !== reefs.length) return false;
  for (let i = 0; i < rocks.length; i++) {
    const a = rocks[i], b = reefs[i];
    if (a.x !== b.x || a.z !== b.z || a.r !== b.r) return false;
  }
  return true;
}

export function createStraitReefs(root, sea) {
  let group, stone, spray, draw, lastTime, lastShip, lastX, lastZ, lastHp;
  let rocks = [];
  function prepare(reefs) {
    if (!matches(rocks, reefs)) {
      // Retain only the current layout. A new voyage with identical chart
      // data shares both geometries, including after a return to harbour.
      rocks = reefs.map(({ x, z, r }, i) => ({
        x, z, r, phase: 2.4 * i + x * 0.28, base: 1.51 + 0.21 * cos(z), scale: min(1, r * 0.225),
      }));
      const rock = landform(rocks), foam = surface(rocks, sea);
      draw = foam.draw;
      if (!group) {
        group = root.addChild(new Object3D());
        group.name = 'Strait • pilot lights';
        const shore = sea?.materials?.shore ?? createStandardMaterial3D({ vertexColors: true, side: 'double' });
        stone = group.addChild(new Mesh3D(rock, shore));
        stone.name = 'Basalt shelves, pines and lantern towers';
        spray = group.addChild(new Mesh3D(foam.geo, createUnlitMaterial3D({
          map: sprayMask(), vertexColors: true, alphaMode: 'blend', side: 'double', depthWrite: false, fog: true,
        })));
        spray.name = 'Strait • fire, spray and channel marks';
        spray.castShadow = spray.receiveShadow = spray.frustumCulled = false;
        stone.pickable = spray.pickable = false;
      } else {
        stone.geometry.dispose();
        spray.geometry.dispose();
        stone.geometry = rock;
        spray.geometry = foam.geo;
      }
      lastTime = null;
      group.visible = false;
      return false;
    }
    return true;
  }
  function update(v, t) {
    if (!v?.reefs?.length) {
      if (group) group.visible = false;
      return;
    }
    prepare(v.reefs);
    const ship = v.ships?.[v.active];
    group.visible = true;
    if (lastTime === t && lastShip === ship && lastX === ship?.x && lastZ === ship?.z && lastHp === ship?.hp) return;
    lastTime = t;
    lastShip = ship;
    lastX = ship?.x;
    lastZ = ship?.z;
    lastHp = ship?.hp;
    draw(v, t);
  }
  return Object.assign(update, { prepare });
}

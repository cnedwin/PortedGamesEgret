// Additional battery fire, powder smoke and debris. Wreckage owns the
// sinking sequence. One translucent stream supplements the main artillery cues.
import { Attribute3D, Geometry3D, Mesh3D, Texture3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { mould } from './ship.mjs';
import { noiseField } from './sea-sky.mjs';

const { sin, cos, min, max, PI } = Math;
const clamp = (a) => min(1, max(0, a));
const maxBanks = 6 * 2, maxStations = 6, maxImpacts = 24;
const haze = 0, flame = 1, froth = 2, shard = 3;
const white = [1, 1, 1], amber = [1.36, 0.46, 0.056], smoke = [0.64, 0.61, 0.55], soot = [0.21, 0.19, 0.18];
const salt = [0.89, 1, 1], aqua = [0.42, 0.84, 0.91], oak = [0.25, 0.087, 0.026], pine = [0.85, 0.48, 0.16];

// Feathered powder, a white-hot throat with a forked tail, broken foam and
// a hard chip silhouette. All four masks use the existing spray shader.
function atlas() {
  const n = 64, width = 4 * n, data = new Uint8Array(width * n * 4), noise = noiseField();
  for (let j = 0, k = 0; j < n; j++) {
    for (let i = 0; i < width; i++) {
      const tile = Math.floor(i / n), u = ((i % n) + 0.5) / n, v = (j + 0.5) / n;
      const x = 2 * u - 1, y = 2 * v - 1, r = max(0, 1 - x * x - y * y);
      const grain = noise(6 * u, 5 * v) * 0.7 + noise(17 * u, 19 * v) * 0.3;
      let alpha, g = 1, b = 1;
      if (tile === haze) alpha = r * r * (0.55 + grain);
      else if (tile === flame) {
        const tongue = 0.79 * (1 - u) + 0.21 * noise(5 * u, v * 14);
        const edge = clamp(4 * (tongue - Math.abs(y + 0.17 * sin(12 * u) * u)));
        alpha = edge * clamp(9 * u) * clamp(5 * (1 - u)) * (0.63 + 0.6 * grain);
        g = clamp(1.28 - 1.06 * u - 0.77 * Math.abs(y));
        b = clamp(1.12 - 2.2 * u - Math.abs(y));
      } else if (tile === froth) alpha = r * clamp(6 * (grain + 0.28 * noise(33 * u, 32 * v) - 0.48));
      else alpha = clamp(9 * (0.65 + 0.28 * x - Math.abs(y + 0.15 * x))) * clamp(14 * (1 - Math.abs(x)));
      data[k++] = 255;
      data[k++] = 255 * g;
      data[k++] = 255 * b;
      data[k++] = 255 * clamp(alpha);
    }
  }
  return new Texture3D({ width, height: n, data });
}

// 6 ships × 2 sides × 6 stations × 6 patches, plus 24 simultaneous
// water or hull impacts × 24 patches. No particle nodes or per-frame arrays.
function stream(root) {
  const capacity = maxBanks * maxStations * 6 + maxImpacts * 24;
  const xyz = new Attribute3D(new Float32Array(capacity * 12), 3);
  const rgba = new Attribute3D(new Float32Array(capacity * 16), 4);
  const uv = new Attribute3D(new Float32Array(capacity * 8), 2);
  xyz.dynamic = rgba.dynamic = uv.dynamic = true;
  const indices = new Uint16Array(capacity * 6);
  for (let i = 0; i < capacity; i++) {
    const a = i * 4;
    indices.set([a, a + 1, a + 2, a, a + 2, a + 3], 6 * i);
  }
  const geo = new Geometry3D().setAttribute('position', xyz).setAttribute('color', rgba).setAttribute('uv', uv)
    .setIndex(indices);
  // World3D honours index groups on material arrays. Draw only the live prefix.
  const mesh = root.addChild(new Mesh3D(geo, [createUnlitMaterial3D({
    map: atlas(), side: 'double', alphaMode: 'blend', depthWrite: false, fog: false, vertexColors: true,
  })]));
  mesh.name = 'Rolling broadside, powder and splinters';
  mesh.renderOrder = 2;
  mesh.visible = mesh.pickable = mesh.castShadow = mesh.receiveShadow = mesh.frustumCulled = false;
  // Most particles keep their atlas cell for their entire lifetime.
  const cells = new Uint8Array(capacity).fill(255);
  let at = 0, previous = 0, remap = false;
  // The two half-axes live in world space. Slanted planes hold their shape
  // both at deck height and from the high, oblique combat camera.
  function patch(tile, x, y, z, ax, ay, az, bx, by, bz, rgb, opacity) {
    if (opacity < 0.005) return;
    let p = at * 12, c = at * 16, t = at * 8;
    const changed = cells[at] !== tile;
    if (changed) {
      cells[at] = tile;
      remap = true;
    }
    for (let j = 0; j < 4; j++) {
      const u = j === 0 || j === 3 ? -1 : 1, v = j < 2 ? -1 : 1;
      xyz.data[p++] = x + u * ax + v * bx;
      xyz.data[p++] = y + u * ay + v * by;
      xyz.data[p++] = z + u * az + v * bz;
      if (changed) {
        uv.data[t++] = (tile + 0.5 + 0.48 * u) * 0.25;
        uv.data[t++] = 0.5 + 0.48 * v;
      }
      rgba.data[c++] = rgb[0];
      rgba.data[c++] = rgb[1];
      rgba.data[c++] = rgb[2];
      rgba.data[c++] = opacity;
    }
    at++;
  }
  function finish() {
    mesh.visible = at > 0;
    if (at < previous) {
      xyz.data.fill(0, at * 12, previous * 12);
      rgba.data.fill(0, at * 16, previous * 16);
    }
    if (at && at !== previous) geo.clearGroups().addGroup(0, at * 6);
    if (at) {
      xyz.touch();
      rgba.touch();
      if (remap) uv.touch();
    }
    remap = false;
    previous = at;
    at = 0;
  }
  return { patch, finish };
}

// Match gunport() in ship.mjs, including the slope of the barrel at each
// station and the staggered upper row on the Spanish ship. Mirror for port.
const stations = new Map();
function battery(kind) {
  if (stations.has(kind)) return stations.get(kind);
  const p = mould(kind, false), n = min(maxStations, p.guns), ports = [];
  const scale = p.sloop ? 0.76 : p.spanish ? 1.06 : p.merchant ? 0.88 : 1;
  for (let j = 0; j < n; j++) {
    const row = p.spanish ? j % 2 : 0, last = p.guns - row - 1;
    const u = 0.22 + 0.56 * Math.round(j * last / (n - 1)) / last + 0.025 * row;
    const h = row ? 0.812 : 0.527;
    const [x, y, z] = p.skin(u, h, 1, 0.017);
    const slope = (p.skin(u + 0.01, h, 1)[0] - p.skin(u - 0.01, h, 1)[0]) / (p.L * 0.02);
    const rim = p.rim(u);
    ports.push({
      x: x + 0.257 * scale, y: y + 0.012 * scale, z: z - slope * 0.257 * scale,
      deckX: rim[0] * 0.79, deckY: rim[1] + (p.turtle ? 0.42 : u > p.afterdeck ? p.quarter : 0) + 0.12,
      delay: 0.138 * j / (n - 1), size: scale * (0.98 + 0.12 * sin(51 * u)),
    });
  }
  stations.set(kind, ports);
  return ports;
}

export function createSalvoFx(root, water) {
  const { patch, finish } = stream(root);
  const banks = Array.from({ length: maxBanks }, () => ({ time: -Infinity }));
  const impacts = Array.from({ length: maxImpacts }, () => ({ time: -Infinity }));
  const surface = (x, z) => (water?.heightAt(x, z) ?? 0) + 0.08;
  let owner, time = -1, drawn = -1, quiet;

  function sync(v, harbor = false) {
    // ocean.mjs presents the last sinking through a shallow copy with its own
    // clock. That copy still belongs to the same fleet and firing sequence.
    if (v.ships !== owner || v.t < time || harbor) {
      for (let i = 0; i < banks.length; i++) banks[i].time = -Infinity;
      for (let i = 0; i < impacts.length; i++) impacts[i].time = -Infinity;
      owner = v.ships;
      drawn = -1;
      finish();
    }
    time = v.t;
  }

  function onEvents(v) {
    if (!v.events.length) return;
    sync(v);
    for (let i = 0; i < v.events.length; i++) {
      const e = v.events[i], firing = e.type === 'fire';
      if (e.shore) continue;
      if (!firing && e.type !== 'hit' && e.type !== 'splash') continue;
      const rig = (e.ammo === 'chain' || e.ammo === 'grape') && e.sailDamage > 0;
      if (e.type === 'hit' && !(e.damage > 0 || rig)) continue;
      const pool = firing ? banks : impacts;
      // The pellets of a spread can arrive on different ticks. Coalesce
      // within the same battery and victim, without swallowing return fire.
      let slot = pool[0];
      for (let j = 0; j < pool.length; j++) {
        const a = pool[j];
        if (time - a.time < 0.55 && a.type === e.type && a.shipIndex === e.shipIndex &&
            a.side === e.side && a.source === e.sourceIndex) {
          slot = null;
          break;
        }
        if (a.time < slot.time) slot = a;
      }
      if (!slot) continue;
      slot.time = time;
      slot.type = e.type;
      slot.shipIndex = e.shipIndex;
      slot.source = e.sourceIndex;
      slot.side = e.side;
      slot.dx = sin(e.yaw);
      slot.dz = -cos(e.yaw);
      slot.strength = e.ammo === 'heavy' ? 1.23 : e.ammo === 'grape' ? 0.82 : 1;
      slot.phase = e.shipIndex * 2.4 + time * 7;
      if (firing) {
        const s = v.ships[e.shipIndex];
        slot.ports = battery(s.kind);
        slot.x = s.x;
        slot.z = s.z;
        slot.heading = s.yaw;
        slot.speed = s.speed;
        slot.turn = s.turnRate;
        slot.y = surface(s.x, s.z) - 0.135 - (s.draft ?? 0) - 0.24 * (1 - s.hp / s.maxHp) ** 2;
        slot.wx = 1.85 * sin(v.wind);
        slot.wz = -1.85 * cos(v.wind);
      } else {
        slot.x = e.x;
        slot.z = e.z;
        slot.rig = rig;
      }
      drawn = -1;
    }
  }

  function broadside(a, age) {
    const { ports, dx, dz, side } = a;
    for (let j = 0; j < ports.length; j++) {
      const port = ports[j], t = age - port.delay;
      if (t < 0) break;
      if (t >= 1.42) continue;
      // Move the next port with the hull until ignition, then detach smoke
      // at that world position even if the ship turns or the player transfers.
      const yaw = a.heading + port.delay * a.turn, sx = sin(yaw), cx = cos(yaw);
      const along = port.z - port.delay * a.speed;
      const x = a.x + side * port.x * cx - along * sx, y = a.y + port.y;
      const z = a.z + side * port.x * sx + along * cx;
      const size = port.size * a.strength, drift = t * (0.36 + t * 0.43);
      const push = size * (0.36 + 1.49 * (1 - Math.exp(-6 * t)));
      const cloudX = x + push * dx + a.wx * drift, cloudZ = z + push * dz + a.wz * drift;
      const cloudY = y + 0.14 + t * (0.94 + 0.21 * sin(j * 4));
      const radius = size * (0.42 + 1.09 * Math.sqrt(t));
      const fade = min(1, 8 * t) * (1 - t / 1.42) ** 1.4;
      const twist = a.phase + 4.1 * j + t * 0.73;
      const u = cos(twist) * radius, w = sin(twist) * radius;
      patch(haze, cloudX, cloudY, cloudZ, u, 0, w, -w * 0.84, radius * 0.52, u * 0.84, soot, 0.41 * fade);
      patch(haze, cloudX + 0.29 * u, cloudY + 0.35 * radius, cloudZ + 0.29 * w,
        w, 0, -u, u * 0.92, radius * 0.39, w * 0.92, smoke, 0.49 * fade);
      if (t >= 0.165) continue;
      const flash = 1 - t / 0.165;
      const span = size * (0.64 + 0.65 * sin(PI * flash)), width = size * (0.23 + 0.27 * flash);
      const deck = side * port.deckX;
      patch(haze, a.x + deck * cx - along * sx, a.y + port.deckY, a.z + deck * sx + along * cx,
        cx * 0.97, 0, sx * 0.97, -sx * 1.26, 0, cx * 1.26, amber, 0.44 * flash);
      patch(froth, x + dx, surface(x + dx, z + dz), z + dz, dx * 1.4, 0, dz * 1.4,
        -dz * 0.77, 0, dx * 0.77, amber, 0.14 * flash);
      const tipX = x + dx * span, tipZ = z + dz * span;
      patch(flame, tipX, y + 0.13, tipZ, dx * span, 0.13, dz * span,
        -dz * width, 0, dx * width, white, Math.sqrt(flash));
      patch(flame, tipX, y + 0.19, tipZ, dx * span, 0.19, dz * span,
        0, width, 0, white, 0.78 * flash);
    }
  }

  function burst(a, t) {
    const hit = a.type === 'hit', size = a.strength, life = 1.48;
    const n = a.rig ? 8 : hit ? 13 : 12;
    for (let j = 0; j < n; j++) {
      const angle = a.phase + j * 2.39996;
      const k = sin(5 * angle), dx = sin(angle), dz = cos(angle);
      if (!hit) {
        const f = t / life;
        const r = (0.45 + 2.7 * Math.sqrt(f)) * size * (0.9 + k * 0.12);
        const x = a.x + dx * r, z = a.z + dz * r;
        const width = size * (0.33 + 0.24 * f), span = size * (0.52 + 0.31 * f + 0.22 * k);
        patch(froth, x, surface(x, z), z, -dz * span, 0, dx * span, dx * width, 0, dz * width,
          j % 3 ? salt : aqua, 0.86 * (1 - f));
      }
      // Canvas flutters above the deck. Chips rebound towards the gun.
      // Misses send bright droplets up in a crown of ballistic arcs.
      const speed = (a.rig ? 1.18 : 2.35) * size + 0.65 * k;
      const x = a.x + (dx - (hit ? a.dx * 0.84 : 0)) * speed * t;
      const z = a.z + (dz - (hit ? a.dz * 0.84 : 0)) * speed * t;
      const lift = (hit ? (a.rig ? 3.72 : 1.37) : 0.16) + t * (3.45 + 1.39 * cos(7 * angle) - 4.905 * t);
      if (lift < 0.09) continue;
      const turn = a.rig ? 0.82 * sin(14 * t + angle) : t * (8 + 3 * k);
      const width = ((a.rig ? 0.11 : 0.066) + 0.025 * k) * size;
      const len = width * (hit ? 3.44 : 1.94);
      const color = !hit ? salt : a.rig ? smoke : j % 2 ? pine : oak;
      patch(shard, x, lift, z, dx * len * cos(turn), len * sin(turn), dz * len * cos(turn),
        -dz * width, 0, dx * width, color, 0.98 * clamp((life - t) * 3));
    }
  }

  function update(v, dt, harbor, reduced) {
    // Voyage time stops while the renderer continues running over a pause.
    sync(v, harbor);
    if (harbor || (drawn === time && quiet === reduced)) return;
    drawn = time;
    quiet = reduced;
    // The original single flash, shot and impact remain in reduced motion.
    if (!reduced) {
      for (let i = 0; i < banks.length; i++) {
        const a = banks[i], age = time - a.time;
        if (age < 1.56) broadside(a, age);
      }
      for (let i = 0; i < impacts.length; i++) {
        const a = impacts[i], age = time - a.time;
        if (age < 1.48) burst(a, age);
      }
    }
    finish();
  }

  return { onEvents, update };
}

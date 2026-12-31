// Two streaming batches for every moving bird, shoal and patch of spray.
// The two bow riders are built once on the first open-water pass.
import { Attribute3D, Geometry3D, Mesh3D, Texture3D, createUnlitMaterial3D, createWake3D, linearColor3D } from '@egret/engine/world3d';

import { createDolphins } from './cetaceans.mjs';
import { createWakes } from './wake.mjs';
import { noiseField } from './sea-sky.mjs';

const { sin, cos } = Math;
const palette = [
  0xf7ffff, 0x86b2b2, 0x88ccd4, 0x06333e, 0xf6f1db, 0x91a6ab, 0x173146, 0x2b7167, 0x7fbfb8, 0x488faf, 0xf8c47b, 0xa1f2ed,
  0x836239, 0x395345,
].map(linearColor3D);

// A tapering, broken footprint, drawn over the same water as the hull. Its
// four tips lie on the midpoints of the sides of the texture's square.
function spray(geo, count) {
  const uv = new Float32Array(count * 2);
  const stamp = [0, 0.5, 0.5, 1, 0.5, 0, 1, 0.5, 0.5, 1, 0.5, 0];
  for (let i = 0; i < uv.length; i += 12) uv.set(stamp, i);
  geo.setAttribute('uv', new Attribute3D(uv, 2));
  const n = 64,
    data = new Uint8Array(n * n * 4),
    noise = noiseField();
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n,
        v = (y + 0.5) / n;
      const envelope = Math.max(0, 1 - 2 * (Math.abs(u - 0.5) + Math.abs(v - 0.5)));
      const grain = 0.43 * noise(u * 25, v * 16) + 0.38 * noise(u * 7, v * 5) + 0.19 * noise(u * 45, v * 32);
      data[i++] = data[i++] = data[i++] = 255;
      data[i++] = 255 * Math.min(1, Math.max(0, (grain - 0.36) * 5.2 * envelope));
    }
  return new Texture3D({ width: n, height: n, data });
}

function stream(scene, name, transparent, count) {
  const p = new Attribute3D(new Float32Array(count * 3), 3);
  const c = new Attribute3D(new Float32Array(count * 4), 4);
  p.dynamic = c.dynamic = true;
  const geo = new Geometry3D().setAttribute('position', p).setAttribute('color', c);
  const mesh = new Mesh3D(
    geo,
    createUnlitMaterial3D({
      side: 'double',
      map: transparent ? spray(geo, count) : undefined,
      vertexColors: true,
      alphaMode: transparent ? 'blend' : 'opaque',
    }),
  );
  mesh.castShadow = mesh.receiveShadow = mesh.pickable = mesh.frustumCulled = false;
  mesh.name = name;
  if (transparent) mesh.renderOrder = 1;
  scene.addChild(mesh);
  let at = 0,
    last = 0;
  function point(x, y, z, tint, opacity = 1) {
    const rgb = palette[tint];
    let i = at * 3;
    p.data[i] = x;
    p.data[i + 1] = y;
    p.data[i + 2] = z;
    i = at * 4;
    c.data[i] = rgb[0];
    c.data[i + 1] = rgb[1];
    c.data[i + 2] = rgb[2];
    c.data[i + 3] = opacity;
    at++;
  }
  function finish() {
    if (at < last) p.data.fill(0, at * 3, last * 3);
    p.touch();
    c.touch();
    last = at;
    at = 0;
  }
  return { point, finish };
}

export function seaLife(scene, water) {
  // Five hulls × 183 patches, four shoals × 19 rings and four bow-rider splashes.
  const foam = stream(scene, 'Foam • bow, stern and silver scatter', true, 5970);
  const life = stream(scene, 'Terns, flying fish and turtle', false, 1536);
  const p = foam.point,
    f = life.point;
  function splash(x, y, z, dx, dz, span, width, color, alpha, rise = 0, tilt = 0) {
    const u = dx * span,
      v = dz * span,
      a = -dz * width,
      b = dx * width;
    p(x - u, y - tilt, z - v, color, 0);
    p(x + a, y + rise, z + b, color, alpha);
    p(x - a, y + rise, z - b, color, alpha);
    p(x + u, y + tilt, z + v, color, 0);
    p(x + a, y + rise, z + b, color, alpha);
    p(x - a, y + rise, z - b, color, alpha);
  }
  const wakes = createWakes(water, splash, scene, createWake3D);
  let dolphins;

  function gull(t, i, zBase, xBase = 0, size = 1, helm = null) {
    const phase = i * 4.73,
      a = t * 0.149 + phase,
      x = xBase + 21 * cos(a),
      z = zBase + 13 * sin(a);
    if (helm) {
      // The chase camera sweeps the space behind the ship. Ease the
      // wings out as a flock crosses the bow, even during a full turn.
      const ahead = (x - helm.x) * sin(helm.yaw) - (z - helm.z) * cos(helm.yaw);
      if (ahead <= 6) return;
      const u = Math.min(1, (ahead - 6) / 14);
      size *= 0.76 * u * u * (3 - 2 * u);
    }
    const y = 5.2 + 2.8 * sin(phase + t * 0.35) + 1.6 * sin(t * 0.59 + i);
    const wing = size * 0.3 * (0.62 + sin(t * 8 + phase) * Math.max(0, sin(t * 1.32 + phase)));
    const dx = -size * sin(a),
      dz = size * cos(a);
    const h = 0.37 * dz;
    for (let s = -1; s <= 1; s += 2) {
      const u = dz * s,
        v = -dx * s;
      const ax = x + 0.43 * u + 0.035 * dx,
        ay = y + 0.16 * size + wing * 0.55 + s * h * 0.46,
        az = z + 0.43 * v + 0.035 * dz;
      const bx = x + 0.81 * u - 0.21 * dx,
        by = y - 0.045 * size + wing + s * h * 0.86,
        bz = z + 0.81 * v - 0.21 * dz;
      f(x + 0.2 * dx, y, z + 0.2 * dz, 4);
      f(ax, ay, az, 4);
      f(x - 0.2 * dx, y, z - 0.2 * dz, 5);
      f(x - 0.2 * dx, y, z - 0.2 * dz, 5);
      f(ax, ay, az, 4);
      f(bx, by, bz, 6);
    }
    f(x + 0.34 * dx, y, z + 0.34 * dz, 4);
    f(x - 0.37 * dx, y + 0.04 * size, z - 0.37 * dz, 6);
    f(x, y - 0.106 * size, z, 5);
  }

  function shoal(t, channel, sign, ship, xBase = 0, dive = 0, roam = false) {
    const phase = t * 0.46 + channel;
    const X = xBase + sign * (9.8 + 4 * sin(phase)),
      Z = channel + 3.7 * cos(phase);
    const evade = Math.max(0, 1 - Math.hypot(X - ship.x, Z - ship.z) / 9);
    const dx = sign * cos(phase),
      dz = -sin(phase);
    for (let i = 0; i < 19; i++) {
      const x = X + sin(i * 8) * (2.6 + evade * 3.4) + sign * evade * 3;
      const z = Z + cos(i * 11) * (1.55 + evade * 3.3) + 0.21 * sin(t * 5 + i);
      const cycle = t * 0.49 + i * 0.013 + channel * 0.032;
      const k = roam ? cycle - Math.floor(cycle) : cycle % 1;
      const leap = Math.max(0, 1 - ((k - 0.39) * 6) ** 2);
      const y = water.heightAt(x, z) - dive - 0.26 - 0.16 * sin(i) + 0.86 * leap;
      const u = 0.37 + sin(i * 34) * 0.11;
      const tip = leap ? (0.39 - k) * 1.24 : 0;
      const wave = 0.09 * sin(9 * t + 2 * i);
      const tailX = x - dx * u + dz * wave,
        tailZ = z - dz * u - dx * wave;
      const shade = i % 4 === 0 ? 10 : 9;
      f(x + dx * u, y + tip, z + dz * u, shade);
      f(x + dz * 0.14, y, z - dx * 0.14, 11);
      f(tailX, y - tip, tailZ, 6);
      f(x + dx * u, y + tip, z + dz * u, shade);
      f(x - dz * 0.14, y, z + dx * 0.14, 6);
      f(tailX, y - tip, tailZ, 6);
      f(tailX - dz * 0.104, y - tip - 0.02, tailZ + dx * 0.104, 6);
      f(x - dx * u * 0.44, y, z - dz * u * 0.44, shade);
      f(tailX + dz * 0.104, y - tip + 0.04, tailZ - dx * 0.104, 6);
      if (leap > 0.24 && !dive) splash(x - dx * 0.28, y + 0.35 - 0.86 * leap, z - dz * 0.28, dx, dz, 0.23, 0.094, 0, 0.69);
    }
  }

  function turtle(t, channel, xBase = 0, dive = 0) {
    const x = xBase - 7 + 2 * sin(t * 0.51),
      z = channel + 3.7 * cos(t * 0.37),
      y = water.heightAt(x, z) - dive + 0.025 + 0.17 * sin(0.81 * t);
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10,
        b = (tau * (i + 1)) / 10;
      f(x, y + 0.18, z, 12);
      f(x + 0.46 * cos(a), y, z + 0.67 * sin(a), 13);
      f(x + 0.46 * cos(b), y, z + 0.67 * sin(b), 7);
    }
    for (let s = -1; s <= 1; s += 2) {
      const stroke = sin(3 * t);
      f(x, y, z, 13);
      f(x + s * 0.93, y + 0.14 * stroke, z - 0.22 + 0.32 * stroke, 7);
      f(x + s * 0.34, y, z - 0.4, 13);
      f(x, y, z + 0.25, 13);
      f(x + s * 0.56, y, z + 0.66, 7);
      f(x + s * 0.3, y, z + 0.35, 13);
    }
    f(x - 0.136, y, z - 0.48, 7);
    f(x + 0.136, y, z - 0.48, 13);
    f(x, y + 0.13, z - 0.91, 12);
  }
  const tau = Math.PI * 2;
  const turtleReefs = new Set([1, 5, 7, 10, 11, 18, 25, 27]);
  const anchored = { x: 0, z: 0, kind: 'sloop' };
  return (t, v, harbor, port) => {
    const active = v?.ships?.[v.active] ?? anchored;
    wakes(v, harbor, port);
    const range = harbor ? 0 : active.z;
    // Flocks stay over their own patch of reef when a ship turns around.
    if (!harbor && v?.roam) {
      // Four neighbouring cells cover a disc of radius 60. Stable world
      // coordinates keep a flock in place on a turn or a grid crossing.
      const col = Math.floor(active.x / 68),
        row = Math.floor(active.z / 68);
      for (let ix = col; ix <= col + 1; ix++) {
        for (let iz = row; iz <= row + 1; iz++) {
          const x = ix * 68,
            z = iz * 68,
            dist = Math.hypot(x - active.x, z - active.z);
          if (dist >= 60) continue;
          const size = Math.min(1, (60 - dist) / 12),
            dive = 1.5 * (1 - size),
            patch = 13 * ix + 7 * iz;
          for (let j = 0; j < 5; j++) gull(t, j + patch, z, x, size, active);
          shoal(t, z, patch % 2 ? -1 : 1, active, x, dive, true);
          if (turtleReefs.has(port)) turtle(t, z, x, dive);
        }
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const channel = -45 * i;
        if (Math.abs(range - channel) > 42) continue;
        for (let j = 0; j < 5; j++) gull(t, j + 7 * i, channel - 14);
        shoal(t, channel - 5, i % 2 ? -1 : 1, active);
        if (turtleReefs.has(port)) turtle(t, channel - 14);
      }
    }
    const open = !harbor && v?.roam && t > 0;
    if (open && !dolphins) dolphins = createDolphins(scene, water, splash);
    dolphins?.(open ? v : null, active);
    foam.finish();
    life.finish();
  };
}

// A single visited town owns the local traders and their clock. All coordinates
// are measured from the outer face of the south gate, never from the camera.
import {
  InstancedMesh3D,
  Mesh3D,
  Texture3D,
  createQuadGeometry3D,
  createStandardMaterial3D,
  createUnlitMaterial3D,
  mat4Compose,
  quatFromEuler,
  quatMultiply
} from '@egret/engine/world3d';
import { marketStreet } from './city-street.mjs';
import { HEX_H } from '../sim/hexgrid.mjs';
import { marketFinish } from './city-finishes.mjs';
import { cityIdentity } from './city-landmarks.mjs';
import { market, citizen, handcart, wheel, leg } from './city-market.mjs';

const PI = Math.PI;
const sides = [-1, 1];
const stature = [0.95, 1.05, 0.89, 1.09, 0.97];
const palette = [
  [0.73, 0.34, 0.26],
  [0.42, 0.59, 0.81],
  [0.84, 0.68, 0.52],
  [0.45, 0.56, 0.47],
  [0.94, 0.73, 0.43]
];

// One soft stamp serves as the smoke particle, lantern light and contact
// shadow, including on devices where real-time shadow maps are disabled.
function softness() {
  const n = 32,
    data = new Uint8Array(n * n * 4).fill(255);
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + 0.5) / n - 0.5,
      y = (Math.floor(i / n) + 0.5) / n - 0.5;
    data[4 * i + 3] = 255 * Math.pow(Math.max(0, 1 - 4 * (x * x + y * y)), 3);
  }
  return new Texture3D({ width: n, height: n, data }, { colorSpace: 'linear', mipmaps: true });
}

// Constant speed straights joined by semicircles. The loop and its derivative
// are continuous at the seam, so the carter never teleports or reverses.
function pass(point, s, l, r) {
  const turn = PI * r;
  let theta = 0;
  if (s < l) {
    point.x = s - l * 0.5;
    point.z = 2.504 - r;
  } else if (s < l + turn) {
    theta = (s - l) / r;
    point.x = l * 0.5 + r * Math.sin(theta);
    point.z = 2.504 - r * Math.cos(theta);
  } else if (s < 2 * l + turn) {
    theta = PI;
    point.x = 1.5 * l + turn - s;
    point.z = 2.504 + r;
  } else {
    theta = PI + (s - 2 * l - turn) / r;
    point.x = -l * 0.5 + r * Math.sin(theta);
    point.z = 2.504 - r * Math.cos(theta);
  }
  point.heading = PI * 0.5 - theta;
}

export function createCityLife(scene, f, day, siege, fair, low, stone, hearths) {
  const style = cityIdentity(f.id);
  const x = f.x,
    y = f.level + 0.02,
    z = f.z + f.b * HEX_H;
  const high = f.a >= 3;
  const width = high ? 9.4 : 7.04;
  const lane = !siege && !fair;
  const street = lane ? marketStreet(x, y, z, width, style) : null;
  const deck = marketFinish(stone.occlusionMap);
  deck.shader.uniforms.set([x, z, y]);
  const front = market(f, style, day, siege, fair, low, street);
  const stamp = softness(),
    light = createUnlitMaterial3D({ map: stamp, alphaMode: 'blend', depthWrite: false });
  const fabric = createStandardMaterial3D({ vertexColors: true, roughness: 0.95, metallic: 0 });
  const parts = [];
  function add(id, geometry, capacity = 0, material = fabric) {
    const mesh = capacity ? new InstancedMesh3D(geometry, material, capacity, material === light ? 4 : 3) : new Mesh3D(geometry, material);
    mesh.userData = { landscape: 'gate-market', city: f.id, part: id };
    mesh.pickable = false;
    mesh.receiveShadow = material !== light;
    mesh.castShadow = !low && (material === fabric || id === 'stalls');
    if (capacity) {
      mesh.count = 0;
      mesh.frustumCulled = false;
    }
    scene.addChild(mesh);
    parts.push(mesh);
    return mesh;
  }
  const shops = add('stalls', front.geometry, 0, deck);
  shops.setPosition(x, y, z);
  if (lane) add('paving', street.geometry, 0, deck);
  const people = lane ? (low ? 4 : high ? 8 : 6) : 0;
  const villagers = lane ? add('villagers', citizen(false), 16) : null;
  const carriers = lane ? add('carriers', citizen(true), 8) : null;
  const feet = lane ? add('feet', leg(), 36) : null;
  const wheels = lane ? add('wheels', wheel(), 2) : null;
  const cart = lane ? add('handcart', handcart(front.cloth), 1) : null;
  const air = add('air', createQuadGeometry3D(), 88, light);
  const matrix = new Float32Array(16),
    orientation = [0, 0, 0, 1],
    pos = [0, 0, 0],
    scale = [1, 1, 1];
  const flat = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  const incline = [0, 0, 0, 1],
    floor = [0, 0, 0, 1];
  quatFromEuler(incline, street?.pitch ?? 0, 0, 0);
  quatFromEuler(floor, (street?.pitch ?? 0) - PI / 2, 0, 0);
  const billboard = [0, 0, 0, 1],
    yaw = [0, 0, 0, 1],
    axis = [0, 0, 0, 1];
  function roll(bearing, angle) {
    // Spin on the wheel's local axle, then turn that axle with the cart.
    quatFromEuler(yaw, 0, bearing, 0);
    quatFromEuler(axis, angle, 0, 0);
    quatMultiply(orientation, incline, yaw);
    quatMultiply(orientation, orientation, axis);
  }
  function place(mesh, px, py, pz, q, w = 1, h = 1, d = 1) {
    pos[0] = x + px;
    pos[1] = y + py;
    pos[2] = z + pz;
    scale[0] = w;
    scale[1] = h;
    scale[2] = d;
    mat4Compose(matrix, pos, q, scale);
    mesh.setMatrixAt(mesh.count++, matrix);
  }
  function halo(px, py, pz, q, dx, dy, r, g, b, a) {
    place(air, px, py, pz, q, dx, dy);
    air.setColorAt(air.count - 1, r, g, b, a);
  }
  function shadow(u, h, v, r) {
    halo(u, h + 0.006, v, v > 1.67 ? floor : flat, r, r * 0.804, 0.012, 0.008, 0.013, 0.62);
  }
  function person(u, h, v, bearing, i, stride, carrier = false) {
    const torso = carrier ? carriers : villagers;
    const dye = palette[(i + day + f.kr) % palette.length];
    const dx = Math.cos(bearing),
      dz = -Math.sin(bearing);
    // Local X is the hip axis. Keep the upper body over the planted foot.
    const sway = stride * 0.009;
    const bob = (1 - stride * stride) * 0.007;
    const size = i === 0 ? 1 : stature[(i + day) % stature.length];
    const girth = size * (i % 3 === 0 ? 1.06 : 0.95);
    quatFromEuler(orientation, 0, bearing, -stride * 0.037);
    place(torso, u + sway * dx, h + bob, v + sway * dz, orientation, girth, size, girth);
    if (carrier)
      torso.setColorAt(torso.count - 1, i === 0 ? 1 : dye[0] + 0.25, i === 0 ? 0.91 : dye[1] + 0.23, i === 0 ? 0.9 : dye[2] + 0.19);
    else torso.setColorAt(torso.count - 1, ...dye);
    for (const sign of sides) {
      const angle = sign * stride * 0.421;
      roll(bearing, angle);
      const hip = v + sign * 0.036 * dz * girth;
      const legHeight = 0.147 * Math.cos(angle) + 0.048 * Math.abs(Math.sin(angle));
      place(
        feet,
        u + sign * 0.036 * dx * girth,
        h + legHeight * size + (v > 1.67 ? street.top(hip) - h : 0),
        hip,
        orientation,
        size,
        size,
        size
      );
    }
    shadow(u, h, v, 0.39 * size);
    if (v > 1.67) {
      const offset = lastLight === 2 ? -0.155 : 0.177;
      const vz = v + (lastLight === 1 ? -0.116 : 0.101);
      halo(u + offset, street.top(vz) + 0.004, vz, floor, 0.88, 0.34, 0.027, 0.017, 0.034, lastLight === 2 ? 0.21 : 0.33);
    }
  }
  const route = {},
    r = 0.29,
    length = width - 2.0,
    perimeter = length * 2 + 2 * PI * r;
  let time = 0,
    previous = -1,
    lastLight = -1;
  const stats = {
    city: f.id,
    day,
    siege,
    fair,
    walkers: people,
    stalls: front.keepers.length - Number(lane) * 2,
    fires: siege ? 0 : Math.min(low ? 2 : 4, hearths.length),
    batches: parts.length,
    triangles: 0
  };
  function update(dt, calm, camera, lightIndex) {
    if (!calm) time += dt;
    if (lastLight === lightIndex && (calm || time - previous < 1 / (low ? 20 : 30))) return;
    previous = time;
    lastLight = lightIndex;
    if (camera?.quaternion) for (let i = 0; i < 4; i++) billboard[i] = camera.quaternion[i];
    air.count = 0;
    if (lane) {
      villagers.count = carriers.count = feet.count = wheels.count = cart.count = 0;
      for (let i = 0; i < front.keepers.length; i++) {
        const [u, h, v, a] = front.keepers[i];
        person(u, v > 1.67 ? street.top(v) : h, v, a + 0.27 * Math.sin(time * 1.39 + i * 3.12), i + 1, 0, v < 1.6 && i % 2 === 0);
      }
      // Pause at the counter, then move on. Keep spacing and wheel travel
      // tied to physical arc length even as the pace changes.
      const phase = time * 0.62 + 0.23 * Math.sin(time * 1.18) + perimeter * (0.155 + ((day + f.kr) % 5) * 0.075);
      for (let i = 0; i < people; i++) {
        const s = phase + (i * perimeter) / people + 0.118 * Math.cos(i * 2.41 + time * 1.71);
        pass(route, s % perimeter, length, r);
        const { x: u, z: v, heading: a } = route;
        const road = street.top(v);
        const stride = Math.sin(19 * s + i * 1.7);
        if (i > 0) {
          const stroll = 0.032 * Math.sin(time * 1.52 + i * 1.49);
          person(u, street.top(v + stroll), v + stroll, a + 0.119 * Math.cos(time + i), i + 1, stride, i === 2);
          continue;
        }
        const du = Math.sin(a),
          dv = Math.cos(a);
        roll(a, 0);
        place(cart, u, road + 0.002, v, orientation);
        // Derive each hub from the tilted bed's right and up vectors.
        // Spin only after positioning the axle, so both tyres stay planted.
        const bed = cart.instanceMatrices;
        roll(a, s / 0.151);
        for (const sign of sides) {
          const side = sign * 0.208;
          place(
            wheels,
            u + side * bed[0] + 0.151 * bed[4],
            road + 0.002 + side * bed[1] + 0.151 * bed[5],
            v + side * bed[2] + 0.151 * bed[6],
            orientation
          );
        }
        shadow(u, road, v, 0.81);
        person(u - du * 0.56, street.top(v - dv * 0.56), v - dv * 0.56, a, i, stride, true);
      }
    }
    const lamp = lightIndex === 1 ? 0.15 : lightIndex === 2 ? 0.68 : 0.51;
    for (const [u, h, v, k] of front.lamps) {
      const flame = lamp * (0.957 + 0.043 * Math.sin(4.12 * time + u));
      const sidewalk = v > 1.67 && street;
      halo(
        u,
        sidewalk ? street.top(v + 0.18) + 0.004 : 0.096,
        v + 0.18,
        sidewalk ? floor : flat,
        1.18 * k,
        1.16 * k,
        1.42,
        0.41,
        0.091,
        0.27 * flame
      );
      halo(u, h, v + 0.102 * k, billboard, 0.218 * k, 0.323 * k, 2.2, 0.58, 0.107, 0.86 * flame);
      halo(u, h, v + 0.137 * k, billboard, 0.916 * k, 0.876 * k, 1.76, 0.388, 0.057, 0.206 * flame);
    }
    const n = low ? 7 : 11;
    for (let i = 0; i < stats.fires; i++) {
      const [u, h, v] = hearths[i];
      for (let k = 0; k < n; k++) {
        const t = (time * (0.19 + 0.017 * i) + i * 0.29 + k / n) % 1;
        const puff = (0.45 + 1.89 * t) * (1 + 0.18 * Math.sin(41 * t + i));
        const curl = 0.192 * t * Math.sin(t * 11 + time * 1.19 + i * 2.78);
        const a = 0.18 * (1 - t) * Math.min(1, t * 12);
        halo(
          u - x + t * t * (1.73 + 0.41 * i) + curl,
          h - y + t * (2.49 + 0.72 * Math.sin(i * 34 + 1.17)),
          v - z + t * 0.36,
          billboard,
          puff,
          puff * 1.31,
          0.86,
          0.789,
          0.649,
          a
        );
      }
    }
    stats.triangles = parts.reduce((n, m) => n + ((m.isInstanced ? m.count : 1) * m.geometry.drawCount) / 3, 0);
  }
  function dispose() {
    for (const m of parts) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    parts.length = 0;
    deck.dispose();
    fabric.dispose();
    light.dispose();
    stamp.dispose();
  }
  return { stats, update, dispose };
}

import {
  Mesh3D, Object3D, createBoxGeometry3D, createCylinderGeometry3D,
  createGeometry3D, createGeometryBuilder3D, createLambertMaterial3D, createPointLight3D, linearColor3D,
} from '@egret/engine/world3d';
import { stoneGrain } from './ink-light.mjs';
import { seeded } from './world-look.mjs';
import { fabricMaterial, fabricUV } from './lane-cloth.mjs';

const lit = createLambertMaterial3D({ vertexColors: true });
lit.shader = stoneGrain;
const cube = createBoxGeometry3D();
const round = createCylinderGeometry3D({ radiusTop: 0.5, radiusBottom: 0.5, height: 1, radialSegments: 10 });
const beam = 0x523631, dark = 0x2c2525, cedar = 0x865744, brass = 0xc59256;
const ink = 0x20323a, slate = 0x405456, lime = 0xe7dfcb, paper = 0xf2dfb8;
const tau = Math.PI * 2;

function mesh(parent, name, geometry, material = lit) {
  const node = new Mesh3D(geometry, material);
  node.name = name;
  return parent.addChild(node);
}

function box(b, color, x, y, z, w, h, d, yaw = 0) {
  b.add(cube, { color, position: [x, y, z], scale: [w, h, d], rotation: [0, yaw, 0] });
}

function dowel(b, color, x, y, z, width, height, tilt = 0) {
  b.add(round, { color, position: [x, y, z], scale: [width, height, width], rotation: [0, 0, tilt] });
}

// Colour and normal changes follow the actual folds, including the last row of tile ends.
function patch(columns, rows, sample, uv) {
  const positions = [], colors = [], indices = [], uvs = uv ? [] : undefined;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i / columns, v = j / rows;
      const [x, y, z, c] = sample(u, v, i, j);
      positions.push(x, y, z);
      colors.push(...c);
      if (uv) uvs.push(...uv(u, v));
      if (i === columns || j === rows) continue;
      const a = j * (columns + 1) + i, b = a + columns + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return createGeometry3D({ positions, colors, indices, uvs });
}

function wash(color, value) {
  return [color[0] * value, color[1] * value, color[2] * value];
}

function plaster(b, x, y, z, w, h, yaw, seed, close = true) {
  const next = seeded(seed), base = linearColor3D(seed % 2 ? 0xf6efdb : 0xeae8d9);
  // Rain runs from the eaves in long broken streaks. Cooler indigo and moss
  // pool in the porous lime above the plinth, leaving a warm ivory centre.
  const columns = close ? 23 : 13;
  const trail = Array.from({ length: columns + 1 }, () => next() ** 3);
  const wall = patch(columns, close ? 9 : 6, (u, v, i) => {
    const edge = Math.abs(u * 2 - 1) ** 5;
    const drip = Math.max(0, 1 - v / (.16 + trail[i] * .38));
    const damp = Math.max(0, v * 1.92 - 1.14 + .18 * Math.sin(u * 17 + seed) + .14 * next());
    const shadow = Math.min(.81, .39 * drip + .53 * damp + .25 * edge);
    const tint = wash(base, 1.04 + .102 * next() - shadow);
    tint[0] *= 1 - .17 * shadow;
    tint[2] += .036 * damp;
    return [(u - .5) * w, (.5 - v) * h, 0, tint];
  });
  b.add(wall, { position: [x, y, z], rotation: [0, yaw, 0], keepColors: true });
}

function tiles(b, x, y, z, width, depth, rise, seed, sweep = 0.12, distant = false) {
  const lanes = Math.ceil(width / (distant ? 0.274 : 0.183));
  const courses = distant ? 3 : Math.max(5, Math.round(depth / 0.58));
  const rows = distant ? courses : courses * 2;
  const next = seeded(seed), glaze = linearColor3D([0x425861, 0x46565d, 0x405057][seed % 3]);
  const ribs = [0, .055, .018], shade = [.34, 1.72, .73];
  const runs = Array.from({ length: lanes + 1 }, () => 0.71 + next() * 0.53);
  const surface = patch(lanes * 3, rows + 1, (u, _, i, j) => {
    const lip = j > rows, seam = !distant && j % 2 === 1;
    const t = Math.min((j + (seam ? 0.85 : 0)) / rows, 1);
    const end = Math.pow(2 * u - 1, 6);
    const bend = rise * (1 - t) * (1 - 0.36 * t) + sweep * end * (0.25 + 0.75 * t * t);
    const pigment = runs[Math.floor(i / 3)] * shade[i % 3] * (lip ? 0.25 : (seam ? 1.24 : .6) + next() * .43);
    const relief = lip ? -0.064 : ribs[i % 3] + (seam ? 0.022 : 0);
    return [(u - 0.5) * width, bend + relief, t * depth / 2, wash(glaze, pigment)];
  });
  const lip = patch(16, 1, (u, v) => [
    (u - 0.5) * width, sweep * (2 * u - 1) ** 6 - 0.059 - 0.068 * v, depth / 2 - 0.045,
    linearColor3D(v ? beam : dark)
  ]);
  for (const side of [-1, 1]) {
    b.add(surface, { position: [x, y, z], scale: [1, 1, side], keepColors: true });
    b.add(lip, { position: [x, y, z], scale: [1, 1, side], keepColors: true });
  }
  if (!distant) {
    // Fire-darkened rafter ends peeking through the swept fascia.
    for (let i = 0; i < lanes; i++) {
      const u = (i + .5) / lanes;
      face(b, i % 3 ? 0x946749 : 0x6d4a34, x + width * (u - .5),
        y + sweep * (2*u-1)**6 - .09, z + depth * .5 - .038, .084, .042);
    }
  }
  box(b, ink, x, y + rise + 0.038, z, width + 0.065, 0.118, 0.17);
  box(b, 0x687772, x, y + rise + 0.11, z, width + 0.045, 0.04, 0.116);
}

// A turned profile gives the paper ribs, bindings and glazed pots a round silhouette.
function turned(profile, segments) {
  return patch(segments, profile.length - 1, (u, v, i, j) => {
    const [h, r, color] = profile[j];
    return [Math.sin(tau * u) * r, h, Math.cos(tau * u) * r, wash(linearColor3D(color), i % 2 ? 0.84 : 1)];
  });
}

const lamp = turned([
  [0.71, 0.02, dark], [0.57, 0.036, dark], [0.55, 0.26, brass], [0.45, 0.32, 0xb44628],
  [0.28, 0.46, 0xe46934], [0.05, 0.51, 0xffae53], [-0.25, 0.48, 0xe6793d],
  [-0.45, 0.33, 0xb8422b], [-0.5, 0.29, brass], [-0.58, 0.24, beam], [-0.59, 0.018, beam],
  [-0.73, 0.042, brass], [-0.98, 0.097, 0xb73722],
], 16);

function lantern(b, x, y, z, size) {
  b.add(lamp, { position: [x, y, z], scale: [size, size, size], keepColors: true });
}

// Inset panels and muntins are shallow planes. Projecting sills and posts keep their depth.
const panel = patch(1, 1, (u, v) => [u - 0.5, 0.5 - v, 0, [1, 1, 1]]);
function face(b, color, x, y, z, width, height, roll = 0) {
  b.add(panel, { color, position: [x, y, z], scale: [width, height, 1], rotation: [0, 0, roll] });
}

function lattice(b, x, y, z, w, h, warm) {
  box(b, dark, x, y, z, w + 0.11, h + 0.11, 0.085);
  // Paper panes darken behind the rail. A rhombus of thin wood breaks up
  // the vertical reeds without a second material or a transparent surface.
  const glow = linearColor3D(warm ? 0xf5b564 : 0x839f99);
  const panes = patch(4, 3, (u, v) => {
    const t = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    return [(u - .5) * w, (.5 - v) * h, 0, wash(glow, .42 + t * (warm ? 1.86 : .65))];
  });
  b.add(panes, { keepColors: true, position: [x, y, z + .047] });
  const count = Math.max(2, Math.round(w / .288));
  for (let j = 0; j <= count; j++) {
    const px = x + (j / count - .5) * w;
    face(b, beam, px, y, z + .052, j % 2 ? .033 : .052, h);
    if (j === count) continue;
    const cell = w / count;
    for (const side of [-1, 1]) {
      face(b, 0x69402c, px + .5 * cell, y, z + .055, .027, Math.hypot(cell, h*.56),
        side * Math.atan2(cell, h*.56));
    }
  }
  for (const offset of [-.31, .31]) face(b, dark, x, y + offset * h, z + .061, w, .041);
  for (const side of [-1, 1]) {
    box(b, side > 0 ? beam : cedar, x, y + side * (h / 2 + 0.041), z + 0.035, w + 0.2, 0.068, 0.14);
  }
}

function moonWindow(b, y, radius) {
  const frame = patch(24, 4, (u, v, i, j) => {
    const r = radius * [1.14, 1.09, 1, 0.93, 0.001][j];
    const a = -tau * u;
    return [Math.cos(a) * r, y + Math.sin(a) * r, [0, 0.057, 0.064, 0.033, 0.033][j],
      linearColor3D([0x536667, 0x899187, 0x324341, 0x4d3932, 0x695344][j])];
  });
  b.add(frame, { keepColors: true });
  const pane = patch(24, 2, (u, v) => {
    const r = radius * (.89 - v * .889);
    return [Math.cos(tau*u)*r, y - Math.sin(tau*u)*r, .044, wash(linearColor3D(0xf3b869), .79 + v*.72)];
  });
  b.add(pane, { keepColors: true });
  for (const side of [-1, 1]) {
    face(b, 0x553023, 0, y + side * radius * .52, .067, radius * 1.56, .043);
    face(b, 0x553023, side * radius * 0.52, y, 0.067, 0.041, radius * 1.56);
    for (const dx of [-1, 1])
      face(b, 0x603927, dx * radius * 0.265, y + side * radius * 0.265, 0.068, 0.041, radius * 0.771, dx * side * Math.PI / 4);
  }
}

function fireWall(b, side, w, d, h, rise, seed, distant, close) {
  const x = side * (w / 2 + 0.032), finish = seed % 2 ? lime : 0xf3eddb;
  box(b, finish, x, h * 0.5, 0, 0.158, h, d + 0.04);
  if (!distant) plaster(b, x + side * 0.083, h / 2, 0, d + 0.04, h, side * Math.PI / 2, seed, close);
  const count = d > 3.2 ? 3 : 2, run = (d + 0.18) / (2 * count + 1);
  for (let n = -count; n <= count; n++) {
    const offset = 1 - Math.abs(n) / count;
    const step = 0.25 + rise * (0.17 + offset * 0.88);
    box(b, finish, x, h + step / 2 - 0.002, n * run, 0.158, step + 0.004, run);
    if (!distant) box(b, 0xa6a89a, x, h + step - 0.036, n * run, 0.196, 0.077, run + 0.021);
    box(b, ink, x, h + step + 0.035, n * run, 0.267, 0.08, run + 0.13);
    if (!distant) box(b, slate, x, h + step + 0.096, n * run, 0.149, 0.053, run + 0.15);
    if (n && !distant) {
      const end = n * run + Math.sign(n) * (run / 2 + 0.048);
      box(b, ink, x, h + step + 0.136, end, 0.16, 0.116, 0.098);
    }
  }
  if (distant) return;
  // Vary the side lights between a round lattice and a recessed rectangular window.
  const window = createGeometryBuilder3D();
  if (seed % 3 === 0 || (h > 2.8 && d < 3)) {
    moonWindow(window, h * 0.602, Math.min(0.472, h * 0.192));
  } else {
    lattice(window, 0, h * 0.61, 0, d * 0.245, h * 0.239, seed % 3 === 1);
    box(window, slate, 0, h * 0.752 + 0.064, 0.018, d * 0.245 + 0.3, 0.066, 0.227);
  }
  b.add(window.build(), { keepColors: true, position: [x + side * 0.09, 0, d * (seed % 2 ? -0.15 : 0.09)], rotation: [0, side * Math.PI / 2, 0] });
  if (h > 2.8 && d < 3) {
    const vine = createGeometryBuilder3D(), next = seeded(seed * 17);
    for (let k = 0; k < 3; k++) {
      let px = (-.45 + k*.073) * d, py = h + .112 * k;
      for (let j = 0; j < 13 - k * 3; j++) {
        const dx = (next()-.4) * .13, dy = .07 + next() * .085;
        face(vine, 0x655234, px + dx/2, py - dy/2, .017, .016, Math.hypot(dx,dy) + .009, Math.atan2(dx,dy));
        px += dx; py -= dy;
        const dir = j % 2 ? -1 : 1;
        const size = .038 + next()*.047;
        face(vine, [0x676021,0x87762c,0xd69835,0x525d33][Math.floor(next()*4)],
          px + dir*size*.47, py - size*.325, .025 + j*.0007, size*.76, size*1.21, dir*(.69+.61*next()));
      }
    }
    b.add(vine.build(), { keepColors: true, position: [x + side * .09, 0, 0], rotation: [0, side * Math.PI / 2, 0] });
  }
}

export function gables(builder, x, z, width, depth, height, index) {
  const lane = depth > width * 1.22, distant = z < -14.5;
  const nearShop = Math.abs(x) < 6 && z > -7;
  const w = lane ? depth : width, d = lane ? width : depth, h = height;
  const seed = 19 + Math.round(Math.abs(z) * 23) + index * 127 + (x < 0 ? 11 : 0);
  const b = createGeometryBuilder3D(), front = d / 2;
  const rise = d * 0.235;
  box(b, lime, 0, h / 2, 0, w, h, d);
  if (!distant) plaster(b, 0, h / 2, front + 0.004, w, h, 0, seed, nearShop);
  for (const side of [-1, 1]) fireWall(b, side, w, d, h, rise, seed + side, distant, nearShop);
  box(b, 0x596663, 0, 0.177, 0, w + 0.276, 0.354, d + 0.13);
  box(b, 0x899084, 0, 0.344, 0, w + 0.292, 0.068, d + 0.17);
  // Only the two shops beside the player need individual overlapping courses.
  tiles(b, 0, h + 0.03, 0, w + 0.03, d + 0.57, rise, seed, 0.12, !nearShop);
  if (nearShop) {
    const next = seeded(seed * 47);
    const greys = [0x717d77, 0x5a6a65, 0x63736e, 0x68726c, 0x717370];
    for (let row = 0; row < 2; row++) {
      for (let n = 0; n < 8; n++) {
        const start = Math.max(-0.5, (n - row * 0.5) / 7 - 0.5);
        const end = Math.min(0.5, (n + 1 - row * 0.5) / 7 - 0.5);
        if (end <= start) continue;
        const u = (start + end) / 2, length = end - start;
        const color = greys[Math.floor(next() * greys.length)];
        face(b, color, u * (w + 0.246), 0.086 + 0.15 * row, front + 0.069, length * (w + 0.246) - 0.011, 0.139);
        for (const side of [-1, 1]) {
          b.add(panel, { color, position: [side * (w / 2 + 0.14), 0.086 + 0.15 * row, u * (d + 0.129)],
            scale: [length * (d + 0.129) - 0.011, 0.139, 1], rotation: [0, side * Math.PI / 2, 0] });
        }
      }
    }
  }
  const entry = (index % 2 ? -1 : 1) * (w - 2.42) * 0.14;
  const door = h * 0.78;
  box(b, dark, entry, door / 2 + 0.13, front + 0.044, 0.99, door, 0.102);
  box(b, beam, entry, door + 0.17, front + 0.102, 1.19, 0.097, 0.18);
  for (const side of [-1, 1]) {
    const leaf = entry + side * 0.216;
    face(b, side > 0 ? 0x644238 : 0x79513d, leaf, door * 0.5 + 0.13, front + 0.1, 0.406, door - 0.104);
    face(b, beam, leaf, door * 0.27 + 0.12, front + 0.112, 0.317, door * 0.32);
    face(b, brass, leaf - side * 0.135, door * 0.5 + 0.1, front + 0.119, 0.048, 0.096);
    box(b, beam, side * (w / 2 - 0.105), h / 2, front + 0.066, 0.104, h, 0.126);
    const span = w / 2 - 0.83 - entry * side;
    lattice(b, entry + side * (0.63 + span / 2), h * 0.59, front + 0.051, span * 0.78, h * 0.345, (seed + side) % 3 !== 0);
  }
  box(b, beam, 0, h - 0.116, front + 0.084, w, 0.136, 0.186);
  box(b, 0x888373, entry, 0.086, front + 0.212, 1.22, 0.172, 0.45);
  box(b, 0xaaa58d, entry, 0.174, front + 0.15, 1.075, 0.072, 0.36);
  if (!distant && seed % 4 !== 1) lantern(b, entry + (seed % 2 ? 0.66 : -0.66), h - 0.42, front + 0.26, 0.37);
  builder.add(b.build(), { position: [x, 0, z], rotation: [0, lane ? -Math.sign(x) * Math.PI / 2 : 0, 0], keepColors: true });
}

function cloth(batch, pattern, x, y, z, width, height, yaw = 0, pieces = 1) {
  for (let n = 0; n < pieces; n++) {
    const sheet = patch(8, 5, (u, v) => {
      const s = (n + u) / pieces;
      const crease = Math.sin(11 * u + 3 * n + 1.5 * v);
      const sway = v * v * Math.cos(7 * s);
      const value = 0.89 + 0.11 * crease + v * 0.06;
      const hem = v * height + v ** 4 * (Math.sin(u * Math.PI) * 0.032 + sway * 0.028);
      return [(s - 0.5) * width - (u - 0.5) * v * 0.027, -hem, v * (crease * 0.035 + sway * 0.051),
        [value, value, value]];
    }, (u, v) => fabricUV(pattern, (n + u) / pieces, v));
    batch.add(sheet, { keepColors: true, position: [x, y, z], rotation: [0, yaw, 0] });
  }
}

const jar = turned([
  [1.02, 0.01, dark], [1.02, 0.24, dark], [1.06, 0.25, 0xad9b81],
  [1.04, 0.31, 0x7d8d83], [0.94, 0.28, slate], [0.8, 0.31, ink], [0.65, 0.49, 0x69847a],
  [0.53, 0.5, 0x456363], [0.18, 0.42, 0x2f4646], [0.02, 0.32, ink]
], 12);

function crock(b, x, y, z, size, leaves) {
  b.add(jar, { keepColors: true, position: [x, y, z], scale: [size, size, size] });
  if (!leaves) return;
  for (let n = 0; n < 9; n++) {
    const angle = n * 2.4;
    const leaf = patch(2, 3, (u, v) => {
      const r = (1 - v) * (0.63 + 0.18 * Math.cos(n));
      const length = (1 - v) * (0.7 + 0.48 * Math.sin(n * 8));
      return [(u - 0.5) * (0.04 + 0.24 * Math.sin(v * Math.PI)), length + 0.26 * Math.sin(v * Math.PI),
        r + 0.042 * Math.abs(u - 0.5), linearColor3D(v > 0.8 ? 0x314f43 : n % 2 ? 0x748747 : 0x526f47)];
    });
    b.add(leaf, { keepColors: true, position: [x, y + size, z], rotation: [0, angle, 0], scale: size });
  }
}

// Long fibres are baked into the boards. The grain bends around the knot,
// with a few narrower, pale sapwood streaks along the cut edge.
function timberSurface(b, x, y, z, width, depth, across, seed, color) {
  const next = seeded(seed), knot = .18 + .61 * next();
  const grain = linearColor3D(color);
  const strips = Array.from({ length: 13 }, () => .61 + next() * .62);
  const board = patch(across ? 7 : 4, across ? 12 : 6, (u, v, i, j) => {
    const along = across ? u : v, cross = across ? v : u;
    const ring = Math.exp(-26 * (along - knot) ** 2 - 11 * (cross - .4) ** 2);
    const drift = (.045 * Math.sin(along*6+seed) + ring * .18) * Math.sin(Math.PI * cross);
    const value = strips[across ? j : i] * (1 - ring * .45 + next() * .22);
    return [width * (u - .5 + (across ? 0 : drift)), 0, depth * (v - .5 + (across ? drift : 0)),
      wash(grain, value)];
  });
  b.add(board, { position: [x,y,z], keepColors: true });
}

function printTable(b, prints) {
  const cx = 1.2;
  for (const dx of [-0.72, 0.72]) {
    for (const dz of [-0.35, 0.35]) box(b, beam, cx + dx, 0.42, dz, 0.113, 0.74, 0.112);
    box(b, cedar, cx + dx, 0.29, 0, 0.075, 0.065, 0.77);
    box(b, dark, cx + dx, 0.69, 0, 0.109, 0.163, 0.86);
  }
  box(b, beam, cx, 0.695, 0.36, 1.55, 0.146, 0.085);
  box(b, 0x754632, cx, 0.784, 0, 1.81, 0.107, 0.997);
  box(b, 0x82553c, cx, .845, 0, 1.84, .042, 1.02);
  timberSurface(b, cx, .868, 0, 1.84, 1.02, true, 39, 0xb48255);
  face(b, 0xbd8753, cx, .815, .501, 1.782, .021);
  for (const side of [-1, 1]) {
    face(b, brass, cx + side * .834, .791, .502, .117, .05);
    face(b, dark, cx + side * .835, .791, .506, .017, .017, Math.PI / 4);
  }
  for (let i = 0; i < 5; i++) {
    box(b, i % 2 ? 0xb89668 : paper, 0.81, 0.879 + 0.013 * i, 0.071, 0.68, 0.013, 0.62, i * 0.012);
  }
  const impression = patch(1, 1, (u, v) => [(u - 0.5) * 0.63, 0, (v - 0.5) * 0.53, [1, 1, 1]],
    (u, v) => fabricUV('peaks', u, v));
  prints.add(impression, { position: [0.81, 0.943, 0.075], rotation: [0, 0.07, 0] });
  box(b, dark, 1.55, 0.906, 0.1, 0.58, 0.075, 0.53, -0.12);
  box(b, 0x2b6264, 1.55, 0.952, 0.1, 0.522, 0.026, 0.465, -0.12);
  for (let i = -3; i <= 3; i++) {
    box(b, 0x9e8b63, 1.55 + Math.sin(i) * 0.036, 0.97, 0.1 + i * 0.049, 0.31 + Math.cos(i) * 0.1, 0.011, 0.015, 0.11 * i);
  }
  for (const dx of [1.247, 1.819]) {
    box(b, beam, dx, 1.12, -0.362, 0.092, 0.55, 0.107);
    box(b, brass, dx, 1.35, -0.36, 0.105, 0.035, 0.115);
  }
  box(b, cedar, 1.533, 1.416, -0.361, 0.781, 0.121, 0.152);
  box(b, 0x422e26, 1.533, 1.227, -0.22, 0.061, 0.06, 0.54);
  dowel(b, 0x745337, 1.533, 1.256, -0.334, 0.096, 0.38);
  dowel(b, brass, 1.533, 1.363, -0.334, 0.119, 0.053);
  box(b, 0x563926, 1.533, 1.052, -0.287, 0.405, 0.071, 0.134);
  dowel(b, slate, 1.91, 0.901, -0.288, 0.234, 0.069);
  dowel(b, ink, 1.91, 0.94, -0.288, 0.182, 0.017);
  box(b, brass, 1.62, 0.89, -0.298, 0.445, 0.029, 0.028, -0.21);
}

export function workshop(parent, x, z, texture) {
  const fabric = fabricMaterial(texture);
  const shop = parent.addChild(new Object3D());
  shop.name = 'lit woodblock workshop';
  shop.setPosition(x, 0, z);
  const room = createGeometryBuilder3D(), prints = createGeometryBuilder3D();
  const wood = [0x74503c, 0x805940, 0x8b644d, 0x795343];
  const next = seeded(462);
  box(room, 0x4e3c32, 2.69, 0.008, -0.935, 4.63, 0.117, 3.2);
  for (let i = 0; i < 21; i++) {
    const tx = 0.495 + i * 0.22;
    const tint = wood[Math.floor(next() * 4)];
    box(room, tint, tx, .079, -.935, .215, .047, 3.18);
    timberSurface(room, tx, .1034, -.935, .215, 3.18, false, 1071+i*13, tint);
    box(room, beam, tx, 0.104, -1.68 + next() * 1.75, 0.213, 0.005, 0.011);
  }
  // A low stone return keeps the original footprint. Set the tall building
  // back behind the open press so its eaves clear the approach to the bridge.
  box(room, 0x676c61, .966, .254, -2.49, 1.14, .49, .32);
  box(room, 0xaaa48d, .96, .521, -2.49, 1.155, .08, .37);
  box(room, 0xc7b799, 3.22, 1.36, -2.49, 3.49, 2.71, .21);
  plaster(room, 3.22, 1.36, -2.38, 3.48, 2.71, 0, 97);
  box(room, dark, 3.22, .281, -2.3, 3.51, .479, .13);
  lattice(room, 2.24, 1.57, -2.31, 1.024, 1.34, true);
  lattice(room, 3.926, 1.74, -2.31, 1.432, 1.09, false);
  for (const px of [1.53, 2.986, 4.89]) {
    box(room, beam, px, 1.423, -2.245, 0.155, 2.745, 0.18);
    box(room, cedar, px, 2.686, -1.828, 0.142, 0.157, 1.34);
  }
  box(room, beam, 3.206, 2.71, -1.465, 3.62, .21, .205);
  tiles(room, 3.252, 2.825, -2.21, 3.876, 2.2, .575, 77, .185);
  // Leave the press exposed on the street side, with a covered drying bay alongside.
  for (const px of [3.991, 4.84]) {
    box(room, beam, px, 1.37, 0.27, 0.158, 2.67, 0.161);
    box(room, 0x827866, px, 0.2, 0.27, 0.253, 0.273, 0.253);
    box(room, brass, px, 2.361, 0.27, 0.177, 0.058, 0.185);
    box(room, cedar, px, 2.675, -0.62, 0.133, 0.118, 2.28);
  }
  box(room, dark, 4.375, 2.61, .31, 1.278, .182, .181);
  box(room, 0x945740, 4.375, 2.729, .315, 1.343, .048, .201);
  for (const px of [1.545, 2.969, 4.836]) {
    // Mortised beam ends, splayed brackets and the carved cap below the ridge.
    for (const side of [-1, 1]) {
      room.add(cube, { color: 0x653a28, position: [px + side * .168, 2.511, -1.292],
        scale: [.065, .412, .119], rotation: [0, 0, -side * .93] });
    }
    box(room, 0x4a2a20, px, 2.699, -1.224, .415, .102, .262);
    box(room, 0xb17b4e, px, 2.724, -1.092, .291, .046, .039);
  }
  box(room, beam, 3.174, 2.682, -1.165, 3.651, .142, .102);
  for (const px of [1.352, 3.331, 4.372]) {
    const pz = px < 4 ? -1.11 : .38;
    dowel(room, dark, px, 2.483, pz, .032, .313);
    lantern(room, px, 2.128, pz, px < 2 ? .348 : .389);
  }
  for (const px of [2.648, 4.634]) box(room, beam, px, 1.11, -1.342, 0.096, 2.017, 0.665);
  for (let j = 0; j < 3; j++) {
    const y = 0.4 + j * 0.511;
    box(room, cedar, 3.632, y, -1.353, 2.021, 0.076, 0.672);
    for (let i = 0; i < 3; i++) {
      const px = 2.995 + i * 0.63;
      const layers = 2 + Math.floor(next() * 3);
      for (let n = 0; n < layers; n++) {
        box(room, (j + i) % 2 ? n % 2 ? 0xd1bb91 : paper : n % 2 ? beam : 0x476f69,
          px, y + 0.08 + 0.069 * n, -1.327, 0.508, 0.061, 0.506, next() * 0.179);
      }
    }
  }
  for (const [i, pattern] of ['bamboo', 'peaks'].entries()) {
    cloth(prints, pattern, 3.11 + i * 0.93, 2.298, -0.625, 0.836, 0.644, 0.024);
  }
  box(room, brass, 3.56, 2.309, -0.64, 2.57, 0.051, 0.047);
  crock(room, 2.65, 0.099, 0.121, 0.517, true);
  // Bundles of hand-rolled prints in a celadon pot beside the drying rack.
  crock(room, 3.577, .1, .059, .442, false);
  for (let i = 0; i < 5; i++) {
    const rollX = 3.577 + (i - 2) * .035, tip = .297 + next() * .243;
    dowel(room, i % 2 ? paper : 0xd5b182, rollX, .53 + tip*.39, .05 + .047 * Math.cos(2*i), .065, tip, (2-i)*.126);
  }
  printTable(room, prints);
  mesh(shop, 'timber, inkstone, press, and woodblocks', room.build());
  mesh(shop, 'fresh impressions on the drying rack', prints.build(), fabric);
  const panels = createGeometryBuilder3D();
  cloth(panels, 'shop', 0, 0, 0, 1.54, .506, 0, 4);
  const curtain = mesh(shop, 'hand-dyed cloth canopy', panels.build(), fabric);
  curtain.setPosition(2.275, 2.653, -1.024);
  const light = createPointLight3D({ color: 0xffb26a, intensity: 0.571, range: 3.75 });
  light.setPosition(1.35, 1.81, -0.33);
  shop.addChild(light);
  return curtain;
}

function foodStand(b, signs) {
  const next = seeded(47);
  for (const z of [2.185, 3.855]) {
    box(b, beam, -6.104, 1.21, z, 0.077, 2.39, 0.086);
    box(b, cedar, -5.994, 2.249, z, 0.973, 0.073, 0.073);
  }
  // The awning is rolled back over the vendor's side to expose the griddle from above.
  const awning = patch(9, 16, (u, v, i, j) => {
    const sag = 0.06 * Math.sin(Math.PI * v);
    const c = linearColor3D(j % 4 === 0 ? 0x9b4c35 : 0xc37450);
    return [-6.663 + 1.052 * u, 2.503 - 0.226 * u - sag + 0.029 * Math.sin(tau * v * 4), 1.979 + v * 2.103,
      wash(c, 0.93 + next() * 0.135)];
  });
  b.add(awning, { keepColors: true });
  box(b, beam, -5.556, 2.195, 3.006, 0.071, 0.068, 2.164);
  box(b, beam, -5.423, 1.204, 2.054, 0.079, 2.404, 0.085);
  box(b, cedar, -5.157, 2.351, 2.054, 1.183, 0.071, 0.071);
  cloth(signs, 'tofu', -4.912, 2.336, 2.092, 0.624, 1.405, 0.29);
  for (let j = 0; j < 5; j++) {
    box(b, j % 2 ? beam : 0x754736, -5.588 + (j - 2) * 0.211, 0.537, 3.77, 0.204, 0.706, 0.071);
  }
  box(b, dark, -5.599, 0.174, 3.792, 1.156, 0.101, 0.105);
  // A pair of bamboo steamers waiting on the far corner of the counter.
  for (let j = 0; j < 2; j++) {
    const y = 1.081 + 0.123 * j;
    dowel(b, 0xad7747, -5.907, y, 2.308, 0.469, 0.118);
    dowel(b, 0xd0a569, -5.907, y + 0.048, 2.308, 0.478, 0.024);
  }
  for (let j = -2; j <= 2; j++)
    box(b, 0xa9794e, -5.907, 1.269, 2.308 + j * 0.074, 0.419 - Math.abs(j * 0.038), 0.011, 0.041);
  box(b, beam, -5.907, 1.297, 2.308, 0.053, 0.042, 0.149);
  lantern(b, -5.604, 1.952, 3.937, 0.395);
  crock(b, -5.953, 1.033, 3.229, 0.218);
  crock(b, -5.76, 1.033, 3.409, 0.146);
}

export function dressLane(parent, texture) {
  const b = createGeometryBuilder3D(), signs = createGeometryBuilder3D();
  gables(b, -5.46, -3.963, 2.986, 4.036, 2.843, 4);
  gables(b, 5.48, 0.15, 2.742, 2.72, 2.161, 5);
  foodStand(b, signs);
  // Persimmons hang on staggered lengths of twine under the tea-house eave.
  const persimmon = turned([[.078,.02,0x63562b],[.049,.071,0xe1842c],[.007,.093,0xf4982e],
    [-.054,.076,0xca4f20],[-.072,.008,0x8f3920]], 7);
  for (let j=0; j<3; j++) {
    const px=-4.254-j*.172, pz=-1.811+.034*Math.sin(j*7);
    const count=[3,5,4][j];
    box(b, 0x624324, px, 2.69-count*.098, pz, .013, count*.196+.2, .014);
    for (let i=0; i<count; i++) {
      b.add(persimmon, { keepColors:true, position:[px+.015*Math.sin(i*2+j),2.476-.189*i,pz], scale:.89+.11*Math.sin(i*13+j) });
    }
  }
  for (const [x, z, y, pattern] of [[-3.52, -2.25, 2.472, 'tea'], [3.686, 1.204, 2.067, 'wine'], [-3.556, -5.427, 2.449, 'paper']]) {
    const direction = Math.sign(x);
    box(b, beam, x + direction * 0.345, y + 0.067, z, 1.49, 0.068, 0.071);
    cloth(signs, pattern, x, y, z + 0.044, 0.594, 1.117, -direction * 0.239);
  }
  crock(b, -3.832, 0.053, -2.409, 0.467, true);
  crock(b, -3.887, 0.053, -2.884, 0.314);
  crock(b, -5.989, 0.025, -1.598, 0.496, true);
  crock(b, -6.376, 0.025, -1.636, 0.259);
  crock(b, 4.284, 0.047, 1.817, 0.413, true);
  mesh(parent, 'tea house, wine shop and rolled market awning', b.build());
  mesh(parent, 'dyed shop banners', signs.build(), fabricMaterial(texture));
}

// Local coordinates: +Z faces the street. All the decorative surfaces,
// including lettering and window bars, are cut from a single painted atlas.
import { createGeometry3D, createStandardMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { rgb, scatterSource } from './shapes.mjs';
import { TRACK } from './track.mjs';
import { townAtlas, SILKS, ribbedSilk } from './jiangnan-materials.mjs';
import { teaEstates } from './course-tea.mjs';
import { lanternFestival } from './course-lights.mjs';
import { plantGardens } from './jiangnan-gardens.mjs';

const SIDES = [-1, 1],
  PI = Math.PI;
const TIMBER = 0x492531,
  RED = 0x8c3931,
  BRASS = 0xb3814c;
const TILE = 0x263745,
  TEAL = 0x416263,
  WHITE = 0xffffff;
const PLASTER = 1,
  ROLLS = 2,
  WARM = 3,
  COOL = 4,
  STONE = 5,
  WOOD = 6,
  EDGE = 7;
const PAPER = [1.88, 1.32, 0.94];
const EAVES = [10.6, 8.6, 12.6, 9.3, 11.3, 8.25];

class Joinery {
  data = { positions: [], indices: [], uvs: [], colors: [] };

  // Corners run anticlockwise from the lower left. The optional UV crop
  // allows a continuous tiled surface over the change of pitch of a roof.
  face(a, b, c, d, color, cell = 0, u = 0, v = 0, s = 1, t = 1) {
    const { positions, indices, uvs, colors } = this.data;
    const base = positions.length / 3,
      tint = typeof color === 'number' ? rgb(color) : color;
    const x = ((cell % 4) + 0.015625) * 0.25,
      y = (3 - Math.floor(cell / 4) + 0.015625) * 0.25;
    const scale = cell === 0 ? 0 : 0.2421875;
    const x0 = x + scale * u,
      x1 = x + scale * s,
      y0 = y + scale * v,
      y1 = y + scale * t;
    positions.push(...a, ...b, ...c, ...d);
    colors.push(...tint, ...tint, ...tint, ...tint);
    uvs.push(x0, y0, x1, y0, x1, y1, x0, y1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  panel(x, y, z, width, height, tint, cell, ...crop) {
    const l = x - width / 2,
      r = x + width / 2;
    this.face([l, y, z], [r, y, z], [r, y + height, z], [l, y + height, z], tint, cell, ...crop);
  }

  // The bottom face is only necessary on cantilevered members.
  block(x, y, z, width, height, depth, tint, underside = false) {
    const l = x - width / 2,
      r = x + width / 2,
      b = z - depth / 2,
      f = z + depth / 2;
    const h = y + height;
    this.panel(x, y, f, width, height, tint);
    this.panel(x, y, b, -width, height, tint);
    this.face([r, y, f], [r, y, b], [r, h, b], [r, h, f], tint);
    this.face([l, y, b], [l, y, f], [l, h, f], [l, h, b], tint);
    this.face([l, h, f], [r, h, f], [r, h, b], [l, h, b], tint);
    if (underside) this.face([l, y, b], [r, y, b], [r, y, f], [l, y, f], tint);
  }

  geometry() {
    const shape = createGeometry3D(this.data);
    shape.computeNormals();
    return shape;
  }
}

function flyingEaves(m, floor, w, d, rise, isPorch = false) {
  const corners = [-1, -0.91, -0.78, -0.59, 0.59, 0.78, 0.91, 1];
  const pitch = isPorch ? [0, 0.38, 1] : [0, 0.29, 0.57, 0.82, 1];
  const z0 = isPorch ? 3.75 : 0;
  const point = (u, v, side, offset = 0) => {
    const curl = Math.max(0, (Math.abs(u) - 0.6) / 0.4) ** 2;
    const lift = curl * (0.44 + 0.56 * v ** 3);
    return [
      u * (w + lift * 0.38),
      floor + rise * ((1 - v) ** 1.8 + lift * (isPorch ? 0.65 : 0.46)) + offset,
      side * (z0 + (d - z0) * v + v * lift * 0.42),
    ];
  };
  for (const side of isPorch ? [1] : SIDES) {
    for (let i = 1; i < corners.length; i++) {
      const a = corners[i - 1] * side,
        b = corners[i] * side;
      for (let j = 1; j < pitch.length; j++) {
        const f = pitch[j],
          g = pitch[j - 1];
        m.face(
          point(a, f, side),
          point(b, f, side),
          point(b, g, side),
          point(a, g, side),
          WHITE,
          ROLLS,
          (a + 1) / 2,
          1 - f,
          (b + 1) / 2,
          1 - g,
        );
      }
      m.face(
        point(a, 1, side, -0.37),
        point(b, 1, side, -0.37),
        point(b, 1, side, 0.06),
        point(a, 1, side, 0.06),
        WHITE,
        EDGE,
        (a + 1) / 2,
        0,
        (b + 1) / 2,
        1,
      );
      m.face(
        point(a, 1, side, -0.37),
        point(a, 0.49, side, -0.31),
        point(b, 0.49, side, -0.31),
        point(b, 1, side, -0.37),
        TIMBER,
      );
      if (!isPorch)
        m.face(point(a, 0, side, -0.35), point(b, 0, side, -0.35), point(b, 0, side, 0.23), point(a, 0, side, 0.23), TILE);
    }
    for (const end of SIDES) {
      for (let j = 1; j < pitch.length; j++) {
        const f = pitch[j],
          g = pitch[j - 1];
        const edge = (v, height) => point(end, v, side, height);
        m.face(edge(f, -0.36), edge(g, -0.36), edge(g, 0.17), edge(f, 0.17), TILE);
        if (isPorch) continue;
        // Fill the triangular attic behind the curled bargeboard.
        const a = [end * (w - 0.79), floor - 0.35, side * Math.min(f * d, 4)];
        const b = [a[0], a[1], side * Math.min(g * d, 4)];
        m.face(
          a,
          b,
          [b[0], floor + (1 - g) ** 1.8 * rise + 0.22, b[2]],
          [a[0], floor + (1 - f) ** 1.8 * rise + 0.22, a[2]],
          0xd8cdb8,
        );
      }
      if (!isPorch) {
        const tip = point(end, 1, side);
        const spur = [tip[0] + end * 0.53, tip[1] + 0.86, tip[2] + side * 0.43];
        m.face(point(end, 1, side, -0.34), spur, [spur[0], spur[1] + 0.12, spur[2]], point(end * 0.95, 1, side, 0.21), TILE);
      }
    }
  }
}

// Shop, inn and silk hall share a 12m plot. A recessed gallery and deep
// overhang leave a silhouette which can be read at a grazing angle.
function shop(kind, night) {
  const m = new Joinery();
  const paper = night ? [10.3, 7.6, 4.25] : PAPER;
  const w = 6,
    deck = 5.15,
    h = EAVES[kind];
  const wood = [TIMBER, 0x6a3431, RED][kind % 3];
  const tint = [0xfff6e1, 0xe2e9e3, 0xfff4d6][kind % 3];
  m.block(0, -4.9, 0, 12.5, 5.32, 9.5, 0x536165);
  m.panel(0, -3.2, 4.78, 12.5, 3.63, WHITE, STONE);
  m.block(0, 0.38, 5.1, 12.65, 0.18, 1.35, 0xc8c2ac);
  for (const side of SIDES) {
    const x = w * side,
      front = 4 * side;
    m.face([x, 0.36, front], [x, 0.36, -front], [x, h, -front], [x, h, front], tint, PLASTER);
    m.face(
      [x * 1.001, 0.42, front],
      [x * 1.001, 0.42, -front],
      [x * 1.001, 1.47, -front],
      [x * 1.001, 1.47, front],
      WHITE,
      STONE,
    );
    m.block(x, 0.4, 0, 0.28, h - 0.1, 0.24, wood);
    for (const z of [-3.94, 3.94]) m.block(x, 0.41, z, 0.35, h - 0.4, 0.34, wood);
    for (const z of [-1.89, 1.89]) {
      const y = h - 3.1,
        l = z + 1.03 * side,
        r = z - 1.03 * side;
      const edge = side * 6.03;
      m.face([edge, y, l], [edge, y, r], [edge, y + 1.9, r], [edge, y + 1.9, l], paper, kind % 2 ? COOL : WARM);
      m.block(edge, y - 0.17, z, 0.46, 0.18, 2.37, wood, true);
      m.block(edge, y + 1.9, z, 0.52, 0.26, 2.61, TILE, true);
    }
  }
  m.panel(0, 0.42, -4, -12, h - 0.42, tint, PLASTER);
  m.panel(0, 0.42, 4, 12, deck - 0.42, 0x71372a, WOOD);
  m.panel(0, deck, 4, 12, h - deck, tint, PLASTER);
  const upper = h - deck;
  for (const x of [-4, 0, 4]) {
    const entry = !x;
    m.panel(x, 0.52, 4.04, 3.67, 3.55, WHITE, WOOD);
    m.panel(x, entry ? 1.43 : 1.12, 4.08, 3.36, entry ? 2.29 : 2.61, paper, entry && kind % 2 ? COOL : WARM);
    m.block(x, 0.56, 4.13, 0.1, 3.2, 0.15, wood);
    if (kind !== 3 || x) {
      m.panel(
        x,
        deck + upper * 0.26,
        4.06,
        3.08,
        upper * 0.55,
        kind === 4 ? [1.2, 1.4, 1.4] : paper,
        kind === 4 || (kind === 0 && x) ? COOL : WARM,
      );
      m.block(x, deck + upper * 0.26 - 0.16, 4.12, 3.37, 0.19, 0.48, wood, true);
    }
    if (kind % 2) m.panel(x, 0.5, -4.03, -2.9, 2.64, paper, COOL);
  }
  for (const x of [-5.9, -2, 2, 5.9]) {
    m.block(x, 0.44, 5.27, 0.29, deck - 0.67, 0.29, wood);
    m.block(x, 0.37, 5.27, 0.45, 0.52, 0.46, 0x756e62);
    m.block(x, 3.85, 5.27, 0.52, 0.21, 0.52, BRASS);
    m.block(x, 4.06, 5.27, 0.94, 0.25, 0.7, TEAL);
    m.block(x, deck, 4.11, 0.24, upper, 0.22, wood);
    m.block(x, h - 0.63, 4.35, 0.9, 0.35, 0.93, wood, true);
  }
  m.block(0, 4.25, 5.26, 12.4, 0.39, 0.47, wood, true);
  m.block(0, h - 0.39, 4.34, 12.53, 0.31, 0.55, TEAL, true);
  m.block(0, h - 0.14, 4.36, 12.64, 0.08, 0.59, BRASS);
  flyingEaves(m, h, 6.8, 5.84, 2.8);
  flyingEaves(m, 4.82, 6.43, 6.09, 1.06, true);
  for (const side of SIDES) {
    m.block(side * 4.39, 4.17, 5.96, 0.045, 0.58, 0.045, TIMBER);
    if (kind % 2 === 0) m.block(side * 2.94, h - 1.01, 5.1, 0.043, 0.84, 0.043, TIMBER);
  }
  if (kind % 2 === 0) {
    m.block(0, deck + 0.24, 4.74, 12.31, 0.22, 1.74, wood, true);
    m.block(0, deck + 1.21, 5.46, 12.34, 0.16, 0.19, RED, true);
    m.block(0, deck + 0.75, 5.46, 12.34, 0.085, 0.13, BRASS, true);
    for (let i = -6; i <= 6; i++) m.block(i, deck + 0.4, 5.46, 0.12, 0.86, 0.14, RED);
  }
  m.block(0, 3.42, 5.56, 3.75, 1.23, 0.25, BRASS, true);
  const row = 2 - (kind % 3);
  m.panel(0, 3.46, 5.7, 3.64, 1.16, [1.7, 1.5, 1.3], 14 + Math.floor(kind / 3), 0, row / 3, 1, (row + 1) / 3);
  return m.geometry();
}

// A lantern is turned from the same profile at every size. Warmer, brighter
// paper in the centre catches the bloom, while dark ribs retain definition.
function lantern(distant = false) {
  const m = new Joinery();
  const profile = [
    [-1.36, 0.105, [0.67, 0.05, 0.009]],
    [-0.84, 0.055, [1.53, 0.25, 0.023]],
    [-0.71, 0.085, [0.73, 0.23, 0.017]],
    [-0.69, 0.24, [0.103, 0.013, 0.008]],
    [-0.58, 0.28, [0.39, 0.093, 0.007]],
    [-0.56, 0.31, [1.5, 0.69, 0.08]],
    [-0.5, 0.37, [1.47, 0.012, 0.003]],
    [-0.27, 0.55, [2.8, 0.054, 0.009]],
    [0, 0.58, [4.95, 0.25, 0.031]],
    [0.27, 0.55, [2.74, 0.042, 0.009]],
    [0.5, 0.37, [1.42, 0.014, 0.005]],
    [0.56, 0.31, [1.66, 0.66, 0.08]],
    [0.58, 0.28, [0.26, 0.038, 0.004]],
    [0.7, 0.05, [0.08, 0.01, 0.008]],
  ];
  // At a projected diameter below about 14px the mouldings are sub-pixel.
  // Retain the outline, the two shoulders of the paper and the tassel.
  const rings = distant
    ? [profile[0], profile[2], profile[6], profile[7], profile[8], profile[9], profile[10], profile[13]]
    : profile;
  const segments = distant ? 6 : 10;
  const { positions, indices, colors, uvs } = m.data;
  for (let j = 0; j < rings.length; j++) {
    const [y, radius, color] = rings[j];
    for (let i = 0; i < segments; i++) {
      const a = (i * PI * 2) / segments;
      positions.push(Math.sin(a) * radius, y, Math.cos(a) * radius);
      uvs.push(i % 2, 0.5 + y * 0.643);
      const gain = i % 2 ? 1.05 : 0.57;
      colors.push(color[0] * gain, color[1] * gain, color[2] * gain);
      if (j) {
        const v = (j - 1) * segments,
          l = v + i,
          r = v + ((i + 1) % segments);
        indices.push(l, r, l + segments, l + segments, r, r + segments);
      }
    }
  }
  return m.geometry();
}

function silkBanner(kind) {
  const m = new Joinery();
  m.block(-1.13, 0, 0, 0.15, 7.62, 0.15, TIMBER);
  m.block(0, 7.13, 0, 2.99, 0.13, 0.18, BRASS, true);
  m.block(-1.13, 7.52, 0, 0.22, 0.21, 0.22, BRASS);
  const point = (u, v) => [
    0.08 + (u - 0.5) * 1.95 + 0.46 * (1 - v) ** 2,
    3.08 + 4.04 * v + Math.sin(PI * u) * (1 - v) * 0.24,
    Math.sin((v * 3 + u * 0.3) * PI) * (1 - v) * 0.34,
  ];
  for (let i = 0; i < 7; i++) {
    const a = i / 7,
      b = (i + 1) / 7;
    m.face(point(0, a), point(1, a), point(1, b), point(0, b), [1.58, 1.39, 1.16], 8 + kind, 0, a, 1, b);
  }
  return m.geometry();
}

function pavilion() {
  const m = new Joinery();
  m.block(0, -4.4, 0, 12.7, 4.9, 9.95, 0x506367);
  m.block(0, 0.44, 0, 13.45, 0.38, 10.78, 0xb3ada0);
  for (const side of SIDES) {
    for (const x of [-5.64, -2.25, 2.25, 5.64]) {
      m.block(x, 0.72, side * 4.1, 0.41, 6.34, 0.41, RED);
      m.block(x, 0.72, side * 4.1, 0.65, 0.66, 0.65, 0x797c77);
      m.block(x, 5.78, side * 4.1, 0.62, 0.47, 0.62, BRASS);
      m.block(x, 6.17, side * 4.1, 1.66, 0.44, 0.66, TEAL, true);
    }
    m.block(0, 6.55, side * 4.16, 12.34, 0.51, 0.44, RED, true);
    m.block(0, 1.78, side * 4.13, 11.6, 0.16, 0.24, TIMBER, true);
    for (let i = -5; i <= 5; i++) m.block(i, 0.82, side * 4.1, 0.13, 0.97, 0.13, RED);
    m.block(side * 5.6, 6.59, 0, 0.46, 0.46, 8.72, TEAL, true);
    m.block(side * 5.6, 1.78, 0, 0.24, 0.16, 8.34, TIMBER, true);
  }
  flyingEaves(m, 7.12, 7.15, 6.25, 3.63);
  return m.geometry();
}

// Stone landing steps project past the bank to make a low quay. The
// stair height changes with the elevation of the house behind it.
function landing() {
  const m = new Joinery();
  m.block(0, -0.28, 0, 13.8, 1.28, 3.6, 0x59656a);
  m.panel(0, -0.27, 1.81, 13.8, 1.25, WHITE, STONE);
  for (const side of SIDES) {
    m.block(4.7 * side, 0.99, 1.44, 4.84, 0.072, 0.95, 0x989c92);
    for (const x of [2.54, 6.52]) m.block(x * side, 1.05, 1.39, 0.35, 0.19, 0.35, 0x74756c);
  }
  for (let i = 0; i < 11; i++) {
    const y = 0.98 - i * 0.093;
    m.block(0, -0.2, 2.11 + i * 0.65, 4.36, y + 0.2, 0.675, i % 2 ? 0x8b938a : 0x7c847f);
    m.block(0, y - 0.05, 2.42 + i * 0.65, 4.35, 0.048, 0.078, 0xb8b3a1);
  }
  return m.geometry();
}

function streetLamp() {
  const m = new Joinery();
  m.block(0, -0.45, 0, 0.62, 1.55, 0.62, 0x73817c);
  m.block(0, 1.07, 0, 0.72, 0.21, 0.72, 0xbca981);
  m.block(0, 1.21, 0, 0.23, 5.91, 0.23, TIMBER);
  m.block(0, 6.62, 0, 0.34, 0.28, 0.34, BRASS);
  m.block(0, 6.15, 0.56, 0.23, 0.21, 2.46, RED, true);
  m.block(0, 6.36, 0.56, 0.24, 0.06, 2.68, BRASS);
  m.block(0, 5.93, 0.26, 0.24, 0.27, 1.16, TEAL, true);
  m.block(0, 5.74, 1.38, 0.043, 0.42, 0.043, TIMBER);
  return m.geometry();
}

function pier() {
  const m = new Joinery();
  m.block(0, -0.27, 0, 0.56, 1.38, 0.56, 0xaaa89b);
  m.block(0, 1.05, 0, 0.67, 0.15, 0.67, 0x646f73);
  m.block(0, 1.2, 0, 0.46, 0.21, 0.46, 0xc0b8a7);
  m.block(0, 1.41, 0, 0.32, 0.09, 0.32, 0xdfcb9c);
  return m.geometry();
}

function festivalStrings(track, batch, lit, lamps, stations) {
  const m = new Joinery(),
    lines = [];
  const reach = track.limit[0] + 1.09;
  const y = (x) => 13.27 - 2.69 * (1 - (x / reach) ** 2);
  for (const side of SIDES) {
    m.block(side * reach, -0.38, 0, 0.22, 13.81, 0.22, TIMBER);
    m.block(side * reach, 12.74, 0, 0.35, 0.67, 0.35, RED);
    m.block(side * reach, 13.37, 0, 0.29, 0.24, 0.29, BRASS);
  }
  const rope = (a, b) => m.face([a, y(a), 0], [b, y(b), 0], [b, y(b) + 0.064, 0], [a, y(a) + 0.064, 0], TIMBER);
  for (let k = -7; k < 7; k++) rope((k * reach) / 7, ((k + 1) * reach) / 7);
  for (const at of stations) {
    const p = track.sample(at, 0, {});
    lines.push([p.x, p.y, p.z, p.heading, 1]);
    for (let k = -6; k <= 6; k++) {
      const x = (k * reach) / 7;
      const pt = track.sample(at, x, {});
      const size = k % 3 ? 0.91 : 1.23;
      const color = Math.abs(k)<3 ? [.49,.41,.43] : k % 3 === 0 ? [0.99, 1.53, 1.21] : [0.95, 0.76, 0.73];
      lamps.push([pt.x, pt.y + y(x) - 0.65 * size, pt.z, p.heading, size, color]);
    }
  }
  batch('lamp-strings', m.geometry(), lines, lit);
}

// Place houses on the line of the street, with a second line facing the
// lake. Retain the plot footprints so trees don't emerge through a roof.
export function createTown(track, copies, ground) {
  // Keep one draw per style. The shared visibility pass clips the static
  // instance streams against the camera and the outer edge of the fog.
  const batch = (name, shape, places, material, shadow = false, distant) => {
    if (!places.length) return;
    const mesh = copies(shape, places, material, shadow);
    mesh.name = 'WaterTown-' + name;
    mesh.frustumCulled = true;
    if (!distant) return;

    // sceneryWindow compacts the visible source. Never reorder that stream:
    // its unchanged slots are reused across camera moves. The two render
    // batches start empty, so only the source participates in culling.
    const layer = (geometry, label, cast) => {
      const item = copies(geometry, places, material, cast);
      item.name = 'Jiangnan-' + name + '-' + label;
      item.frustumCulled = true;
      item.count = 0;
      return item;
    };
    const near = layer(shape, 'near', shadow);
    const far = layer(distant, 'far', false);
    mesh.name += '-source';
    mesh.visible = false;
    const radius = name === 'lanterns' ? 64 : 102;
    mesh.splitDetail = (x, z, count) => {
      const matrices = mesh.instanceMatrices,
        colors = mesh.instanceColors;
      let close = 0,
        wide = 0,
        nearChanged = false,
        farChanged = false;
      for (let i = 0; i < count; i++) {
        const from = i * 16;
        const dx = matrices[from + 12] - x,
          dz = matrices[from + 14] - z;
        const detailed = dx * dx + dz * dz < radius * radius;
        const target = detailed ? near : far;
        const j = detailed ? close++ : wide++;
        const to = 16 * j,
          stream = target.instanceMatrices;
        // Each fixed prop has a distinct world position.
        if (
          stream[to + 12] === matrices[from + 12] &&
          stream[to + 13] === matrices[from + 13] &&
          stream[to + 14] === matrices[from + 14]
        )
          continue;
        for (let k = 0; k < 16; k++) stream[to + k] = matrices[from + k];
        for (let k = 0; k < 3; k++) target.instanceColors[3 * j + k] = colors[3 * i + k];
        if (detailed) nearChanged = true;
        else farChanged = true;
      }
      if (nearChanged) near.instanceVersion++;
      if (farChanged) far.instanceVersion++;
      near.count = close;
      far.count = wide;
      return 0;
    };
  };
  const random = scatterSource(2084);
  const night = track.id === 'qiantang',
    tea = track.id === 'longjing';
  const material = createStandardMaterial3D({
    color: WHITE,
    vertexColors: true,
    roughness: 0.81,
    side: 'double',
    map: townAtlas(track.id),
  });
  const unlit = createUnlitMaterial3D({ color: WHITE, vertexColors: true, map: ribbedSilk() });
  const houses = SILKS.map(() => []),
    silks = SILKS.map(() => []);
  const lamps = [],
    posts = [],
    plots = [],
    pavilions = [],
    piers = [];
  const beside = (s, side, margin) => {
    const limit = track.limit[track.sample(s, 0, {}).index];
    const p = track.sample(s, side * (limit + margin), {});
    return [p.x, p.y, p.z, p.heading + (side * PI) / 2];
  };
  function attach(x, y, z, turn, scale, dx, dy, dz, size) {
    const c = Math.cos(turn),
      s = Math.sin(turn);
    lamps.push([x + (dx * c + dz * s) * scale, y + dy * scale, z + (-dx * s + dz * c) * scale, turn, size * scale]);
  }
  function house(x, y, z, turn, scale, kind, front) {
    plots.push([x, z, 8.3 * scale]);
    houses[kind].push([x, y, z, turn, scale]);
    if (front) {
      for (const side of SIDES) {
        attach(x, y, z, turn, scale, side * 4.39, 3.49, 5.96, 1.13);
        if (kind % 2 === 0) attach(x, y, z, turn, scale, side * 2.94, EAVES[kind] - 1.54, 5.1, 0.88);
      }
    }
  }
  function row(start, count, side, spacing = 18, margin = 7.74, front = true) {
    let previous = -1;
    for (let i = 0; i < count; i++) {
      const at = start + i * spacing,
        scale = (0.96 + random() * 0.21) * Math.min(1, spacing / 16);
      const [x, y, z, turn] = beside(at, side, margin + random() * 1.42 + (scale - 1) * 6);
      if (track.lakeDistance(x, z) < 1.11) continue;
      if (night || tea) {
        const site = track.locate(x, z, -1, {});
        if (
          Math.abs(site.lateral) < site.limit + 6.8 * scale ||
          plots.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r + 6.3 * scale) ** 2)
        )
          continue;
      }
      const kind = (previous + 1 + Math.floor(random() * 5)) % 6;
      previous = kind;
      house(x, front ? y : ground(x, z) - 0.28, z, turn, scale, kind, front);
      if (front && i % 2 === 0) {
        const [px, py, pz] = beside(at - 3.4, side, 1.78);
        silks[kind].push([px, py, pz, turn - (side * PI) / 2 + PI + side * 0.08, 1.09]);
      }
    }
  }
  let strings, lookouts;
  if (night) {
    for (const side of SIDES) {
      row(-114, 9, side, 18.5);
      row(-106, 8, side, 22, 29, false);
      row(935, 7, side, 21);
      row(1603, 9, side, 21.6);
    }
    row(290, 7, 1, 21);
    row(381, 4, -1, 21);
    row(536, 6, -1, 20);
    row(750, 4, 1, 22);
    row(1151, 6, 1, 20.5);
    row(1454, 6, -1, 21);
    strings = [-110, -72, -29, 29, 307, 356, 401, 571, 594, 766, 1184, 1236, 1464, 1504, 1549];
    lookouts = [
      [467, 1, 11, 1.3],
      [645, 1, 14, 1.4],
      [846, -1, 12, 1.3],
      [1305, -1, 16, 1.5],
      [1428, 1, 13, 1.15],
    ];
    lanternFestival({ track, batch, material, Joinery, flyingEaves, attach, lamps });
  } else if (tea) {
    teaEstates({ track, batch, material, Joinery, flyingEaves, ground, plots, beside, attach });
    row(-93, 5, -1, 19);
    row(420, 4, -1, 22);
    row(752, 5, -1, 20);
    row(1351, 3, 1, 21);
    row(1742, 3, 1, 21);
    row(1969, 3, 1, 21);
    row(2133, 3, -1, 22);
    strings = [423, 780, 1361, 1760, 2160];
    lookouts = [
      [324, -1, 17, 1.5],
      [720, -1, 21, 1.65],
      [1014, 1, 12, 1.34],
      [1270, 1, 15, 1.42],
      [1697, -1, 14, 1.53],
      [1887, -1, 17, 1.32],
    ];
  } else {
    strings = [-114, -71, -27.2, 41, 95, 387, 629, 774, 1234, 1540];
    // Market, finishing straight, hill settlements, and return to the tea shops.
    row(-130, 4, -1);
    row(-50, 3, -1);
    row(-121, 3, 1);
    row(-61, 4, 1, 16.5);
    row(16, 5, -1);
    row(14, 4, 1);
    row(102, 5, 1, 19);
    row(237, 4, -1, 20);
    row(516, 4, -1, 20);
    row(666, 4, 1, 20);
    row(796, 3, -1, 20);
    row(1176, 4, -1, 20);
    row(1433, 3, -1, 21);
    row(1575, 3, -1, 22);
    row(-112, 12, -1, 20, 28, false);
    row(-90, 11, 1, 20, 27, false);
    lookouts = [
      [900, -1, 22, 1.22],
      [975, 1, 25, 1.35],
      [1051, -1, 27, 1.15],
      [1105, 1, 30, 1.35],
      [353, -1, 18, 1.43],
      [589, 1, 16, 1.12],
      [1324, -1, 12, 1.2],
      [1520, 1, 14, 1.19],
    ];
  }
  // A waterside village on both banks, with the quieter southern bank
  // intentionally broken at its centre to leave space for weeping willows.
  const lake = TRACK.lake,
    landings = [];
  for (let i = 0; i < 26; i++) {
    const a = ((i + 0.25) * PI) / 13,
      x = lake.x + Math.cos(a) * (lake.rx + 10);
    const z = lake.z + Math.sin(a) * (lake.rz + 11);
    const site = track.locate(x, z, -1, {});
    if (Math.abs(site.lateral) < site.limit + 15 || i === 4 || i === 17) continue;
    if (tea && i % 3 !== 0) continue;
    if ((tea || night) && plots.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r + 9) ** 2)) continue;
    const y = Math.max(ground(x, z), 0.54);
    const turn = Math.atan2(-Math.cos(a) / lake.rx, -Math.sin(a) / lake.rz);
    house(x, y - 0.42, z, turn, 1.14, Math.floor(random() * 6), true);
    if (y > 1.3 && y < 8.5) {
      landings.push([x + 7.25 * Math.sin(turn), TRACK.waterLevel, z + 7.25 * Math.cos(turn), turn, [1, y + 0.73, 1]]);
    }
  }
  for (const [s, side, d, scale] of lookouts) {
    const [x, , z, turn] = beside(s, side, d);
    const y = Math.max(-0.14, ground(x, z) - 0.45);
    pavilions.push([x, y, z, turn, scale]);
    plots.push([x, z, 8.7 * scale]);
    for (const i of SIDES) attach(x, y, z, turn, scale, 4.1 * i, 5.51, 4.17, 1.32);
  }
  for (let i = 0; i < track.count; i += 2) {
    const s = i * track.step;
    for (const side of SIDES) {
      const [x, y, z, turn] = beside(s, side, 0.27);
      piers.push([x, y, z, turn, 1]);
      const onWater = track.bridge[i] || (night && track.limit[i] < 12);
      const festival = night || (!tea && (s < 190 || s > track.length - 162));
      if (Math.abs(track.delta(s, 0)) < 9) continue;
      if (i % (onWater ? 8 : night ? 6 : tea ? 32 : festival ? 10 : 16) === (onWater || side > 0 ? 0 : 4)) {
        const [x, y, z, turn] = beside(s, side, onWater ? 0.29 : 0.68);
        const scale = onWater ? 0.79 : festival ? 1.14 : 1;
        // The bridge loses the wide run-off. Turn its lamp arms out over
        // the lake so the tassels never cross a racing line.
        const yaw = onWater ? turn + PI : turn;
        posts.push([x, y, z, yaw, scale]);
        attach(x, y, z, yaw, scale, 0, 4.85, 1.38, 1.48);
      }
    }
  }
  festivalStrings(track, batch, material, lamps, strings);
  houses.forEach((places, i) => batch('shop-' + i, shop(i, night), places, material, true));
  silks.forEach((places, i) => batch('silk-' + i, silkBanner(i), places, material));
  batch('pavilions', pavilion(), pavilions, material, true);
  batch('landings', landing(), landings, material);
  batch('balusters', pier(), piers, material);
  batch('sconces', streetLamp(), posts, material, true);
  batch('lanterns', lantern(), lamps, unlit, false, lantern(true));
  plantGardens(track, batch, plots, ground);
}

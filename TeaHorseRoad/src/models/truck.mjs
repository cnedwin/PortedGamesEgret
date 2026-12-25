// 山地马帮货车，采用合并顶点色网格和实例化茶包。六个车轮由车辆物理独立驱动。
import { random2 } from '../world/noise.mjs';
import { createCockpit, DRIVER_EYE } from './cockpit.mjs';
import {
  InstancedMesh3D,
  Mesh3D,
  Object3D,
  Shape3D,
  Texture3D,
  createBoxGeometry3D,
  createCylinderGeometry3D,
  createExtrudeGeometry3D,
  createGeometryBuilder3D,
  createLatheGeometry3D,
  createSphereGeometry3D,
  createStandardMaterial3D,
  createSurfaceMaterial3D,
  createTorusGeometry3D
} from '@egret/engine/world3d';

/** Cinnabar, ochre and tea green each have their own roof and body trim. */
export const LIVERIES = [
  { body: 0x913329, trim: 0xb67a41, stripe: 0xe6b873, roof: 0xb49766, name: 'lead' },
  { body: 0xa06b2d, trim: 0x946d44, stripe: 0xedd3a2, roof: 0xb8a071, name: 'ochre' },
  { body: 0x284d48, trim: 0x946d44, stripe: 0xe6ce9a, roof: 0xb1976e, name: 'olive' }
];

/** Body dimensions, in metres, around the chassis body's centre of mass. */
export const TRUCK = {
  halfWidth: 1.12,
  frontAxle: -2.05,
  rearAxles: [1.15, 2.2],
  track: 1.02,
  wheelRadius: 0.56,
  wheelY: -0.42,
  cargoSlots: 24
};

const TAU = Math.PI * 2;
const SPIN = [1, 0, 0];
const AXLE = [0, 0, Math.PI / 2];
const LENGTHWISE = [Math.PI / 2, 0, 0];
const BOTH_SIDES = [-1, 1];
const shared = new Map();

function once(key, make) {
  if (!shared.has(key)) shared.set(key, make());
  return shared.get(key);
}

function cylinder(radiusTop, radiusBottom, height, radialSegments = 12) {
  return createCylinderGeometry3D({ radiusTop, radiusBottom, height, radialSegments });
}

function box(geometry, size, position, color, rotation) {
  const unit = once('unit-box', () => createBoxGeometry3D());
  geometry.add(unit, { scale: size, position, rotation, color });
}

/** A stamped panel, with clipped corners in its face. */
function panel(geometry, size, position, color, rotation) {
  const face = once('panel', () => {
    const outline = new Shape3D([
      [-0.4, -0.5], [0.4, -0.5], [0.5, -0.39], [0.5, 0.39],
      [0.4, 0.5], [-0.4, 0.5], [-0.5, 0.39], [-0.5, -0.39]
    ]);
    return createGeometryBuilder3D().add(createExtrudeGeometry3D(outline, { depth: 1 }), { position: [0, 0, -0.5] }).build();
  });
  geometry.add(face, { position, rotation, scale: size, color });
}

/** Tyre carcass, staggered tread and steel hub with a contrasting outer rim. */
function wheelGeometry(lead) {
  return once(lead ? 'off-road' : 'wheel', () => {
    const r = TRUCK.wheelRadius;
    const b = createGeometryBuilder3D();
    const tyre = createLatheGeometry3D([
      [0.298, -0.196], [0.394, -0.211], [0.509, -0.191], [0.543, -0.142], [0.549, -0.106],
      [0.549, 0.106], [0.543, 0.142], [0.509, 0.191], [0.394, 0.211], [0.298, 0.196]
    ], { segments: lead ? 24 : 14 });
    b.add(tyre, { rotation: AXLE, color: 0x181e20 });
    const treads = lead ? 22 : 14;
    for (let i = 0; i < treads; i++) {
      for (const side of BOTH_SIDES) {
        const angle = ((i + side * 0.12) / treads) * TAU;
        const rubber = i % 4 === 0 ? 0x38322e : i % 3 === 0 ? 0x262522 : 0x2d2b27;
        box(b, [0.191, 0.056, lead ? 0.091 : 0.14], [side * 0.099, Math.cos(angle) * (r - 0.014), Math.sin(angle) * (r - 0.014)], rubber, [angle, 0, side * 0.27]);
      }
    }
    const rim = cylinder(0.302, 0.302, 0.415, lead ? 20 : 12);
    const dish = cylinder(0.258, 0.258, 0.012, lead ? 18 : 12);
    const hub = cylinder(0.092, 0.134, 0.064, lead ? 12 : 8);
    b.add(rim, { rotation: AXLE, color: 0x806e56 });
    for (const side of BOTH_SIDES) {
      b.add(dish, { position: [side * 0.208, 0, 0], rotation: AXLE, color: 0x354341 });
      b.add(hub, { position: [side * 0.244, 0, 0], rotation: [0, 0, -side * Math.PI / 2], color: 0x967342 });
      if (!lead) continue;
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * TAU;
        box(b, [0.018, 0.043, 0.079], [side * 0.213, Math.cos(angle) * 0.216, Math.sin(angle) * 0.216], 0x0c1315, [angle, 0, 0]);
        const boltAngle = angle + TAU / 16;
        box(b, [0.034, 0.026, 0.026], [side * 0.226, Math.cos(boltAngle) * 0.153, Math.sin(boltAngle) * 0.153], 0xb3a58b, [boltAngle, 0, 0]);
      }
    }
    return b.build();
  });
}

/** Pressed tea cakes under folded dried bamboo, with binding and a paper seal. */
function teaGeometry() {
  return once('tea', () => {
    const b = createGeometryBuilder3D();
    const wrap = createLatheGeometry3D([
      [0, -0.3], [0.164, -0.295], [0.206, -0.224],
      [0.214, 0.12], [0.2, 0.226], [0.158, 0.293], [0.128, 0.304], [0, 0.301]
    ], { segments: 12 });
    const binding = createLatheGeometry3D([
      [0.219, -0.02], [0.219, 0.02]
    ], { segments: 12 });
    b.add(wrap, { rotation: LENGTHWISE, color: 0xba915b });
    for (const z of [-0.169, 0.169]) b.add(binding, { position: [0, 0, z], rotation: LENGTHWISE, color: 0x513d2b });
    // Alternating bamboo folds and contact darkening, baked once into the
    // shared vertex stream rather than a second texture on every instance.
    const roll = b.build();
    const positions = roll.getAttribute('position').data, colors = roll.getAttribute('color').data;
    for (let i = 0; i < positions.length; i += 3) {
      const fold = Math.floor(i / 24) % 2 ? 1.1 : 0.58;
      const light = fold * (0.71 + 1.41 * positions[i + 1]);
      for (let c = 0; c < 3; c++) colors[i + c] *= light;
    }
    b.add(roll, { keepColors: true });
    box(b, [0.105, 0.012, 0.174], [0, 0.21, 0.025], 0xdfbe82, [0, -0.16, 0]);
    box(b, [0.044, 0.016, 0.067], [0.014, 0.217, 0.055], 0x822c1c, [0, -0.16, 0]);
    box(b, [0.126, 0.126, 0.012], [0, 0, 0.306], 0x8a2118, [0, 0, Math.PI / 4]);
    box(b, [0.072, 0.072, 0.01], [0, 0, 0.316], 0xce8f4f, [0, 0, Math.PI / 4]);
    return b.build();
  });
}

function wheelArch(inner, outer, width) {
  // An open band leaves the tyre visible from outside the front wing.
  const half = width / 2;
  return createLatheGeometry3D(
    [[inner, -half], [outer - 0.02, -half], [outer, -half + 0.018], [outer, half - 0.018], [outer - 0.02, half], [inner, half], [inner, -half]],
    { segments: 14, phiStart: 0.34, phiLength: Math.PI - 0.68 }
  );
}

/** Horizontal timber slats. One small grained map shared by all three beds. */
function timberRails() {
  const material = once('cedar', () => {
    const width = 256, height = 48, data = new Uint8Array(width * height * 4);
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i += 4) {
        const u = x / width, v = y / height;
        const knot = Math.hypot((u - 0.37) * 14, (v - 0.62) * 2);
        const grain = 19 * v + 0.57 * Math.sin(u * 12 + 6 * v) + 1.36 / (0.27 + knot);
        const wear = 0.95 + 0.28 * random2(x, y, 17) - 0.13 * Math.sin(grain * TAU) - (knot < 0.19 ? 0.45 : 0);
        const shade = wear * (0.77 + 0.22 * Math.sin(v * Math.PI)) * (Math.abs(u - 0.5) > 0.466 ? 0.68 : 1);
        data[i] = 125 * shade;
        data[i + 1] = 76 * shade;
        data[i + 2] = 45 * shade;
        data[i + 3] = 255;
      }
    }
    return createStandardMaterial3D({ map: new Texture3D({ width, height, data }), roughness: 0.87 });
  });
  const geometry = once('slats', () => {
    const b = createGeometryBuilder3D();
    for (let i = 0; i < 3; i++) {
      for (const side of BOTH_SIDES) box(b, [0.072, 0.152, 3.48], [side * 1.11, 0.338 + i * 0.188, 1.404], 0xffffff);
      box(b, [2.23, 0.166, 0.104], [0, 0.33 + i * 0.18, 3.145], 0xffffff);
    }
    return b.build();
  });
  const boards = new Mesh3D(geometry, material);
  boards.castShadow = boards.receiveShadow = true;
  return boards;
}

/** Chassis and leaf springs are visible through the gap beneath the tailgate. */
function runningGear(b, lead, frame, iron) {
  const axle = cylinder(0.082, 0.082, 2.01, 8);
  const diff = cylinder(0.194, 0.229, 0.326, 10);
  for (const z of [TRUCK.frontAxle, ...TRUCK.rearAxles]) {
    const y = TRUCK.wheelY - 0.284;
    b.add(axle, { position: [0, y, z], rotation: AXLE, color: frame });
    b.add(diff, { position: [0, y, z], rotation: LENGTHWISE, color: 0x181e1e });
    for (const side of BOTH_SIDES) {
      box(b, [0.118, 0.113, 1.04], [side * 0.62, -0.532, z], iron);
      box(b, [0.099, 0.47, 0.129], [side * 0.62, -0.402, z + 0.139], frame, [0.35, 0, 0]);
      if (lead) box(b, [0.098, 0.446, 0.1], [side * 0.5, -0.408, z], 0xa77432, [0, 0, side * 0.57]);
    }
  }
  b.add(cylinder(0.067, 0.067, 4.3, 8), { position: [0, -0.637, 0.092], rotation: LENGTHWISE, color: 0x1d201d });
  box(b, [1.3, 0.42, 1.45], [0, -0.318, -1.113], frame);
  for (const side of BOTH_SIDES) {
    const x = side * 0.925;
    box(b, [0.44, 0.44, 0.929], [x, -0.232, 0.045], 0x283d3c);
    for (const z of [-0.236, 0.322]) box(b, [0.452, 0.444, 0.073], [x, -0.232, z], iron);
    box(b, [0.389, 0.062, 0.63], [side * 1.01, -0.427, -0.802], iron);
    box(b, [0.055, 0.23, 0.058], [side * 0.926, -0.32, -0.812], frame);
    box(b, [0.462, 0.675, 0.057], [side * 1.017, -0.361, 2.852], 0x191d1e, [-0.098, 0, 0]);
    box(b, [0.461, 0.056, 0.022], [side * 1.017, -0.048, 2.855], iron);
    box(b, [0.476, 0.12, 2.11], [side * 0.91, 0.068, 1.78], frame);
  }
}

/** Rolled edges catch the sky and the sun along the bonnet and doors. */
function pressed(b, size, radius, position, color) {
  const part = once('rolled/' + size.join('/') + '/' + radius, () => {
    const large = size[1] > 0.8 && size[2] > 1;
    const shell = createBoxGeometry3D({ widthSegments: large ? 7 : 3, heightSegments: large ? 6 : 3, depthSegments: large ? 9 : 3 });
    const xyz = shell.getAttribute('position').data, normal = shell.getAttribute('normal').data;
    for (let i = 0; i < xyz.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const value = xyz[i + j];
        const segments = large ? [7, 6, 9][j] : 3;
        const scale = Math.min(1, Math.abs(value) / (0.5 - 1 / segments));
        normal[i + j] = Math.abs(value) > 0.499 ? Math.sign(value) : 0;
        xyz[i + j] = Math.sign(value) * scale * (size[j] / 2 - radius);
      }
      const magnitude = Math.hypot(normal[i], normal[i + 1], normal[i + 2]);
      for (let j = 0; j < 3; j++) {
        normal[i + j] /= magnitude;
        xyz[i + j] += normal[i + j] * radius;
      }
    }
    return shell;
  });
  b.add(part, { position, color });
}

// Give the enamel and brass a baked line of edge wear and patina under the
// doors. The convoy shares Egret's existing vertex-colour shader on every tier.
function weathered(geometry) {
  const pos = geometry.getAttribute('position').data, rgb = geometry.getAttribute('color').data;
  const normals = geometry.getAttribute('normal').data;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const grain = random2(Math.round(x * 46), Math.round((y - z) * 48), 9);
    const scuff = 1 - Math.max(0, Math.min(1, (y + 0.18) / 0.7));
    const edge = Math.max(0, 1 - Math.abs(normals[i]) ** 5 - Math.abs(normals[i + 1]) ** 5 - Math.abs(normals[i + 2]) ** 5);
    const dirt = (0.12 + 0.32 * grain) * scuff;
    const intensity = (0.79 + 0.27 * grain) * (1 - dirt) * (normals[i + 1] < -0.47 ? 0.68 : 1);
    const wear = 0.032 * grain * edge;
    rgb[i] = rgb[i] * intensity + 0.081 * dirt + wear;
    rgb[i + 1] = rgb[i + 1] * intensity + 0.046 * dirt + 0.73 * wear;
    rgb[i + 2] = rgb[i + 2] * intensity + 0.024 * dirt + 0.37 * wear;
  }
  return geometry;
}

function cabFrame(b, livery) {
  const { body: paint, trim, roof } = livery;
  const lead = livery === LIVERIES[0], iron = 0x39423d, dark = 0x172424;
  pressed(b, [2.061, 1.104, 1.507], 0.127, [0, 0.513, -1.183], paint);
  pressed(b, [2.101, 0.158, 1.511], 0.073, [0, 1.722, -1.172], roof);
  box(b, [2.123, 0.035, 1.55], [0, 1.679, -1.181], dark);
  box(b, [2.017, 0.065, 1.414], [0, 1.043, -1.188], paint);
  box(b, [2.016, 0.032, 0.03], [0, 1.078, -1.903], dark);
  box(b, [2.028, 0.031, 0.027], [0, 1.086, -0.467], trim);
  box(b, [0.043, 0.672, 0.048], [0, 1.36, -1.842], dark, [0.186, 0, 0]);
  box(b, [0.014, 0.662, 0.024], [0, 1.36, -1.867], trim, [0.186, 0, 0]);
  for (const s of BOTH_SIDES) {
    box(b, [0.088, 0.636, 0.096], [s * 0.957, 1.37, -1.843], paint, [0.186, 0, 0]);
    box(b, [0.041, 0.634, 0.043], [s * 0.91, 1.359, -1.86], dark, [0.186, 0, 0]);
    box(b, [0.146, 0.694, 0.196], [s * 0.919, 1.34, -0.564], paint);
    box(b, [0.028, 0.621, 0.037], [s * 0.986, 1.361, -1.52], dark);
    box(b, [0.046, 0.609, 0.035], [s * 0.32, 1.359, -0.47], dark);
    // Bench, side-window framing, hinges, running board and wing mirrors.
    panel(b, [0.643, 0.325, 0.21], [s * 0.47, 1.194, -0.764], 0x2d2920);
    box(b, [0.033, 0.07, 1.289], [s * 1.031, 0.697, -1.188], trim);
    box(b, [0.022, 0.019, 1.289], [s * 1.032, 0.625, -1.188], livery.stripe);
    for (const z of [-1.788, -0.618]) box(b, [0.021, 0.874, 0.017], [s * 1.024, 0.534, z], dark);
    box(b, [0.063, 0.04, 0.208], [s * 1.059, 0.903, -0.82], iron);
    box(b, [0.038, 0.022, 0.142], [s * 1.09, 0.912, -0.831], trim);
    box(b, [0.32, 0.076, 1.008], [s * 1.037, -0.126, -0.876], iron);
    box(b, [0.038, 0.043, 0.897], [s * 1.203, -0.134, -0.862], trim);
    box(b, [0.404, 0.036, 0.034], [s * 1.165, 1.201, -1.801], iron, [0, 0, s * 0.26]);
    panel(b, [0.17, 0.289, 0.062], [s * 1.345, 1.349, -1.8], dark);
    box(b, [0.128, 0.239, 0.029], [s * 1.345, 1.35, -1.766], 0x749194);
    for (const y of [0.314, 0.877]) box(b, [0.064, 0.074, 0.043], [s * 1.036, y, -1.765], iron);
    if (lead) {
      // The same brass mountain crest appears on the doors and tailboard.
      const at = s * 1.037;
      b.add(cylinder(0.171, 0.171, 0.015, 20), { color: trim, position: [at, 0.397, -1.094], rotation: AXLE });
      b.add(cylinder(0.149, 0.149, 0.016, 20), { color: 0x15342e, position: [s * 1.045, 0.397, -1.094], rotation: AXLE });
      for (const sign of BOTH_SIDES) box(b, [0.017, 0.018, 0.159], [s * 1.056, 0.403, -1.094 + sign * 0.055], livery.stripe, [sign * 0.77, 0, 0]);
      box(b, [0.017, 0.015, 0.142], [s * 1.056, 0.335, -1.094], livery.stripe);
      box(b, [0.569, 0.019, 0.022], [s * 0.449, 1.167, -1.916], dark, [0, 0, s * 0.1]);
      box(b, [0.342, 0.013, 0.013], [s * 0.61, 1.128, -1.923], dark, [0, 0, -s * 0.232]);
    }
  }
  // A recessed, hooded driver's silhouette behind tinted glass.
  b.add(createSphereGeometry3D({ radius: 0.144, widthSegments: 10, heightSegments: 6 }), { position: [-0.391, 1.369, -1.046], color: 0x583f2c });
  b.add(cylinder(0.123, 0.152, 0.094), { position: [-0.391, 1.478, -1.048], color: 0x263332 });
  box(b, [0.227, 0.021, 0.127], [-0.391, 1.442, -1.197], 0x17211e);
  panel(b, [0.471, 0.292, 0.278], [-0.391, 1.178, -1.027], 0x223837);
  b.add(createTorusGeometry3D({ radius: 0.206, tube: 0.019, radialSegments: 5, tubularSegments: 16 }), { position: [-0.391, 1.009, -1.434], rotation: [-0.34, 0, 0], color: 0x362015 });
}

function bonnet(b, livery) {
  const { body: paint, trim } = livery;
  const iron = 0x464d47, black = 0x111817;
  pressed(b, [1.472, 0.82, 1.931], 0.142, [0, 0.433, -2.719], paint);
  box(b, [0.032, 0.017, 1.673], [0, 0.848, -2.714], trim);
  b.add(cylinder(0.015, 0.022, 0.1, 8), { position: [0, 0.881, -3.547], color: trim });
  b.add(createTorusGeometry3D({ radius: 0.052, tube: 0.01, radialSegments: 5, tubularSegments: 14 }), { position: [0, 0.964, -3.547], color: trim });

  // The radiator and rolled steel surround stand just proud of the hood.
  pressed(b, [1.379, 0.794, 0.111], 0.053, [0, 0.413, -3.685], iron);
  panel(b, [1.263, 0.699, 0.025], [0, 0.416, -3.748], black);
  for (let i = -6; i <= 6; i++) {
    box(b, [0.031, 0.625 - (Math.abs(i) === 6 ? 0.088 : 0), 0.034], [i * 0.094, 0.41, -3.763], 0x77705a);
  }
  box(b, [1.13, 0.024, 0.034], [0, 0.775, -3.752], trim);
  panel(b, [0.132, 0.159, 0.046], [0, 0.715, -3.79], 0xb67b44);
  box(b, [0.057, 0.057, 0.034], [0, 0.717, -3.804], 0x792c21, [0, 0, 0.785]);

  // Split mudguards leave room for both steering lock and suspension travel.
  const wing = wheelArch(0.722, 0.815, 0.516);
  const edge = wheelArch(0.782, 0.829, 0.041);
  const housing = cylinder(0.182, 0.138, 0.312, 16), bezel = cylinder(0.192, 0.187, 0.055, 16);
  const face = [-Math.PI / 2, 0, 0];
  for (const s of BOTH_SIDES) {
    b.add(wing, { position: [s * 0.987, -0.661, TRUCK.frontAxle], rotation: AXLE, color: paint });
    b.add(edge, { position: [s * 1.237, -0.661, TRUCK.frontAxle], rotation: AXLE, color: trim });
    pressed(b, [0.579, 0.319, 0.931], 0.084, [s * 0.907, 0.113, -3.074], paint);
    box(b, [0.49, 0.035, 0.657], [s * 0.927, 0.255, -3.132], iron);
    b.add(housing, { position: [s * 0.933, 0.43, -3.399], rotation: face, color: iron });
    b.add(bezel, { position: [s * 0.933, 0.43, -3.56], rotation: face, color: trim });
    box(b, [0.102, 0.167, 0.209], [s * 0.932, 0.288, -3.341], black);
    // Headlight cage, two ribs and a pair of clips.
    for (const dz of [-0.053, 0.053]) box(b, [0.331, 0.009, 0.026], [s * 0.933, 0.43 + dz, -3.639], iron);
    for (const dx of [-0.164, 0.164]) box(b, [0.011, 0.125, 0.081], [s * 0.933 + dx, 0.43, -3.613], iron);
    for (const z of [-3.14, -2.133]) box(b, [0.028, 0.167, 0.054], [s * 0.743, 0.293, z], iron);
    for (let i = 0; i < 7; i++) {
      const z = -2.914 + i * 0.094;
      box(b, [0.031, 0.18, 0.038], [s * 0.738, 0.523, z], black, [0.195, 0, 0]);
    }
    box(b, [0.019, 0.042, 1.285], [s * 0.735, 0.668, -2.652], trim);
    box(b, [0.122, 0.172, 0.858], [s * 0.574, -0.084, -3.403], iron);
  }
  pressed(b, [2.403, 0.238, 0.275], 0.04, [0, -0.064, -3.837], 0x303837);
  box(b, [2.298, 0.027, 0.023], [0, -0.123, -3.979], 0x6c7264);
  b.add(cylinder(0.112, 0.112, 0.571, 12), { position: [0, 0.031, -3.987], rotation: AXLE, color: iron });
  for (const s of BOTH_SIDES) {
    box(b, [0.087, 0.278, 0.217], [s * 0.324, 0.012, -3.966], black);
    box(b, [0.099, 0.313, 0.081], [s * 0.833, -0.056, -3.986], iron);
    box(b, [0.115, 0.076, 0.073], [s * 0.625, -0.043, -3.985], livery.trim);
  }
}

function bodyGeometry(livery) {
  return once(`body-${livery.name}`, () => {
    const b = createGeometryBuilder3D();
    const frame = 0x202928;
    const iron = 0x404b46;
    const black = 0x252b27;
    const brass = 0xaf8652;
    const timbers = [0x674934, 0x835e3e, 0x936f4b, 0x785237];

    // Box rails and drivetrain stay inside the wheel track.
    for (const side of BOTH_SIDES) box(b, [0.17, 0.23, 6.25], [side * 0.56, -0.18, 0.03], frame);
    runningGear(b, livery === LIVERIES[0], frame, iron);
    cabFrame(b, livery);
    bonnet(b, livery);

    // Cargo bed with an exposed deck, tiered wood rails and a reinforced tailgate.
    for (let i = 0; i < 7; i++) {
      box(b, [0.306, 0.126, 3.48], [-0.955 + i * 0.318, 0.156, 1.406], timbers[i % timbers.length]);
    }
    for (const s of BOTH_SIDES) {
      for (const z of [-0.28, 0.83, 1.94, 3.09]) {
        box(b, [0.124, 0.609, 0.103], [s * TRUCK.halfWidth, 0.501, z], frame);
        box(b, [0.129, 0.057, 0.119], [s * TRUCK.halfWidth, 0.758, z], livery.trim);
        if (livery === LIVERIES[0]) {
          for (const y of [0.325, 0.516, 0.69]) box(b, [0.021, 0.028, 0.028], [s * 1.188, y, z], 0x977348);
        }
      }
      box(b, [0.111, 0.067, 3.523], [s * TRUCK.halfWidth, 0.807, 1.405], 0x18403c);
      box(b, [0.12, 0.018, 3.527], [s * TRUCK.halfWidth, 0.835, 1.405], livery.trim);
      box(b, [0.074, 0.092, 3.48], [s * TRUCK.halfWidth, 0.209, 1.404], frame);
    }
    box(b, [2.16, 0.52, 0.024], [0, 0.51, 3.077], 0x341d18);
    box(b, [2.28, 0.091, 0.132], [0, 0.801, 3.158], 0x17423c);
    box(b, [2.284, 0.02, 0.136], [0, 0.838, 3.16], livery.trim);
    box(b, [2.31, 0.227, 0.212], [0, 0.093, 3.167], frame);
    box(b, [2.34, 0.057, 0.094], [0, -0.008, 3.247], 0x3f4941);
    box(b, [2.22, 0.8, 0.082], [0, 0.607, -0.33], timbers[0]);
    for (const s of BOTH_SIDES) {
      for (const x of [0.613, 1.042]) {
        box(b, [0.088, 0.587, 0.052], [s * x, 0.499, 3.217], frame);
        box(b, [0.098, 0.122, 0.066], [s * x, 0.715, 3.239], 0x7a5f40);
        for (const y of [0.31, 0.538, 0.727]) box(b, [0.031, 0.03, 0.045], [s * x, y, 3.265], 0xc6a367);
      }
      box(b, [0.362, 0.061, 0.038], [s * 0.836, 0.384, 3.204], 0x602f1d);
      box(b, [0.247, 0.107, 0.053], [s * 0.628, 0.186, 3.264], 0x263231);
      b.add(cylinder(0.041, 0.041, 0.198, 8), { position: [s * 0.628, 0.211, 3.296], color: brass, rotation: AXLE });
      box(b, [0.335, 0.157, 0.074], [s * 0.939, 0.113, 3.299], black);
      box(b, [0.266, 0.043, 0.057], [s * 0.386, 0.098, 3.27], livery.stripe);
      box(b, [0.087, 0.086, 0.513], [s * 0.521, -0.156, 2.94], frame);
      box(b, [0.513, 0.087, 0.091], [s * 0.307, -0.237, 3.112], iron, [0, 0, s * 0.33]);
    }
    box(b, [0.27, 0.156, 0.171], [0, -0.287, 3.097], frame);
    b.add(cylinder(0.063, 0.053, 0.153, 10), { position: [0, -0.233, 3.213], color: brass });
    // The caravan's crest, picked out in brass on the enamelled rear plate.
    panel(b, [0.79, 0.317, 0.043], [0, 0.532, 3.226], livery.trim);
    panel(b, [0.735, 0.265, 0.022], [0, 0.532, 3.253], 0x103934);
    for (const [x, y, scale] of [[-0.171, 0.533, 0.745], [0, 0.578, 1], [0.171, 0.533, 0.745]]) {
      box(b, [0.142 * scale, 0.026, 0.025], [x - 0.049 * scale, y, 3.269], livery.stripe, [0, 0, 0.84]);
      box(b, [0.142 * scale, 0.026, 0.025], [x + 0.049 * scale, y, 3.27], livery.stripe, [0, 0, -0.84]);
    }
    box(b, [0.47, 0.019, 0.026], [0, 0.453, 3.269], livery.stripe);

    // Crossbars, canvas and a spare wheel on the roof rack.
    for (const s of BOTH_SIDES) {
      box(b, [0.055, 0.093, 1.28], [s * 0.896, 1.813, -1.211], frame);
      box(b, [0.046, 0.048, 1.28], [s * 0.896, 1.884, -1.211], livery.trim);
    }
    for (const z of [-1.79, -1.23, -0.635]) box(b, [1.85, 0.049, 0.069], [0, 1.82, z], frame);
    const spare = createLatheGeometry3D([[0.23, -0.122], [0.331, -0.122], [0.439, -0.102], [0.454, -0.056],
      [0.454, 0.06], [0.418, 0.109], [0.32, 0.128], [0.23, 0.128]], { segments: 20 });
    b.add(spare, { position: [-0.371, 1.909, -1.25], color: black });
    b.add(cylinder(0.294, 0.31, 0.202, 20), { position: [-0.371, 1.909, -1.25], color: iron });
    box(b, [0.752, 0.024, 0.077], [-0.373, 2.053, -1.246], brass, [0, -0.23, 0]);
    b.add(cylinder(0.185, 0.168, 1.07), { position: [0.416, 1.962, -1.23], rotation: LENGTHWISE, color: 0x425848 });
    const belt = cylinder(0.194, 0.194, 0.068);
    for (const z of [-1.523, -0.92]) b.add(belt, { position: [0.416, 1.959, z], rotation: LENGTHWISE, color: 0x654129 });
    b.add(cylinder(0.051, 0.051, 1.71, 10), { position: [-1.094, 1.155, -0.425], color: frame });
    b.add(cylinder(0.078, 0.073, 0.46, 10), { position: [-1.094, 1.058, -0.425], color: iron });
    b.add(cylinder(0.072, 0.064, 0.045, 10), { position: [-1.094, 2.024, -0.425], color: black });
    return weathered(b.build());
  });
}

function glazing() {
  const geometry = once('glazing', () => {
    const b = createGeometryBuilder3D();
    for (const s of BOTH_SIDES) {
      box(b, [0.911, 0.602, 0.02], [s * 0.459, 1.369, -1.846], 0xffffff, [0.186, 0, 0]);
      box(b, [0.018, 0.604, 1.163], [s * 0.978, 1.367, -1.225], 0xffffff);
    }
    box(b, [1.756, 0.606, 0.02], [0, 1.363, -0.478], 0xffffff);
    return b.build();
  });
  const glass = once('glass', () => {
    // The top edge catches a veil of cool sky; the whole light probe still
    // reflects with view angle. Avoid a second scene render on mobile.
    const data = new Uint8Array(4 * 32);
    for (let y = 0; y < 32; y++) {
      const light = y / 31;
      data.set([13 + light * 34, 29 + light * 44, 34 + light * 47, 255], y * 4);
    }
    const map = new Texture3D({ width: 1, height: 32, data }, { wrapT: 'clamp' });
    return createStandardMaterial3D({ map, roughness: 0.247, metallic: 0.175, environmentIntensity: 0.94, alphaMode: 'blend', opacity: 0.6, depthWrite: false });
  });
  const mesh = new Mesh3D(geometry, glass);
  mesh.receiveShadow = true;
  return mesh;
}

function headlampGeometry() {
  return once('headlamps', () => {
    const b = createGeometryBuilder3D();
    const lens = createSphereGeometry3D({ radius: 0.148, widthSegments: 12, heightSegments: 6 });
    for (const s of BOTH_SIDES) b.add(lens, { position: [s * 0.933, 0.43, -3.587], scale: [1, 1, 0.32] });
    return b.build();
  });
}

function markerLampGeometry() {
  return once('marker-lamps', () => {
    const b = createGeometryBuilder3D();
    for (const x of [-0.62, 0, 0.62]) box(b, [0.121, 0.047, 0.057], [x, 1.723, -1.946], 0xfbaa4c);
    for (const s of BOTH_SIDES) {
      panel(b, [0.082, 0.091, 0.022], [s * 1.031, 0.114, 3.341], 0xf29a39);
    }
    return b.build();
  });
}

// The extra consignment sits against the tailboard and never consumes a tea
// slot. Only orders actually taken need the extra draw.
function dispatchCase(contract) {
  return once(contract + '-case', () => {
    const b = createGeometryBuilder3D();
    const medical = contract === 'rush';
    const timber = medical ? 0x19463b : 0x664025;
    const strap = medical ? 0xb78247 : 0x422e21;
    box(b, [1.265, 0.683, 0.354], [0, 0.563, 2.867], timber);
    box(b, [1.294, 0.045, 0.375], [0, 0.901, 2.87], strap);
    if (medical) {
      box(b, [1.266, 0.145, 0.348], [0, 0.985, 2.867], timber);
      for (const x of [-0.458, 0.458]) box(b, [0.069, 0.279, 0.365], [x, 0.928, 2.868], strap);
      box(b, [0.403, 0.007, 0.201], [0, 1.059, 2.867], 0xe2ca95);
      for (const s of BOTH_SIDES) {
        box(b, [0.068, 0.01, 0.146], [s * 0.046, 1.064, 2.872], 0x416642, [0, s * 0.52, 0]);
      }
      box(b, [0.111, 0.096, 0.025], [0, 0.943, 3.061], 0xdcb66e);
    } else {
      const jar = createLatheGeometry3D([
        [0.099, 0], [0.127, 0.063], [0.138, 0.111], [0.118, 0.155],
        [0.067, 0.174], [0.058, 0.205], [0.066, 0.22]
      ], { segments: 12 });
      const lid = cylinder(0.057, 0.075, 0.029, 12);
      const band = cylinder(0.137, 0.138, 0.029, 12);
      for (const x of [-0.45, -0.15, 0.15, 0.45]) {
        b.add(jar, { position: [x, 0.903, 2.869], color: 0xd2d8be });
        b.add(lid, { position: [x, 1.132, 2.869], color: 0x245782 });
        b.add(band, { position: [x, 1.006, 2.869], color: 0x22527b });
      }
      for (const side of BOTH_SIDES) {
        box(b, [1.244, 0.039, 0.025], [0, 1.018, 2.869 + side * 0.161], strap);
        for (const x of [-0.597, -0.296, 0, 0.296, 0.597]) box(b, [0.05, 0.23, 0.033], [x, 0.976, 2.869 + side * 0.161], 0xba8656);
      }
    }
    return b.build();
  });
}

/** One truck, with six wheel nodes and a countable instanced cargo load. */
export function createTruckModel(livery) {
  const root = new Object3D();
  const paint = once('paint-material', () => createStandardMaterial3D({ vertexColors: true, roughness: 0.51, metallic: 0.17 }));
  const body = new Mesh3D(bodyGeometry(livery), paint);
  body.castShadow = true;
  body.receiveShadow = true;
  root.addChild(body);

  const lamp = once('lamp-material', () => createStandardMaterial3D({ color: 0xffe6b7, emissive: 0xffdfa2, emissiveIntensity: 0.85, roughness: 0.28 }));
  const markers = once('markers-material', () => createStandardMaterial3D({ vertexColors: true, emissive: 0x682b17, emissiveIntensity: 0.5, roughness: 0.46 }));
  root.addChild(glazing());
  root.addChild(timberRails());
  root.addChild(new Mesh3D(headlampGeometry(), lamp));
  const stopLens = once('stop-lens', () => {
    const b = createGeometryBuilder3D();
    for (const s of BOTH_SIDES) panel(b, [0.158, 0.094, 0.022], [s * 0.893, 0.114, 3.341], 0x971607);
    return b.build();
  });
  // A material per truck lets following drivers brake independently.
  const stopLamp = createStandardMaterial3D({ color: 0x77150a, emissive: 0xff1601, emissiveIntensity: 0.104, roughness: 0.26 });
  root.addChild(new Mesh3D(stopLens, stopLamp));
  root.addChild(new Mesh3D(markerLampGeometry(), markers));

  // Two layers. Removing instances starts with the topmost bundles at the rear.
  // Coarse woven wraps turn with each bundle, even when a truck rolls.
  // Keep the darker folds, ties and tea seals in the vertex colours.
  const tea = once('tea-material', () => createSurfaceMaterial3D({
    surface: 'cloth', space: 'object', scale: 19, strength: .38, bump: .14,
    vertexColors: true, roughness: 0.92
  }));
  const cargo = new InstancedMesh3D(teaGeometry(), tea, TRUCK.cargoSlots);
  cargo.castShadow = true;
  const shades = [[1, 1, 1], [0.85, 0.9, 0.77], [0.99, 0.86, 0.68], [0.89, 0.96, 0.83], [0.79, 0.83, 0.71]];
  for (let i = 0; i < TRUCK.cargoSlots; i++) {
    const layer = Math.floor(i / 12);
    const row = Math.floor((i % 12) / 4);
    const col = i % 4;
    const yaw = ((i * 7) % 5 - 2) * 0.046;
    const x = -0.774 + col * 0.516 + (layer ? (col % 2 ? -0.024 : 0.024) : 0);
    cargo.setTransformAt(i, [x, 0.431 + layer * 0.399, 0.164 + row * 1.01 + layer * 0.12], [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], 1);
    const [r, g, b] = shades[(i * 7 + row) % shades.length];
    const ambient = layer ? 1 : 0.52;
    cargo.setColorAt(i, r * ambient, g * ambient, b * ambient);
  }
  root.addChild(cargo);

  const tyre = once('tyre-material', () => createStandardMaterial3D({ vertexColors: true, roughness: 0.87, metallic: 0.08 }));
  const wheels = [];
  for (const z of [TRUCK.frontAxle, ...TRUCK.rearAxles]) {
    for (const s of BOTH_SIDES) {
      const wheel = new Mesh3D(wheelGeometry(livery === LIVERIES[0]), tyre);
      wheel.castShadow = true;
      root.addChild(wheel);
      wheels.push({ node: wheel, position: [s * TRUCK.track, TRUCK.wheelY + 0.1, z], front: z === TRUCK.frontAxle });
    }
  }
  let cockpit, order;
  let carrying = false;
  const exterior = [...root.children];
  return {
    root, body, cargo, wheels, eye: DRIVER_EYE,
    // Drive the wheel pose in chassis space. Vehicle3D computes the spring
    // length and spin before world.step; parenting here avoids wheels trailing
    // the chassis by half a metre at 30 FPS.
    poseWheels(vehicle) {
      for (let i = 0; i < wheels.length; i++) {
        const { position: p, length, steered, spin } = vehicle.wheels[i];
        const node = wheels[i].node;
        node.setPosition(p[0], p[1] - length, p[2]);
        node.setRotation(0, steered ? vehicle.steering * vehicle.maxSteer : 0, 0);
        node.rotateOnAxis(SPIN, -spin);
      }
    },
    setOrder(contract) {
      carrying = contract === 'rush' || contract === 'silk';
      if (carrying) {
        const shell = dispatchCase(contract);
        if (!order) {
          order = new Mesh3D(shell, paint);
          order.castShadow = order.receiveShadow = true;
          root.addChild(order);
        } else order.geometry = shell;
      }
      if (order) order.visible = carrying && !cockpit?.root.visible;
    },
    setCockpit(on) {
      if (on && !cockpit) {
        cockpit = createCockpit();
        root.addChild(cockpit.root);
      }
      if (!cockpit) return;
      cockpit.root.visible = on;
      for (const node of exterior) node.visible = !on;
      if (order) order.visible = !on && carrying;
    },
    instruments(state, steer) {
      stopLamp.emissiveIntensity = state.braking ? 1.78 : 0.104;
      if (cockpit?.root.visible) cockpit.update(state, steer);
    }
  };
}

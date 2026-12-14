// Local craft along the caravan road. Static assemblies share a mesh, including
// the small joinery, so the render cost follows the number of landmarks in view.
import {
  createBoxGeometry3D, createCylinderGeometry3D, createGeometryBuilder3D, createSphereGeometry3D
} from '@egret/engine/world3d';

const timber = 0x4d3022, bark = 0x392722, bamboo = 0x986f39, cane = 0xbf9555,
  brass = 0xb78230, red = 0x9e2712, ink = 0x1d302d;
const shapes = new Map();
function shape(key, make) {
  if (!shapes.has(key)) shapes.set(key, make());
  return shapes.get(key);
}
function kit() {
  const b = createGeometryBuilder3D();
  const cube = shape('cube', () => createBoxGeometry3D());
  const unit = shape('bulb', () => createSphereGeometry3D({ radius: 1, widthSegments: 10, heightSegments: 6 }));
  const part = (g, color, position, scale, rotation) => b.add(g, { color, position, scale, rotation });
  return {
    build: b.build,
    bar: (color, p, size, rotation) => part(cube, color, p, size, rotation),
    oval: (color, p, size, rotation) => part(unit, color, p, size, rotation),
    rod(color, p, radius, height, taper = 1, rotation, segments = 8) {
      const g = shape(taper + '/' + segments, () => createCylinderGeometry3D({
        height: 1, radiusBottom: 1, radiusTop: taper, radialSegments: segments
      }));
      part(g, color, p, [radius, height, radius], rotation);
    }
  };
}

function lantern(k, x, y, z, r) {
  k.oval(0xcc3616, [x, y, z], [r, r * 1.31, r]);
  for (const side of [-1, 1]) {
    k.rod(brass, [x, y + side * r * 1.13, z], r * 0.57, r * 0.25);
    k.rod(0xeab83d, [x, y + side * r * 0.79, z], r * 0.84, r * 0.06);
  }
  k.rod(red, [x, y - 1.88 * r, z], r * 0.19, r * 1.27, 0.33);
}

export function gatewayDress() {
  return shape('gateway dress', () => {
    const k = kit();
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = side * (2.95 + i * 0.83), h = i === 1 ? 4.34 : 4.65;
        k.rod(timber, [x, 5.1, 0.34], 0.021, 1.84);
        lantern(k, x, h, 0.34, i === 1 ? 0.34 : 0.25);
      }
      // A pair of folded silk streamers. Keep every addition outside the middle lane.
      for (const sign of [-1, 1]) {
        const x = side * 5.36 + sign * 0.30;
        k.bar(red, [x, 3.84, 0.48], [0.26, 2.75, 0.05], [0.04, sign * 0.2, sign * 0.13]);
        k.bar(brass, [x + sign * 0.15, 2.56, 0.44], [0.27, 0.07, 0.056], [0.04, sign * 0.2, sign * 0.13]);
      }
      k.oval(0xb92816, [side * 5.36, 5.11, 0.51], [0.38, 0.36, 0.34]);
    }
    return k.build();
  });
}

function basket(k, x, y, z, full) {
  k.rod(cane, [x, y + 0.34, z], 0.27, 0.68, 1.34, undefined, 12);
  for (let j = 0; j <= 4; j++) k.rod(j % 2 ? bamboo : timber, [x, y + 0.04 + j * 0.156, z], 0.291 + j * 0.021, 0.025);
  k.oval(full ? 0x587325 : 0x382414, [x, y + 0.68, z], [0.335, full ? 0.13 : 0.01, 0.335]);
}

/** A sun awning, lattice trestle drying racks, baskets and bundles of compressed tea. */
export function teaMarket() {
  return shape('market', () => {
    const k = kit();
    for (const x of [-2.32, 2.32]) {
      for (const z of [-1.23, 1.23]) {
        k.rod(timber, [x, 1.24, z], 0.076, 3.03, 0.79);
        k.rod(cane, [x, 2.41, z], 0.09, 0.18);
      }
      k.bar(timber, [x, 2.48, 0], [0.08, 0.12, 3.4]);
      lantern(k, x, 2.07, 1.5, 0.2);
      k.rod(bark, [x, 2.44, 1.5], 0.019, 0.48);
    }
    k.bar(bark, [0, 3.29, 0], [5.86, 0.17, 0.16]);
    for (const side of [-1, 1]) {
      k.bar(ink, [0, 2.9, side * 0.87], [5.66, 0.09, 1.95], [0.43 * side, 0, 0]);
      k.bar(bamboo, [0, 2.47, side * 1.72], [5.72, 0.11, 0.12]);
      for (let j = -4; j <= 4; j++) {
        k.bar(j % 2 ? red : 0x70291e, [j * 0.61, 2.28 + (j % 2) * 0.024, side * 1.72],
          [0.6, 0.32, 0.04], [0.09, 0, Math.sin(j) * 0.016]);
      }
      k.bar(brass, [0, 2.15, side * 1.75], [5.51, 0.032, 0.03]);
      k.bar(bark, [side * 0.99, 0.43, 0.84], [0.14, 0.9, 0.51]);
      for (const x of [0.46, 1.36]) {
        k.rod(cane, [x * side, 0.96, 0.88], 0.42, 0.13, 1, undefined, 14);
        k.rod(0x64792b, [x * side, 1.03, 0.88], 0.39, 0.022, 1, undefined, 14);
      }
      basket(k, side * 2.15, -0.04, 1.72, true);
    }
    k.bar(timber, [0, 0.82, 0.85], [3.74, 0.15, 0.93]);
    basket(k, 2.95, -0.08, 0.89, false);
    basket(k, 3.09, -0.08, 1.84, true);
    return k.build();
  });
}

/** Indigo jacket, straw hat and a wicker creel. Oriented toward local +Z. */
export function teaPicker() {
  return shape('picker', () => {
    const k = kit();
    for (const side of [-1, 1]) {
      k.rod(0x19252d, [side * 0.12, 0.45, 0], 0.081, 0.81, 1.19, [side * 0.14, 0, 0]);
      k.oval(0x231d1b, [side * 0.12, 0.055, 0.05 - side * 0.05], [0.08, 0.079, 0.17]);
      k.rod(0x254752, [side * 0.237, 1.18, 0.13], 0.079, 0.4, 1, [-0.83, 0, side * 0.08]);
      k.rod(0x977351, [side * 0.23, 1.13, 0.36], 0.048, 0.27, 1, [-1.87, 0, 0]);
    }
    k.rod(0x22404e, [0, 1.04, 0.026], 0.195, 0.65, 1.1, [0.13, 0, 0]);
    k.rod(0xa23020, [0, 0.98, 0.028], 0.213, 0.079, 1);
    k.oval(0x986846, [0, 1.48, 0.11], [0.132, 0.19, 0.152]);
    k.rod(cane, [0, 1.72, 0.13], 0.39, 0.28, 0.08, [0.18, 0, 0], 16);
    k.rod(bamboo, [0, 1.59, 0.104], 0.395, 0.035, 1, [0.18, 0, 0], 16);
    basket(k, 0, 0.69, -0.38, true);
    return k.build();
  });
}

/** One section of split bamboo fencing with hand-wrapped junctions. */
export function teaFence() {
  return shape('fence', () => {
    const k = kit();
    for (const side of [-1, 1]) {
      const x = side * 1.25;
      k.rod(timber, [x, 0.44, 0], 0.097, 1.53, 0.81, [0, 0, side * 0.08], 6);
      k.rod(0xb39560, [x - side * 0.052, 1.04, 0], 0.09, 0.075, 1, undefined, 6);
    }
    for (const h of [0.38, 0.89]) {
      k.rod(bamboo, [0, h, 0.065], 0.057, 5.09, 0.86, [0, 0, 1.57], 6);
      for (const side of [-1, 1]) k.bar(0xc09a5c, [side * 1.23, h, 0.061], [0.07, 0.14, 0.15]);
    }
    return k.build();
  });
}

export function waterWheel() {
  return shape('wheel', () => {
    const k = kit();
    // Spokes in the XY plane; the axle faces the driver approaching the ford.
    const count = 24;
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count, x = Math.cos(a), y = Math.sin(a);
      k.bar(i % 2 ? timber : bamboo, [x * 2.66, y * 2.66, 0], [0.5, 0.08, 1.02], [0, 0, a + 0.35]);
      for (const z of [-0.49, 0.49]) {
        k.bar(bark, [x * 2.51, y * 2.51, z], [0.115, 0.69, 0.11], [0, 0, a]);
        if (i % 2 === 0) k.bar(timber, [x * 1.33, y * 1.33, z], [2.52, 0.087, 0.087], [0, 0, a]);
      }
    }
    k.rod(bark, [0, 0, 0], 0.205, 3.41, 1, [Math.PI / 2, 0, 0]);
    k.rod(brass, [0, 0, 1.7], 0.145, 0.12, 1, [Math.PI / 2, 0, 0]);
    return k.build();
  });
}

export function waterStand() {
  return shape('wheel stand', () => {
    const k = kit();
    for (const side of [-1, 1]) {
      for (const sign of [-1, 1]) {
        k.bar(timber, [sign * 0.83, -1.78, side * 1.42], [0.29, 4.62, 0.28], [0, 0, sign * 0.44]);
      }
      k.bar(bark, [0, -0.22, side * 1.42], [2.21, 0.23, 0.34]);
      k.bar(bamboo, [0, -1.26, side * 1.42], [2.01, 0.11, 0.32]);
      k.bar(brass, [0, -0.22, side * 1.42], [0.14, 0.27, 0.36]);
    }
    return k.build();
  });
}

/** One timber post with a red route cord and a dovetailed iron shoe. */
export function bridgeStanchion() {
  return shape('bridge stanchion', () => {
    const k = kit();
    k.bar(timber, [0, 0.58, 0], [0.145, 1.28, 0.15]);
    k.bar(ink, [0, 0.21, 0], [0.188, 0.38, 0.19]);
    k.bar(bamboo, [0, 1.08, 0], [0.17, 0.13, 0.19]);
    k.bar(red, [0, 0.94, 0], [0.17, 0.11, 0.19]);
    k.bar(cane, [0, 1.22, 0], [0.15, 0.03, 0.16]);
    return k.build();
  });
}

/** Snow depth stakes, topped by a small cap of fresh powder. */
export function snowStake() {
  return shape('snow stake', () => {
    const k = kit();
    k.bar(bark, [0, 0.62, 0], [0.16, 2.17, 0.17]);
    for (let i = 0; i < 4; i++) k.bar(i % 2 ? 0xded9c3 : 0x95210f,
      [0, 0.96 + i * 0.18, 0], [0.17, 0.18, 0.18]);
    k.bar(0xdddfe8, [0, 1.74, 0], [0.24, 0.09, 0.25]);
    k.bar(0x545252, [0.08, 0.03, 0.02], [0.78, 0.27, 0.59], [0.16, 0.4, -0.2]);
    k.bar(0xd4dbea, [0.07, 0.17, 0.04], [0.77, 0.14, 0.58], [0.11, 0.31, -0.2]);
    return k.build();
  });
}

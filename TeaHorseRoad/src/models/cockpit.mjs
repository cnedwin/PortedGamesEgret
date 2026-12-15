// Interior cutaway of the lead lorry. The original glTF cab is sealed, so
// only the driver's camera uses this open shell. No second camera/render pass.
import {
  Mesh3D, Object3D, createBoxGeometry3D, createCylinderGeometry3D,
  createGeometryBuilder3D, createStandardMaterial3D, createTorusGeometry3D
} from '@egret/engine/world3d';

export const DRIVER_EYE = Object.freeze([-0.39, 1.41, -1.03]);
const iron = 0x2f3f3b, rubber = 0x222d2b, brass = 0xb38344, enamel = 0x2c4e46;
const oxblood = 0x893025, ochre = 0xd49752, ivory = 0xf5dfba;
const front = [Math.PI / 2, 0, 0];

export function createCockpit() {
  const root = new Object3D();
  const unit = createBoxGeometry3D();
  const paint = createStandardMaterial3D({ vertexColors: true, roughness: 0.7, metallic: 0.17, emissive: 0x18201e, emissiveIntensity: 0.45 });
  const b = createGeometryBuilder3D();
  const box = (scale, position, color, rotation) => b.add(unit, { scale, position, color, rotation });
  function disc(r, h, position, color, rotation = front, segments = 20) {
    b.add(createCylinderGeometry3D({ radiusTop: r, radiusBottom: r, height: h, radialSegments: segments }), { position, rotation, color });
  }
  function flush(position = [0, 0, 0]) {
    const mesh = new Mesh3D(b.build(), paint);
    mesh.setPosition(...position);
    root.addChild(mesh);
    return mesh;
  }

  // Curved bonnet with a raised centre seam, louvres and a brass sight.
  const hood = createCylinderGeometry3D({
    radiusTop: 0.71, radiusBottom: 0.84, height: 1.94, radialSegments: 36
  });
  b.add(hood, { position: [0, 0.58, -2.69], rotation: [-Math.PI / 2, 0, 0], scale: [1, 1, 0.35], color: oxblood });
  box([0.027, 0.014, 1.92], [0, 0.859, -2.69], brass, [-0.024, 0, 0]);
  disc(0.015, 0.11, [0, 0.87, -3.54], brass, [0, 0, 0], 8);
  b.add(createTorusGeometry3D({ radius: 0.048, tube: 0.009, radialSegments: 5, tubularSegments: 14 }), { position: [0, 0.959, -3.54], color: ochre });
  for (const s of [-1, 1]) {
    for (let n = 0; n < 4; n++) box([0.18, 0.012, 0.032], [s * 0.398, 0.84 - n * 0.004, -2.03 - n * 0.15], iron, [0, 0, -s * 0.195]);
    box([0.256, 0.273, 1.94], [s * 0.824, 0.431, -2.557], oxblood);
    box([0.279, 0.032, 0.586], [s * 0.826, 0.562, -3.096], iron);

    // Door top, windscreen pillars, fixed rubber and the parked wiper blades.
    box([0.057, 0.79, 0.106], [s * 0.989, 1.39, -1.752], enamel, [0.185, 0, 0]);
    box([0.026, 0.79, 0.043], [s * 0.954, 1.39, -1.739], iron, [0.185, 0, 0]);
    box([0.12, 0.15, 1.4], [s * 1.0, 1.004, -1.104], enamel);
    box([0.052, 0.021, 1.4], [s * 0.943, 1.06, -1.105], brass);
    box([0.586, 0.015, 0.015], [s * 0.462, 1.126, -1.867], rubber, [0, 0, s * 0.079]);
    box([0.38, 0.012, 0.01], [s * 0.61, 1.11, -1.853], iron, [0, 0, -s * 0.165]);
    box([0.115, 0.018, 0.012], [s * 0.499, 1.14, -1.854], iron, [0, 0, s * 0.079]);
  }
  box([2.2, 0.138, 1.38], [0, 1.77, -1.074], iron);
  box([1.98, 0.071, 0.095], [0, 1.706, -1.709], rubber);
  box([1.98, 0.014, 0.044], [0, 1.676, -1.707], brass);
  box([0.025, 0.635, 0.034], [0, 1.389, -1.769], iron, [0.185, 0, 0]);
  box([0.006, 0.62, 0.012], [0, 1.389, -1.749], brass, [0.185, 0, 0]);

  // Rolled enamel dash, radio grille, glovebox and brass fasteners.
  box([2.1, 0.87, 0.168], [0, 0.609, -1.863], enamel);
  box([2.08, 0.04, 0.171], [0, 1.062, -1.856], iron);
  box([1.986, 0.012, 0.024], [0, 1.043, -1.776], brass);
  box([1.99, 0.018, 0.036], [0, 1.085, -1.794], rubber);
  box([1.237, 0.144, 0.074], [-0.282, 0.943, -1.761], iron);
  box([0.64, 0.209, 0.038], [0.575, 0.894, -1.732], iron);
  box([0.613, 0.18, 0.044], [0.575, 0.895, -1.723], enamel);
  box([0.129, 0.012, 0.046], [0.57, 0.954, -1.696], brass);
  for (let i = 0; i < 9; i++) box([0.01, 0.057, 0.019], [0.019 + i * 0.02, 0.96, -1.724], rubber);
  for (const x of [-0.899, -0.795, 0.02, 0.165]) {
    disc(0.028, 0.05, [x, 0.887, -1.732], rubber);
    disc(0.017, 0.008, [x, 0.887, -1.701], brass);
  }

  // Twin mechanical gauges and a smaller oil-pressure dial.
  const gaugeY = 0.979, gaugeZ = -1.726;
  for (const [x, size] of [[-0.535, 0.093], [-0.277, 0.093], [-0.097, 0.048]]) {
    disc(size + 0.016, 0.067, [x, gaugeY, gaugeZ], iron, front, 28);
    disc(size + 0.006, 0.011, [x, gaugeY, gaugeZ + 0.037], brass, front, 28);
    disc(size, 0.015, [x, gaugeY, gaugeZ + 0.039], rubber, front, 28);
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24 - 0.5) * 4.48;
      box([size * 0.03, size * (i % 4 ? 0.074 : 0.176), 0.003],
        [x - Math.sin(a) * size * 0.839, gaugeY + Math.cos(a) * size * 0.839, gaugeZ + 0.05], i < 21 ? ivory : 0xcd4f2a, [0, 0, a]);
    }
    disc(size * 0.095, 0.01, [x, gaugeY, gaugeZ + 0.056], ochre, front, 8);
    if (size < 0.05) box([0.003, 0.04, 0.004], [x - 0.004, gaugeY + 0.014, gaugeZ + 0.054], ochre, [0, 0, 0.3]);
  }
  flush();

  // Rosewood steering wheel and cast metal spokes. All driven pieces use
  // transforms; no geometry/texture allocations during a frame.
  b.add(createTorusGeometry3D({ radius: 0.199, tube: 0.018, radialSegments: 8, tubularSegments: 44 }), { color: 0x472418 });
  b.add(createTorusGeometry3D({ radius: 0.197, tube: 0.002, radialSegments: 4, tubularSegments: 44 }), { position: [0, 0, 0.017], color: brass });
  // Pale binding at twelve o'clock stays readable as the driver turns.
  for (const a of [-0.108, 0, 0.108]) {
    box([0.012, 0.044, 0.04], [-0.199 * Math.sin(a), 0.199 * Math.cos(a), 0.001], a ? brass : ivory, [0, 0, a]);
  }
  for (const a of [-1.37, 1.37, Math.PI]) {
    const x = -Math.sin(a), y = Math.cos(a);
    box([0.033, 0.18, 0.018], [0.122 * x, 0.122 * y, 0], iron, [0, 0, a]);
    box([0.006, 0.162, 0.011], [0.128 * x, 0.128 * y, 0.006], brass, [0, 0, a]);
  }
  disc(0.059, 0.053, [0, 0, 0.003], rubber);
  disc(0.047, 0.017, [0, 0, 0.027], brass);
  disc(0.038, 0.02, [0, 0, 0.03], oxblood);
  const wheel = flush([DRIVER_EYE[0], 0.939, -1.431]);
  const needles = [-0.535, -0.277].map(x => {
    box([0.0072, 0.083, 0.003], [0, 0.028, 0], 0xfe9129);
    return flush([x, gaugeY, gaugeZ + 0.054]);
  });

  // A brass pack bell on a braided red cord in the passenger's corner.
  disc(0.002, 0.097, [0, -0.048, 0], 0x7e2216, [0, 0, 0], 5);
  disc(0.009, 0.012, [0, -0.079, 0], 0xa33118, [0, 0, 0], 7);
  b.add(createCylinderGeometry3D({ radiusTop: 0.013, radiusBottom: 0.023, height: 0.03, radialSegments: 10 }),
    { position: [0, -0.105, 0], color: brass });
  disc(0.026, 0.005, [0, -0.121, 0], ochre, [0, 0, 0], 10);
  disc(0.006, 0.008, [0, -0.125, 0], iron, [0, 0, 0], 6);
  const bell = flush([0.127, 1.688, -1.659]);
  return {
    root,
    update(state, steer) {
      wheel.setRotation(-0.34, 0, steer * 2.28);
      const speed = Math.abs(state.kmh);
      needles[0].setRotation(0, 0, 2.24 - 4.48 * Math.min(1, speed / 80));
      needles[1].setRotation(0, 0, 1.76 - 1.9 * Math.abs(state.pedal) - Math.min(1.47, speed / 44));
      bell.setRotation(0, 0, -steer * Math.min(0.52, speed / 85));
    }
  };
}

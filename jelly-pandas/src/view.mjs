// Everything drawn: the island and sea, the pandas, the candy horde as
// instanced meshes, the toys' shots, sprinkles, props and effects. The view
// reads the simulation each frame and turns its events into particles.
import {
  InstancedMesh3D,
  frustumIntersectsSphere,
  Mesh3D,
  Texture3D,
  createAmbientLight3D,
  createBoxGeometry3D,
  createCapsuleGeometry3D,
  createConeGeometry3D,
  createCylinderGeometry3D,
  createDirectionalLight3D,
  createGeometry3D,
  createGradientCubeTexture3D,
  createHemisphereLight3D,
  createOctahedronGeometry3D,
  createParticleEmitter3D,
  createTrail3D,
  createWater3D,
  quatFromEuler,
  createPlaneGeometry3D,
  createRingGeometry3D,
  createSphereGeometry3D,
  createStandardMaterial3D,
  createTorusGeometry3D,
  createUnlitMaterial3D,
} from '@egret/engine/world3d';
import { ENEMIES, SKINS } from './data.mjs';
import { ISLAND, groundHeight } from './island.mjs';
import { buildShape, createPanda, linear } from './panda.mjs';
import { createWind } from './wind.mjs';
import { createParade, createFestival, createSweetTin, createPrizeLantern, createLanternHalo } from './festival.mjs';
import { FESTIVAL } from './lantern-run.mjs';
import { createGardenTexture, paintGarden } from './garden.mjs';

const rgb = (hex) => [linear(((hex >> 16) & 255) / 255), linear(((hex >> 8) & 255) / 255), linear((hex & 255) / 255)];
const lin = (color) => color.map(linear);
const quat = [0, 0, 0, 1],
  position = [0, 0, 0],
  scale = [1, 1, 1];
const yawQuat = (angle) => {
  quat[0] = 0;
  quat[1] = Math.sin(angle / 2);
  quat[2] = 0;
  quat[3] = Math.cos(angle / 2);
  return quat;
};
const IDENTITY = [0, 0, 0, 1];
/** Layer for small things that are left out of the water's mirror image. */
const DETAIL = 2;

// Shared low-detail primitives the shapes below are assembled from.
const sphere = createSphereGeometry3D({ radius: 1, widthSegments: 12, heightSegments: 8 });
const fineSphere = createSphereGeometry3D({ radius: 1, widthSegments: 20, heightSegments: 12 });
const cylinder = createCylinderGeometry3D({ radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 14 });
const cone = createConeGeometry3D({ radius: 1, height: 1, radialSegments: 12 });
const box = createBoxGeometry3D({ width: 1, height: 1, depth: 1 });
// Coarser versions for things only ever seen small: eyes, stems and shots.
const bead = createSphereGeometry3D({ radius: 1, widthSegments: 7, heightSegments: 4 });
const puff = createSphereGeometry3D({ radius: 1, widthSegments: 10, heightSegments: 6 });
const shot = createSphereGeometry3D({ radius: 1, widthSegments: 9, heightSegments: 6 });
const stem = createCylinderGeometry3D({ radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 5 });
const torus = createTorusGeometry3D({ radius: 1, tube: 0.42, radialSegments: 10, tubularSegments: 20 });
const WHITE = [1, 1, 1],
  DARK = [0.06, 0.06, 0.09],
  PINK = [1, 0.55, 0.65];
/** Two eyes on a face that looks along +Z. */
const eyes = (y, z, gap, size) => [
  [bead, [-gap, y, z], [size, size * 1.2, size * 0.6], WHITE],
  [bead, [gap, y, z], [size, size * 1.2, size * 0.6], WHITE],
  [bead, [-gap, y, z + size * 0.45], size * 0.55, DARK],
  [bead, [gap, y, z + size * 0.45], size * 0.55, DARK],
];

/** One shape per candy kind, sized for a radius of 0.5 and standing on y = 0. */
function enemyShapes() {
  const petal = createSphereGeometry3D({ radius: 1, widthSegments: 5, heightSegments: 3 });
  // Paint the features into the existing instanced geometry. Vertex colours
  // get multiplied by the candy tint, so lift the tiny sugar glints first.
  const candyFace = (y, z, gap, size, surprised = false) => [
    ...eyes(y, z, gap, size).map(([shape, at, extent, color], index) => {
      if (index < 2) return [shape, at, extent, [1.24, 1.75, 1.66]];
      return [shape, at, [size * 0.77, size * 0.88, size * 0.34], color];
    }),
    ...[-1, 1].map((side) => [
      petal,
      [side * gap - size * 0.23, y + size * 0.41, z + size * 0.761],
      size * 0.26,
      [1.7, 2.5, 2.1],
    ]),
    [bead, [0, y - size * 1.27, z + size * 0.51], [size * 0.57, size * (surprised ? 0.72 : 0.4), size * 0.36], 0x451435],
  ];
  const sugar = [1.35, 2.13, 1.81];
  return {
    gumdrop: buildShape([
      [sphere, [0, 0.392, 0], [0.509, 0.536, 0.509], WHITE],
      [sphere, [0, 0.111, 0], [0.527, 0.153, 0.527], [0.96, 0.77, 0.83]],
      [bead, [-0.187, 0.809, 0.235], [0.099, 0.038, 0.059], sugar, [0.47, 0, 0.43]],
      ...candyFace(0.524, 0.466, 0.173, 0.112, true),
    ]),
    bean: buildShape([
      [
        createCapsuleGeometry3D({ radius: 0.5, height: 0.78, radialSegments: 10, capSegments: 3 }),
        [0, 0.542, 0],
        [0.858, 0.688, 0.764],
        WHITE,
        [0, 0, 0.35],
      ],
      [bead, [0.074, 0.996, 0.17], [0.105, 0.04, 0.06], sugar, [0.49, 0, 0.61]],
      ...candyFace(0.631, 0.351, 0.149, 0.102),
    ]),
    corn: buildShape([
      [cylinder, [0, 0.16, 0], [0.5, 0.32, 0.5], [1, 0.82, 0.1]],
      [
        createCylinderGeometry3D({ radiusTop: 0.62, radiusBottom: 1, height: 1, radialSegments: 12 }),
        [0, 0.52, 0],
        [0.5, 0.4, 0.5],
        [1, 0.5, 0.08],
      ],
      [puff, [0, 0.724, 0], [0.317, 0.396, 0.317], [1.19, 1.51, 2.95]],
      ...candyFace(0.511, 0.403, 0.15, 0.104),
      ...[-1, 1].map((side) => [petal, [side * 0.169, 0.667, 0.301], [0.125, 0.048, 0.048], DARK, [0, 0, side * 0.42]]),
    ]),
    pop: buildShape([
      [stem, [0, 0.35, 0], [0.06, 0.7, 0.06], [0.95, 0.95, 0.95]],
      [cylinder, [0, 1.05, 0], [0.55, 0.2, 0.55], WHITE, [Math.PI / 2, 0, 0]],
      [torus, [0, 1.05, 0.1], [0.3, 0.3, 0.12], [1, 1, 0.7]],
      [bead, [0, 1.563, 0], [0.166, 0.119, 0.148], [1, 0.37, 0.42]],
      ...candyFace(1.111, 0.154, 0.18, 0.112, true),
    ]),
    floss: buildShape([
      [cone, [0, 0.22, 0], [0.12, 0.5, 0.12], [0.9, 0.85, 0.7], [Math.PI, 0, 0]],
      [puff, [0, 0.72, 0], 0.42, WHITE],
      [puff, [0.3, 0.6, 0.05], 0.3, WHITE],
      [puff, [-0.3, 0.62, 0], 0.3, WHITE],
      [puff, [0.05, 1, -0.05], 0.3, WHITE],
      ...candyFace(0.747, 0.389, 0.154, 0.1),
    ]),
    mint: buildShape([
      [cylinder, [0, 0.5, 0], [0.5, 0.22, 0.5], WHITE, [Math.PI / 2, 0, 0]],
      ...[0, 1, 2, 3].map((i) => [
        box,
        [Math.cos((i * Math.PI) / 2 + 0.4) * 0.3, 0.5 + Math.sin((i * Math.PI) / 2 + 0.4) * 0.3, 0],
        [0.24, 0.1, 0.24],
        [0.9, 0.12, 0.2],
        [0, 0, (i * Math.PI) / 2 + 0.4],
      ]),
      ...candyFace(0.532, 0.127, 0.142, 0.093, true),
    ]),
    mallow: buildShape([
      [cylinder, [0, 0.5, 0], [0.5, 0.78, 0.5], WHITE],
      [puff, [0, 0.9, 0], [0.5, 0.16, 0.5], WHITE],
      [puff, [0, 0.12, 0], [0.5, 0.16, 0.5], WHITE],
      ...[-1, 1].flatMap((side) => [
        [puff, [side * 0.229, 1.071, 0], [0.113, 0.232, 0.091], WHITE, [0, 0, -side * 0.2]],
        [bead, [side * 0.235, 1.12, 0.065], [0.069, 0.139, 0.053], PINK, [0, 0, -side * 0.2]],
      ]),
      ...candyFace(0.588, 0.474, 0.174, 0.11),
      [bead, [-0.3, 0.45, 0.42], [0.08, 0.05, 0.03], PINK],
      [bead, [0.3, 0.45, 0.42], [0.08, 0.05, 0.03], PINK],
    ]),
  };
}
/** Boss shapes, sized for a radius of 1. */
function bossShapes() {
  const cakeTier = createCylinderGeometry3D({ radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 32 });
  const gold = 0xffb41b,
    ruby = 0xca1832,
    jade = 0x009984,
    cocoa = 0x4a1925;
  const faces = (y, z, gap, size) => [
    ...eyes(y, z, gap, size).map(([, at, scale, tint], i) => [
      puff,
      at,
      i < 2 ? scale : [size * 0.71, size * 0.82, size * 0.56],
      tint,
    ]),
    ...[-1, 1].flatMap((side) => [
      [bead, [side * gap - size * 0.22, y + size * 0.32, z + size * 0.947], 0.032, WHITE],
      [puff, [side * gap, y + size * 1.1, z + 0.012], [size * 1.24, 0.05, 0.065], cocoa, [0, 0, side * 0.34]],
    ]),
  ];
  const pearls = (count, y, radius, size, tint) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i * Math.PI * 2) / count;
      return [bead, [Math.cos(a) * radius, y, Math.sin(a) * radius], size, tint];
    });
  const candles = [0, 1, 2, 3, 4].flatMap((i) => {
    const a = (i / 5) * 6.28;
    return [
      [stem, [Math.cos(a) * 0.25, 1.78, Math.sin(a) * 0.25], [0.035, 0.24, 0.035], [0.5, 0.8, 1]],
      [bead, [Math.cos(a) * 0.25, 1.94, Math.sin(a) * 0.25], [0.05, 0.08, 0.05], [3, 1.6, 0.3]],
    ];
  });
  return {
    pudding: buildShape([
      [
        createCylinderGeometry3D({ radiusTop: 0.62, radiusBottom: 1, height: 1, radialSegments: 20 }),
        [0, 0.5, 0],
        [1, 1, 1],
        [1, 0.8, 0.35],
      ],
      [cylinder, [0, 1.04, 0], [0.64, 0.1, 0.64], [0.45, 0.2, 0.05]],
      [puff, [0, 1.099, 0], [0.56, 0.225, 0.56], ruby],
      [sphere, [0, 1.352, 0], 0.127, gold],
      [bead, [0, 1.146, 0.544], 0.109, jade],
      ...pearls(16, 1.075, 0.605, 0.064, gold),
      ...faces(0.617, 0.747, 0.24, 0.166),
      ...[-1, 1].map((side) => [puff, [side * 0.188, 0.327, 0.864], [0.215, 0.069, 0.079], cocoa, [0, 0, -side * 0.22]]),
    ]),
    donut: buildShape([
      [
        createTorusGeometry3D({ radius: 0.68, tube: 0.34, radialSegments: 12, tubularSegments: 28 }),
        [0, 1, 0],
        [1, 1, 1],
        [0.86, 0.6, 0.32],
      ],
      [
        createTorusGeometry3D({ radius: 0.68, tube: 0.3, radialSegments: 10, tubularSegments: 28 }),
        [0, 1, 0.1],
        [1, 1, 0.9],
        [1, 0.5, 0.72],
      ],
      ...[0, 1, 3, 4, 5, 6, 7].map((i) => [
        box,
        [Math.cos(i * 0.785) * 0.68, 1 + Math.sin(i * 0.785) * 0.68, 0.4],
        [0.16, 0.05, 0.05],
        [
          [1, 1, 0.3],
          [0.3, 0.9, 1],
          [1, 1, 1],
          [0.5, 1, 0.4],
        ][i % 4],
        [0, 0, i * 1.3],
      ]),
      ...[-1, 1].flatMap((side) => [
        [puff, [side * 0.61, 1.799, 0], [0.195, 0.198, 0.134], ruby],
        [puff, [side * 0.605, 1.797, 0.093], [0.119, 0.131, 0.077], gold],
        [puff, [side * 0.293, 1.7, 0.313], [0.225, 0.218, 0.083], ruby],
      ]),
      [puff, [0, 1.96, 0.033], [0.124, 0.132, 0.13], jade],
      [puff, [0, 1.532, 0.37], [0.148, 0.083, 0.067], cocoa],
      ...faces(1.715, 0.384, 0.273, 0.134),
    ]),
    cake: buildShape([
      [cakeTier, [0, 0.32, 0], [1, 0.64, 1], [1, 0.93, 0.8]],
      [cakeTier, [0, 0.67, 0], [1.03, 0.1, 1.03], [1, 0.55, 0.7]],
      [cakeTier, [0, 0.98, 0], [0.74, 0.56, 0.74], [1, 0.93, 0.8]],
      [cakeTier, [0, 1.28, 0], [0.77, 0.09, 0.77], [0.55, 0.3, 0.15]],
      [cylinder, [0, 1.5, 0], [0.46, 0.4, 0.46], [1, 0.93, 0.8]],
      [cylinder, [0, 1.7, 0], [0.48, 0.06, 0.48], [1, 1, 1]],
      ...candles,
      ...pearls(28, 0.64, 0.965, 0.104, 0xffa3ad),
      ...pearls(20, 1.301, 0.693, 0.087, gold),
      ...pearls(10, 1.691, 0.43, 0.076, ruby),
      ...[-1, 1].flatMap((side) => [
        [puff, [side * 0.595, 1.525, 0], [0.295, 0.104, 0.116], cocoa, [0, 0, side * 0.21]],
        [bead, [side * 0.838, 1.577, 0], 0.083, gold],
      ]),
      [puff, [0, 1.507, 0.46], [0.146, 0.14, 0.08], ruby],
      [bead, [0, 1.507, 0.533], 0.072, gold],
      ...faces(0.983, 0.72, 0.239, 0.143),
      [puff, [0, 0.817, 0.743], [0.103, 0.06, 0.034], cocoa],
    ]),
  };
}

/** A soft round dot for particles. */
function dotTexture() {
  const size = 32,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5) / 15.5,
        a = Math.max(0, 1 - d * d);
      data.set([255, 255, 255, 255 * a], (y * size + x) * 4);
    }
  return new Texture3D({ width: size, height: size, data });
}

const clamp01 = (value) => Math.max(0, Math.min(1, value));

/** Read the existing wind-up and leap state. These are render cues, never new attack rules. */
export function describeHazardCue(enemy) {
  if (enemy.dead) return undefined;
  if (enemy.boss && enemy.leap && enemy.air) {
    // The ring follows the airborne boss's shadow; it does not predict a landing point.
    return { kind: 'hop', radius: 7.5, progress: clamp01((enemy.airT ?? 0) / 1.1) };
  }
  if (enemy.mode !== 1) return undefined;
  const progress = (duration) => clamp01(1 - Math.max(0, enemy.modeT) / duration);
  const direction = (dx, dz) => {
    const length = Math.hypot(dx, dz);
    return length > 0 ? { dx: dx / length, dz: dz / length } : { dx: 0, dz: 0 };
  };
  // Peppermint's blast in sim.mjs tests a horizontal distance of 3.2 metres.
  if (enemy.def.bomb) return { kind: 'bomb', radius: 3.2, progress: progress(0.8) };
  // Candy corn commits its direction at the start of its 0.55 s wind-up.
  if (enemy.def.dash) return {
    kind: 'dash', radius: enemy.r + 0.65, progress: progress(0.55), ...direction(enemy.dirX, enemy.dirZ),
  };
  if (enemy.boss && enemy.def.attack === 'charge') {
    // The donut chooses a final direction only when its 0.9 s wind-up ends.
    // Its visible arrows therefore track the current target, rather than promising a path.
    const target = enemy.target;
    return {
      kind: 'charge', radius: enemy.r + 0.8, progress: progress(0.9),
      ...direction(target ? target.x - enemy.x : 0, target ? target.z - enemy.z : 0),
    };
  }
  return undefined;
}

// A friendly bowling ball travelling back at a low camera can fill the
// screen. Project it onto the panda-to-eye segment and contract just its
// picture as it crosses the silhouette. The physical radius never changes.
export function bowlingVisibility(shot,panda,eye) {
  if(!eye||!panda)return 1;
  const y=panda.y+.92;
  const dx=eye[0]-panda.x, dy=eye[1]-y, dz=eye[2]-panda.z;
  const x=shot.x-panda.x, h=shot.y-y, z=shot.z-panda.z;
  const t=(x*dx+h*dy+z*dz)/Math.max(.01,dx*dx+dy*dy+dz*dz);
  if(t<=0||t>=1.1)return 1;
  const distance=Math.hypot(x-t*dx,h-t*dy,z-t*dz);
  const gap=distance-.87*Math.max(0,1-t);
  const k=clamp01(gap/Math.max(.05,shot.r));
  return k*k*(3-2*k);
}

/** A white candy-star texture; the native emitter still supplies its tint and lifetime. */
function sparkleTexture() {
  const size=48,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const dx=(x-(size-1)/2)/(size/2),dy=(y-(size-1)/2)/(size/2);
    const angle=Math.atan2(dy,dx),radius=Math.hypot(dx,dy);
    const outline=.18+.64*Math.pow(Math.abs(Math.cos(angle*2)),7);
    const point=clamp01((outline-radius)*11),halo=Math.max(0,1-radius/.9)*.17;
    data.set([255,255,255,Math.round(255*Math.max(point,halo))],(y*size+x)*4);
  }
  return new Texture3D({width:size,height:size,data},{name:'Candy star'});
}

// Matrix updates and colour updates have separate revision counters in 7.2.6.
// Compare the exact float32 value in the packed slot, including reorderings.
function setTint(mesh,index,r,g,b) {
  const colors=mesh.instanceColors, offset=index*mesh.instanceColorSize;
  if(colors && colors[offset]===Math.fround(r) && colors[offset+1]===Math.fround(g) && colors[offset+2]===Math.fround(b))return;
  mesh.setColorAt(index,r,g,b);
}

/**
 * Fill `scene` with the island and everything that moves on it. Options:
 * `jelly` (see-through pandas), `shadowSize`, `reflect` and `reflectionSize`.
 */
export function createView(scene, options = {}) {
  const jelly = options.jelly ?? true;
  // `shake` and `freeze` are requests to the frame loop: camera shake strength and seconds of hit-stop.
  const view = { pandas: [], bossNodes: new Map(), rings: [], time: 0, shake: 0, freeze: 0, jelly };

  // ---- sky, light, island, sea -------------------------------------------------------
  const sky = createGradientCubeTexture3D([42, 130, 245], [152, 226, 255], [136, 167, 175], 64);
  scene.background = sky;
  scene.environment = sky;
  scene.environmentIntensity = 0.43;
  scene.fog = { kind: 'linear', color: [0.68, 0.83, 1], near: 44, far: 172 };
  scene.addChild(createHemisphereLight3D({ color: 0xd3eeff, groundColor: 0xb98bb2, intensity: 0.58 }));
  scene.addChild(createAmbientLight3D({ intensity: 0.075 }));
  const sun = createDirectionalLight3D({ color: 0xffe7bd, intensity: 1.72, castShadow: true });
  sun.setPosition(-25, 26, 12).lookAt(0, 0, 0);
  Object.assign(sun.shadow, { cascades: 2, cascadeDistance: 48, mapSize: options.shadowSize ?? 2048 });
  scene.addChild(sun);

  /** Add the island mesh; the same geometry is the collision shape in the simulation. */
  let island;
  view.attachIsland = (geometry) => {
    paintGarden(geometry);
    if(island) {
      island.geometry=geometry;
      return island;
    }
    island = new Mesh3D(geometry, createStandardMaterial3D({
      color: 0xffffff, map:createGardenTexture(options.gardenPixels), vertexColors: true, roughness: 0.9,
    }));
    island.name='Jade court and meadow';
    island.castShadow = false;
    island.receiveShadow = true;
    scene.addChild(island);
    return island;
  };
  // The sea: the engine's water surface, with waves, a see-through shallows and an optional mirror image.
  const sea = createWater3D({
    width: 520,
    depth: 520,
    segments: 104,
    color: 0x209cb2,
    deepColor: 0x0b607e,
    depthFade: 5.5,
    foamWidth: 0.67,
    caustics: 0.37,
    rippleStrength: 0.071,
    rippleLength: 1.36,
    roughness: 0.13,
    amplitude: 0.1,
    wavelength: 10,
    clarity: 0.78,
    reflectionSize: options.reflectionSize ?? 512,
  });
  const mirror = sea.reflection?.texture;
  if (sea.reflection) {
    // The mirror image is small and rippled: it needs neither shadows nor the island's small details.
    sea.reflection.interval = 2;
    sea.reflection.shadows = false;
    sea.reflection.layerMask = ~DETAIL;
  }
  sea.setPosition(0, ISLAND.sea, 0);
  scene.addChild(sea);
  view.water = sea;
  view.reflect = true;
  /** Turn the water's mirror image on or off. */
  view.setReflect = (on) => {
    if (view.reflect === on) return;
    view.reflect = on;
    sea.material.reflectionMap = on ? mirror : undefined;
    sea.material.touch();
    if(on)sea.reflection?.invalidate();
  };
  /** Draw the mirror image the water shows; call before the main view is drawn. */
  view.renderReflection = (renderer, camera, preparePanda = false) => {
    if (!view.reflect || !mirror) return;
    if (!preparePanda) {
      sea.renderReflection(renderer, scene, camera);
      return;
    }

    // The title mirror can cull the panda's face. Exercise those shader variants
    // in the existing reflection pass with zero-area triangles and shared assets.
    const samples = new Map();
    for (const mesh of view.pandas[0].jelly.meshes) {
      const { geometry, material } = mesh;
      if (material.map || material.transmission > 0) continue;
      const key = material.shading + '/' + material.alphaMode;
      if (samples.has(key)) continue;
      const sample = new Mesh3D(geometry, material);
      sample.setScale(0);
      sample.layers = mesh.layers;
      sample.castShadow = false;
      sample.frustumCulled = false;
      samples.set(key, sample);
    }
    try {
      for (const mesh of samples.values()) scene.addChild(mesh);
      sea.reflection?.invalidate();
      sea.renderReflection(renderer, scene, camera);
    } finally {
      for (const mesh of samples.values()) mesh.removeFromParent();
    }
  };
  const seaBed = new Mesh3D(createPlaneGeometry3D({ width: 600, height: 600 }), createUnlitMaterial3D({ color: 0x197aa8 }));
  seaBed.castShadow = false;
  seaBed.setRotation(-Math.PI / 2, 0, 0);
  seaBed.setPosition(0, -4.6, 0);
  scene.addChild(seaBed);

  const camera=scene.children.find(node=>node.viewProjectionMatrix);
  // These instanced meshes have no per-instance frustum test in the renderer.
  // Keep the silhouette and its entire potential ground shadow. For the latter,
  // enclose the sun ray as far as the sea in a second conservative sphere.
  const bounds = [0,0,0,0];
  function visible(x,y,z,r,shadow) {
    if (!camera?.frustum) return true;
    bounds[0]=x; bounds[1]=y; bounds[2]=z; bounds[3]=r;
    if (frustumIntersectsSphere(camera.frustum,bounds)) return true;
    if (!shadow) return false;
    const fall = .5 * Math.max(0,y+r-ISLAND.sea);
    bounds[0]+=fall*25/26; bounds[1]-=fall; bounds[2]-=fall*12/26;
    bounds[3]+=fall*1.47;
    return frustumIntersectsSphere(camera.frustum,bounds);
  }
  // A candy's shadow sweeps its entire bounding sphere along the directional sun.
  // Keep the unbounded ray, not just the portion above the water. Intersect the
  // valid ray intervals for all six planes, including a guard for shadow filtering.
  function candyVisible(x,y,z,r) {
    // At the 48 m far split, 1024 texels and the default PCF kernel,
    // the 0.75 m margin covers the footprint up to 72 degrees at 3:1.
    // Keep the existing broad visibility result for wider projections.
    if(!camera?.frustum||camera.customProjection||camera.fov>72||camera.aspect>3||sun.shadow.mapSize<1024)return true;
    const planes=camera.frustum;
    let near=0,far=Infinity;
    for(let i=0;i<24;i+=4){
      const a=planes[i],b=planes[i+1],c=planes[i+2];
      const distance=a*x+b*y+c*z+planes[i+3]+r+.75;
      const travel=a*25-b*26-c*12;
      if(travel>.001){
        if(distance<0)near=Math.max(near,-distance/travel);
      }else if(travel<-.001)far=Math.min(far,-distance/travel);
      if(far<near)return false;
    }
    return true;
  }
  const wind = createWind();
  const festival = createFestival(scene, wind, sea, camera);
  const pushers = [];

  // ---- candy horde: one instanced mesh per kind -------------------------------------------
  const shapes = enemyShapes(),
    bosses = bossShapes();
  const hordeMaterial = createStandardMaterial3D({ color: 0xffffff, vertexColors: true, roughness: 0.35 });
  const horde = ENEMIES.map((def) => {
    const mesh = new InstancedMesh3D(shapes[def.key], hordeMaterial, 320);
    mesh.castShadow = true;
    mesh.layers = DETAIL;
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.setColorAt(0, 1, 1, 1);
    scene.addChild(mesh);
    const sphere=mesh.geometry.boundingSphere;
    return { mesh, tint: rgb(def.color), def, sphere, axisOffset:Math.hypot(sphere[0],sphere[2]) };
  });
  const crownShape = buildShape([
    [cylinder, [0, 0.08, 0], [0.3, 0.16, 0.3], [1, 0.82, 0.15]],
    ...[0, 1, 2, 3, 4].map((i) => [
      cone,
      [Math.cos(i * 1.257) * 0.26, 0.28, Math.sin(i * 1.257) * 0.26],
      [0.08, 0.26, 0.08],
      [1, 0.9, 0.3],
    ]),
  ]);
  /** An instanced mesh that starts empty and is refilled every frame. */
  const instanced = (geometry, material, capacity, shadow = false) => {
    const mesh = new InstancedMesh3D(geometry, material, capacity);
    mesh.castShadow = shadow;
    mesh.layers = DETAIL;
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.setColorAt(0, 1, 1, 1);
    scene.addChild(mesh);
    return mesh;
  };
  const parade=createParade(scene,instanced,camera);
  // Lazy lamp and footprint streams never draw during campaign.
  let prizes, halos;
  const slopes=Array.from({length:FESTIVAL.length},()=>({x:NaN,z:NaN,rotation:[0,0,0,1]}));
  function resetLanterns() {
    if(prizes)prizes.count=halos.count=0;
  }
  function showLanterns(run,time) {
    if(!run?.trail.length) {
      resetLanterns();
      return;
    }
    if(!prizes){
      prizes=instanced(createPrizeLantern(),createStandardMaterial3D({
        color:0xffffff,vertexColors:true,roughness:.29,side:'double',
      }),FESTIVAL.length);
      halos=instanced(createLanternHalo(),createUnlitMaterial3D({
        color:0xffffff,vertexColors:true,side:'double',
      }),FESTIVAL.length);
      prizes.name='Rush silk lanterns';
      halos.name='Rush gold star guides';
    }
    const count=Math.min(run.trail.length,prizes.capacity);
    for(let i=0;i<count;i++){
      const {x,y,z,slot}=run.trail[i], phase=time*3-slot*.87;
      position[0]=x;position[2]=z;
      const gold=run.trail[i].gold;
      position[1]=y+(gold?1.67:1.01)+.084*Math.sin(phase);
      prizes.setTransformAt(i,position,yawQuat(.33*Math.sin(phase*.68)),gold?1.26:1);
      setTint(prizes,i,gold?1.6:1,gold?8:1,gold?.33:1);
      // Keep each halo locally tangent to the sampled terrain under its lamp.
      position[1]=y+.073;
      const slope=slopes[i];
      if(slope.x!==x||slope.z!==z){
        slope.x=x;slope.z=z;
        const pitch=Math.atan((groundHeight(x,z-.6)-groundHeight(x,z+.6))/1.2);
        const bank=Math.atan((groundHeight(x+.6,z)-groundHeight(x-.6,z))/1.2);
        quatFromEuler(slope.rotation,pitch,0,bank);
      }
      halos.setTransformAt(i,position,slope.rotation,1+.089*Math.sin(phase*1.6));
    }
    prizes.count=halos.count=count;
  }

  // Wind-up feedback is a bounded pair of native instanced draws. Dashes
  // point in the current announced direction; the dashed bomb edge is the
  // rule's exact horizontal radius. Each segment samples the real island.
  const warningLimit=18, warningSegments=16, warningCues=[];
  const warningMaterial=createUnlitMaterial3D({color:0xffffff,opacity:.86,alphaMode:'blend',depthWrite:false,side:'double'});
  const warningQuad=createGeometry3D({
    positions:[-.5,0,-.5,-.5,0,.5,.5,0,.5,.5,0,-.5],
    normals:[0,1,0,0,1,0,0,1,0,0,1,0],uvs:[0,0,0,1,1,1,1,0],indices:[0,1,2,0,2,3],
  });
  // A floating chevron, oriented along +Z in its own geometry.
  const arrowShape=createGeometry3D({
    positions:[-.64,0,-.48,0,0,.55,.64,0,-.48,.28,0,-.48,0,0,.02,-.28,0,-.48],
    normals:Array.from({length:6},()=>[0,1,0]).flat(),uvs:[0,0,.5,1,1,0,.72,0,.5,.5,.28,0],
    indices:[0,1,4,0,4,5,1,2,3,1,3,4],
  });
  const warningRings=instanced(warningQuad,warningMaterial,warningLimit*warningSegments);
  const warningArrows=instanced(arrowShape,warningMaterial,warningLimit*3);
  warningRings.name='Candy wind-up rings';warningArrows.name='Candy wind-up direction';
  view.telegraphs={rings:warningRings,arrows:warningArrows};
  const rim=Array.from({length:warningSegments},(_,i)=>{
    const angle=i*Math.PI*2/warningSegments;
    return {x:Math.cos(angle),z:Math.sin(angle),rotation:yawQuat(-angle-Math.PI/2).slice()};
  });
  // Progress only changes colour. Keep the last world pose of each slot,
  // independently of the enemy that sorting places there on the next frame.
  const ringPoses=Array.from({length:warningLimit},()=>({x:NaN,z:NaN,radius:0,thickness:0}));
  function warningColor(mesh,i,kind,lit) {
    if(kind==='bomb')setTint(mesh,i,1,lit?.42:.055,lit?.1:.025);
    else if(kind==='hop')setTint(mesh,i,.98,lit?.42:.19,.06);
    else setTint(mesh,i,1,lit?.72:.23,lit?.16:.045);
  }
  function showWarnings() {
    warningCues.sort((a,b)=>Number(!!b.enemy.boss)-Number(!!a.enemy.boss)||a.distance-b.distance);
    let rings=0,arrows=0;
    for(let c=0;c<Math.min(warningLimit,warningCues.length);c++){
      const {enemy,cue}=warningCues[c],radius=cue.radius,large=cue.kind==='hop';
      const pose=ringPoses[c], thickness=large?.24:cue.kind==='bomb'?.17:.13;
      if(pose.x!==enemy.x||pose.z!==enemy.z||pose.radius!==radius||pose.thickness!==thickness){
        pose.x=enemy.x;pose.z=enemy.z;pose.radius=radius;pose.thickness=thickness;
        scale[0]=radius*2*Math.sin(Math.PI/warningSegments)*.79;scale[1]=1;scale[2]=thickness;
        for(let i=0;i<warningSegments;i++){
          const sample=rim[i];
          position[0]=enemy.x+sample.x*radius;
          position[2]=enemy.z+sample.z*radius;
          position[1]=Math.max(groundHeight(position[0],position[2]),ISLAND.sea)+.18;
          warningRings.setTransformAt(rings+i,position,sample.rotation,scale);
        }
      }
      for(let i=0;i<warningSegments;i++)
        warningColor(warningRings,rings++,cue.kind,(i+.5)/warningSegments<=cue.progress);
      if(cue.dx||cue.dz)for(let i=0;i<3;i++){
        const reach=enemy.r+.85+i*(cue.kind==='charge'?1.55:.9);
        position[0]=enemy.x+cue.dx*reach;position[2]=enemy.z+cue.dz*reach;
        const ground=groundHeight(position[0],position[2]);
        if(ground<ISLAND.sea-.2)continue;
        position[1]=Math.max(ground,ISLAND.sea)+.2;
        scale[0]=scale[2]=cue.kind==='charge'?1.45:.8;scale[1]=1;
        warningArrows.setTransformAt(arrows,position,yawQuat(Math.atan2(cue.dx,cue.dz)),scale);
        warningColor(warningArrows,arrows++,cue.kind,(i+1)/3<=cue.progress);
      }
    }
    warningRings.count=rings;warningArrows.count=arrows;
  }

  const glossy = createStandardMaterial3D({ color: 0xffffff, vertexColors: true, roughness: 0.3 });
  const crowns = instanced(
    crownShape,
    createStandardMaterial3D({ color: 0xffffff, vertexColors: true, roughness: 0.25, metallic: 0.6 }),
    24,
  );

  // ---- shots, sprinkles and pickups -------------------------------------------------------
  // The shot has no texture. Use the horde's vertex layout so the first
  // round projectile can reuse its color and depth pipelines.
  const balls = instanced(buildShape([[shot, [0, 0, 0], 1, WHITE]]), glossy, 900, true);
  const bubbleMaterial = createStandardMaterial3D({
    color: 0xcdefff,
    roughness: 0.05,
    opacity: 0.38,
    alphaMode: 'blend',
    depthWrite: false,
  });
  bubbleMaterial.setEmissive([0.5, 0.8, 1]);
  bubbleMaterial.emissiveIntensity = 0.25;
  const bubbles = instanced(fineSphere, bubbleMaterial, 64);
  const puddleGeometry = createRingGeometry3D({ innerRadius: 0, outerRadius: 1, thetaSegments: 24 });
  const puddles = instanced(
    puddleGeometry,
    createUnlitMaterial3D({ color: 0xffffff, opacity: 0.55, alphaMode: 'blend', depthWrite: false, side: 'double' }),
    64,
  );
  const teethShape = buildShape([
    [box, [0, 0.36, 0], [0.9, 0.22, 0.7], [1, 0.35, 0.4]],
    [box, [0, 0.1, 0], [0.9, 0.2, 0.7], [1, 0.35, 0.4]],
    ...[-0.3, 0, 0.3].flatMap((x) => [
      [box, [x, 0.25, 0.3], [0.2, 0.12, 0.12], WHITE],
      [box, [x, 0.21, 0.3], [0.2, 0.1, 0.12], WHITE],
    ]),
    [cylinder, [0.5, 0.24, -0.1], [0.06, 0.2, 0.06], [0.8, 0.8, 0.85], [0, 0, Math.PI / 2]],
  ]);
  const chompers = instanced(teethShape, glossy, 64, true);
  const boxShape = buildShape([
    [box, [0, 0.35, 0], [0.8, 0.7, 0.8], [0.95, 0.3, 0.4]],
    [box, [0, 0.35, 0], [0.84, 0.72, 0.2], [1, 0.9, 0.3]],
    [box, [0, 0.35, 0], [0.2, 0.72, 0.84], [1, 0.9, 0.3]],
    [sphere, [0, 0.78, 0], 0.14, [1, 0.9, 0.3]],
  ]);
  const boxes = instanced(boxShape, glossy, 48, true);
  const topShape = buildShape([
    [cone, [0, 0.45, 0], [0.9, 0.9, 0.9], [0.3, 0.75, 1], [Math.PI, 0, 0]],
    [cylinder, [0, 0.98, 0], [0.92, 0.16, 0.92], [1, 0.8, 0.2]],
    [cylinder, [0, 1.25, 0], [0.12, 0.4, 0.12], [0.9, 0.3, 0.3]],
  ]);
  const tops = instanced(topShape, glossy, 48, true);
  const gems = instanced(
    // Keep the octahedron's face normals and use the horde's vertex layout
    // so the first gem can reuse the already compiled instanced shaders.
    buildShape([[createOctahedronGeometry3D({ radius: 0.2, smooth: false }), [0, 0, 0], 1, WHITE]]),
    createStandardMaterial3D({ color: 0xffffff, roughness: 0.2, vertexColors: true }),
    560,
  );
  gems.material.setEmissive([1, 1, 1]);
  gems.material.emissiveIntensity = 0.15;
  const heartShape = buildShape([
    [cone, [0, 0.5, 0], [0.3, 1, 0.3], [0.95, 0.9, 0.6]],
    [cone, [0, 0.42, 0], [0.34, 0.5, 0.34], [0.5, 0.8, 0.35]],
    [cone, [0.08, 0.28, 0], [0.36, 0.34, 0.36], [0.4, 0.7, 0.3]],
  ]);
  const hearts = instanced(heartShape, glossy, 24, true);
  const chestShape = buildShape([
    [box, [0, 0.3, 0], [0.9, 0.6, 0.6], [0.7, 0.42, 0.18]],
    [cylinder, [0, 0.6, 0], [0.3, 0.9, 0.3], [0.8, 0.5, 0.2], [0, 0, Math.PI / 2]],
    [box, [0, 0.45, 0.31], [0.16, 0.2, 0.06], [1, 0.85, 0.2]],
  ]);
  const chests = instanced(chestShape, glossy, 12, true);

  // Expanding rings for shock waves, slams and blasts.
  const ringGeometry = createRingGeometry3D({ innerRadius: 0.82, outerRadius: 1, thetaSegments: 40 });
  // Reuse the shockwave geometry for the cue. Neither mark enters a shadow map.
  function mark(geometry,color,name) {
    const node = new Mesh3D(geometry, createUnlitMaterial3D({
      color,alphaMode:'blend',depthWrite:false,side:'double'
    }));
    node.name=name;
    node.visible=node.castShadow=false;
    node.setRotation(-Math.PI/2,0,0);
    scene.addChild(node);
    return node;
  }
  const cueRing=mark(ringGeometry,0xffdd65,'Release on compression');
  const foot=mark(createRingGeometry3D({innerRadius:.001,outerRadius:1,thetaSegments:24}),0x2d1542,'Gel contact');
  let hero;
  function showContact(p) {
    hero=p;
    foot.visible=cueRing.visible=false;
    if(!p||previewMode||p.down)return;
    const y=groundHeight(p.x,p.z),distance=Math.max(0,p.y-y);
    if(distance<.8&&y>ISLAND.sea){
      const press=p.contactPulse/.2;
      foot.visible=true;
      foot.material.opacity=(.15+press*.25)*(1-distance/.8);
      foot.setScale(.64+press*.35,.50+press*.18,1);
      foot.setPosition(p.x,y+.042,p.z);
    }
    if((!p.lampReady&&(!p.coach||p.misses<2))||y<ISLAND.sea)return;
    const v=p.motor.velocity[1];
    if(!p.rebound&&!(p.springFlight&&!p.grounded&&v<0&&distance<3.8))return;
    const until=p.rebound?0:Math.min(1,distance/Math.max(1,-v*.33));
    const radius=.96+.93*until;
    cueRing.visible=true;
    cueRing.material.opacity=p.rebound?.88:.72-.32*until;
    cueRing.setScale(radius,radius,1);
    cueRing.setPosition(p.x,y+.088,p.z);
  }
  for (let i = 0; i < 12; i++) {
    const mesh = new Mesh3D(
      ringGeometry,
      createUnlitMaterial3D({
        color: 0xffffff,
        opacity: 0,
        alphaMode: 'blend',
        blending: 'additive',
        depthWrite: false,
        side: 'double',
      }),
    );
    mesh.setRotation(-Math.PI / 2, 0, 0);
    mesh.visible = false;
    mesh.castShadow = false;
    scene.addChild(mesh);
    view.rings.push({ mesh, t: 1, life: 1, from: 0, to: 1 });
  }
  /** Start a ring growing (or shrinking) from radius `from` to `to` over `life` seconds, reusing the most finished one. */
  const ring = (x, y, z, to, life, color, from = 0.3, followLand = false) => {
    const slot = view.rings.reduce((a, b) => (a.t / a.life >= b.t / b.life ? a : b));
    if(followLand && slot.mesh.geometry===ringGeometry) {
      // A pooled pulse needs writable positions independent of overlapping FX.
      slot.mesh.geometry=createRingGeometry3D({innerRadius:.82,outerRadius:1,thetaSegments:64});
      slot.mesh.geometry.getAttribute('position').dynamic=true;
    }
    if(slot.followLand&&!followLand){
      const attr=slot.mesh.geometry.getAttribute('position');
      for(let i=2;i<attr.data.length;i+=3)attr.data[i]=0;
      attr.touch();
    }
    slot.followLand=followLand;
    slot.t = 0;
    slot.life = life;
    slot.from = from;
    slot.to = to;
    slot.mesh.material.setColor(color);
    slot.mesh.setPosition(x, y + 0.12, z);
    slot.mesh.visible = true;
  };

  // ---- particles ---------------------------------------------------------------------------
  const dot = dotTexture();
  /** A particle emitter that only fires in bursts. */
  const emitter = (more) => {
    const node = createParticleEmitter3D({
      capacity: 600,
      rate: 0,
      map: dot,
      space: 'world',
      shape: 'sphere',
      radius: 0.3,
      spread: Math.PI,
      gravity: [0, -9, 0],
      drag: 1.2,
      lifetime: [0.4, 0.9],
      speed: [2, 7],
      startSize: 0.3,
      endSize: 0.05,
      startOpacity: 1,
      endOpacity: 0,
      blending: 'normal',
      ...more,
    });
    node.frustumCulled = false;
    node.layers = DETAIL;
    scene.addChild(node);
    return node;
  };
  const confetti = [0xff5f7a, 0xffd23f, 0x4fd1ff, 0x7be36b, 0xc58bff].map((color) =>
    emitter({ startColor: color, endColor: color, startSize: 0.2, endSize: 0.12, lifetime: [0.6, 1.3], speed: [3, 9] }),
  );
  const dust = emitter({
    startColor: 0xf6efe0,
    endColor: 0xe0d8c8,
    startSize: 0.5,
    endSize: 1.1,
    startOpacity: 0.55,
    gravity: [0, 1, 0],
    speed: [1, 3.5],
    lifetime: [0.5, 1],
  });
  const spray = emitter({
    startColor: 0xd8f4ff,
    endColor: 0x7fc8ff,
    startSize: 0.28,
    endSize: 0.08,
    gravity: [0, -16, 0],
    speed: [4, 10],
    direction: [0, 1, 0],
    spread: 0.8,
  });
  const sparks = emitter({
    startColor: 0xfff3b0,
    endColor: 0xff8a3d,
    blending: 'additive',
    startSize: 0.35,
    endSize: 0.02,
    lifetime: [0.25, 0.6],
    speed: [5, 13],
    gravity: [0, -4, 0],
  });
  /** Fire `count` particles from a point. */
  const burst = (node, x, y, z, count, radius) => {
    node.setPosition(x, y, z);
    if (radius) node.radius = radius;
    node.updateWorldMatrix();
    node.burst(Math.max(1, Math.round(count)));
  };
  let pick = 0;
  /** Confetti in three of the five colours. */
  const party = (x, y, z, count) => {
    for (let i = 0; i < 3; i++) burst(confetti[pick++ % confetti.length], x, y, z, Math.ceil(count / 3), 0.4);
  };
  // Squashed candy bursts into blobs of its own colour.
  const goo = ENEMIES.map((def) =>
    emitter({
      capacity: 400,
      startColor: def.color,
      endColor: def.color,
      startSize: 0.34,
      endSize: 0.1,
      lifetime: [0.45, 0.95],
      speed: [3, 8],
      gravity: [0, -18, 0],
      drag: 0.6,
      direction: [0, 1, 0],
      spread: 1.2,
    }),
  );
  const stars = emitter({
    map: sparkleTexture(),
    startColor: 0xffffff,
    endColor: 0xfff1a8,
    blending: 'additive',
    startSize: 0.5,
    endSize: 0.02,
    lifetime: [0.2, 0.45],
    speed: [6, 14],
    gravity: [0, 0, 0],
    drag: 3,
  });

  // ---- trails behind fast things --------------------------------------------------------------
  // A trail is claimed by whatever is moving (a shot, a flail ball, a panda) and
  // goes back to the pool once its owner is gone and the ribbon has faded.
  const trails = [],
    trailOf = new Map();
  const addTrail = () => {
    const trail = createTrail3D({ points: 40, minDistance: 0.12, blending: 'additive', opacity: 0.75, endOpacity: 0 });
    trail.frustumCulled = false;
    trail.castShadow = false;
    scene.addChild(trail);
    const entry = { trail, owner: undefined, seen: false };
    trails.push(entry);
    return entry;
  };
  const trailFor = (owner, color, width, lifetime) => {
    let entry = trailOf.get(owner);
    if (!entry) {
      // Trail3D retains its head after the last segment fades. A lone head
      // is invisible and will be cleared below before the next owner uses it.
      entry = trails.find((candidate) => !candidate.owner && candidate.trail.pointCount <= 1);
      if (!entry) {
        if (trails.length >= 40) return undefined;
        entry = addTrail();
      }
      entry.owner = owner;
      entry.trail.clear();
      entry.trail.color.set(color);
      entry.trail.endColor.set(color);
      entry.trail.width = width;
      entry.trail.lifetime = lifetime;
      trailOf.set(owner, entry);
    }
    entry.seen = true;
    return entry.trail;
  };

  // Draw one transparent sample of these effects on the first title frame.
  // The ring and trail also use the reflection pass; sparks and bubbles stay out.
  view.prepareOpeningEffects = () => {
    const ringMesh = view.rings[0].mesh;
    const { frustumCulled } = ringMesh;
    const { startOpacity, endOpacity } = stars;
    const bubbleOpacity = bubbleMaterial.opacity;
    const { trail } = addTrail();
    const trailOpacity = trail.opacity;
    ringMesh.visible = true;
    ringMesh.frustumCulled = false;
    stars.startOpacity = 0;
    stars.endOpacity = 0;
    stars.burst(1);
    bubbles.setTransformAt(0, [0, 1, 0]);
    bubbles.count = 1;
    bubbleMaterial.opacity = 0;
    trail.opacity = 0;
    trail.push(0, 1, 0);
    trail.push(0.25, 1, 0);
    // Exercise the same native instanced unlit warning stream on a zero-area title sample.
    ringPoses[0].x=NaN;
    warningRings.setTransformAt(0,[0,0,0],IDENTITY,0);
    warningArrows.setTransformAt(0,[0,0,0],IDENTITY,0);
    warningRings.count=warningArrows.count=1;
    return () => {
      ringMesh.visible = false;
      ringMesh.frustumCulled = frustumCulled;
      stars.startOpacity = startOpacity;
      stars.endOpacity = endOpacity;
      stars.reset();
      bubbles.count = 0;
      bubbleMaterial.opacity = bubbleOpacity;
      trail.visible = false;
      trail.clear();
      trail.opacity = trailOpacity;
      warningRings.count=warningArrows.count=0;
    };
  };
  const TRAIL = Object.fromEntries(
    Object.entries({
      rocket: [1, 0.55, 0.2],
      bowl: [0.25, 0.35, 0.5],
      yoyo: [0.3, 1, 0.95],
      top: [1, 0.85, 0.3],
      flail: [1, 0.5, 0.75],
      bullet: [1, 0.25, 0.6],
    }).map(([key, color]) => [key, lin(color)]),
  );

  // ---- props follow their rigid bodies ---------------------------------------------------------
  const stripes = ['#ff5f6d', '#ffffff', '#3fa7ff', '#ffffff', '#ffd23f', '#ffffff'].map((css) =>
    rgb(parseInt(css.slice(1), 16)),
  );
  // A beach ball: six coloured wedges, painted by the angle of each vertex around the axis.
  const ballPositions = createSphereGeometry3D({ radius: 1, widthSegments: 24, heightSegments: 12 });
  const ballShape = (() => {
    const p = ballPositions.getAttribute('position').data,
      colors = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) {
      const cap = Math.abs(p[i + 1]) > 0.93,
        wedge = Math.min(5, Math.floor(((Math.atan2(p[i + 2], p[i]) + Math.PI) / (Math.PI * 2)) * 6 - 1e-4));
      colors.set(cap ? [1, 1, 1] : stripes[Math.max(0, wedge)], i); // already linear
    }
    return createGeometry3D({
      positions: p,
      normals: ballPositions.getAttribute('normal').data,
      colors,
      indices: ballPositions.index.data,
    });
  })();
  const barrelShape = createSweetTin();

  // ---- per-game objects --------------------------------------------------------------------------
  const gameNodes = [], propNodes=[];
  let previewMode=false;
  // Only title preview art is hidden; physics bodies and normal round props are unchanged.
  view.setPreview=(on)=>{
    on=!!on;if(previewMode===on)return;previewMode=on;
    for(const node of propNodes)node.visible=!previewMode;
    sea.reflection?.invalidate();
  };
  /** Build the pandas and props of a new game, dropping those of the previous one. */
  view.attach = (game) => {
    for (const node of gameNodes) node.removeFromParent();
    gameNodes.length = 0;propNodes.length=0;
    resetLanterns();
    parade.reset();
    // The title may not advance any time (reduced motion). Release old round
    // effects now, rather than relying on age-based visibility next frame.
    trailOf.clear();
    for(const entry of trails){
      entry.owner=undefined;entry.seen=false;entry.trail.clear();entry.trail.visible=false;
    }
    for(const slot of view.rings){slot.t=slot.life;slot.mesh.visible=false;slot.mesh.material.opacity=0;}
    for(const emitter of [...confetti,dust,spray,sparks,...goo,stars])emitter.reset();
    warningCues.length=0;
    warningRings.count=warningArrows.count=0;
    view.freeze=view.shake=0;
    showContact(null);
    view.pandas.length = 0;
    for (const node of view.bossNodes.values()) node.removeFromParent();
    view.bossNodes.clear();
    for (const panda of game.pandas) {
      const model = createPanda(SKINS[panda.skin], view.jelly);
      scene.addChild(model.node);
      gameNodes.push(model.node);
      view.pandas.push(model);
      model.tint = rgb(SKINS[panda.skin].body);
      model.yaw = panda.facing;
    }
    for (const prop of game.props) {
      const mesh = new Mesh3D(prop.kind === 'ball' ? ballShape : barrelShape, glossy);
      if (prop.kind === 'ball') mesh.setScale(prop.r);
      mesh.castShadow = true;
      scene.addChild(mesh);
      gameNodes.push(mesh);propNodes.push(mesh);
      mesh.visible=!previewMode;
      prop.body.node = mesh;
    }
    sea.reflection?.invalidate();
  };

  const GEM_COLORS = [
    [0.4, 0.85, 1],
    [0.5, 1, 0.5],
    [1, 0.85, 0.3],
    [1, 0.5, 0.9],
  ].map(lin);
  const SHOT_COLORS = Object.fromEntries(
    Object.entries({
      glob: [1, 0.35, 0.3],
      bomblet: [0.4, 0.25, 0.15],
      bowl: [0.15, 0.2, 0.35],
      yoyo: [0.2, 0.95, 0.9],
      rocket: [1, 0.25, 0.2],
    }).map(([key, color]) => [key, lin(color)]),
  );
  const PELLETS = [
    [1, 0.37, 0.48],
    [1, 0.82, 0.25],
    [0.31, 0.82, 1],
    [0.48, 0.89, 0.42],
    [0.77, 0.55, 1],
    [0.6, 0.95, 1],
  ].map(lin);
  const FLAIL = lin([1, 0.45, 0.7]),
    CHAIN = lin([0.75, 0.75, 0.8]),
    BULLET = lin([1, 0.2, 0.55]);

  /** Draw the current state of `game`. */
  view.update = (dt, game) => {
    view.time += dt;
    const time = view.time;
    sea.update(dt);

    // Plants part around pandas on the ground, a boss, and props that are rolling.
    pushers.length = 0;
    for (const panda of game.pandas) if (panda.y - groundHeight(panda.x, panda.z) < 1.2) pushers.push(panda.x, panda.z);
    if (game.boss && !game.boss.air) pushers.push(game.boss.x, game.boss.z);
    for (const prop of game.props) {
      if (pushers.length >= 12) break;
      const at = prop.body.position,
        speed = prop.body.linearVelocity;
      if (Math.hypot(speed[0], speed[2]) > 1 && at[1] - groundHeight(at[0], at[2]) < 1.6) pushers.push(at[0], at[2]);
    }
    wind.update(time, pushers);
    const watched=game.pandas.find(p=>p.human)??game.pandas[0];
    showContact(watched);
    festival.update(time,dt,watched);
    game.pandas.forEach((panda, index) => {
      const model=view.pandas[index];
      if(!model)return;
      model.update(dt,panda,time,previewMode);
      // The still title fixture never advances its spawn/drop physics. Seat the
      // preview rig on the floor instead of displaying the initial spawn offset.
      if(previewMode)model.node.setPosition(panda.x,groundHeight(panda.x,panda.z),panda.z);
    });

    // The horde: hop along, tumble in the air, flash white when hit.
    for (const kind of horde) kind.mesh.count = 0;
    let crownCount = 0;
    warningCues.length=0;
    for (const e of game.enemies) {
      if (e.dead) continue;
      const cue=describeHazardCue(e);
      if(cue)warningCues.push({enemy:e,cue,distance:(e.x-watched.x)**2+(e.z-watched.z)**2});
      if (e.boss) {
        drawBoss(e, time);
        continue;
      }
      // Cues, boss behaviour and all collisions remain independent of view.
      if (!visible(e.x,e.y+e.r,e.z,e.r*(e.elite||e.air||e.flash>0?4.8:3.2),true)) continue;
      const kind = horde[e.kind],
        mesh = kind.mesh,
        index = mesh.count;
      if (index >= mesh.capacity) continue;
      const size = e.r * 2,
        hop = e.air || e.trapped ? 0 : Math.abs(Math.sin(time * (4 + e.speed) + e.phase)),
        squash = e.air ? 1.15 : 0.86 + hop * 0.26;
      position[0] = e.x;
      position[1] = e.y + hop * 0.22 * size;
      position[2] = e.z;
      // A hit squeezes the candy wide and flat for an instant.
      const punch = e.flash > 0 ? 1 + e.flash * 2.6 : 1;
      scale[0] = scale[2] = (size / Math.sqrt(squash)) * (e.mode === 1 ? 1 + Math.sin(time * 40) * 0.08 : 1) * punch;
      scale[1] = (size * squash) / punch;
      if ((e.air || e.knockT > 0.12) && !e.trapped) {
        const spin = time * 9 + e.phase;
        quat[0] = Math.sin(spin / 2);
        quat[1] = 0;
        quat[2] = 0;
        quat[3] = Math.cos(spin / 2);
        position[1] += e.r;
      } else {
        const b=kind.sphere;
        // A yaw leaves the vertical centre unchanged. Inflate by the horizontal
        // offset instead of rotating it. Keep crowns and saturated streams intact.
        if(!e.elite&&game.enemies.length<=mesh.capacity&&!candyVisible(e.x,position[1]+b[1]*scale[1],e.z,
          Math.max(scale[0],scale[1])*b[3]+kind.axisOffset*scale[0]))continue;
        yawQuat(e.yaw);
      }
      mesh.setTransformAt(index, position, quat, scale);
      const tint = kind.tint,
        flash = e.flash > 0 ? 2.4 : 1;
      setTint(mesh,index,
        tint[0] * flash + (flash > 1 ? 0.5 : 0),
        tint[1] * flash + (flash > 1 ? 0.5 : 0),
        tint[2] * flash + (flash > 1 ? 0.5 : 0),
      );
      mesh.count = index + 1;
      if (e.elite && crownCount < crowns.capacity) {
        position[1] = e.y + size * (kind.def.key === 'pop' ? 1.45 : 1.2) * squash + hop * 0.22 * size;
        crowns.setTransformAt(crownCount++, position, yawQuat(time * 2), e.r * 1.6);
      }
    }
    crowns.count = crownCount;
    showWarnings();
    for (const [enemy, node] of view.bossNodes)
      if (enemy.dead) {
        node.removeFromParent();
        view.bossNodes.delete(enemy);
      }

    // Shots. Everything round shares one instanced sphere.
    let ballCount = 0,
      bubbleCount = 0,
      puddleCount = 0,
      chomperCount = 0,
      boxCount = 0,
      topCount = 0;
    const putBall = (x, y, z, size, color, stretch) => {
      if (ballCount >= balls.capacity ||
          !visible(x,y,z,size*Math.max(1,stretch||1),true)) return;
      position[0] = x;
      position[1] = y;
      position[2] = z;
      if (stretch) {
        scale[0] = scale[2] = size;
        scale[1] = size * stretch;
        balls.setTransformAt(ballCount, position, IDENTITY, scale);
      } else balls.setTransformAt(ballCount, position, IDENTITY, size);
      setTint(balls,ballCount++, color[0], color[1], color[2]);
    };
    const chain = (ax, ay, az, bx, by, bz, step, size, color) => {
      const dx = bx - ax,
        dy = by - ay,
        dz = bz - az,
        length = Math.hypot(dx, dy, dz),
        count = Math.min(24, Math.floor(length / step));
      for (let k = 1; k < count; k++) putBall(ax + (dx * k) / count, ay + (dy * k) / count, az + (dz * k) / count, size, color);
    };
    for (const shot of game.shots) {
      if (shot.delay > 0) continue;
      switch (shot.kind) {
        case 'glob':
        case 'bomblet':
          putBall(shot.x, shot.y, shot.z, shot.r, SHOT_COLORS[shot.kind]);
          break;
        case 'bowl': {
          const fraction=bowlingVisibility(shot,watched,camera?.position);
          if(fraction>.02)putBall(shot.x, shot.y, shot.z, shot.r*fraction, SHOT_COLORS.bowl);
          if(fraction>.5)trailFor(shot, TRAIL.bowl, shot.r * 0.9*fraction, 0.22)?.push(shot.x, shot.y, shot.z);
          else trailOf.get(shot)?.trail.clear();
          break;
        }
        case 'rocket':
          putBall(shot.x, shot.y, shot.z, 0.22, SHOT_COLORS.rocket, 2.6);
          trailFor(shot, TRAIL.rocket, 0.45, 0.5)?.push(shot.x, shot.y, shot.z);
          if (Math.random() < 0.6) burst(sparks, shot.x, shot.y - 0.3, shot.z, 1, 0.1);
          break;
        case 'yoyo':
          putBall(shot.x, shot.y, shot.z, shot.phase === 1 ? 0.7 : shot.r, SHOT_COLORS.yoyo);
          trailFor(shot, TRAIL.yoyo, 0.4, 0.22)?.push(shot.x, shot.y, shot.z);
          chain(shot.panda.x, shot.panda.y + 0.9, shot.panda.z, shot.x, shot.y, shot.z, 0.55, 0.06, WHITE);
          break;
        case 'pellet':
          putBall(shot.x, shot.y, shot.z, shot.r, PELLETS[shot.look]);
          break;
        case 'bubble':
          if (bubbleCount < bubbles.capacity) {
            position[0] = shot.x;
            position[1] = shot.y;
            position[2] = shot.z;
            bubbles.setTransformAt(bubbleCount++, position, IDENTITY, shot.r * (1 + Math.sin(time * 5 + shot.id) * 0.05));
          }
          break;
        case 'puddle':
          if (puddleCount < puddles.capacity) {
            const fade = Math.min(1, (shot.life - shot.t) * 1.5, shot.t * 6);
            position[0] = shot.x;
            position[1] = shot.y + 0.04;
            position[2] = shot.z;
            quat[0] = -Math.SQRT1_2;
            quat[1] = 0;
            quat[2] = 0;
            quat[3] = Math.SQRT1_2;
            puddles.setTransformAt(puddleCount, position, quat, shot.r * (0.6 + 0.4 * Math.min(1, shot.t * 5)));
            puddles.setColorAt(puddleCount++, shot.evo ? 1 : 0.95 * fade, (shot.evo ? 0.75 : 0.3) * fade, 0.25 * fade);
          }
          break;
        case 'chomper':
          if (chomperCount < chompers.capacity) {
            position[0] = shot.x;
            position[1] = shot.y;
            position[2] = shot.z;
            scale[0] = scale[2] = shot.r * 1.6;
            scale[1] = shot.r * 1.6 * (0.8 + Math.abs(Math.sin(shot.hop * 2)) * 0.5);
            chompers.setTransformAt(chomperCount++, position, yawQuat(shot.yaw ?? 0), scale);
          }
          break;
        case 'box':
          if (boxCount < boxes.capacity) {
            position[0] = shot.x;
            position[1] = shot.y;
            position[2] = shot.z;
            scale[0] = scale[2] = shot.width > 1.5 ? 1.5 : 1;
            scale[1] = scale[0] * (shot.arm > 0.6 ? 1.6 : 1);
            boxes.setTransformAt(boxCount++, position, IDENTITY, scale);
          }
          break;
        case 'top':
          if (topCount < tops.capacity) {
            position[0] = shot.x;
            position[1] = shot.y;
            position[2] = shot.z;
            tops.setTransformAt(topCount++, position, yawQuat(time * 25 + shot.id), shot.r);
            trailFor(shot, TRAIL.top, shot.r * 0.9, 0.25)?.push(shot.x, shot.y + 0.3, shot.z);
          }
          break;
        default:
          break;
      }
    }
    for (const panda of game.pandas)
      for (const toy of panda.toys) {
        if (toy.key !== 'flail' || !toy.balls || panda.down) continue;
        for (const ball of toy.balls) {
          putBall(ball.x, ball.y, ball.z, ball.r, FLAIL);
          trailFor(ball, TRAIL.flail, ball.r * 1.6, 0.22)?.push(ball.x, ball.y, ball.z);
          chain(panda.x, panda.y + 0.9, panda.z, ball.x, ball.y, ball.z, 0.4, 0.09, CHAIN);
        }
      }
    for (const bullet of game.bullets) {
      putBall(bullet.x, bullet.y, bullet.z, 0.34, BULLET);
      trailFor(bullet, TRAIL.bullet, 0.45, 0.25)?.push(bullet.x, bullet.y, bullet.z);
    }
    // Pandas streak when they roll, dive or fly high.
    game.pandas.forEach((panda, index) => {
      if (
        panda.down ||
        !(panda.rolling || panda.slamming || (!panda.grounded && panda.speedNow + Math.abs(panda.motor.velocity[1]) > 11))
      )
        return;
      trailFor(panda, view.pandas[index].tint, 0.95, 0.3)?.push(panda.x, panda.y + 0.8, panda.z);
    });
    // Trails whose owner is gone fade out and return to the pool.
    for (const entry of trails) {
      if (entry.owner && !entry.seen) {
        trailOf.delete(entry.owner);
        entry.owner = undefined;
      }
      entry.seen = false;
      entry.trail.update(dt);
      entry.trail.visible = entry.trail.pointCount > 1;
    }
    balls.count = ballCount;
    bubbles.count = bubbleCount;
    puddles.count = puddleCount;
    chompers.count = chomperCount;
    boxes.count = boxCount;
    tops.count = topCount;

    let gemCount = 0;
    for (const gem of game.gems) {
      if (gemCount >= gems.capacity) break;
      if (!visible(gem.x,gem.y,gem.z,.55,false)) continue;
      position[0] = gem.x;
      position[1] = gem.y + Math.sin(gem.t * 3) * 0.08;
      position[2] = gem.z;
      const tier = gem.value >= 12 ? 3 : gem.value >= 5 ? 2 : gem.value >= 2 ? 1 : 0,
        color = GEM_COLORS[tier];
      gems.setTransformAt(gemCount, position, yawQuat(gem.t * 2), 1 + tier * 0.35);
      setTint(gems,gemCount++, color[0], color[1], color[2]);
    }
    gems.count = gemCount;
    showLanterns(game.lantern,time);
    parade.update(game.lantern,watched,time,dt);
    let heartCount = 0,
      chestCount = 0;
    for (const pickup of game.pickups) {
      position[0] = pickup.x;
      position[1] = pickup.y + 0.1 + Math.abs(Math.sin(pickup.t * 3)) * 0.25;
      position[2] = pickup.z;
      if (pickup.kind === 'heart' && heartCount < hearts.capacity)
        hearts.setTransformAt(heartCount++, position, yawQuat(pickup.t * 1.5), 1);
      else if (pickup.kind === 'chest' && chestCount < chests.capacity)
        chests.setTransformAt(chestCount++, position, yawQuat(pickup.t), 1.2);
    }
    hearts.count = heartCount;
    chests.count = chestCount;

    for (const slot of view.rings) {
      if (slot.t >= slot.life) {
        slot.mesh.visible = false;
        continue;
      }
      slot.t += dt;
      const k = Math.min(1, slot.t / slot.life),
        ease = 1 - (1 - k) * (1 - k);
      const radius=slot.from+(slot.to-slot.from)*ease;
      slot.mesh.setScale(radius);
      if(slot.followLand) {
        const attr=slot.mesh.geometry.getAttribute('position'), p=attr.data, center=slot.mesh.position;
        // The ring is rotated -90° about X. Local Z becomes world height.
        for(let i=0;i<attr.count;i++){
          const h=groundHeight(center[0]+radius*p[i*3],center[2]-radius*p[i*3+1]);
          p[i*3+2]=(Math.max(h,ISLAND.sea)+.13-center[1])/radius;
        }
        attr.touch();
      }
      slot.mesh.material.opacity = (1 - k) * 0.85;
    }
    view.shake = Math.max(0, view.shake - dt * 2.4);
  };

  /** Bosses are single meshes, created the first time each is seen. */
  function drawBoss(enemy, time) {
    let node = view.bossNodes.get(enemy);
    if (!node) {
      node = new Mesh3D(bosses[enemy.def.key], createStandardMaterial3D({ color: 0xffffff, vertexColors: true, roughness: 0.3 }));
      node.castShadow = true;
      scene.addChild(node);
      view.bossNodes.set(enemy, node);
    }
    const size = enemy.r,
      breathe = 1 + Math.sin(time * 3) * 0.04,
      wind = enemy.mode === 1 ? 1 + Math.sin(time * 45) * 0.05 : 1;
    node.setPosition(enemy.x, enemy.y, enemy.z);
    node.setScale(
      (size * wind) / Math.sqrt(breathe),
      size * breathe * (enemy.air ? 1.15 : 1),
      (size * wind) / Math.sqrt(breathe),
    );
    // The donut rolls on its rim; the others just face their target.
    if (enemy.def.key === 'donut')
      node.setRotation(
        0,
        enemy.mode === 2 ? Math.atan2(enemy.dirX, enemy.dirZ) + Math.PI / 2 : enemy.yaw,
        enemy.mode === 2 ? -time * 9 : 0,
      );
    else node.setRotation(0, enemy.yaw, 0);
    const flash = enemy.flash > 0 ? 0.6 : 0;
    node.material.setEmissive([flash, flash, flash]);
    node.material.emissiveIntensity = 1;
  }

  /** Turn the simulation's events into effects. Returns nothing; sound and text are handled elsewhere. */
  view.consume = (events) => {
    let hits = 0,
      deaths = 0;
    for (const event of events) {
      const { x, y, z } = event;
      switch (event.type) {
        case 'lantern':
          // A small inward flash at the collected light, then a spray of warm stars.
          ring(x,y,z,.12,.24,[1,.72,.13],.83);
          burst(stars,x,y+.17,z,7,.22);
          burst(confetti[1],x,y+.2,z,6,.23);
          break;
        case 'lampLeap':
          // A short V behind the feet makes the chosen direction visible.
          for (const side of [-1, 1]) {
            burst(confetti[1],x-event.dx+side*event.dz*.6,y+.3,z-event.dz-side*event.dx*.6,7,.33);
          }
          break;
        case 'lampLink':
          ring(x,y,z,1.8,.36,[.3,1,.76],.36);
          burst(stars,x,y+.4,z,12,.48);
          break;
        case 'rebound':
          parade.burst(event);
          ring(x,y,z,event.radius,.41,event.drum?[1,.6,.1]:[.38,.93,1],.54,true);
          burst(stars,x,y+.35,z,event.combo>=3?18:8,.58);
          break;
        case 'festival':
          parade.burst(event);
          // Five small firework rosettes, one per lantern. All use existing pools.
          for(let i=0;i<FESTIVAL.length;i++){
            const a=i*2*Math.PI/FESTIVAL.length;
            const px=x+1.58*Math.cos(a),pz=z+1.58*Math.sin(a),py=y+1.4+.41*(i%2);
            burst(confetti[i%2],px,py,pz,event.perfect?14:9,.27);
            burst(stars,px,py,pz,5,.25);
          }
          ring(x,y+.2,z,2.8,.62,[1,.32,.09]);
          break;
        case 'lanternPulse':
          // The radius is owned by the rule that actually damaged the enemies.
          ring(x,y,z,event.radius,.48,[1,.68,.09],.3,true);
          ring(x,y+.05,z,event.radius,.66,[1,.98,.59],.66,true);
          burst(sparks,x,y+.6,z,18,.54);
          break;
        case 'hit':
          if (hits >= 10 || !visible(x,y,z,4,false)) break;
          hits++;
          burst(event.crit || event.big ? stars : sparks, x, y - 0.3, z, event.crit ? 6 : 2, 0.2);
          break;
        case 'bonk':
          burst(stars, x, y, z, 3, 0.2);
          break;
        case 'death':
          if (event.boss) {
            party(x, y, z, 240);
            ring(x, y, z, 14, 0.9, [1, 0.9, 0.5]);
            ring(x, y, z, 22, 1.4, [1, 1, 1]);
            view.shake = 1;
            view.freeze = Math.max(view.freeze, 0.3);
          } else {
            if (!visible(x,y,z,6+event.radius,false)) break;
            // Blobs of the candy's own colour fly the way it was moving.
            const blobs = goo[event.kind];
            blobs.direction[0] = event.vx * 0.15;
            blobs.direction[1] = 1;
            blobs.direction[2] = event.vz * 0.15;
            burst(blobs, x, y, z, 7 + event.radius * 8, event.radius * 0.6);
            if (deaths++ < 3 && (!hero || (hero.x-x)**2+(hero.z-z)**2 > 9)) party(x, y, z, 3);
          }
          break;
        case 'slam':
          {
            const tint=view.pandas[event.panda]?.tint??[1,.8,.5];
            ring(x,y,z,event.radius,.45,tint.map(c=>.32+c*.68));
            ring(x,y,z,event.radius*.6,.3,[1,.95,.6],.2);
          }
          burst(dust, x, y + 0.2, z, 30, event.radius * 0.5);
          burst(stars, x, y + 0.3, z, 18, event.radius * 0.3);
          view.shake = Math.max(view.shake, 0.6);
          view.freeze = Math.max(view.freeze, 0.07);
          view.pandas[event.panda]?.land(event.fall, true);
          break;
        case 'land':
          burst(dust, x, y + 0.1, z, 6, 0.5);
          view.pandas[event.panda]?.land(event.fall);
          break;
        case 'jump':
          burst(dust, x, y + 0.1, z, 4 + event.power * 10, 0.4);
          view.pandas[event.panda]?.launch(event.power);
          break;
        case 'bump':
          burst(dust, x, y + 0.4, z, 8, 0.4);
          view.pandas[event.panda]?.kick(4);
          break;
        case 'hurt':
          view.pandas[event.panda]?.hurt(x - event.fromX, z - event.fromZ, event.amount);
          view.shake = Math.max(view.shake, 0.35);
          view.freeze = Math.max(view.freeze, 0.05);
          break;
        case 'splash':
          burst(spray, x, y, z, 26, event.radius * 0.4);
          ring(x, y - 0.1, z, event.radius * 1.6, 0.6, [0.8, 0.95, 1]);
          break;
        case 'splat':
          burst(confetti[0], x, y + 0.2, z, 12, event.radius * 0.4);
          ring(x, y, z, event.radius, 0.3, [1, 0.4, 0.3]);
          break;
        case 'boom':
          burst(sparks, x, y, z, 30, event.radius * 0.3);
          burst(dust, x, y, z, 10, event.radius * 0.4);
          ring(x, y, z, event.radius, 0.35, event.hostile ? [1, 0.3, 0.3] : [1, 0.8, 0.4]);
          view.shake = Math.max(view.shake, 0.25);
          break;
        case 'ring':
          ring(x, y, z, event.radius, event.radius / event.speed, event.lift ? [1, 0.8, 0.3] : [0.6, 0.9, 1], 0.5);
          view.pandas[event.panda ?? 0]?.kick(5);
          break;
        case 'inhale':
          ring(x, y, z, 0.6, 0.4, [0.7, 1, 0.9], event.radius);
          break;
        case 'shock':
          ring(x, y, z, event.radius, 0.5, [1, 0.5, 0.3]);
          burst(dust, x, y + 0.2, z, 40, 2.5);
          view.shake = 1;
          view.freeze = Math.max(view.freeze, 0.1);
          break;
        case 'spring':
          ring(x, y, z, event.radius, 0.3, [1, 0.9, 0.3]);
          party(x, y + 0.6, z, 12);
          break;
        case 'pop':
          burst(spray, x, y, z, 12, 0.5);
          break;
        case 'popper':
          party(x, y, z, 9);
          break;
        case 'thud':
          burst(dust, x, y - 0.4, z, 6, 0.5);
          break;
        case 'levelup':
          party(x, y + 1.2, z, 36);
          ring(x, y, z, 4, 0.6, [1, 1, 0.5]);
          break;
        case 'evolve':
          party(x, y + 1.2, z, 90);
          ring(x, y, z, 7, 0.8, [1, 0.6, 1]);
          break;
        case 'chest':
        case 'heal':
          party(x, y + 0.5, z, 45);
          ring(x, y, z, 3.5, 0.5, event.type === 'heal' ? [0.5, 1, 0.5] : [1, 0.85, 0.3]);
          break;
        case 'revived':
          party(x, y + 1, z, 50);
          ring(x, y, z, 4, 0.6, [0.6, 1, 0.7]);
          break;
        case 'bossSpawn':
          view.shake = 1;
          break;
        case 'volley':
          burst(sparks, x, y, z, 30, 1);
          break;
        case 'telegraph':
          // The state-following native warning above replaces the old unrelated shrinking ring.
          break;
        case 'won':
          parade.burst(event);
          party(x, y + 2, z, 400);
          break;
        default:
          break;
      }
    }
  };
  return view;
}

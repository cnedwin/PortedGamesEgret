import { courseById } from './rally-courses.mjs';
// The circuit and the land around it: sky and light, the terrain, the road
// with its walls and bridge, the ceremonial gate over the start line, the
// lake, and the pagodas, pavilions, trees, lanterns, grandstand, shops
// and mountains that dress the view. Everything is built once from the
// track's stations; only the water, the clouds, the crowd and the boost pads
// move afterwards.
import {
  InstancedMesh3D,
  Mesh3D,
  Object3D,
  createAmbientLight3D,
  createConeGeometry3D,
  createCylinderGeometry3D,
  createDirectionalLight3D,
  createGeometry3D,
  createGradientCubeTexture3D,
  createHemisphereLight3D,
  createPlaneGeometry3D,
  createStandardMaterial3D,
  createTorusGeometry3D,
  createUnlitMaterial3D,
  createWater3D,
} from '@egret/engine/world3d';
import {
  BALL,
  BOX,
  CONE,
  CYLINDER,
  ROD,
  SPHERE,
  SPIKE,
  build,
  paintTexture,
  rgb,
  scatterSource,
  yawQuat,
} from './shapes.mjs';
import { markApexes } from './apex-marks.mjs';
import { addHorizon, addLamplight, addRain, sceneryWindow } from './rain-pass.mjs';
import { createGrandstand } from './grandstand.mjs';
import { addStartGate } from './start-gate.mjs';
import { TRACK, wrapAngle } from './track.mjs';
import { createTrackModelBatch } from './track-models.mjs';
import { mudPatch } from './jiangnan-materials.mjs';
import { createTown } from './jiangnan-town.mjs';

const VERMILION = 0xc8321e,
  GOLD = 0xf2c230,
  TILE = 0x2f4a45, // dark glazed roof tile
  STONE = 0xb9b4a6,
  CREAM = 0xf3ead6;
const OCTAGON = createCylinderGeometry3D({ radiusTop: 0.8, radiusBottom: 1, height: 1, radialSegments: 8 });
const EAVE = createConeGeometry3D({ radius: 1, height: 1, radialSegments: 8 });

/**
 * A strip of geometry that follows the track. `profileAt(i)` returns the
 * cross-section at station `i` as segments `[lateral0, y0, lateral1, y1,
 * colour]` (offsets from the centre line and the road height), or nothing to
 * leave a gap. Each segment faces the side its points turn toward when
 * walked left to right, so list walls bottom-to-top on the left of the road
 * and top-to-bottom on the right. With `uv`, u runs along each segment and v
 * along the track every `uv` metres.
 */
function ribbon(track, profileAt, uv = 0) {
  const positions = [],
    normals = [],
    colors = [],
    uvs = [],
    indices = [];
  const { count, px, py, pz, tx, tz } = track;
  let previous;
  for (let n = 0; n <= count; n++) {
    const i = n % count,
      profile = profileAt(i);
    if (!profile) {
      previous = undefined;
      continue;
    }
    const base = positions.length / 3,
      rx = -tz[i],
      rz = tx[i];
    for (const [l0, y0, l1, y1, color] of profile) {
      // Normal: the segment's direction crossed with the track's forward direction.
      const dl = l1 - l0,
        dy = y1 - y0,
        nx = dy * tz[i] - 0,
        ny = dl * (rz * tx[i] - rx * tz[i]),
        nz = -dy * tx[i],
        length = Math.hypot(nx, ny, nz) || 1;
      for (const [lateral, y, u] of [
        [l0, y0, 0],
        [l1, y1, 1],
      ]) {
        positions.push(px[i] + rx * lateral, py[i] + y, pz[i] + rz * lateral);
        normals.push(nx / length, ny / length, nz / length);
        colors.push(color[0], color[1], color[2]);
        uvs.push(u, uv ? (n * track.step) / uv : 0);
      }
    }
    if (previous !== undefined && previous.segments === profile.length)
      for (let k = 0; k < profile.length; k++) {
        const a = previous.base + k * 2,
          b = base + k * 2;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    previous = { base, segments: profile.length };
  }
  return createGeometry3D({ positions, normals, colors, uvs, indices });
}

/** Tarmac with edge lines and a dashed centre line; u runs across the road. */
function roadTexture() {
  let seed = 7;
  const noise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return paintTexture(
    512,
    256,
    (x, y) => {
      // Fine grit, with the faint darker bands that tyres leave either side of the centre.
      const worn = Math.exp(-(((x - 140) / 46) ** 2)) + Math.exp(-(((x - 372) / 46) ** 2)),
        grain = 61 + noise() * 16 - worn * 9,
        edge = x < 13 || x > 498,
        dash = Math.abs(x - 255.5) < 4 && y < 128;
      if (edge) return [232, 234, 224, 255];
      if (dash) return [200, 164, 90, 255];
      return [grain, grain + 2, grain + 5, 255];
    },
    { wrapS: 'clamp', wrapT: 'repeat', anisotropy: 8 },
  );
}

/** Arrows pointing up the texture, for the boost pads. */
function arrowTexture() {
  return paintTexture(
    64,
    64,
    (x, y) => {
      const v = (y + Math.abs(x - 31.5) * 0.9) % 32;
      return v < 12 ? [255, 236, 130, 255] : [255, 120, 20, 150];
    },
    { wrapS: 'clamp', wrapT: 'repeat' },
  );
}

/**
 * Fill `scene` with the circuit. Returns `update(dt, time)` for the moving
 * parts, `renderReflection` and `setReflect` for the lake's mirror image, and
 * the `sun` so the caller can set up shadows.
 */
export function createScenery(scene, track, options = {}) {
  const scenery = {};
  const {maps={}}=options;
  const trackModels = options.trackModels ?? {};
  const chance = scatterSource(20260);
  // Keep low land beyond the north bank clear of the rectangular water
  // mesh. Use this same surface for foundations and roots.
  const ground = (x,z) => Math.max(track.terrainHeight(x,z),
    TRACK.waterLevel + Math.min(0.27,(track.lakeDistance(x,z) - 1) * 28));
  const here = {};
  /** Whether a spot is clear of the road by `margin` metres and out of the lake. */
  const clear = (x, z, margin) => {
    const at = track.locate(x, z, -1, here);
    return Math.abs(at.lateral) > at.limit + margin && track.lakeDistance(x, z) > 1.2;
  };
  /** A point beside the track: `fraction` of the way round, `lateral` metres to the right. */
  const beside = (fraction, lateral) => track.sample(fraction * track.length, lateral, {});

  // ---- sky and light -----------------------------------------------------------------
  const night=track.id==='qiantang', autumn=track.id==='longjing';
  const sky = night ? createGradientCubeTexture3D([14,29,73],[81,118,157],[36,44,72],64) :
    autumn ? createGradientCubeTexture3D([92,143,182],[255,217,168],[145,104,58],64) :
    createGradientCubeTexture3D([69,124,152],[244,218,187],[82,109,117],64);
  scene.background = sky;
  scene.environment = sky;
  scene.environmentIntensity = night ? .61 : .44;
  scene.fog = { kind: 'linear', color: rgb(night ? 0x354a75 : autumn ? 0xe0c09c : 0xcedcd4), near: 39, far: 310 };
  scene.addChild(createHemisphereLight3D({ color: night?0x8ea6fc:0xc2dfef, groundColor:night?0x6e6377:0xa89385, intensity: night?.45:.64 }));
  scene.addChild(createAmbientLight3D({ intensity: 0.07 }));
  if (night) {
    const bounce=createDirectionalLight3D({color:0xffb27f,intensity:.39,castShadow:false});
    bounce.setPosition(-12,9,6);bounce.lookAt(0,0,0);
    scene.addChild(bounce);
  }
  const sun = createDirectionalLight3D({ color:night?0x88bdff:autumn?0xffbf79:0xffd5a3, intensity: night?1.04:2.23, castShadow: true });
  Object.assign(sun.shadow, { cascades: 3, cascadeDistance: 110, mapSize: options.shadowSize ?? 2048 });
  scene.addChild(sun);
  scenery.sun = sun;
  /** Keep the sun's shadow box around the point being watched. */
  scenery.aimSun = (x, y, z) => {
    sun.setPosition(x + 78, y + (autumn?37:58), z - 32);
    sun.lookAt(x, y, z);
  };
  scenery.aimSun(0, 0, 0);

  const lit = (more) => createStandardMaterial3D({ color: 0xffffff, vertexColors: true, roughness: 0.85, ...more });
  const add = (geometry, material, shadow = true) => {
    const mesh = new Mesh3D(geometry, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.addChild(mesh);
    return mesh;
  };
  /** Draw `places` copies of a shape; each place is [x, y, z, turn, size, tint?]. */
  const copies = (shape, places, material = lit(), shadow = true) => {
    const mesh = new InstancedMesh3D(shape, material, Math.max(1, places.length));
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    places.forEach(([x, y, z, turn, size, tint], i) => {
      mesh.setTransformAt(i, [x, y, z], yawQuat(turn), size);
      const c = tint ?? [1, 1, 1];
      mesh.setColorAt(i, c[0], c[1], c[2]);
    });
    mesh.count = places.length;
    scene.addChild(mesh);
    return mesh;
  };
  const modelCopies = (role, shape, places, material, { shadow = true, stretch = false } = {}) => {
    const batch = createTrackModelBatch(scene, trackModels[role], shape.boundingBox, places.length, { shadow, stretch });
    if (!batch) return copies(shape, places, material, shadow);
    places.forEach(([x, y, z, turn, size], index) => batch.setTransformAt(index, [x, y, z], yawQuat(turn), size));
    batch.count = places.length;
  };

  // ---- terrain -----------------------------------------------------------------------
  {
    const x0 = -470,
      x1 = 470,
      z0 = -340,
      z1 = 360,
      cell = 6,
      nx = Math.round((x1 - x0) / cell),
      nz = Math.round((z1 - z0) / cell);
    const positions = [],
      colors = [],
      uvs = [],
      indices = [];
    const grass = rgb(autumn ? 0xb19248 : 0x61806b),
      meadow = rgb(autumn ? 0x6e8044 : 0x416863),
      rock = rgb(autumn ? 0x936a42 : 0x53716f),
      sand = rgb(0xaaab8d),
      bed = rgb(0x356364);
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = x0 + i * cell,
          z = z0 + j * cell,
          y = ground(x, z),
          shore = track.lakeDistance(x, z);
        positions.push(x, y, z);
        uvs.push(x / 14, z / 14);
        // Blend the roadside grass into hill meadow and exposed rock without contour bands.
        const lower = y < 13 ? grass : meadow,
          upper = y < 13 ? meadow : rock,
          blend = Math.max(0, Math.min(1, (y - (y < 13 ? 5 : 13)) / 8)),
          shoreColor = shore < 1.2 && y < 1.6 ? (y < TRACK.waterLevel - 0.3 ? bed : sand) : undefined,
          tone = 0.96 + Math.sin(x * 0.067 + z * 0.035) * 0.04 + Math.sin(z * 0.087 - x * 0.032) * 0.035;
        for (let k = 0; k < 3; k++)
          colors.push((shoreColor?.[k] ?? lower[k] + (upper[k] - lower[k]) * blend) * tone);
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i,
          b = a + 1,
          c = a + nx + 1,
          d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    const geometry = createGeometry3D({ positions, colors, uvs, indices });
    geometry.computeNormals();
    // A mottled texture breaks up the flat colour: patches of lighter and darker turf.
    let seed = 99;
    const noise = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const turf = paintTexture(
      256,
      256,
      (x, y) => {
        const patch = Math.sin(x * 0.049) * Math.sin(y * 0.049) * 12 + Math.sin((x + y) * 0.098) * 6,
          v = 215 + patch + noise() * 21;
        return [v, v - 3, v - 10, 255];
      },
      { wrapS: 'repeat', wrapT: 'repeat', anisotropy: 8 },
    );
    add(geometry, lit({ roughness: 0.95, map: turf }), false);
  }

  // ---- road, kerbs, walls and bridge ---------------------------------------------------
  const white = [1, 1, 1];
  const road = add(
    ribbon(track, (i) => [[-track.halfWidth[i], 0.03, track.halfWidth[i], 0.03, white]], track.length / Math.round(track.length / 23)),
    createStandardMaterial3D({
      color: autumn?0xffce97:night?0xb5cde9:0xffffff, map: maps.slate ?? roadTexture(), roughness: autumn?.78:maps.wet?.96:.65,
      metallic: night?.27:autumn?.04:.19, metallicRoughnessMap: autumn?undefined:maps.wet, normalMap: maps.cut, normalScale: .78,
    }),
    false,
  );
  road.renderOrder = 1;
  markApexes(scene,track);
  if(night) addLamplight(scene,track,[-100,-62,-29,23,51,89,133,180,223,960,1002,1044,1650,1692,1734]);
  // Warm red and ochre edging separates the granite pavement from the road.
  // The same 8m run-off stays driveable through the market.
  const stripes = paintTexture(32, 128, (x, y) => {
    const joint = y % 32 === 0 || x === 3 || x === 29;
    const brass = x === 4 || x === 28;
    const tile = y < 64 ? [147, 75, 55] : [173, 150, 107];
    return [...(joint ? [70, 67, 62] : brass ? [198, 175, 131] : tile), 255];
  }, { wrapT: 'repeat' });
  add(
    ribbon(track, (i) => {
      const w = track.halfWidth[i], end = Math.min(w + 0.65, track.limit[i]);
      return [[-end, 0.055, -w, 0.07, white], [w, 0.07, end, 0.055, white]];
    }, 6),
    createStandardMaterial3D({ color: 0xffffff, map: stripes, roughness: 0.59 }),
    false,
  );
  const paving = paintTexture(512, 256, (x, y) => {
    const row = Math.floor(x / 64);
    const grain = 3 * Math.sin(11 * x + 97 * y) + 5 * Math.sin(0.09 * y + 0.35 * x);
    const offset = (y + row * 41) % 128;
    const seam = x % 64 === 0 || offset < 2;
    const v = (seam ? 78 : 127 + 7 * Math.sin(5 * row + Math.floor((y+row*41)/128))) + grain;
    return [v * 0.92, v, v * 0.98, 255];
  }, { wrapT:'repeat', anisotropy: 4 });
  const dark = rgb(0xb7bfc5);
  add(
    ribbon(track, (i) => {
      const w = Math.min(track.halfWidth[i] + 0.65, track.limit[i]);
      const e = track.limit[i];
      return [[-e, 0.045, -w, 0.045, dark], [w, 0.045, e, 0.045, dark]];
    }, 4),
    lit({ map: paving, roughness: 0.65 }), false,
  );

  {
    // Compare headings across the whole bend, so tiny kinks don't get signs.
    const span = Math.round(34 / track.step);
    const bends = Array.from(track.heading, (_, i) => ({
      s: i * track.step,
      turn: wrapAngle(track.heading[(i + span) % track.count] - track.heading[(i - span + track.count) % track.count]),
    }))
      .filter(({ turn }) => Math.abs(turn) >= 0.48)
      .sort((a, b) => Math.abs(b.turn) - Math.abs(a.turn));
    const marked = [],
      left = [],
      right = [];
    for (const { s, turn } of bends) {
      if (marked.some((other) => Math.abs(track.delta(other, s)) < 80)) continue;
      const approach = s - 34,
        index = track.sample(approach, 0, {}).index,
        outside = Math.sign(turn);
      if (track.bridge[index]) continue;
      const at = track.sample(approach, outside * (track.limit[index] + 3.7), {});
      if (!clear(at.x, at.z, 3.05)) continue;
      const places = turn > 0 ? left : right;
      places.push([at.x, ground(at.x, at.z), at.z, at.heading + Math.PI, 1]);
      marked.push(s);
    }

    // Two shared meshes for the mirrored chevrons. The boards sit behind the wall.
    const board = (direction) =>
      build([
        [BOX, [-1.18, 1.27, 0], [0.13, 2.54, 0.16], 0x584936],
        [BOX, [1.18, 1.27, 0], [0.13, 2.54, 0.16], 0x584936],
        [BOX, [0, 2.77, -0.02], [4.45, 1.32, 0.17], 0xcda369],
        [BOX, [0, 2.77, 0.07], [4.23, 1.1, 0.1], 0x243e3d],
        ...[-1.12, 0, 1.12].flatMap((x) => [
          [BOX, [x, 2.98, 0.135], [0.83, 0.2, 0.06], CREAM, [0, 0, -direction * 0.59]],
          [BOX, [x, 2.56, 0.135], [0.83, 0.2, 0.06], CREAM, [0, 0, direction * 0.59]],
        ]),
      ]);
    const signMaterial = lit();
    copies(board(-1), left, signMaterial, false).name = 'Left bend markers';
    copies(board(1), right, signMaterial, false).name = 'Right bend markers';
  }
  // Open balustrades give a low chase camera a view through to the water.
  const stone = rgb(STONE), stoneDark = rgb(0x676e70);
  const red = rgb(0x914333), burnished = rgb(0xb8794b), lacquer = rgb(0x52292a);
  add(ribbon(track, i => {
    const edge = track.limit[i], bridge = track.bridge[i];
    const trim = bridge ? stone : burnished, rail = bridge ? stoneDark : red;
    const panels = [];
    for (const side of [-1, 1]) {
      const face = side * edge, back = side * (edge + 0.53);
      const inner = side * (edge + 0.14), outer = side * (edge + 0.39);
      panels.push(
        [face,-0.44,face,0.33,stoneDark], [face,0.33,back,0.33,stone], [back,0.33,back,-0.44,stoneDark],
        [inner,0.51,inner,0.62,rail], [inner,0.62,outer,0.62,trim],
        [inner,0.84,inner,1.04,rail], [inner,1.04,outer,1.04,trim],
        [outer,1.04,outer,0.84,bridge ? stoneDark : lacquer],
      );
    }
    return panels;
  }),lit({ side:'double' }),false);
  // The bridge deck's sides and underside, and its piers standing in the lake.
  add(
    ribbon(track, (i) => {
      if (!track.bridge[i]) return undefined;
      const edge = track.limit[i] + 0.45;
      return [
        [-edge, -1.3, -edge, -0.05, stone],
        [edge, -0.05, edge, -1.3, stone],
        [edge, -1.3, -edge, -1.3, stoneDark],
      ];
    }),
    lit({ side: 'double' }),
  );
  {
    const piers = [];
    for (let i = 0; i < track.count; i += 6) {
      if (!track.bridge[i]) continue;
      const top = track.py[i] - 1.3,
        bottom = ground(track.px[i], track.pz[i]) - 0.5,
        width = track.limit[i] * 2 - 1;
      piers.push([
        BOX,
        [track.px[i], (top + bottom) / 2, track.pz[i]],
        [width, top - bottom, 2.2],
        STONE,
        [0, track.heading[i], 0],
      ]);
      piers.push([BOX, [track.px[i], top - 0.5, track.pz[i]], [width + 1.6, 1, 3.4], 0xa39f92, [0, track.heading[i], 0]]);
    }
    add(build(piers), lit());
  }

  // ---- start line and gate ---------------------------------------------------------------
  const start = beside(0, 0),
    span = track.limit[0] + 0.9;
  {
    // A chequered strip across the road.
    const checks = paintTexture(
      64,
      8,
      (x, y) => ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? [245, 245, 240, 255] : [28, 28, 32, 255]),
      { magFilter: 'nearest' },
    );
    const line = new Mesh3D(
      createPlaneGeometry3D({ width: track.halfWidth[0] * 2, height: 2.2 }),
      createStandardMaterial3D({ color: 0xffffff, map: checks, roughness: 0.8 }),
    );
    line.setRotation(-Math.PI / 2, 0, 0);
    const holder = new Object3D();
    holder.setPosition(start.x, start.y + 0.05, start.z);
    holder.setRotation(0, start.heading, 0);
    holder.addChild(line);
    line.receiveShadow = true;
    line.castShadow = false;
    line.renderOrder = 2;
    scene.addChild(holder);

    addStartGate(holder, span, trackModels['start-gate'],courseById(track.id).zh);
  }

  // ---- lake --------------------------------------------------------------------------
  const lake = TRACK.lake;
  const water = createWater3D({
    width: lake.rx * 2.5,
    depth: lake.rz * 2.5,
    segments: 64,
    color:night?0x1c658e:autumn?0x579587:0x579b99,
    deepColor: night?0x0d2145:0x204457,
    amplitude:night?.128:.06,
    wavelength: 7,
    clarity: 0.7,
    reflectionSize: options.reflectionSize ?? 512,
  });
  water.setPosition(lake.x, TRACK.waterLevel, lake.z);
  scene.addChild(water);
  // Keep the last mirror image between updates to avoid rendering the lake on every frame.
  if (water.reflection) water.reflection.interval = 3;
  const mirror = water.reflection?.texture;
  let reflect = true;
  /** Turn the lake's mirror image on or off. */
  scenery.setReflect = (on) => {
    if (reflect === on) return;
    reflect = on;
    water.material.reflectionMap = on ? mirror : undefined;
    water.material.touch();
  };
  /** Draw the mirror image the lake shows; call before the main view is drawn. */
  scenery.renderReflection = (renderer, camera) => {
    if (!reflect || !mirror) return;
    const dx = lake.x - camera.position[0], dz = lake.z - camera.position[2];
    const range = Math.hypot(dx,dz), w=camera.matrixWorld;
    if(range > 315 + lake.rx || dx*w[8]+dz*w[10] > lake.rx*1.25) return;
    water.renderReflection(renderer, scene, camera);
  };
  // Lotus leaves and flowers float clear of the bridge.
  {
    const leaf = build([
      [ROD, [0, 0, 0], [1, 0.04, 1], 0x3f8f4a],
      [ROD, [0.3, 0.02, 0.2], [0.55, 0.04, 0.55], 0x57a85c],
    ]);
    const flower = build([
      ...[0, 1, 2, 3, 4, 5].map((k) => [
        BALL,
        [Math.cos(k * 1.05) * 0.22, 0.2, Math.sin(k * 1.05) * 0.22],
        [0.16, 0.26, 0.16],
        0xf7a8c4,
        [Math.sin(k * 1.05) * 0.5, 0, -Math.cos(k * 1.05) * 0.5],
      ]),
      [BALL, [0, 0.22, 0], 0.12, 0xf7d560],
    ]);
    const leaves = [],
      flowers = [];
    for (let n = 0; n < 900 && leaves.length < 150; n++) {
      const x = lake.x + (chance() * 2 - 1) * lake.rx,
        z = lake.z + (chance() * 2 - 1) * lake.rz;
      if (track.lakeDistance(x, z) > 0.86) continue;
      const at = track.locate(x, z, -1, here);
      if (Math.abs(at.lateral) < at.limit + 5) continue;
      const size = 0.7 + chance() * 0.9;
      leaves.push([x, TRACK.waterLevel + 0.06, z, chance() * 6.28, size]);
      if (chance() < 0.3) flowers.push([x + 0.3, TRACK.waterLevel + 0.08, z + 0.2, chance() * 6.28, size * 1.4]);
    }
    copies(leaf, leaves, lit({ roughness: 0.6 }), false);
    copies(flower, flowers, lit({ roughness: 0.5 }), false);
  }

  // ---- buildings -----------------------------------------------------------------------
  /** A pagoda: `tiers` eight-sided storeys, each with a wide tiled roof, and a gold spire. */
  const pagoda = (tiers) => {
    const parts = [[CYLINDER, [0, 0.4, 0], [5.4, 0.8, 5.4], STONE]];
    let y = 0.8;
    for (let k = 0; k < tiers; k++) {
      const r = 3.6 - k * 0.42;
      parts.push([OCTAGON, [0, y + 1.4, 0], [r, 2.8, r], CREAM]);
      parts.push([OCTAGON, [0, y + 2.35, 0], [r + 0.08, 0.5, r + 0.08], VERMILION]);
      parts.push([EAVE, [0, y + 3.35, 0], [r + 2, 1.3, r + 2], TILE]);
      parts.push([CYLINDER, [0, y + 2.78, 0], [r + 2.05, 0.14, r + 2.05], GOLD]);
      // Upturned tips at the eight corners, each with a bell.
      for (let c = 0; c < 8; c++) {
        const a = (c / 8) * Math.PI * 2,
          reach = r + 2.05;
        parts.push([
          SPIKE,
          [Math.cos(a) * reach, y + 3.05, Math.sin(a) * reach],
          [0.22, 0.9, 0.22],
          TILE,
          [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9],
        ]);
        parts.push([BALL, [Math.cos(a) * (reach + 0.1), y + 2.5, Math.sin(a) * (reach + 0.1)], 0.12, GOLD]);
      }
      // Dark window openings on alternate faces.
      for (let c = 0; c < 4; c++) {
        const a = (c / 4) * Math.PI * 2 + Math.PI / 8;
        parts.push([BOX, [Math.cos(a) * r * 0.84, y + 1.3, Math.sin(a) * r * 0.84], [0.7, 1.3, 0.7], 0x3a2a20, [0, -a, 0]]);
      }
      y += 3.5;
    }
    parts.push([CONE, [0, y + 1.6, 0], [0.5, 3.6, 0.5], GOLD]);
    parts.push([SPHERE, [0, y + 3.5, 0], 0.45, GOLD]);
    return build(parts);
  };
  // One instance batch for every imported part. The camera pass trims the distant towers.
  const towers = [];
  for (const [s, offset, size] of [[102,-45,1.85],[244,-46,2.38],[445,-48,1.64],
    [683,47,1.53],[975,-87,2.25],[1108,71,1.72],[1403,48,1.45],[1619,-41,1.8]]) {
    const {x,z,heading} = track.sample(s,offset,{});
    if (!clear(x,z,9)) continue;
    towers.push([x,ground(x,z)-0.48,z,heading,size]);
  }
  modelCopies('pagoda', pagoda(5), towers, lit({ roughness: 0.72 }));

  createTown(track, copies, ground);
  const grandstand = createGrandstand(scene, track.sample(night?330:autumn?60:153,-22.4,{}), { chance });

  // The far landscape is painted on a horizon cylinder. Keep the scatter stream
  // for the later gameplay props independent of material loading and platform.
  let horizon=addHorizon(scene,maps[courseById(track.id).sky]);
  scenery.addSky=map=>{if(!horizon)horizon=addHorizon(scene,map);};
  scenery.dispose=()=>{water.dispose();sky.dispose();};
  for(let i=0;i<26*5+34*7+22*5;i++) chance();

  // ---- boost pads and ramps ------------------------------------------------------------------
  const arrows = arrowTexture();
  for (const pad of track.pads) {
    const strip = new Mesh3D(
      createPlaneGeometry3D({ width: pad.halfWidth * 2, height: pad.halfLength * 2 }),
      createUnlitMaterial3D({ color: [1.5, 1.2, 0.7], map: arrows, alphaMode: 'blend', depthWrite: false }),
    );
    strip.setRotation(-Math.PI/2 + Math.atan(track.locate(pad.x,pad.z,-1,{}).slope),0,0);
    strip.castShadow = false;
    strip.renderOrder = 3;
    const holder = new Object3D();
    holder.setPosition(pad.x, pad.y + 0.07, pad.z);
    // The texture's "up" is the direction of travel.
    holder.setRotation(0, pad.heading + Math.PI, 0);
    holder.addChild(strip);
    scene.addChild(holder);
  }
  {
    // A wedge of planks, low at the back and high at the front, with gold chevrons.
    const parts = [];
    for (const ramp of track.ramps) {
      const planks = 8;
      for (let k = 0; k < planks; k++) {
        const t = (k + 0.5) / planks,
          along = -ramp.halfLength + t * ramp.halfLength * 2,
          rise = t * 1.25,
          x = ramp.x + Math.sin(ramp.heading) * along,
          z = ramp.z + Math.cos(ramp.heading) * along;
        parts.push([
          BOX,
          [x, track.sample(ramp.s+along,0,{}).y + rise / 2, z],
          [ramp.halfWidth * 2, rise + 0.08, (ramp.halfLength * 2) / planks + 0.02],
          k % 2 ? 0xb07a3c : 0xc8904a,
          [-0.19, ramp.heading, 0],
        ]);
        if (k % 2)
          parts.push([BOX, [x, ramp.y + rise + 0.06, z], [ramp.halfWidth * 1.2, 0.05, 0.3], GOLD, [-0.19, ramp.heading, 0]]);
      }
    }
    add(build(parts), lit({ roughness: 0.8 }));
  }

  let firstGateMesh;
  // ---- cloud gates, mud and stone lions on the road ------------------------------------------
  /** A guardian lion on a plinth; also stands either side of the start gate. */
  const lionShape = build([
    [BOX, [0, 0.3, 0], [1.5, 0.6, 1.9], 0x9a958a],
    [BOX, [0, 0.66, 0], [1.3, 0.14, 1.7], 0xb9b4a6],
    [SPHERE, [0, 1.25, -0.25], [0.52, 0.6, 0.62], STONE],
    [SPHERE, [0, 1.95, 0.25], [0.5, 0.48, 0.48], STONE],
    [SPHERE, [0, 1.86, 0.62], [0.3, 0.24, 0.24], 0xc9c4b6],
    ...[-1, 1].flatMap((side) => [
      [CYLINDER, [side * 0.3, 1.0, 0.42], [0.15, 0.7, 0.15], STONE],
      [SPHERE, [side * 0.3, 0.8, 0.52], [0.18, 0.12, 0.24], 0xc9c4b6],
      [SPHERE, [side * 0.36, 2.34, 0.1], 0.13, STONE],
      [SPHERE, [side * 0.18, 2.03, 0.66], 0.06, 0x2a2a2a],
    ]),
    // Curls of the mane and the ball under one paw.
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => [BALL, [Math.cos(k * 0.9) * 0.44, 2.0 + Math.sin(k * 0.9) * 0.4, -0.05], 0.15, 0xa8a396]),
    [SPHERE, [0.3, 0.86, 0.72], 0.2, [1.3, 0.2, 0.14]],
    [SPHERE, [0, 1.78, 0.84], [0.1, 0.06, 0.06], 0x2a2a2a],
  ]);
  modelCopies('guardian-lion', lionShape, [
    ...track.lions.map((lion) => [lion.x, lion.y, lion.z, lion.heading + Math.PI, 0.95]),
    ...[-1, 1].map((side) => {
      const at = beside(0, side * (span + 3.4));
      return [at.x, at.y, at.z, at.heading + Math.PI, 1.5];
    }),
  ]);
  {
    // Conform the edge of each muddy patch to the actual road surface
    // through bends and slopes, preserving its gameplay radius.
    const positions = [], normals = [], uvs = [], indices = [];
    for (const [k,mud] of track.mud.entries()) {
      const base = positions.length/3, n = 6;
      const c = Math.cos(k * 1.9), s = Math.sin(k * 1.9);
      for (let j=0;j<=n;j++) for (let i=0;i<=n;i++) {
        const u = (i/n - 0.5), v = (j/n - 0.5);
        const dx = 2.58 * mud.radius * u, dz = 2.58 * mud.radius * v;
        const x = mud.x + c*dx + s*dz, z = mud.z + c*dz - s*dx;
        const sample = track.locate(x,z,-1,here);
        positions.push(x,sample.y + 0.068,z);
        normals.push(-sample.slope*Math.sin(sample.heading),1,-sample.slope*Math.cos(sample.heading));
        uvs.push(u+0.5,v+0.5);
        if (i && j) {
          const r = base + j*(n+1) + i;
          indices.push(r-n-2,r-1,r,r-n-2,r,r-n-1);
        }
      }
    }
    const pools = add(createGeometry3D({ positions, normals, uvs, indices }),
      createStandardMaterial3D({ map: mudPatch(), roughness: 0.29, alphaMode: 'mask', alphaCutoff: 0.42 }),false);
    pools.renderOrder = 3;

    // Cloud gates: two red posts and an arch of gold-edged cloud to drive under.
    const arch = createTorusGeometry3D({ radius: 1, tube: 0.09, radialSegments: 8, tubularSegments: 28 });
    const puffs = [];
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * Math.PI,
        x = Math.cos(a) * 2.9,
        y = 0.4 + Math.sin(a) * 3.3;
      puffs.push([BALL, [x, y, 0], [0.62, 0.5, 0.42], [1.25, 1.25, 1.3]]);
      puffs.push([BALL, [x * 1.05, y + 0.25, 0.12], [0.36, 0.3, 0.3], [1.3, 1.3, 1.3]]);
    }
    const gateShape = build([
      ...puffs,
      [arch, [0, 0.4, 0], [2.9, 3.3, 1.6], [1.6, 1.15, 0.3]],
      ...[-1, 1].flatMap((side) => [
        [CYLINDER, [side * 2.95, 0.5, 0], [0.16, 1.2, 0.16], VERMILION],
        [BOX, [side * 2.95, 0.08, 0], [0.6, 0.16, 0.6], STONE],
        [BALL, [side * 2.95, 1.2, 0], 0.26, GOLD],
      ]),
    ]);
    firstGateMesh = scene.children.length;
    modelCopies(
      'cloud-gate', gateShape,
      track.gates.map((gate) => [gate.x, gate.y, gate.z, gate.heading, 1]),
      lit({ roughness: 0.6 }),
      { shadow: false, stretch: true },
    );
  }

  // Every imported part and the procedural fallback use the same gate order.
  const gateMeshes = new Set(scene.children.slice(firstGateMesh));
  const clip = sceneryWindow(scene, track.gates, gateMeshes);
  const drizzle = !night && !autumn ? addRain(scene) : null;
  scenery.presentWeather=(camera,time,motion,driver)=>{
    clip(camera,driver);
    horizon?.setPosition(...camera.position);
    drizzle?.(camera,time,motion);
  };
  // ---- life: boats, cranes, kites, sky lanterns and the sun -------------------------------------------
  const boats = [],
    cranes = [],
    kites = [],
    skyLanterns = [];
  {
    // Black-awning boats drift on the lake.
    const boat = build([
      [SPHERE, [0, 0.1, 0], [0.9, 0.4, 2.6], 0x5a3a22],
      [BOX, [0, 0.36, 0], [1.5, 0.08, 4.2], 0x7a5230],
      [CYLINDER, [0, 0.75, -0.2], [0.8, 2.2, 0.8], 0x1c1c22, [Math.PI / 2, 0, 0]],
      [ROD, [0.3, 1.4, 1.9], [0.04, 2.6, 0.04], 0x8a6a40, [0.5, 0, 0.1]],
      [BALL, [0, 1.0, 1.6], [0.22, 0.34, 0.2], 0x1f6f8a],
      [SPIKE, [0, 1.42, 1.6], [0.42, 0.22, 0.42], 0xd9c79a],
    ]);
    for (let n = 0; n < 200 && boats.length < 5; n++) {
      const x = lake.x + (chance() * 2 - 1) * lake.rx * 0.8,
        z = lake.z + (chance() * 2 - 1) * lake.rz * 0.8,
        at = track.locate(x, z, -1, here);
      if (track.lakeDistance(x, z) < 0.8 && Math.abs(at.lateral) > at.limit + 12)
        boats.push({ x, z, turn: chance() * 6.28, phase: chance() * 6.28 });
    }
    if (night) boats.length=0;
    scenery.boats = copies(
      boat,
      boats.map((b) => [b.x, TRACK.waterLevel, b.z, b.turn, 1]),
      lit({ roughness: 0.7 }),
    );

    // Cranes circle high over the lake.
    const crane = build([
      [SPHERE, [0, 0, 0], [0.22, 0.2, 0.7], 0xfbfbf6],
      [ROD, [0, 0.1, 0.8], [0.05, 0.9, 0.05], 0xfbfbf6, [1.2, 0, 0]],
      [BALL, [0, 0.26, 1.22], [0.09, 0.09, 0.12], 0xd8262c],
      [SPIKE, [0, 0.24, 1.42], [0.03, 0.3, 0.03], 0x3a3a3a, [Math.PI / 2, 0, 0]],
      [ROD, [0, -0.05, -0.95], [0.02, 0.9, 0.02], 0x3a3a3a, [Math.PI / 2, 0, 0]],
      [BOX, [0.9, 0.05, 0], [1.7, 0.03, 0.55], 0xfbfbf6],
      [BOX, [-0.9, 0.05, 0], [1.7, 0.03, 0.55], 0xfbfbf6],
      [BOX, [1.55, 0.05, -0.1], [0.5, 0.035, 0.5], 0x1c1c22],
      [BOX, [-1.55, 0.05, -0.1], [0.5, 0.035, 0.5], 0x1c1c22],
    ]);
    for (let k = 0; k < 9; k++)
      cranes.push({ lag: k * 0.09 + (k % 2) * 0.03, out: (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 2.4, phase: chance() * 6.28 });
    scenery.cranes = copies(
      crane,
      cranes.map(() => [0, 60, 0, 0, 1.6]),
      lit({ roughness: 0.7, side: 'double' }),
      false,
    );

    // Kites fly over the infield and paper lanterns rise in the distance.
    const kite = build([
      [BOX, [0, 0, 0], [2.4, 2.4, 0.04], [1, 1, 1], [0, 0, Math.PI / 4]],
      [BOX, [0, 0, 0.03], [0.1, 3.2, 0.04], 0x3a2a20],
      [BOX, [0, 0, 0.03], [3.2, 0.1, 0.04], 0x3a2a20],
      ...[1, 2, 3, 4, 5].map((k) => [
        BOX,
        [Math.sin(k * 1.3) * 0.25, -1.7 - k * 0.7, 0],
        [0.5, 0.26, 0.03],
        k % 2 ? 0xf2c230 : 0xd8262c,
        [0, 0, Math.sin(k) * 0.5],
      ]),
    ]);
    const kiteColors = [0xd8262c, 0xf2c230, 0x2e8b57, 0x1f6f8a, 0xf07a1a, 0xb9a4e8].map(rgb);
    for (let k = 0; k < 6; k++)
      kites.push({
        x: -60 + chance() * 260,
        z: -110 + chance() * 150,
        y: 55 + chance() * 30,
        phase: chance() * 6.28,
        color: kiteColors[k],
      });
    scenery.kites = copies(
      kite,
      kites.map((k) => [k.x, k.y, k.z, 0, 2.2, k.color]),
      lit({ roughness: 0.7, side: 'double' }),
      false,
    );

    const skyLantern = build([
      [
        createCylinderGeometry3D({ radiusTop: 1, radiusBottom: 0.7, height: 1, radialSegments: 8 }),
        [0, 0, 0],
        [1, 1.5, 1],
        [1.7, 0.9, 0.3],
      ],
      [BALL, [0, -0.6, 0], 0.35, [2.6, 2.0, 0.8]],
    ]);
    for (let k = 0; k < 26; k++)
      skyLanterns.push({
        x: -380 + chance() * 760,
        z: -260 + chance() * 560,
        speed: 1.2 + chance() * 1.6,
        phase: chance() * 120,
        sway: chance() * 6.28,
      });
    scenery.skyLanterns = copies(
      skyLantern,
      skyLanterns.map((l) => [l.x, 40, l.z, 0, 1.6]),
      createUnlitMaterial3D({ color: 0xffffff, vertexColors: true, fog: false }),
      false,
    );

  }

  // ---- what moves ----------------------------------------------------------------------------
  const position = [0, 0, 0],
    flap = [1, 1, 1];
  /** Advance the water, drift the clouds, scroll the boost pads and let the crowd bounce; `excitement` is 0 to 1. */
  scenery.update = (dt, time, excitement = 0.3) => {
    water.update(dt);
    arrows.offset[1] = -(time * 1.6) % 1;
    // Boats bob and turn slowly; cranes fly a wide circle in a V.
    boats.forEach((boat, i) => {
      position[0] = boat.x + Math.sin(time * 0.05 + boat.phase) * 6;
      position[1] = TRACK.waterLevel + Math.sin(time * 1.1 + boat.phase) * 0.06;
      position[2] = boat.z + Math.cos(time * 0.04 + boat.phase) * 5;
      scenery.boats.setTransformAt(i, position, yawQuat(boat.turn + Math.sin(time * 0.07 + boat.phase) * 0.6), 1);
    });
    cranes.forEach((crane, i) => {
      const a = time * 0.11 - crane.lag,
        radius = 150 + crane.out;
      position[0] = lake.x + 60 + Math.cos(a) * radius;
      position[1] = 62 + Math.sin(time * 0.4 + crane.phase) * 1.5 - Math.abs(crane.out) * 0.2;
      position[2] = lake.z - 120 + Math.sin(a) * radius * 0.8;
      // Wings beat by stretching the model's height.
      flap[0] = 1.6;
      flap[1] = 1.6 * (1 + Math.sin(time * 5 + crane.phase) * 2.5);
      flap[2] = 1.6;
      scenery.cranes.setTransformAt(i, position, yawQuat(-a), flap);
    });
    kites.forEach((kite, i) => {
      position[0] = kite.x + Math.sin(time * 0.5 + kite.phase) * 5;
      position[1] = kite.y + Math.sin(time * 0.8 + kite.phase) * 3;
      position[2] = kite.z + Math.cos(time * 0.37 + kite.phase) * 4;
      scenery.kites.setTransformAt(i, position, yawQuat(0.6 + Math.sin(time * 0.4 + kite.phase) * 0.5), 2.2);
    });
    skyLanterns.forEach((lantern, i) => {
      position[0] = lantern.x + Math.sin(time * 0.2 + lantern.sway) * 4;
      position[1] = 20 + ((time * lantern.speed + lantern.phase) % 130);
      position[2] = lantern.z;
      scenery.skyLanterns.setTransformAt(i, position, yawQuat(lantern.sway), 1.6);
    });
    grandstand.update(time, excitement);
  };

  return scenery;
}

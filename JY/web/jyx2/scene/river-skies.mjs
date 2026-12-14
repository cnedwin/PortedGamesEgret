import {
  Mesh3D, colorFromHex, createGeometry3D, createUnlitMaterial3D, vec3TransformQuat,
} from '@egret/engine/world3d';
import { riverWeather, sunbeams } from './river-sky-weather.mjs';
import { createFlock } from './river-sky-flock.mjs';

// Crest surveys in hundredths of the reference view height. The long saddle
// left of centre carries the light down behind two overlapping headlands.
const ranges = [
  {
    ink: 0x76979f, jade: 0xb2c2bd, foot: .153, columns: 308,
    crest: [
      [-180,8],[-151,3],[-143,5],[-140,4],[-118,9],[-105,6],[-100,6.5],[-96,4.3],
      [-87,7],[-75,5.2],[-71,5.5],[-64,2.2],[-61,2.6],[-55,6.2],[-49,5.3],
      [-42,8.6],[-33,9],[-21,7.9],[-17,6.2],[-13,6.7],[-3,3.9],[2,5.8],
      [9,5.2],[17,7.3],[27,5.1],[32,2.4],[35,3.2],[39,3],[53,8.4],
      [65,6.3],[75,6.9],[81,4],[94,6.4],[100,5],[115,8],[130,4.5],[136,5.4],
      [143,2.7],[147,3.8],[152,3.3],[168,7],[180,5.3],
    ],
  },
  {
    ink: 0x446e7a, jade: 0x83a59d, foot: .18, columns: 336,
    crest: [
      [-180,6],[-158,9],[-146,7],[-132,12],[-120,7],[-117,5.5],[-110,7.6],[-104,7.1],
      [-88,11.6],[-78,8.2],[-72,8.8],[-66,6.8],[-57,8.5],[-51,7.1],[-47,9.7],
      [-35,11.5],[-29,12.1],[-11,9.2],[-8,7.5],[-5,8],[5,6.7],[10,7.3],
      [14,4.7],[18,3.4],[20,5.6],[24,5.8],[30,9.1],[38,8.4],[45,10.7],
      [58,7.6],[64,7.8],[69,5.2],[72,5.5],[76,8],[87,10.5],[94,9.2],
      [105,10],[115,6.2],[120,7.5],[124,6.4],[136,10.5],[159,7.8],[168,5.5],[180,9],
    ],
  },
  {
    ink: 0x254e59, jade: 0x658d7d, foot: .216, columns: 272,
    crest: [
      [-180,11],[-162,6],[-155,8],[-142,8.3],[-134,10.1],[-128,9.8],[-116,13],
      [-106,8.5],[-102,9.2],[-97,7.4],[-93,8.1],[-84,12.4],[-78,11],
      [-73,11.3],[-69,9.1],[-64,9.5],[-58,12],[-50,12.4],[-39,15.1],
      [-27,16.5],[-21,15.3],[-16,15.7],[-6,11.8],[1,10.2],[6,11.5],
      [14,11.9],[22,15.4],[33,13.5],[42,9.6],[48,9.3],[51,7.4],[55,8.4],
      [59,11.3],[68,12],[74,13.4],[88,8.1],[95,8.6],[98,10.5],[113,13.9],
      [119,10.6],[132,9.6],[140,6.5],[146,9.4],[153,10],[162,13],[180,8],
    ],
  },
];

const linear = hex => colorFromHex(new Float32Array(3), hex);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = t => Math.max(0, Math.min(1, t));
const reference = Math.tan(39 * Math.PI / 360);

function massif({ ink, jade, foot, columns, crest }, layer, mist) {
  const positions = [], colors = [], indices = [];
  const dark = linear(ink), face = linear(jade), rim = linear(0xf5c583);
  const shelves = [0, .095, .32, .64, 1];
  let seed = layer + 749, segment = 1;
  function chip() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - .5;
  }
  // Each spur changes the depth and fall line of its lower terraces. Adjacent
  // columns share a crest but split into fluted ribs below the shoulder.
  for (let i = 0; i <= columns; i++) {
    const x = (i + .25 * chip()) * 3.6 / columns - 1.8;
    while (segment + 1 < crest.length && x * 100 > crest[segment][0]) segment++;
    const [left, a] = crest[segment - 1], [right, b] = crest[segment];
    const f = clamp((x * 100 - left) / (right - left));
    const slope = (a - b) / (right - left);
    const ridge = .01 * mix(a, b, mix(f, f * f * (3 - 2 * f), .32));
    const w = x + 7.43 * layer;
    const fold = Math.sin(34 * w + 1.7 * Math.cos(13 * w));
    const gully = .52 * fold + .24 * Math.sin(86 * w + fold) + .36 * chip();
    const peak = ridge + .008 * gully + .007 * chip();
    const footY = foot + .007 * Math.sin(w * 14) + .008 * chip();
    const run = .019 * Math.sin(16 * w) - .008;
    const flank = clamp(.31 + (x < -.305 ? -1 : 1) * slope * .68 - .39 * gully + .35 * chip());
    const glow = 1 / (1 + 8 * (x + .30) ** 2);
    for (let j = 0; j < shelves.length; j++) {
      const t = shelves[j];
      const y = mix(peak, footY, t);
      const u = x + t * run + .003 * chip();
      const depth = 45.3 - layer * 2.3 - (39 - layer * 6) * y
        - (.6 + layer * .29) * (gully + .54 * Math.cos(18 * w + t) + .33 * chip());
      positions.push(u * depth, (.5 - y) * depth, -depth);
      const fog = clamp(t ** 1.3 + .08 * gully + .08 * chip());
      const light = clamp(flank + .12 * chip() - .19 * t);
      const edge = (.045 + .26 * glow) * light * (j === 0 ? 1 : j === 1 ? .24 : 0);
      for (let k = 0; k < 3; k++) {
        const stone = mix(dark[k], face[k], light);
        colors.push(mix(mix(stone, rim[k], edge), mist[k], fog));
      }
      colors.push((1 - t * t) * (.94 - .18 * glow));
      if (i && j) {
        const p = positions.length / 3 - 1, q = p - shelves.length;
        indices.push(q - 1, q, p, q - 1, p, p - 1);
      }
    }
  }
  return createGeometry3D({ positions, colors, indices });
}

export function createRiverSkies(scene, mist = 0xaababb) {
  const layers = [];
  const air = linear(mist);
  const weather = riverWeather();
  const flock = createFlock();
  function add(name, geometry, map) {
    const material = createUnlitMaterial3D({
      map, vertexColors: true, side: 'double', fog: false,
      alphaMode: 'blend', depthTest: true, depthWrite: false,
    });
    const mesh = new Mesh3D(geometry, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = mesh.pickable = false;
    mesh.renderOrder = layers.length - 10;
    layers.push(scene.addChild(mesh));
    return mesh;
  }
  const sky = add('Apricot cloud break', weather.sky, weather.light);
  const peaks = add('Blue summits', massif(ranges[0], 0, air));
  const high = add('Cloud sea', weather.high, weather.vapour);
  const pass = add('River pass', massif(ranges[1], 1, air));
  const light = add('Sun through the pass', sunbeams());
  const hills = add('Jade headlands', massif(ranges[2], 2, air));
  const low = add('Drifting valley mist', weather.low, weather.vapour);
  const birds = add('River swifts', flock.geometry);
  const offset = new Float32Array(3);
  let disposed = false;

  // Compress the distant terrain into the space above the streamed tiles.
  // The camera's local -Z is actual view depth. With the fixed pitch a flat
  // distant sky would be underground even along the top ray of a wide view.
  function place(camera, x, height, z, range, time) {
    if (disposed) return;
    const half = 1 / camera.projectionMatrix[5];
    const q = Math.min(1, reference / half);
    const rise = Math.max(.39, Math.sqrt(q));
    const width = Math.min(2.96, Math.max(1.12, camera.aspect / q));
    const zoom = 1 + (1 - range) * .12;
    // Landmarks are active out to twenty tiles. As the camera comes in,
    // push the whole volume beyond that circle and compress the foothills
    // towards the top ray. The overview has enough space at native scale.
    const close = clamp((1 - range) / .33), wide = clamp((range - 1) / .42);
    const depthScale = .48 - .28 * close + .74 * wide;
    const bias = 25.55 + 1.77 * close - 13.55 * wide;
    const vertical = .885 - (.395 + .135 * q) * close + .535 * wide;
    const sy = 2 * half * rise * vertical;
    const [cx, cy, cz] = camera.position;
    const [qx, qy, qz, qw] = camera.quaternion;
    const lateral = .82 * x - .572 * z;
    const drift = Math.sin(lateral * .041);
    const wind = Math.sin(time * .074);
    function align(mesh, distance, slide) {
      const centre = distance * depthScale + bias;
      const sx = 2 * half * camera.aspect * zoom * centre / (width * distance);
      offset[0] = slide * distance * sx;
      offset[1] = half * (rise * (centre - distance * vertical) + .60 * (q - rise) * centre);
      offset[2] = -bias;
      vec3TransformQuat(offset, offset, camera.quaternion);
      mesh.setPosition(cx + offset[0], cy + offset[1], cz + offset[2])
        .setQuaternion(qx, qy, qz, qw).setScale(sx, sy, depthScale);
    }
    align(sky, 46, -.007 * drift);
    align(peaks, 45, -.017 * drift);
    align(high, 41, .11 * wind - .023 * drift);
    align(pass, 42, -.039 * drift);
    align(light, 41, -.007 * drift + .006 * wind);
    align(hills, 39, -.076 * drift);
    align(low, 37, -.024 + .101 * Math.sin(time * .108 + .52) - .035 * drift);
    align(birds, 40, -.054 * drift);
    flock.fly(time);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const mesh of layers) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    weather.light.dispose();
    weather.vapour.dispose();
  }
  return { place, dispose };
}

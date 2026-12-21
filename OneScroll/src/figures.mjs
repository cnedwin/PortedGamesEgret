import {bell, earOutline, earPoint, faceDepth, jawRise, portraitRings} from './portrait-surface.mjs';
import {followStep,setFoot,writeGesture} from './traveler-motion.mjs';
import {
  Attribute3D, Bone3D, Mesh3D, Object3D, Skeleton3D, Texture3D,
  createBoxGeometry3D, createCylinderGeometry3D, createGeometry3D, createGeometryBuilder3D,
  createLambertMaterial3D, createSphereGeometry3D, createUnlitMaterial3D, linearColor3D,
} from '@egret/engine/world3d';

// All tailoring measurements are in the bind pose, facing +Z. Only the bones
// move at runtime. The clothing, face, props and ribbons share one draw.
const cloth = createLambertMaterial3D({ vertexColors: true, side: 'double' });
// One small length of figured silk. The bottom half is a continuous river
// landscape, the upper half a faint lozenge weave. The warp wraps in U so
// each panel can take a different cut without exposing vertical seams.
function figuredSilk() {
  const size = 128, data = new Uint8Array(size * size * 4);
  const pigment = (base, density) => base.map((c, i) =>
    Math.round(Math.min(255, c * density + [0, 3, 6][i])));
  for (let x = 0; x < size; x++) {
    const a = Math.PI * 2 * (x + .5) / size;
    const far = 39 + 10 * Math.cos(a * 3 + .67) + 4 * Math.sin(a * 7) + 1.7 * Math.cos(a * 19);
    const near = 24 + 6 * Math.sin(a * 2 - 1) + 3 * Math.sin(a * 8) + Math.cos(a * 31);
    const bank = 8 + 1.9 * Math.sin(a * 4.0) + Math.sin(a * 13);
    for (let y = 0; y < size; y++) {
      const grain = Math.sin(x * 7.04 + y * 11.17) * .022 + (y % 2 ? .014 : -.014);
      const lit = 1 + grain;
      const ridge = y + 1.13 * Math.sin(37 * a + y * .5);
      // Successive washes get darker toward the shore. Let a few pale
      // horizontal dry-brush marks break through at the waterline.
      let dye;
      if (ridge < bank) dye = pigment([124,179,189], lit);
      else if (y < 15) dye = pigment([204,222,211], lit + .14 * Math.sin(y * 2.1 + Math.cos(a * 5)));
      else if (ridge < near) dye = pigment([96,155,173], lit + .25 * (near - y) / 16);
      else if (ridge < far) dye = pigment([151,195,205], lit + .24 * clamp((far - y) / 14));
      else {
        const diamond = Math.abs((x + y) % 18 - 9) * Math.abs((x - y + 144) % 18 - 9);
        const weave = y > 58 && (diamond < .5 || diamond === 25) ? .9 : 1;
        dye = pigment([248,248,241], lit * weave);
      }
      if (Math.abs(x - 63.5) + Math.abs(y - 63.5) < 5) dye = [255,255,255];
      data.set([...dye,255], (y * size + x) * 4);
    }
  }
  return new Texture3D({ width:size, height:size, data }, { name: 'Xin’an river silk' });
}
const wash = createUnlitMaterial3D({ vertexColors: true, alphaMode: 'blend', depthWrite: false });
const box = createBoxGeometry3D();
const round = createSphereGeometry3D({ radius: 0.5, widthSegments: 10, heightSegments: 7 });
const detail = createSphereGeometry3D({ radius: 0.5, widthSegments: 7, heightSegments: 5 });
const dowel = createCylinderGeometry3D({ radiusTop: 0.5, radiusBottom: 0.5, height: 1, radialSegments: 10 });
const ink = 0x172734, hair = 0x1d2c3b, silk = 0xffedbd, brass = 0xedb75b;
const vermilion = 0xd53928, leather = 0x60382d, skin = 0xf6c09a;
const sides = [-1, 1];
const clamp = x => Math.max(0, Math.min(1, x));
let heroCostume;
const getCostume = () => (heroCostume ??= createLambertMaterial3D({ vertexColors: true, side: 'double', map: figuredSilk() }));
const shade = (color, strength) => linearColor3D(color).map(value => value * strength);
const add = (b, shape, color, position, scale, rotation) => b.add(shape, { color, position, scale, rotation });
const oval = (b, ...args) => add(b, round, ...args);
const bead = (b, ...args) => add(b, detail, ...args);
const block = (b, ...args) => add(b, box, ...args);
const rod = (b, ...args) => add(b, dowel, ...args);

// Each horizontal section specifies height, half-width, depth, dye,
// then an optional offset, flare of the pleats and front-to-back tilt.
function sections(b, rows, count = 16, strokes = false) {
  const positions = [], colors = [], indices = [];
  for (const [y, rx, rz, dye, z = 0, x = 0, folds = 0, tilt = 0, ridge] of rows) {
    const tone = typeof dye === 'number' ? linearColor3D(dye) : dye;
    const start = positions.length / 3;
    for (let j = 0; j < count; j++) {
      const a = j * 2 * Math.PI / count;
      const wave = Math.cos(7 * a + y * 1.8) * folds;
      const radius = 1 + wave;
      const lift = ridge ? ridge(a) : 0;
      positions.push(x + (rx - lift * 0.2) * Math.sin(a) * radius, y + lift + tilt * Math.cos(a) + wave * 0.12,
        z + (rz - lift * 0.17) * Math.cos(a) * radius);
      const streak = strokes ? 0.25 * Math.cos(a * 15 - y * 9) + 0.14 * Math.sin(a * 7 + y * 11) : 0;
      for (const channel of tone) colors.push(channel * (1 + 2.3 * wave + streak));
      if (!start) continue;
      const now = start + j, next = start + (j + 1) % count;
      indices.push(now - count, next - count, now, next - count, next, now);
    }
  }
  b.add(createGeometry3D({ positions, colors, indices }), { keepColors: true });
}

// A cut strip of fabric, specified as centres and half-width vectors.
// Its two edges can have different colours, as on the woven book ties.
function strip(b, left, right, path) {
  const positions = [], indices = [], colors = [];
  const a = linearColor3D(left), c = linearColor3D(right);
  for (const [x, y, z, dx, dy = 0, dz = 0] of path) {
    const i = positions.length / 3;
    positions.push(x - dx, y - dy, z - dz, x + dx, y + dy, z + dz);
    colors.push(...a, ...c);
    if (i) indices.push(i - 2, i, i - 1, i - 1, i, i + 1);
  }
  b.add(createGeometry3D({ positions, colors, indices }), { keepColors: true });
}

function shadowGeometry() {
  const positions = [], colors = [], indices = [];
  const tint = linearColor3D(0x182731);
  // The broad wash and the darker contact patch remain a single decal.
  for (const [rx, rz, cx, cz, alpha] of [[0.61, 0.39, 0.095, -0.04, 0.34], [0.36, 0.21, 0, 0.02, 0.57]]) {
    const start = positions.length / 3;
    positions.push(cx, 0, cz);
    colors.push(...tint, alpha);
    for (let j = 0; j < 24; j++) {
      const a = j * Math.PI / 12;
      positions.push(cx + rx * Math.sin(a), 0, cz + rz * Math.cos(a));
      colors.push(...tint, 0);
      indices.push(start, start + j + 1, start + (j + 1) % 24 + 1);
    }
  }
  return createGeometry3D({ positions, colors, indices });
}
const shadow = shadowGeometry();

// Woven mountain silhouettes use the very same vertices as the pleated skirt.
const foothills = a => 0.036 * (1 + Math.cos(6 * a - 0.28)) + 0.012 * Math.sin(11 * a);
const peaks = a => 0.057 * (1 + Math.cos(4 * a + 1.15)) + 0.021 * Math.cos(9 * a - 0.42);

function dress(b, hero, robe, trim, fabric) {
  const start = b.vertexCount;
  const hem = hero ? 0x234356 : shade(robe, 0.41);
  const light = hero ? 0xa1d4c2 : shade(robe, 1.45);
  const low = hero ? 0x306370 : shade(robe, 0.72);
  const edge = hero ? 0xd7b77e : trim;
  const skirt = [
    [0.208, 0.27, 0.208, hem, -0.044, 0, 0.06, 0.037],
    [0.232, 0.327, 0.255, hem, -0.044, 0, 0.087, 0.043],
    [0.268, 0.326, 0.254, hem, -0.043, 0, 0.082, 0.04],
    [0.282, 0.325, 0.251, edge, -0.043, 0, 0.082, 0.04],
    [0.298, 0.321, 0.249, low, -0.042, 0, 0.08, 0.038],
    ...(hero ? [
      [0.334, 0.314, 0.244, 0x467d83, -0.04, 0, 0.078, 0.036, foothills],
      [0.345, 0.312, 0.241, 0xd3dcc1, -0.039, 0, 0.078, 0.036, foothills],
      [0.356, 0.31, 0.239, 0x87bbb2, -0.039, 0, 0.078, 0.036, foothills],
      [0.464, 0.288, 0.218, 0xccdbc3, -0.028, 0, 0.075, 0.02, peaks],
      [0.478, 0.285, 0.215, 0x87bfb0, -0.027, 0, 0.075, 0.02, peaks],
    ] : [[0.4, 0.302, 0.229, low, -0.03, 0, 0.077, 0.025]]),
    [0.65, 0.252, 0.188, robe, -0.012, 0, 0.064],
    [0.83, 0.205, 0.163, light, 0, 0, 0.034],
    [0.914, 0.187, 0.152, low],
  ];
  // Cut the back a little shorter so the heel strike is visible from above.
  for (const row of skirt) {
    const rise = 0.069 * clamp((0.74 - row[0]) / 0.42);
    row[0] += rise;
    row[7] = (row[7] ?? 0) - rise;
  }
  sections(b, skirt, hero ? 48 : 22);
  if (hero) fabric.push([start, b.vertexCount, 0.22, 1.4, 1.06]);
  const chest = b.vertexCount;
  // Right-over-left inner facing and light outer placket.
  sections(b, [
    [0.875, 0.175, 0.146, low], [0.979, 0.202, 0.165, robe, 0, 0, 0.04],
    [1.12, 0.244, 0.179, robe, 0.006, 0, 0.035], [1.241, 0.265, 0.164, light],
    [1.284, 0.19, 0.145, light], [1.31, 0.115, 0.111, low],
  ], 20);
  if (hero) fabric.push([chest, b.vertexCount, 0.31, 0.68, 1.58]);
  if (hero) {
    sections(b,[
      [1.256,.087,.077,0x814b41,.009],[1.304,.09,.078,0xbc8068,.012],
      [1.345,.084,.076,0x975842,.011],[1.396,.082,.072,0xa86045,.009],
    ],16);
  } else rod(b, 0xba7454, [0, 1.326, 0.01], [0.188, 0.183, 0.17]);
  sections(b, [
    [1.25, 0.16, 0.155, low, 0, 0, 0, -0.058],
    [1.305, 0.145, 0.139, trim, 0, 0, 0, -0.045],
    [1.334, 0.127, 0.113, silk, 0, 0, 0, -0.041],
  ]);
  // Both lapels fold around the nape before crossing the convex chest.
  strip(b, trim, silk, [
    [0.079, 1.318, -0.113, 0.023, -0.033], [0.139, 1.309, -0.033, 0.032, -0.032],
    [0.149, 1.302, 0.082, 0.034, -0.018], [0.115, 1.283, 0.154, 0.034, -0.016],
    [0.065, 1.211, 0.178, 0.04, -0.024], [-0.022, 1.116, 0.197, 0.037, -0.025],
  ]);
  const outer = [
    [-0.071, 1.318, -0.113, 0.032, 0.035], [-0.137, 1.31, -0.031, 0.043, 0.03],
    [-0.143, 1.304, 0.076, 0.043, 0.021], [-0.119, 1.28, 0.156, 0.045, 0.023],
    [-0.071, 1.216, 0.193, 0.054, 0.029], [0.005, 1.122, 0.205, 0.054, 0.027],
    [0.088, 1.014, 0.177, 0.046, 0.026], [0.141, 0.936, 0.127, 0.038, 0.019],
  ];
  if (hero) {
    // An ivory inner tunic inside the V, set behind the two overlapping lapels.
    strip(b, 0xc99762, silk, [
      [0, 1.31, 0.12, 0.107], [0, 1.268, 0.163, 0.093],
      [0, 1.213, 0.185, 0.062], [0, 1.145, 0.191, 0.007],
    ]);
  }
  strip(b, ink, trim, outer);
  strip(b, trim, silk, outer.map(([x, y, z, dx, dy]) =>
    [x + dx * 0.18, y + dy * 0.18 + 0.004, z + 0.005, dx * 0.68, dy * 0.68]));
  if (hero) {
    strip(b, 0x235766, 0x347985, outer.map(([x,y,z,dx,dy]) =>
      [x - 0.16 * dx, y - 0.16 * dy + 0.006, z + 0.009, 0.25 * dx, 0.25 * dy]));
  }
  sections(b, [
    [0.843, 0.214, 0.175, leather], [0.872, 0.218, 0.178, hero ? 0x9a2823 : leather],
    [0.912, 0.215, 0.177, hero ? vermilion : trim], [0.942, 0.214, 0.172, hero ? 0xf36336 : leather],
    [0.95, 0.205, 0.166, leather],
  ]);
  block(b, edge, [0.047, 0.897, 0.178], [0.097, 0.075, 0.025], [0, 0.21, 0]);
  block(b, ink, [0.049, 0.898, 0.194], [0.061, 0.042, 0.012], [0, 0.21, 0]);
  if (hero) {
    block(b, brass, [.047,.898,.203],[.024,.026,.006],[0,.21,Math.PI/4]);
    strip(b,0xb95232,0xf5bd74, [
      [-.193,.927,.095,.001,.002],[-.12,.907,.164,.001,.006],
      [.021,.887,.18,.001,.004],[.113,.882,.158,.001,.001],
    ]);
    strip(b, 0x325c67, 0x9bbba0, [
      [0.11, 0.85, 0.162, 0.047], [0.049, 0.627, 0.204, 0.077],
      [-0.025, 0.443, 0.245, 0.09], [-0.05, 0.342, 0.258, 0.08, 0.008, 0.012],
      [-0.068, 0.264, 0.251, 0.074, 0.016, 0.018],
    ]);
    strip(b, 0xe04927, 0x912126, [
      [-0.14, 0.902, 0.147, 0.033], [-0.157, 0.755, 0.154, 0.042],
      [-0.166, 0.641, 0.166, 0.039, 0, 0.014], [-0.191, 0.501, 0.177, 0.035, 0.027, 0.02],
    ]);
    // A second narrow facing follows the edge of the wrap skirt.
    strip(b, 0xd8b572, 0x8fb7a1, [
      [0.151, 0.845, 0.168, 0.008], [0.121, 0.626, 0.209, 0.009],
      [0.066, 0.444, 0.249, 0.008], [0.029, 0.35, 0.274, 0.006], [0.006, 0.28, 0.273, 0.005],
    ]);
    // A pair of fine knotted cords keeps the jade toggle clear of the wrap.
    for (const s of sides) {
      strip(b, 0xd08f45, 0xfee09c, [
        [-0.155, 0.866, 0.172, 0.004], [-0.164 + 0.018*s, 0.788, 0.188, 0.005],
        [-0.179, 0.699, 0.21, 0.004],
      ]);
    }
    bead(b, brass, [-0.153, 0.879, 0.143], [0.079, 0.083, 0.062]);
    bead(b, 0x91d6b6, [-0.179, 0.686, 0.207], [0.073, 0.084, 0.035]);
    bead(b, 0x316e67, [-0.179, 0.686, 0.225], [0.026, 0.03, 0.009]);
  }
}

// The two side slits begin under the belt. Each row follows a loose
// semicircle behind the legs, with a different length to each panel.
function trainPanels(b, fabric) {
  const start = b.vertexCount;
  for (const side of sides) {
    const positions = [], colors = [], indices = [];
    const rows = [
      [.862,.211,.174,.003,0x254957], [.704,.257,.225,.016,0x579e9d],
      [.53,.307,.301,.043,0x9fccb6], [.396,.336,.36,.103,0xc7d9bb],
      [.338,.346,.369,.139,0x609ea2], [.327,.348,.37,.143,0xead7a5],
      [.31,.35,.372,.15,0x264d5d],
    ];
    for (let r=0; r<rows.length; r++) {
      const [y, rx, rz, drift, dye] = rows[r];
      for (let j=0; j<=12; j++) {
        const t = j / 12, arc = t * 1.86 - .08, w = Math.cos(t * 19 + y * 3 + side);
        const flare = Math.sin(t * 2.7) * (1 - (y-.31)/.552);
        const x = (Math.sin(arc) * rx * (1 + w*.06) + drift * .24) * side - .075 * flare;
        const z = -rz * Math.cos(arc) - drift - .026 * w - .105 * flare;
        const i = positions.length / 3;
        positions.push(x, y + flare * (.082 * side - .013 * w), z);
        colors.push(...shade(dye, .83 + .26 * w));
        if (r && j) indices.push(i-14,i-1,i, i-14,i,i-13);
      }
    }
    b.add(createGeometry3D({positions,colors,indices}), {keepColors:true});
  }
  fabric.push([start, b.vertexCount, .265, 1.55, 1.33]);
}

function portraitSkin(b) {
  const positions = [], colors = [], indices = [];
  const u = [0,.048,.096,.146,.208,.282,.371,.473,.585,.703,.811,.899,.962,.99,1];
  const front = [...u.slice(1).reverse().map(n => -n), ...u];
  const count = front.length + 4;
  const peach = linearColor3D(0xffcea6), flush = linearColor3D(0xe78f7d);
  for (const [y,rx,cz] of portraitRings) {
    for (let j=0; j<count; j++) {
      const rear = j >= front.length;
      const theta = (j-front.length+1)*Math.PI/5;
      const x = rx*(rear ? Math.cos(theta) : front[j]);
      const z = rear ? cz-rx*.91*Math.sin(theta) : faceDepth(x,y);
      // Arc the underside into the neck rather than carrying the high
      // angle of the mandible all the way round the back of the chin.
      const rise = jawRise(rear ? 1 : front[j],y);
      const throat = rear && y>1.318 ? .008*Math.sin(theta)*bell((y-1.348)/.023) : 0;
      // A rose wash diffuses toward the temples and is softest at its edge.
      const cheek = bell((Math.abs(x)-.12)/.058)*bell((y-1.449)/.027);
      const socket = bell((Math.abs(x)-.086)/.056)*bell((y-1.503)/.023);
      const wing = bell((Math.abs(x)-.017)/.018)*bell((y-1.431)/.011);
      const warmth = .48*cheek + .26*socket + .32*wing;
      // Feather the shadow from the part toward the temples in bind space.
      const fringe = 1.596 - .044*(x/rx)**2 + .009*Math.sin(28*x);
      const shade = .99 - .105*(x/rx)**4 - .26*clamp((1.366-y)/.045)
        - .32*clamp((y-fringe+.049)/.055) - .19*wing - .23*socket;
      const i = positions.length/3;
      positions.push(x,y+rise-throat,z);
      for (let c=0;c<3;c++) colors.push(shade*(peach[c]+(flush[c]-peach[c])*warmth));
      if (i>=count) {
        const next = j+1<count ? i+1 : i-count+1;
        indices.push(i-count,next-count,i, next-count,next,i);
      }
    }
  }
  b.add(createGeometry3D({positions,colors,indices}),{keepColors:true});
}

function ears(b, side) {
  const positions=[], colors=[], indices=[];
  const count=earOutline.length;
  // Sink the front edge into the temple. Only the turned lip of the helix
  // catches the light. The soft lobe shares the cheek's warmer undertone.
  const rings = [[.01,.004,0xcf876c],[.45,.008,0xe7a082],[.68,.009,0xf3ad89],
    [.82,.017,0xffcca3],[1,.012,0xf3b08d],[.86,-.004,0xd78e76],[.01,-.013,0xd58a72]];
  for (const [radius,depth,dye] of rings) {
    for (const [u,v] of earOutline) {
      const i=positions.length/3;
      const lobe=clamp((-v-.012)/.024);
      const d=depth+(radius<.7 ? lobe*.005 : 0);
      positions.push(...earPoint(side,u*radius,v*radius,d));
      colors.push(...shade(dye,.98+v*1.5));
      const next = i%count===count-1 ? i-count+1 : i+1;
      if (i>=count) indices.push(i-count,next-count,i,next-count,next,i);
    }
  }
  b.add(createGeometry3D({positions,colors,indices}),{keepColors:true});

  const detail = (shadow,light,curve) => strip(b,shadow,light,curve.map(([u,y,w,d]) =>
    [...earPoint(side,u,y,d),side*.46*w,0,-.888*w]));
  detail(0xd08c72,0xf8bd94,[
    [-.01,.018,.0004,.012],[.002,.021,.0026,.014],[.011,.016,.0036,.015],
    [.011,.005,.003,.014],[.006,-.004,.002,.012],[.001,-.014,.0004,.01],
  ]);
  detail(0xd6957a,0xf8bd96,[
    [-.012,.003,.0006,.013],[-.01,-.002,.004,.016],[-.01,-.008,.003,.015],[-.012,-.012,.0004,.014],
  ]);
}

// Tapered lines are drawn directly on the curved skin. Their relief is only
// a few millimetres, even along the sides where the surface turns away.
function trace(b, side, from, to, points, lift=.002) {
  strip(b,from,to,points.map(([x,y,w]) => [side*x,y,faceDepth(x,y)+lift,0,w]));
}

function features(b) {
  portraitSkin(b);
  for (const s of sides) {
    ears(b,s);
    trace(b,s,0x482c2b,0x282029,[
      [.038,1.528,.0005],[.047,1.531,.003],[.061,1.534,.005],
      [.082,1.537,.0056],[.101,1.538,.005],[.12,1.536,.004],
      [.137,1.532,.002],[.146,1.528,.0003],
    ]);
    trace(b,s,0xbf775a,0xf6bc99,[
      [.047,1.504,.0002],[.067,1.512,.0013],[.086,1.514,.0016],
      [.108,1.512,.0012],[.123,1.507,.0001],
    ]);
    trace(b,s,0xa55d4d,0xbc725b,[
      [.011,1.428,.0002],[.016,1.43,.0015],[.021,1.43,.0016],[.025,1.429,.0001],
    ],.0016);
    trace(b,s,0xf3ad85,0xffd9b8,[
      [.023,1.443,.001],[.027,1.439,.0015],[.029,1.433,.0001],
    ],.0014);
  }
  // Cupid's bow, a fine smile line and a light, rounder lower lip.
  trace(b,1,0xa84d47,0xdc8371,[
    [-.041,1.399,.0004],[-.031,1.397,.0019],[-.018,1.397,.0035],[-.009,1.398,.0042],
    [0,1.397,.003],[.011,1.398,.0042],[.02,1.397,.0031],[.032,1.398,.0017],[.042,1.401,.0002],
  ],.0032);
  trace(b,1,0xd67f68,0xf09d84,[
    [-.032,1.395,.0001],[-.022,1.391,.0027],[-.01,1.388,.0048],
    [.003,1.388,.005],[.018,1.39,.0036],[.032,1.396,.0005],
  ],.0036);
  trace(b,1,0x8c413f,0x743437,[
    [-.042,1.399,.0004],[-.026,1.395,.0014],[-.012,1.394,.0016],[0,1.393,.0014],
    [.014,1.394,.0016],[.029,1.396,.0014],[.043,1.401,.0003],
  ],.0049);
  trace(b,1,0xffc3a1,0xffd4ae,[[-.012,1.389,.0001],[-.005,1.389,.001],[.006,1.389,.0005]],.0056);
}

function eyelids(b, lashes = false) {
  for (const s of sides) {
    const lid = [], sclera = [], lower=[];
    for (let i=0;i<=12;i++) {
      const t=i/12, curve=Math.sin(Math.PI*t)**.84;
      const x=.04+.092*t, mid=1.483+.009*t;
      const top=mid+.016*curve, bottom=mid-.013*curve;
      sclera.push([x,(top+bottom)*.5,(top-bottom)*.5]);
      lid.push([x,top,.0004+.0039*curve+.0017*t]);
      lower.push([x,bottom,.0002+.00125*curve]);
    }
    lid.push([.141,1.496,.0016],[.148,1.501,.0001]);
    if (lashes) trace(b,s,0x36212a,0x231b24,lid,.009);
    else {
      trace(b,s,0xffe9cf,0xfff8dd,sclera,.004);
      trace(b,s,0xbd7664,0x965c4d,lower,.0055);
    }
  }
}

// Preserve the thickness of the brush line and the lift at the outer corner
// while the iris and the whites gradually disappear beneath the upper lid.
function lashWeight(y,x) {
  const t = clamp((Math.abs(x)-.04)/.092);
  const open = 1.483+.009*t+.016*Math.sin(Math.PI*t)**.84;
  const shut = 1.478 + .006*(2*t-1)**2 + .003*t + .78*(y-open);
  return clamp((y-shut)/(.005+.94*(y-1.481)));
}

function irises(b) {
  for (const s of sides) {
    const iris = (cx,cy,rx,ry,low,high,lift) => {
      const path=[];
      for (let i=0; i<=8; i++) {
        const a=Math.PI*i/8;
        path.push([cx-rx*Math.cos(a),cy,ry*Math.sin(a)]);
      }
      trace(b,s,low,high,path,lift);
    };
    iris(.082,1.488,.0182,.0148,0xa86d49,0x281e27,.0057);
    iris(.082,1.49,.0118,.0116,0x44282a,0x191421,.0069);
    iris(.082-s*.005,1.494,.0044,.0039,0xffdea1,0xfff6d9,.0084);
    iris(.082+s*.007,1.48,.0026,.0021,0xc4804c,0xffcf8c,.0081);
  }
}

// Subdivide a few hand-placed control points in the bind pose. The half
// width vector bends with the lock, so wisps survive a full profile turn.
function comb(b, light, dark, path) {
  const smooth=[];
  for (let i=0;i<path.length-1;i++) {
    const a=path[Math.max(0,i-1)], p=path[i], q=path[i+1], z=path[Math.min(path.length-1,i+2)];
    smooth.push(p, p.map((v,j) => (9*(v+q[j])-a[j]-z[j])/16));
  }
  smooth.push(path.at(-1));
  strip(b, light, dark, smooth);
}

function face(b, name, hero, trim) {
  const elder = name === 'academy keeper';
  const dark = elder ? 0x505865 : hair;
  if (hero) features(b);
  else {
    const cheeks = 0xde9d72;
    sections(b, [
      [1.317, 0.05, 0.043, 0xc18161, 0.071], [1.345, .115, 0.124, cheeks, 0.06],
      [1.417, .186, 0.177, cheeks, 0.042], [1.506, 0.207, 0.195, cheeks, 0.021],
      [1.61, 0.207, 0.184, 0xffcd91, 0.016], [1.704, 0.137, 0.14, cheeks],
    ], 20);
    for (const side of sides) {
      bead(b, cheeks, [side * 0.2, 1.462, 0.014], [0.071, 0.114, 0.055]);
      bead(b, 0x342227, [side * 0.083, 1.488, 0.201], [0.035, 0.032, 0.019], [0, side * 0.42, 0]);
      strip(b,0x422d2d,0x261f25, [[side*.043,1.485,.216,0,.001],
        [side*.08,1.498,.209,0,.006],[side*.124,1.502,.185,0,.001]]);
      strip(b,0x412d2b,dark, [[side*.044,1.531,.21,0,.002],
        [side*.083,1.54,.204,0,.008],[side*.137,1.533,.168,0,.001]]);
    }
    bead(b, 0xe0a17d, [0, 1.446, 0.219], [0.027, 0.03, 0.024]);
    bead(b, 0xa7574e, [0, 1.394, 0.214], [0.054, 0.012, 0.015]);
  }
  sections(b, [
    [1.458, hero ? .213 : .206, hero ? .236 : .222, ink, -.02, 0, 0, hero ? .122 : .129,
      hero ? a => .044*Math.max(0,-Math.cos(a))**2+.025*bell((Math.cos(a)-.21)/.28)-.011*bell((Math.cos(a)+.05)/.15) : null],
    [1.51, .229, .248, dark, -.021, 0, 0, .105],
    [1.604, 0.229, 0.236, dark, -0.026, 0, 0.012, 0.064],
    [1.694, 0.183, 0.196, elder ? 0x7d8390 : 0x354859, -0.026, 0, 0.024, 0.028],
    [1.766, 0.084, 0.095, dark, -0.046, 0, 0.04], [1.779, 0.001, 0.001, dark, -0.046],
  ], hero ? 42 : 24, hero);
  if (hero) {
    // The hair is combed into the knot from a part a little left of centre.
    // Each lock turns edge-on before it disappears behind an ear.
    for (const side of sides) {
      const sweep = [
        [-.035,1.69,.174,.008,.009,.002],[.006*side-.031,1.655,.211,.014,.034,.001],
        [.09*side-.024,1.63,.211,.016,.044,-.003],[.141*side,1.603,.176,.021,.041,-.013],
        [.18*side,1.569,.137,.021,.031,-.018],[.185*side,1.519,.118,.019,.012,-.019],
        [.172*side,1.461,.12,.011,.008,-.012],[.165*side,1.424+(side===1?.012:0),.139,.0004,.0003,0],
      ];
      comb(b,0x403337,0x223441,sweep.map(([x,y,z,w,h,d]) => [x,y,z,side*w,h,d]));
      for (const drift of [-.44,.15,.51]) {
        comb(b,0x354550,0x1c2f3f,sweep.map(([x,y,z,w,h,d]) =>
          [x+side*w*drift,y+h*drift,z+d*drift+.003,side*w*.066,h*.066,d*.076]));
      }
      // A second, much freer brush line slips past the cheek and collar.
      comb(b,0x162534,0x3c4f5a, [
        [.133*side,1.62,.172,.008,0,-.005*side],
        [.153*side,1.578,.162,.008,0,-.008*side],
        [.157*side,1.526,.152,.0055,0,-.0055*side],
        [.151*side,1.477,.146,.0037,0,-.004*side],
        [.154*side,1.443,.143,.003,0,-.003*side],
        [.17*side,1.413,.135,.0004,0,-.0001*side],
      ]);
      comb(b,0x162634,0x3e5059, [
        [.204*side,1.529,-.1,.014,0,.012*side],[.208*side,1.411,-.094,.018,0,.015*side],
        [.223*side,1.364,-.127,.011,0,.012*side],[.248*side,1.334,-.158,.004,0,.005*side],
        [.265*side,1.306,-.188,.0003,0,.0004*side],
      ]);
      // A short lock turns in front of the root of the ear.
      comb(b,0x162634,0x354653,[
        [.204*side,1.568,.10,.001*side,0,-.002],[.211*side,1.536,.087,.005*side,0,-.011],
        [.204*side,1.512,.074,.005*side,0,-.009],[.193*side,1.49,.072,.0025*side,0,-.005],
        [.18*side,1.467,.087,.0002*side,0,-.0003],
      ]);
      // Long glints follow the curved back of the head into the hair tie.
      for (let j=0;j<5;j++) {
        const a = .19+j*.263;
        const lock = (y,w,d,angle,size) => [side*w*Math.sin(angle),y,
          -.026-d*Math.cos(angle), size*Math.cos(angle),0,side*size*Math.sin(angle)];
        strip(b,0x172433,0x51616b, [
          lock(1.397,.198,.217,a+.28,.0008),lock(1.455,.232,.248,a+.17,.006),
          lock(1.555,.232,.246,a,.007),lock(1.655,.195,.21,a-.066,.006),
          lock(1.74,.116,.142,a-.13,.0005),
        ]);
      }
    }
    comb(b,0x172635,0x263846, [
      [-.045,1.662,.21,.003,.003,0],[-.037,1.616,.233,.022,.01,.001],
      [-.064,1.581,.226,.02,.014,.003],[-.109,1.56,.205,.009,.008,.004],
      [-.139,1.537,.178,.0006,.0006,.0006],
    ]);
    // A few glints curve under the jade pin and contour the crown.
    for (const s of sides) for (let j=0;j<3;j++) {
      const q = .018*j;
      comb(b,0x1b2d3c,0x3e525f,[
        [-.038+s*q,1.758,.076,.001,0,-s*.0005],
        [-.026+s*(.054+q),1.717,.167,.003,0,-s*.002],
        [-.018+s*(.111+q),1.663,.192-q,.004,0,-s*.003],
        [s*(.157+q),1.625,.166-q,.002,0,-s*.002],
        [s*(.179+q),1.603,.132-q,.0001,0,-s*.0002],
      ]);
    }
  } else {
    for (const s of sides) {
      oval(b, dark, [s * 0.182, 1.54, 0.11], [0.073, 0.252, 0.079], [-0.12, 0, -s * 0.19]);
    }
    oval(b, dark, [-0.083, 1.612, 0.179], [0.264, 0.087, 0.092], [0, -0.19, 0.41]);
    oval(b, dark, [0.132, 1.602, 0.154], [0.158, 0.078, 0.072], [0, 0.42, -0.55]);
  }
  if (name === 'ferryman') {
    for (const side of sides) {
      oval(b, 0x655647, [side * 0.048, 1.392, 0.212], [0.116, 0.036, 0.031], [0, side * 0.21, -side * 0.21]);
    }
    // A rolled reed brim with a darker underside and fine radial weave.
    sections(b, [
      [1.563, 0.439, 0.421, 0x845433, -0.022, 0, 0, 0.024],
      [1.583, 0.458, 0.439, 0x9e6937, -0.022, 0, 0, 0.024],
      [1.607, 0.453, 0.434, 0xefbd64, -0.022, 0, 0, 0.023],
      [1.62, 0.408, 0.394, 0xc58a43, -0.022, 0, 0.018, 0.022],
      [1.788, 0.102, 0.098, 0xf5cd79, -0.022, 0, 0.042],
      [1.809, 0.064, 0.061, leather, -0.022], [1.818, 0.001, 0.001, leather, -0.022],
    ], 32);
  } else if (elder || name === 'night reader') {
    sections(b, [
      [1.574, 0.235, 0.246, ink, -0.027, 0, 0, 0.043],
      [1.621, 0.238, 0.242, 0x435466, -0.03, 0, 0, 0.039],
      [1.656, 0.223, 0.235, ink, -0.038, 0, 0, 0.025],
      [1.816, 0.162, 0.16, 0x263846, -0.063], [1.831, 0.001, 0.001, ink, -0.063],
    ], 12);
    block(b, brass, [0, 1.648, 0.218], [0.065, 0.053, 0.025]);
    if (elder) {
      oval(b, 0x786f65, [0, 1.353, 0.18], [0.18, 0.064, 0.054]);
      oval(b, 0xb5aa93, [0, 1.271, 0.176], [0.089, 0.204, 0.071], [-0.24, 0, 0]);
    }
  } else if (name === 'street neighbor' || name === 'river resident') {
    for (const s of sides) {
      oval(b, dark, [0.168 * s, 1.689, -0.119], [0.211, 0.222, 0.182]);
      oval(b, 0xe19973, [0.237 * s, 1.705, -0.067], [0.066, 0.078, 0.078]);
      oval(b, brass, [0.212 * s, 1.395, 0.034], [0.039, 0.069, 0.045]);
    }
  } else {
    if (!hero) {
      sections(b, [
        [1.57, 0.243, 0.263, shade(trim, 0.58), -0.019, 0, 0, 0.044],
        [1.63, 0.244, 0.265, trim, -0.02, 0, 0, 0.04],
        [1.649, 0.237, 0.258, trim, -0.021, 0, 0, 0.039],
      ]);
    }
    if (hero) {
      sections(b, [
        [1.764, 0.107, 0.096, ink, -0.101], [1.823, 0.13, 0.112, 0x213142, -0.101, 0, 0.025],
        [1.872, 0.119, 0.101, 0x354659, -0.104, 0, 0.04, 0.012],
        [1.905, 0.077, 0.069, 0x172736, -0.106, 0, 0.025, 0.005],
        [1.923, 0.001, 0.001, ink, -0.108],
      ], 24, true);
    } else oval(b, dark, [0, 1.81, -0.104], [0.242, 0.223, 0.209]);
    rod(b, hero ? vermilion : trim, [0, 1.762, -0.096], [0.254, 0.066, 0.249]);
    rod(b, brass, [0, 1.798, -0.096], [0.248, 0.014, 0.238]);
    if (hero) {
      rod(b, brass, [-0.004, 1.804, -0.096], [0.021, 0.469, 0.021], [0, 0, 1.372]);
      // Two jade leaves and a short red tassel on the hairpin.
      bead(b, 0x6ac9ad, [-0.238, 1.849, -0.095], [0.105, 0.056, 0.066], [0, 0.2, -0.56]);
      bead(b, 0xbbe5bf, [-0.23, 1.864, -0.112], [0.074, 0.034, 0.041], [0, 0, 0.82]);
      bead(b, brass, [-0.217, 1.843, -0.096], [0.042, 0.042, 0.074]);
      rod(b, 0xe5ac53, [-0.247, 1.78, -0.092], [0.009, 0.127, 0.009]);
      bead(b, 0xaddec6, [-0.247, 1.709, -0.092], [0.044, 0.053, 0.045]);
      sections(b, [
        [1.593, 0.027, 0.023, 0xc22d21, -0.093, -0.251, 0.1],
        [1.644, 0.021, 0.015, 0xf45733, -0.093, -0.247],
        [1.689, 0.008, 0.01, brass, -0.093, -0.247],
      ], 8);
      bead(b, vermilion, [0.088, 1.762, -0.176], [0.087, 0.084, 0.086]);
    }
  }
}

function straps(b) {
  for (const s of sides) {
    const strap = [
      [s * 0.134, 1.055, -0.248, 0.021], [s * 0.168, 1.173, -0.182, 0.021], [s * 0.176, 1.278, -0.104, 0.02],
      [s * 0.174, 1.307, -0.022, 0.021], [s * 0.173, 1.305, 0.051, 0.021], [s * 0.177, 1.211, 0.143, 0.021],
      [s * 0.188, 1.052, 0.127, 0.017], [s * 0.161, 0.947, 0.122, 0.021],
    ];
    strip(b, 0x442a29, 0x955c3a, strap);
    strip(b, 0xa97350, 0xecc680, strap.map(([x,y,z,w]) => [x+s*w*.61, y+.002, z+.002, .0025]));
    block(b, 0xd9ae6a, [s*.184,1.117,.139],[.045,.031,.009], [0,0,.09*s]);
    block(b, 0x643829, [s*.184,1.117,.145],[.03,.018,.008], [0,0,.09*s]);
  }
}

function bookCase(b) {
  block(b, leather, [0, 1.002, -0.266], [0.418, 0.506, 0.225]);
  block(b, 0xaf6334, [0, 1.009, -0.37], [0.369, 0.429, 0.044]);
  block(b, 0x73432e, [0, 1.204, -0.279], [0.443, 0.11, 0.256]);
  block(b, 0xc77b3c, [0, 1.263, -0.278], [0.438, 0.033, 0.243]);
  for (const side of sides) {
    block(b, 0x623128, [side * 0.119, 1.003, -0.395], [0.039, 0.489, 0.021]);
    for (const y of [0.786, 1.222]) {
      block(b, brass, [side * 0.184, y, -0.379], [0.075, 0.058, 0.068]);
      block(b, 0xdf9745, [side * 0.216, y, -0.299], [0.019, 0.057, 0.164]);
    }
  }
  // Grain follows the wood, with slight runs of worn lacquer at both
  // corners. The two faces of the case read even at a three-quarter angle.
  for (const side of sides) {
    for (let i=0; i<7; i++) {
      const x = .211*side, z = -.362 + i * .029;
      strip(b,0x582d27,0x925539, [
        [x,.8,z,0,0,.001],[x,.891,z+.012,0,0,.006],
        [x,1.011,z+Math.cos(i)*.015,0,0,.003],[x,1.155,z,0,0,.0001],
      ]);
    }
    for (let i=0; i<6; i++) {
      const y = .838 + i*.054;
      strip(b,0x6f3f2a,0xe39a54, [[side*.138,y,-.394,0,.001],
        [side*.158,y+.007,-.394,0,.004],[side*.184,y+.005,-.394,0,.0005]]);
    }
    for (let i=0; i<9; i++) {
      const y = .803 + i * .046;
      strip(b,0x965e40,0xe3a965, [
        [side*.133,y,-.407,0,.0025],[side*.133,y+.018,-.407,0,.002],
      ]);
    }
  }
  block(b, 0xd89852, [0, 1.244, -.409], [.422,.009,.005]);
  block(b, 0xaf6334, [0, .785,-.406],[.375,.023,.006]);
  block(b, 0x45272b, [0, 1.112, -0.409], [0.105, 0.134, 0.013]);
  block(b, brass, [0, 1.104, -0.421], [0.076, 0.079, 0.019], [0, 0, Math.PI / 4]);
  bead(b, leather, [0, 1.105, -0.432], [0.029, 0.034, 0.017]);
  // Brass pins and a miniature inlay of the two mountain ridges under a moon.
  for (const s of sides) {
    for (const y of [0.786, 1.222]) {
      block(b, 0x995329, [s * 0.184, y, -0.416], [0.021,0.021,0.008], [0,0,Math.PI/4]);
    }
    block(b, 0xdf9c49, [s * 0.09, 0.952, -0.397], [0.008,0.225,0.008]);
  }
  block(b, 0x663325, [0,0.954,-0.396], [0.171,0.229,0.005]);
  const ridge = (tint, line, z) => strip(b, 0x63312b, tint,
    line.map(([x, h]) => [x, 0.84 + h/2, z, 0, h/2]));
  ridge(0xc48646, [[-0.084,0.077],[-0.049,0.122],[-0.032,0.112],[0.001,0.149],
    [0.035,0.081],[0.052,0.092],[0.084,0.066]], -0.401);
  ridge(0x679a8e, [[-0.084,0.046],[-0.042,0.077],[-0.016,0.041],
    [0.022,0.067],[0.057,0.047],[0.084,0.06]], -0.403);
  bead(b, 0xffd68c, [-0.044,1.014,-0.404], [0.045,0.046,0.008]);
  block(b, brass, [0,0.836,-0.402], [0.188,0.011,0.009]);
  // Travelling scroll tied horizontally just above the lid.
  rod(b, 0xf2d397, [0, 1.322, -0.297], [0.14, 0.487, 0.14], [0, 0, Math.PI / 2]);
  rod(b, leather, [0, 1.322, -0.297], [0.048, 0.59, 0.048], [0, 0, Math.PI / 2]);
  for (const x of [-0.151, 0.151]) {
    rod(b, vermilion, [x, 1.322, -0.297], [0.147, 0.041, 0.147], [0, 0, Math.PI / 2]);
    rod(b, brass, [x * 1.865, 1.322, -0.297], [0.069, 0.046, 0.069], [0, 0, Math.PI / 2]);
  }
  block(b, 0xf1c978, [0.11, 1.095, -0.42], [0.061, 0.018, 0.013]);
  strip(b, 0x9c2424, 0xf24e2b, [
    [0.107, 1.095, -0.416, 0.022], [0.119, 0.835, -0.418, 0.024],
    [0.101, 0.712, -0.415, 0.036, 0.003, 0.011], [0.157, 0.587, -0.438, 0.035, 0.021, 0.016],
  ]);
}

function ties(b) {
  // A twist in the silk shows the nearly white selvage, then the darker
  // reverse. The two tips separate in the wake of a turn.
  const long = [
    [.093,1.77,-.16,.008,.024,.007], [.161,1.718,-.243,.008,.034,-.002],
    [.241,1.626,-.352,.028,.037,.013], [.33,1.521,-.422,.041,.013,.019],
    [.384,1.448,-.53,.035,-.011,.022], [.413,1.414,-.646,.023,-.025,.008],
    [.49,1.4,-.728,.015,-.033,-.01], [.603,1.417,-.802,.01,-.017,-.013],
    [.684,1.46,-.868,0,-.001,.001],
  ];
  strip(b,0x862725,0xf45930,long);
  strip(b,0xb43824,0xffbc73,long.map(([x,y,z,w,h,d]) =>
    [x+w*.82,y+h*.82,z+d*.82+.002,w*.07,h*.07,d*.07]));
  strip(b,0x9d2b24,0xef693a, [
    [.095,1.762,-.174,.01,.018],[.149,1.669,-.27,.021,.021],
    [.209,1.582,-.36,.021,.025,.003],[.328,1.54,-.455,.018,.025,.009],
    [.443,1.54,-.57,.01,.022,.006],[.515,1.561,-.64,.001,.018,.003],
    [.613,1.598,-.697,.001,.001,.001],
  ]);
}

function hands(b, side, x) {
  // The writing hand turns its palm into the shaft. At rest the free hand
  // hangs half open with each finger bending at a slightly different height.
  const grip = side < 0;
  sections(b, [
    [.632,.024,.021,0xd28b67,.139,x], [.645,.04,.035,skin,.139,x],
    [.676,.046,.042,0xffcba0,.137,x], [.719,.039,.039,skin,.117,x],
    [.753,.034,.037,0xe7a47f,.112,x],
  ], 10);
  if (grip) {
    for (let digit = 0; digit < 4; digit++) {
      const y = .637 + digit * .019;
      // A wrapped finger reads across the shaft, never along its axis.
      const reach = digit === 0 ? .073 : .086;
      bead(b, digit === 3 ? 0xffcfa4 : skin, [x-.012,y,.177],
        [reach,.025,.044], [.02,.19-.072*digit,-.061]);
      strip(b,0xbd795b,0xe6a078, [
        [x-.044,y-.006,.184,0,.0003], [x-.017,y-.01,.193,0,.0014],
        [x+.013,y-.009,.19,0,.0003],
      ]);
    }
    bead(b,0xfec39b,[x+.026,.695,.185],[.036,.067,.035],[.22,-.16,.65]);
  } else {
    for (let i=0;i<4;i++) {
      const u = x + (i-1.5) * .021;
      const end = [.602,.592,.597,.61][i];
      const z = .156 - i*.009;
      sections(b, [
        [end,.003,.004,0xdf976e,z-.012,u-.012],
        [end+.006,.01,.013,0xf1b68d,z-.008,u-.01],
        [.63,.0118,.017,0xffc49a,z+.004,u],
        [.66,.013,.025,skin,z,u],
      ], 6);
    }
    bead(b,skin,[x-.037,.676,.165],[.033,.073,.039],[.41,-.12,-.22]);
  }
}

function sleeve(b, s, robe, trim, hero, fabric) {
  const start = b.vertexCount;
  const x = s * 0.312, cuff = hero ? 0x285362 : shade(robe, 0.51);
  sections(b, [
    [0.691, 0.071, 0.1, ink, 0.058, x, 0, hero ? 0.089 : 0.054],
    [0.702, 0.106, 0.159, cuff, 0.025, x, 0, hero ? 0.136 : 0.061],
    [0.739, 0.126, 0.174, cuff, 0.02, x, 0.032, hero ? 0.14 : 0.06],
    [0.75, 0.127, 0.175, trim, 0.019, x, 0.035, hero ? 0.14 : 0.059],
    [0.764, 0.128, 0.177, trim, 0.019, x, 0.034, hero ? 0.134 : 0.055],
    [0.791, 0.13, 0.18, cuff, 0.018, x, 0.035, hero ? 0.117 : 0.05],
    ...(hero ? [
      [0.823, 0.131, 0.179, 0x75aeab, 0.015, x, 0.049, 0.085, foothills],
      [0.833, 0.13, 0.178, 0xd7dbba, 0.014, x, 0.052, 0.083, foothills],
      [0.853, 0.129, 0.177, 0x93c6bb, 0.011, x, 0.06, 0.078, foothills],
    ] : [[0.892, 0.128, 0.174, robe, 0.009, x, 0.067, 0.04]]),
    [1.034, 0.112, 0.149, robe, 0, s * 0.287, 0.043],
    [1.18, 0.109, 0.138, shade(robe, 1.27), 0, s * 0.262],
    [1.247, 0.086, 0.102, shade(robe, 1.52), 0, s * 0.24],
    [1.273, 0.018, 0.028, shade(robe, 1.57), 0, s * 0.228],
  ], hero ? 20 : 12);
  if (hero) fabric.push([start, b.vertexCount, 0.689, 1.54, 1.71]);
  if (hero) {
    // Ink-blue seams and pale crests catch on the radiating sleeve folds.
    for (const offset of [-.05, .027]) {
      strip(b,0x3c7b7f,0x95c1ac, [
        [s*.264+offset,1.225,.117,.002],[s*.29+offset,1.142,.143,.008],
        [s*.294+offset,1.033,.156,.005],[s*.296+offset,.99,.173,.0002],
      ]);
    }
    // The folded lining closes the deep sleeve behind the wrist.
    sections(b, [
      [.686,.069,.098,0x142e40,.057,x,0,.094],
      [.706,.083,.116,0x325767,.05,x,0,.101],
      [.73,.045,.054,0x223943,.1,x,0,.055],
      [.744,.001,.001,0x162734,.092,x],
    ], 14);
    // A glimpse of the undyed inner cuff beneath the blue facing.
    sections(b, [
      [.715,.062,.064,0xac9073,.109,x], [.734,.066,.073,silk,.101,x],
      [.793,.078,.083,0xfff3d3,.085,x], [.828,.059,.077,0xbb9460,.077,x],
    ], 10);
    hands(b,s,x);
    return;
  }
  oval(b, silk, [x, 0.747, 0.077], [0.167, 0.148, 0.173]);
  oval(b, skin, [x, 0.678, 0.126], [0.117, 0.151, 0.136]);
  bead(b, skin, [x - s * 0.047, 0.689, 0.158], [0.049, 0.079, 0.058]);
}

function boot(b, s, hero) {
  const x = 0.127 * s;
  sections(b, [
    [0.036, 0.078, 0.132, ink, 0.038, x], [0.056, 0.087, 0.154, 0x987750, 0.047, x],
    [0.073, 0.086, 0.158, ink, 0.05, x], [0.122, 0.082, 0.146, ink, 0.057, x, 0, 0.011],
    [0.164, 0.071, 0.083, 0x32404e, 0.009, x], [0.206, 0.072, 0.075, ink, 0, x],
    [0.221, 0.074, 0.077, 0xad895d, 0, x], [0.245, 0.072, 0.074, leather, 0, x],
    [0.32, 0.068, 0.069, ink, 0, x],
    [0.497, 0.087, 0.086, ink, 0, x],
  ], 12);
  if (hero) {
    strip(b,0x9a7951,0xe8be7d, [
      [x-.075,.112,.119,.002,.001],[x-.056,.109,.164,.001,.004],
      [x,.103,.21,0,.003],[x+.056,.109,.164,.001,.004],[x+.075,.112,.119,.002,.001],
    ]);
    strip(b,0x374855,0x1b2a34, [
      [x,.11,.211,.04], [x,.138,.169,.034], [x,.163,.095,.026], [x,.204,.077,.009],
    ]);
  } else oval(b, ink, [x, 0.11, 0.165], [0.133, 0.083, 0.097]);
}

function brush(b) {
  const x = -0.32, z = 0.16;
  for (const y of [0.54, 0.567, 0.97, 1.008]) rod(b, brass, [x, y, z], [0.047, 0.009, 0.047]);
  rod(b, 0x5e3124, [x, 0.755, z], [0.043, 0.583, 0.043]);
  rod(b, brass, [x, 0.475, z], [0.055, 0.072, 0.055]);
  rod(b, brass, [x, 1.043, z], [0.052, 0.03, 0.052]);
  sections(b, [
    [0.287, 0.001, 0.001, ink, z + 0.034, x], [0.342, 0.029, 0.03, ink, z + 0.021, x],
    [0.386, 0.042, 0.043, ink, z, x], [0.415, 0.041, 0.04, silk, z, x],
    [0.445, 0.027, 0.027, silk, z, x],
  ], 10);
}

function journal(b) {
  block(b, 0x224554, [0, 0.958, 0.345], [0.444, 0.082, 0.29]);
  block(b, silk, [0, 0.96, 0.355], [0.431, 0.056, 0.277]);
  block(b, 0xe9d7a6, [0.153, 1.001, 0.347], [0.06, 0.008, 0.205]);
  for (const x of [-0.16, -0.096, -0.032, 0.032, 0.096, 0.16]) {
    block(b, brass, [x, 1, 0.22], [0.009, 0.008, 0.044]);
  }
  strip(b, vermilion, 0x9c2424, [
    [-0.09, 0.963, 0.471, 0.024], [-0.091, 0.957, 0.512, 0.023],
    [-0.102, 0.777, 0.545, 0.025, 0.018],
  ]);
}

function trade(b, name, carrying) {
  if (name === 'food vendor' || name === 'printmaker') {
    const dye = name === 'food vendor' ? 0xc9a16e : 0x394552;
    strip(b, dye, 0x9b8464, [
      [0, 1.151, 0.196, 0.122], [0, 0.934, 0.191, 0.157],
      [0, 0.745, 0.198, 0.189], [0, 0.43, 0.226, 0.223],
    ]);
    block(b, 0x61452f, [0, 0.88, 0.195], [0.361, 0.043, 0.019]);
    block(b, silk, [0.079, 0.731, 0.211], [0.12, 0.103, 0.019], [0, 0, -0.087]);
  }
  if (name === 'ferryman' && carrying) {
    // Split cane basket, with the dark interior just below the rolled rim.
    sections(b, [
      [0.849, 0.135, 0.1, leather, 0.332], [0.874, 0.16, 0.108, 0x99613c, 0.332],
      [0.934, 0.203, 0.142, 0xc68648, 0.332, 0, 0.028],
      [0.95, 0.211, 0.148, 0x79502d, 0.332], [1.035, 0.23, 0.163, 0xd8a564, 0.332, 0, 0.025],
      [1.051, 0.243, 0.175, 0x77452b, 0.332], [1.079, 0.243, 0.175, 0xf0c376, 0.332],
      [1.08, 0.21, 0.153, 0xb48752, 0.332], [1.044, 0.201, 0.139, 0x463730, 0.332],
      [1.04, 0.002, 0.002, ink, 0.332],
    ], 24);
    oval(b, 0x869e9c, [-0.036, 1.068, 0.344], [0.303, 0.094, 0.101], [0, 0.39, 0.09]);
    oval(b, 0x577b7c, [0.087, 1.102, 0.297], [0.102, 0.034, 0.127], [0, 0.39, 0.52]);
  } else if (name === 'tea apprentice' && carrying) {
    block(b, 0x633526, [0, 0.885, 0.339], [0.483, 0.047, 0.289]);
    block(b, 0xcd9150, [0, 0.91, 0.339], [0.492, 0.016, 0.295]);
    oval(b, 0x3c7376, [-0.077, 1.006, 0.321], [0.195, 0.187, 0.189]);
    rod(b, 0xa2c9a5, [-0.077, 1.087, 0.321], [0.151, 0.024, 0.152]);
    oval(b, brass, [-0.077, 1.114, 0.321], [0.047, 0.049, 0.048]);
    rod(b, 0x599391, [-0.183, 1.036, 0.321], [0.049, 0.134, 0.052], [0, 0, 0.882]);
    for (const z of [0.272, 0.404]) {
      sections(b, [
        [0.915, 0.035, 0.035, 0x5d7778, z, 0.116], [0.989, 0.06, 0.06, 0xf7efcc, z, 0.116],
        [0.996, 0.056, 0.056, silk, z, 0.116], [0.99, 0.05, 0.05, 0x885321, z, 0.116],
        [0.988, 0.001, 0.001, 0xa86725, z, 0.116],
      ], 10);
    }
  } else if (carrying) {
    const cover = name === 'night reader' ? 0x375373 : 0x8b5132;
    for (let j = 0; j < 2; j++) {
      const y = 0.901 + j * 0.086;
      block(b, cover, [0, y, 0.312], [0.422, 0.08, 0.264]);
      block(b, silk, [0, y + 0.001, 0.321], [0.401, 0.058, 0.261]);
    }
    block(b, leather, [0, 0.946, 0.314], [0.033, 0.174, 0.283]);
    block(b, 0xedd8ac, [0.133, 1.031, 0.308], [0.059, 0.012, 0.183]);
  }
}

function makeFigure(name, robe, trim, hero, carrying) {
  const player = new Object3D();
  player.name = name;
  const bones = [];
  function bone(parent, label, x, y, z = 0) {
    const node = parent.addChild(new Bone3D());
    node.name = label;
    node.setPosition(x, y, z);
    bones.push(node);
    return node;
  }
  const coat = bone(player, 'waist', 0, 0.895);
  const head = bone(coat, 'neck', 0, 0.435);
  const hem = bone(coat, 'pleats', 0, -0.041);
  const sleeves = sides.map(s => bone(coat, 'shoulder', s * 0.235, 0.304));
  const elbows = sides.map((s, i) => bone(sleeves[i], 'elbow', s * 0.065, -0.236, 0.016));
  const feet = sides.map(s => bone(player, 'ankle', s * 0.127, 0.128));
  const wrist = hero && bone(elbows[0], 'brush', -0.02, -0.285, 0.144);
  const book = hero && bone(coat, 'restored journal', 0, 0.063, 0.345);
  const pack = hero && bone(coat, 'scroll case', 0, .107, -.266);
  const train = hero && bone(coat, 'trailing silk', 0, -.04, -.19);
  const ribbon = hero && bone(head, 'hair ribbon', 0.095, 0.432, -0.174);
  const lids = hero && bone(head, 'eyelids', 0, .151, .2);
  const gaze = hero && bone(lids, 'gaze', 0, 0, 0);
  const b = createGeometryBuilder3D(), groups = [], fabric = [];
  // Blend the waist into the loose hem, and the dropped sleeve over the elbow.
  function sew(joint, draw, other = joint, blend = null) {
    const start = b.vertexCount;
    draw();
    groups.push({ start, end: b.vertexCount, first: bones.indexOf(joint), second: bones.indexOf(other), blend });
  }
  sew(coat, () => dress(b, hero, robe, trim, fabric), hem, y => clamp((0.88 - y) / 0.56));
  sew(head, () => face(b, name, hero, trim));
  if (hero) {
    sew(lids, () => eyelids(b));
    sew(head, () => eyelids(b,true), lids, lashWeight);
    sew(gaze, () => irises(b));
    sew(coat, () => trainPanels(b, fabric), train, y => clamp((.856 - y) / .46));
    sew(coat, () => straps(b));
    sew(pack, () => bookCase(b));
    sew(head, () => ties(b), ribbon, y => clamp((1.753 - y) * 3.7));
    sew(wrist, () => brush(b));
    sew(book, () => journal(b));
  } else sew(coat, () => trade(b, name, carrying));
  sides.forEach((s, i) => {
    sew(sleeves[i], () => sleeve(b, s, robe, trim, hero, fabric), elbows[i], y => clamp((1.076 - y) / 0.214));
    sew(feet[i], () => boot(b, s, hero), hem, y => clamp((y - 0.145) / 0.202));
  });
  const geometry = b.build();
  const joints = new Uint8Array(geometry.vertexCount * 4);
  const weights = new Float32Array(geometry.vertexCount * 4);
  const uv = hero ? new Float32Array(geometry.vertexCount * 2).fill(0.5) : null;
  const vertices = geometry.getAttribute('position').data;
  for (const { start, end, first, second, blend } of groups) {
    for (let j = start; j < end; j++) {
      const fraction = blend ? blend(vertices[3 * j + 1],vertices[3 * j]) : 0;
      joints[j * 4] = first;
      joints[j * 4 + 1] = second;
      weights[j * 4] = 1 - fraction;
      weights[j * 4 + 1] = fraction;
    }
  }
  geometry.setAttribute('joints', new Attribute3D(joints, 4));
  geometry.setAttribute('weights', new Attribute3D(weights, 4));
  // Bind the weave only to panels of cloth. Fingers and collar share the
  // arm and torso bones but keep their plain texel as the sleeves move.
  for (const [first, last, base, height, width] of fabric) {
    for (let i = first; i < last; i++) {
      const x = vertices[3*i], y = vertices[3*i+1], z = vertices[3*i+2];
      uv[2*i] = (x + 0.62*z) * width + .37;
      uv[2*i+1] = 0.01 + 0.98 * clamp((y - base) * height);
    }
  }
  if (uv) geometry.setAttribute('uv', new Attribute3D(uv, 2));
  const mesh = player.addChild(new Mesh3D(geometry, hero ? getCostume() : cloth));
  mesh.name = name + ' costume';
  mesh.castShadow = hero;
  player.updateWorldMatrices();
  mesh.bind(new Skeleton3D(bones));
  const contact = player.addChild(new Mesh3D(shadow, wash));
  contact.name = 'ground shadow';
  contact.setPosition(0, hero ? 0.048 : 0.056, 0);
  contact.pickable = false;
  return { player, coat, sleeves, elbows, feet, head, hem, wrist, book, ribbon, train, pack, lids, gaze, carrying, hero,
    clock: 0, stride: 0, phase: 0, yaw: undefined, district: undefined, handover: 0 };
}

function pose(f, turn, stroke, sweep, press=0) {
  const { stride, phase, clock, handover, hero, carrying } = f;
  const gait = Math.sin(phase) * stride, shift = Math.cos(phase) * stride;
  const breath = Math.sin(clock * 2.55) * (1 - stride);
  const load = carrying ? 1 : handover;
  const rest = hero ? (1 - load) * (1 - stride) * (1 - stroke) : 0;
  const lift = (1 - Math.cos(phase * 2)) * 0.019 * stride;
  const lag = hero ? f.curl : 0;
  const sway = hero ? f.sway : 0;
  const offer=handover*handover*(3-2*handover);
  const nod=offer*(.112+.082*Math.sin(Math.PI*offer));
  const glance=hero ? Math.sin(clock*.91)*Math.sin(clock*.56)*rest : 0;
  f.coat.setPosition(-0.036 * shift + .017 * rest, 0.895 + lift + breath * 0.009 - .049*stroke - .036*press - .038*offer, .046*stroke+.035*offer);
  f.coat.setRotation(0.092 * stride + 0.193*stroke + .119*press + .135*offer + breath * 0.012,
    0.092 * gait + 0.142 * turn + 0.31 * sweep + .095 * rest, 0.04 * shift - 0.078 * turn + 0.061 * stroke + .033 * rest);
  f.head.setRotation(-0.084 - 0.077 * stride + 0.079 * stroke + .077*press + nod + breath * 0.021,
    0.22 * turn - 0.071 * gait - 0.225 * sweep + Math.sin(clock * 1.13) * 0.116 * (1 - stride) - .169 * rest, -0.047 * shift - .048 * rest + glance*.041 - .043*turn);
  f.hem.setRotation(0.053 * stride - 0.22 * stroke, -0.193 * gait - 0.135 * lag - .082*sway, -0.097 * shift);
  for (let i = 0; i < 2; i++) {
    const side = sides[i], write = i === 0 ? stroke : 0;
    if (hero) setFoot(f,i,stroke);
    else {
      const liftFoot = Math.max(0, shift * side);
      f.feet[i].setPosition(side*.127,.128+liftFoot*.109,side*gait*.18);
      f.feet[i].setRotation(-.28*liftFoot,side*.107,0);
    }
    f.sleeves[i].setRotation(-0.066 + side * .112 * rest + side * (.412*gait+.102*sway) * (1 - load) - .84*write - (carrying ? .251 : .354)*load,
      (i === 0 ? sweep * 0.71 + .197 * rest : 0) - side * load * 0.26,
      side * (0.078 + 0.072 * stride + 0.38 * stroke - 0.093 * load));
    f.elbows[i].setRotation(-0.182 - (i === 0 ? .473 : -.052) * rest - 0.22 * stride * (1 - load) - .72*write + (i===0 ? .17*press : -.18*stroke) - (carrying ? .255 : .508)*load - breath * 0.026,
      -side * (0.107 + load * 0.27), -side * (0.083 + load * 0.235 + (i === 0 ? .076 : 0) * rest));
  }
  if (hero) {
    f.pack.setPosition(.014, .029 + lift * .35, -.252);
    f.pack.setRotation(-.051 + .042 * shift, .022 * gait - .11*lag, -.083 - .056 * shift + .034*sway);
    const wind = Math.sin(clock*2.9 - .7) * .043 + Math.sin(clock*1.7) * .038;
    f.train.setRotation(.055 + .234 * stride + wind - .119 * stroke,
      -.098*gait - .13*sway - .32*lag + wind, -.083*shift+.142*lag);
    f.book.setScale(Math.max(0.001, clamp((handover - 0.2) * 1.4)));
    f.book.setPosition(0,.064+.056*offer,.06+.337*offer);
    f.book.setRotation(-.155*offer,0,0);
    f.wrist.setScale(Math.max(0.001, 1 - handover * 2.5));
    f.wrist.setRotation(0.42 + .5 * rest + 0.2 * stride + 1.055*stroke+.13*press, -.169*sweep, -0.235 - .17 * rest - 0.49 * stroke - 0.22 * sweep);
    f.ribbon.setRotation(-0.32 * stride + 0.12 * Math.sin(clock * 4.2) - 0.1 * gait,
      0.151*Math.sin(clock*3.27)-.42*lag-.076*sway,-.109*shift-.062*sway+.118*lag);
  }
}

export function traveler(parent) {
  const figure = makeFigure('traveler', 0x4c9291, 0xe2c58f, true, false);
  // Scale after binding so the full costume, book and scroll keep their
  // proportions, including when the torso and shoulders turn.
  figure.player.setScale(.825, 1.074, .846);
  figure.head.setScale(.766, .78, .805);
  figure.pack.setScale(.935, .779, .91);
  parent.addChild(figure.player);
  followStep(figure,{},0,true,0);
  pose(figure, 0, 0, 0);
  return figure;
}

export function animateTraveler(f, dt, state) {
  const { x, z, angle, district } = state;
  const elapsed = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0;
  const snap = !elapsed || f.yaw === undefined || f.district !== district || Boolean(state.portrait)!==f.portrait;
  f.portrait=Boolean(state.portrait);
  f.district = district;
  f.clock += elapsed;
  if (snap) {
    f.yaw = angle;
    f.stride = f.phase = f.handover = 0;
  }
  const difference = angle - f.yaw;
  const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
  f.yaw += turn * (1 - Math.exp(-elapsed * 15));
  f.player.setPosition(x, 0, z);
  f.player.setRotation(0, f.yaw, 0);
  followStep(f,state,elapsed,snap,turn);
  const giving = state.panel === 'ending' || state.ending;
  f.handover += ((giving ? 1 : 0) - f.handover) * (elapsed ? 1 - Math.exp(-elapsed * 6) : 1);
  const reveal = district === 'huizhou' ? state.printProgress : state.bridgeProgress;
  // Still frames and district cuts always show a fully open gaze. On the
  // live actor, closing is quicker than reopening, with uneven intervals.
  const cycle = f.clock % 8.7;
  const blinkTime = cycle < 4.3 ? cycle - 2.71 : cycle - 6.53;
  const blink = snap ? 0 : clamp(1 - Math.abs(blinkTime)/(blinkTime<0 ? .08 : .135));
  const close = blink*blink*(3-2*blink);
  f.lids.setScale(1, 1-.94*close, 1);
  f.lids.setPosition(0,.151-.005*close,.2-.006*close**4);
  f.gaze.setPosition(snap ? 0 : .0024*Math.tanh(3*Math.sin(f.clock*1.74)), 0, 0);
  const t = elapsed && reveal > 0 && reveal < 1 ? reveal : 0;
  const [stroke,sweep,press]=writeGesture(t);
  pose(f,f.lead,stroke,sweep,press);
}

export function passerby(parent, name, x, z, angle, robe, collar, carrying = false) {
  const f = makeFigure(name, robe, collar, false, carrying);
  const person = f.player;
  const size = name === 'street neighbor' || name === 'tea apprentice' ? 0.806
    : name === 'academy keeper' || name === 'ferryman' ? 0.912 : 0.863;
  person.setScale(.91*size, size, .94*size);
  if (name === 'ferryman') f.head.setScale(.98, .936, .95);
  else f.head.setScale(.852, .857, .875);
  person.setPosition(x, 0, z);
  person.setRotation(0, angle, 0);
  parent.addChild(person);
  pose(f, 0, 0, 0);
  if (name === 'food vendor' || name === 'printmaker') {
    f.head.setRotation(0.174, 0.1, 0);
    f.sleeves[0].setRotation(-0.39, 0.27, -0.122);
    f.elbows[0].setRotation(-0.83, 0.13, 0);
  } else if (name === 'academy keeper') {
    f.head.setRotation(0.073, -0.22, 0);
    for (let i = 0; i < 2; i++) {
      f.sleeves[i].setRotation(0.35, 0.03, -sides[i] * 0.086);
      f.elbows[i].setRotation(0.39, sides[i] * 0.53, -sides[i] * 0.46);
    }
  }
  return { ...f, person };
}

export function marketWalk(parent, name, options) {
  const { x, z, robe, collar, phase, width, length, pace, carrying } = options;
  const f = passerby(parent, name, x, z, 0, robe, collar, carrying);
  let sidestep = 0;
  f.phase = phase;
  return (time, dt, playerX, playerZ) => {
    const travel = time * pace + phase;
    const sin = Math.sin(travel), cos = Math.cos(travel);
    const pathX = x + sin * width, pathZ = z + cos * length;
    const distance = Math.hypot(pathX - playerX, pathZ - playerZ);
    const clearance = Math.sign(x || 1) * 0.5 * clamp((1.18 - distance) / 0.62);
    sidestep += (clearance - sidestep) * (1 - Math.exp(-dt * 6));
    f.person.setPosition(pathX + sidestep, 0, pathZ);
    f.person.setRotation(0, Math.atan2(cos * width, -sin * length), 0);
    const speed = Math.hypot(cos * width, sin * length) * pace;
    f.phase += dt * (2.1 + speed * 4.7);
    f.stride = dt ? Math.min(1, 0.39 + speed * 0.57) : 0;
    f.clock = time + phase;
    pose(f, 0, 0, 0);
  };
}

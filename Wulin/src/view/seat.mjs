// A stronghold seen from above: its buildings laid out round a courtyard and
// its people going about the jobs they were given.
//
// The scene reads the world and never changes it. `refresh` is called when
// the world has moved on; it rebuilds the buildings only if they changed and
// keeps the figures in step with who lives here and what they are doing.
import { InstancedMesh3D, Mesh3D, Object3D, Raycaster3D, Scene3D, createPerspectiveCamera3D, createStandardMaterial3D, createUnlitMaterial3D, quatFromEuler } from '@egret/engine/world3d';
import { LANDMARK_AT, HALL_AT, PLOT, SEAT_PLOTS, YARD, seatLayout } from '../core/seat-layout.mjs';
import { ART_BY_ID, CLASSES } from '../data/arts.mjs';
import { PLACE_BY_ID } from '../data/places.mjs';
import { SECT_BY_ID } from '../data/sects.mjs';
import { currentVisit } from '../core/rites.mjs';
import { createCourtEnvoy } from './court-envoy.mjs';
import { batchSeatBuilding, plantVisibility } from './seat-batches.mjs';
import { gardenLots, lanternLight, mountainForest, pondWater, shadows, smokePlumes } from './seat-garden.mjs';
import { courtBoundary, courtRelief } from './court-relief.mjs';
import { regionOf, ridgeHeight } from './seat-region.mjs';
import { gardenWater } from './seat-approach.mjs';
import { sectPavilions } from './sect-pavilions.mjs';
import { processionalCourt, banner } from './seat-court.mjs';
import { courtLamps, courtSun, lightFootprint } from './seat-light.mjs';
import { createBuilding, treeParts, updateLanterns } from './buildings.mjs';
import { STRIKE_OF, createFigure } from './figure.mjs';
import { floraGeometry, hasFlora, floraRevision } from './flora.mjs';
import { BALL, BOX, FOLIAGE, ROD, SPIKE, TOON, grad, beam, build, glow, heightSurface, hexOf, mix, model, scatter, shade } from './shapes.mjs';
import { createCourtTour } from './court-tour.mjs';
import { assignment, watchOf, station, courtRoute, walk } from './court-life.mjs';
import { courtSky, skyAt } from './court-sky.mjs';
import { lightScene } from './stage.mjs';

/** How many people are shown at once, by picture quality. */
const CROWD = { high: 22, medium: 14, low: 9 };

/** People and buildings are drawn larger than life so they read from above. */
const FIGURE_SCALE = 1.5;
const PLOT_HALF = (PLOT - 2.6) / 2;
const PLOT_HEIGHT = 0.12;
const PLOT_FRAME = build([-1, 1].flatMap(x => [-1, 1].flatMap(z => [
  [BOX, [x * (PLOT_HALF - 0.8), 0, z * PLOT_HALF], [1.7, 0.055, 0.17], 0xffffff],
  [BOX, [x * PLOT_HALF, 0, z * (PLOT_HALF - 0.8)], [0.17, 0.055, 1.7], 0xffffff],
])));
const PLOT_INK = createUnlitMaterial3D({ color: 0xffffff, vertexColors: true });

/** Hills round the yard, by how mountainous the place is. */
function ground(spec, phase, region) {
  const relief=courtRelief(region.id);
  const steep = spec.resources.stone + spec.resources.iron >= 3 ? 1.5 : 1;

  const height = (x, z) => {
    const far = Math.max(Math.abs(x), Math.abs(z)) - YARD;
    if (far <= 0) return relief(x,z,0);
    const a = Math.atan2(z,x);
    const front = z > 0 ? 1 - Math.exp(-((x/18)**2)) : 1;
    const folds = Math.sin(7*a + phase + far*.024) + Math.cos(11*a-.21*far)*.38 + .28*Math.sin(x*.36+z*.27);
    const range = .43 + .34*Math.sin(a*4+phase)**2 + .27*folds;
    const y = Math.max(0,range)*front*steep * Math.min(1,far*.033)**2 * (13+Math.min(far,85)*.28);
    return relief(x,z,ridgeHeight(z,y*region.relief,region));
  };
  const grass = region.field;
  const colour = (x,z,y) => {
    const patch = Math.sin(x*.26)*Math.cos(z*.32) + .63*Math.sin(x*.48+z*.08);
    if (Math.abs(x)<36 && Math.abs(z)<36) {
      const worn = Math.max(.04,Math.min(.9,.42 + patch*.26));
      const wall = Math.max(Math.abs(x),Math.abs(z)) > 32;
      return shade(mix(grass,region.earth,worn),wall ? .72 : .93);
    }
    if (Math.abs(x) < 2.95 && z>35) return region.earth;
    if(y<0)return shade(mix(grass,region.rock,Math.min(1,-y*.48)),.98+patch*.09+Math.max(-.39,y*.05));
    const stone = mix(region.rock,region.summit,Math.min(1,y/26));
    return shade(mix(grass,stone,Math.min(1,y/9)),.93+patch*.09);
  };
  const mesh = new Mesh3D(heightSurface(276, 276, 128, 128, height, colour), TOON);
  mesh.receiveShadow = true;
  return { mesh, height };
}

const LAMP = glow(0xffb45a, 1.5);

/** A low table with a tea set, and a stool on each side of it. */
const teaTable = (x, z) => [[BOX, [x, 0.42, z], [1.2, 0.08, 0.8], 0x6a4428], ...[-0.5, 0.5].flatMap((dx) => [-0.3, 0.3].map((dz) => [ROD, [x + dx, 0.2, z + dz], [0.04, 0.4, 0.04], 0x5a3a22])), [ROD, [x, 0.52, z], [0.1, 0.12, 0.1], 0x8a5a3a], [SPIKE, [x + 0.12, 0.54, z], [0.02, 0.1, 0.02], 0x8a5a3a, [0, 0, -1.2]], ...[-0.28, 0.3].map((dx) => [ROD, [x + dx, 0.49, z + 0.16], [0.045, 0.05, 0.045], 0xe9e1cf]), ...[-0.95, 0.95].map((dx) => [ROD, [x + dx, 0.22, z], [0.2, 0.44, 0.2], 0x7a5632])];
/** A long table with a bench down each side: where a sect eats when the weather is kind. */
const longTable = (x, z) => [[BOX, [x, 0.72, z], [3.2, 0.1, 0.9], 0x7a5632], ...[-1.4, 1.4].flatMap((dx) => [[BOX, [x + dx, 0.36, z], [0.1, 0.7, 0.7], 0x5e4228]]), ...[-0.75, 0.75].flatMap((dz) => [[BOX, [x, 0.42, z + dz], [3.0, 0.07, 0.3], 0x6a4a2e], ...[-1.3, 1.3].map((dx) => [BOX, [x + dx, 0.2, z + dz], [0.08, 0.4, 0.26], 0x5e4228])]), ...[-1, -0.3, 0.5, 1.1].map((dx, i) => [ROD, [x + dx, 0.8, z + (i % 2 ? 0.15 : -0.15)], [0.11, 0.06, 0.11], i % 2 ? 0xe9e1cf : 0x8fa8b0])];
/** A rack of spears and halberds standing upright. */
const armsRack = (x, z) => [[BOX, [x, 0.14, z], [2.2, 0.28, 0.5], 0x5e4228], [BOX, [x, 1.3, z], [2.2, 0.1, 0.16], 0x5e4228], ...[-1, 1].map((dx) => [BOX, [x + dx, 0.75, z], [0.1, 1.5, 0.14], 0x5e4228]), ...[-0.7, -0.35, 0, 0.35, 0.7].flatMap((dx, i) => [[ROD, [x + dx, 1.2, z], [0.025, 2.2, 0.025], 0x7a4f2a], i % 2 ? [SPIKE, [x + dx, 2.42, z], [0.05, 0.3, 0.02], 0xcfd3da] : [BOX, [x + dx, 2.3, z + 0.02], [0.03, 0.3, 0.2], 0xcfd3da], [BALL, [x + dx, 2.2, z], [0.06, 0.05, 0.06], 0xc0282a]])];
/** A great drum on a stand. */
const drum = (x, z) => [[ROD, [x, 1.2, z], [0.7, 0.7, 0.7], 0x8a2f24, [Math.PI / 2, 0, 0]], [ROD, [x, 1.2, z + 0.36], [0.66, 0.02, 0.66], 0xe9dcb6, [Math.PI / 2, 0, 0]], [ROD, [x, 1.2, z - 0.36], [0.66, 0.02, 0.66], 0xe9dcb6, [Math.PI / 2, 0, 0]], ...[-0.6, 0.6].flatMap((dx) => [[BOX, [x + dx, 0.6, z], [0.1, 1.2, 0.5], 0x5e4228], [BOX, [x + dx, 0.06, z], [0.16, 0.12, 0.9], 0x5e4228]])];

/** Tables and benches in the open, a tea table under a shade, a drum and racks of arms. */
function furnishings(x, z) {
  return [...longTable(x - 3, z + 1.5), ...longTable(x + 2.5, z + 1.5), ...teaTable(x - 4, z - 3), ...teaTable(x + 0.5, z - 3.4), ...armsRack(x + 6, z - 3.6), ...drum(x + 6.4, z + 1.6),
    // A shade of oiled paper on a post over the tea tables.
    [ROD, [x - 1.8, 1.5, z - 3.2], [0.05, 3, 0.05], 0x6a4428], [SPIKE, [x - 1.8, 3.0, z - 3.2], [2.6, 0.6, 2.6], 0xb9502a], [ROD, [x - 1.8, 2.74, z - 3.2], [2.6, 0.03, 2.6], 0x8a3a22]];
}

/** A boat as parts for `build`: a hull that rises at bow and stern, a deck, a cabin with a mat roof, and an oar. */
export function boatParts(x, y, z, size = 1, turn = 0) {
  const c = Math.cos(turn),
    s = Math.sin(turn),
    at = (along, up, side = 0) => [x + s * along * size + c * side * size, y + up * size, z + c * along * size - s * side * size];
  const hull = 0x6a4a30;
  return [
    [BOX, at(0, 0.14), [0.9 * size, 0.28 * size, 2.6 * size], hull, [0, turn, 0]],
    [BOX, at(1.5, 0.26), [0.7 * size, 0.26 * size, 0.7 * size], hull, [-0.4, turn, 0]],
    [BOX, at(-1.5, 0.3), [0.74 * size, 0.3 * size, 0.7 * size], hull, [0.5, turn, 0]],
    [BOX, at(0, 0.3), [0.8 * size, 0.04 * size, 2.5 * size], 0xa9875a, [0, turn, 0]],
    [ROD, at(-0.2, 0.62), [0.4 * size, 1.2 * size, 0.36 * size], 0xb39a62, [Math.PI / 2, turn, 0]],
    [BOX, at(-0.2, 0.38), [0.78 * size, 0.14 * size, 1.2 * size], shade(hull, 0.8), [0, turn, 0]],
    beam(at(-1.2, 0.5, 0.3), at(-2.3, 0.05, 0.6), 0.025 * size, 0x8a6a48),
  ];
}
const CLOUD = createStandardMaterial3D({ color: 0xffffff, roughness: 1, metallic: 0, opacity: 0.8, alphaMode: 'blend' });
/** Where the pond lies, in the front corner west of the gate. */
const POND = { x: -22, z: 29, rx: 7.5, rz: 3.6 };

/**
 * Everything round the buildings that is not a building: the wall and its corner turrets, the
 * terrace the hall stands on, lanterns down the avenue, a censer, a pond with a bridge, a grove
 * with a stone table, beds of flowers, and the trees, shrubs and rocks inside and outside the wall.
 * @returns `{ node, lamps, banners, censer }`: the model, and the things in it that move or smoke
 */
function surroundings(height, random, sectColor, sectId = null, low = false) {
  const node = new Object3D();
  const parts = [],
    greens = [],
    lit = [];
  const edge = YARD - 6, region=regionOf(sectId);
  courtBoundary(parts,region,low);
  const shadowsAt = [[0,HALL_AT.z-1,14.5,10,.03,1],[0,HALL_AT.z+11.5,1.8,1.6,.101,.85]];
  const censer = [0, 0, HALL_AT.z + 11.5];
  const ceremony=processionalCourt(HALL_AT.z,censer[2],region,lit);
  node.addChild(ceremony.mesh);
  // Stone lanterns down both sides of the avenue.
  const lamps = [];
  for (const z of [-4, 4, 12, 20, 28])
    for (const sx of [-1, 1]) {
      const x = sx * 3.7;
      parts.push([BOX, [x, 0.12, z], [0.6, 0.24, 0.6], 0x8f8a7c], [ROD, [x, 0.7, z], [0.13, 0.95, 0.13], 0xa9a69c], [BOX, [x, 1.22, z], [0.5, 0.1, 0.5], 0xa9a69c], [SPIKE, [x, 1.92, z], [0.5, 0.36, 0.5], 0x5c5a60, [0, Math.PI / 4, 0]], ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [BOX, [x + a * 0.17, 1.5, z + b * 0.17], [0.05, 0.46, 0.05], 0x8f8a7c])));
      lit.push([BOX, [x, 1.5, z], [0.3, 0.4, 0.3], 0xffffff]);
      lamps.push([x, 1.5, z]);
      shadowsAt.push([x,z,.97,.86]);
    }
  // Beds of flowers between the lanterns.
  for (const z of [1.7, 8, 16, 24])
    for (const sx of [-1, 1]) {
      parts.push([BOX, [sx * 4.3, 0.1, z], [1.1, 0.2, 3.2], 0x8f8a7c], [BOX, [sx * 4.3, 0.2, z], [0.86, 0.1, 2.96], 0x5e4a30]);
      for (let i = 0; i < 7; i++) parts.push([BALL, [sx * 4.3 + (random() - 0.5) * 0.6, 0.38, z + (i - 3) * 0.42], [0.2, 0.18, 0.2], [0xbb625f, 0xd4a358, 0xe6dbc7, 0xa2778c, 0x6c8971, 0x849e7a][Math.floor(random() * 6)]]);
    }
  // What the sect is known by stands in the back corner east of the hall; tables and benches are set out in the west one.
  const setLots=sectPavilions(node,sectId,low);
  for (const part of furnishings(-24, HALL_AT.z - 5)) parts.push(part);
  // The pond: a rim of rocks, lily pads, reeds, and a bridge arched over its narrow end.
  for (let i = 0; i < 29; i++) {
    const a = (i / 29) * 6.283,
      big = .4 + random() * .84;
    const x=POND.x + Math.cos(a)*(POND.rx+.2), z=POND.z+Math.sin(a)*(POND.rz+.2);
    if(Math.abs(x-(POND.x+3.4))<.95) continue;
    const stone=floraGeometry('stone_'+(i%3+1),'moss') ?? BALL;
    parts.push([stone,[x,-.11,z],[big*.85,big*.87,big*.69],grad(shade(0x7d887b,.76+random()*.37)),[.13,i,.19]]);
    shadowsAt.push([x,z,big*1.55,big*1.45]);
  }
  for (let i = 0; i < 9; i++) {
    const a = random() * 6.283,
      r = Math.sqrt(random()) * 0.8;
    const x = POND.x + Math.cos(a) * POND.rx * r,
      z = POND.z + Math.sin(a) * POND.rz * r;
    parts.push([ROD, [x, 0.092, z], [0.34, 0.02, 0.34], i % 3 ? 0x506f5b : 0x698270]);
    if (i % 3 === 0) parts.push([BALL, [x + 0.1, 0.16, z], [0.13, 0.1, 0.13], 0xf2a8c0], [SPIKE, [x + 0.1, 0.22, z], [0.07, 0.12, 0.07], 0xf7d0d8]);
  }
  for (let i = 0; i < 14; i++) {
    const a = 2.4 + random() * 1.6;
    parts.push([ROD, [POND.x + Math.cos(a) * POND.rx * 0.92, 0.6, POND.z + Math.sin(a) * POND.rz * 0.92], [0.025, 1.2 + random() * 0.5, 0.025], 0x7a9a4a, [(random() - 0.5) * 0.2, 0, (random() - 0.5) * 0.2]]);
  }
  for (let i = -4; i <= 4; i++) {
    const lift = 0.95 - (i * i) / 16 * 0.75;
    parts.push([BOX, [POND.x + 3.4, lift, POND.z + i * 0.9], [1.5, 0.12, 0.95], 0x825437, [(i / 4) * 0.36, 0, 0]]);
    if (i % 2 === 0) for (const sx of [-1, 1]) parts.push([ROD, [POND.x + 3.4 + sx * 0.72, lift + 0.35, POND.z + i * 0.9], [0.077, 0.76, 0.077], 0x9c2f24]);
  }
  for (const sx of [-1, 1]) for (let i = -4; i < 4; i++) parts.push(beam([POND.x + 3.4 + sx * 0.72, 1.55 - (i * i) / 16 * 0.75, POND.z + i * 0.9], [POND.x + 3.4 + sx * 0.72, 1.55 - ((i + 1) * (i + 1)) / 16 * 0.75, POND.z + (i + 1) * 0.9], 0.074, 0x9c2f24));
  const stream=pondWater(node,POND,sectId);
  const harbour=gardenWater(node,region,parts,lamps,shadowsAt);
  const ripples=harbour ? (t,h,o)=>{stream(t,h,o);harbour(t,h,o);} : stream;
  // East of the gate: a bamboo grove with a stone table and stools, and a rockery.
  for (let i = 0; i < 9; i++) for (const part of treeParts(15 + random() * 15, 26 + random() * 7, 0.9 + random() * 0.5, 'bamboo')) greens.push(part);
  parts.push([ROD, [20, 0.4, 25.5], [0.9, 0.12, 0.9], 0xa9a69c], [ROD, [20, 0.2, 25.5], [0.3, 0.4, 0.3], 0x8f8a7c], ...[0, 1.57, 3.14, 4.71].map((a) => [ROD, [20 + Math.cos(a) * 1.4, 0.2, 25.5 + Math.sin(a) * 1.4], [0.26, 0.4, 0.26], 0x9a978d]));
  for (let i = 0; i < 5; i++) parts.push([BALL, [10 + i * 0.9 + random(), 0.5 + random() * 0.8, 30 + random() * 2], [0.7 + random() * 0.6, 0.9 + random() * 1.3, 0.6 + random() * 0.5], shade(0x65747a, 0.8 + random() * 0.35)]);
  // Things grown from model files are set out here and drawn together, each kind in one go.
  const planted = new Map();
  const set = (name, variant, x, z, tall, sink = 0) => {
    // Keep the placement stream, and hence the existing tree shadows,
    // identical whether each grass or rock file arrived early or late.
    const yaw = random() * 6.283;
    if (!hasFlora(name)) return false;
    const key = name + '|' + variant;
    if (!planted.has(key)) planted.set(key, []);
    planted.get(key).push([x, height(x, z) - sink, z, tall, yaw]);
    return true;
  };
  const pick = (stem, count) => `${stem}_${1 + Math.floor(random() * count)}`;
  // Trees inside the wall, along it and in the corners; blossom and maple nearest the hall.
  const trees=[];
  const plant = (x, z, size, kind) => {
    if (low && Math.max(Math.abs(x),Math.abs(z))<35) trees.push([x,z,size]);
    shadowsAt.push([x,z,size*2.3,size*2.1,.018,.94]);
    const modelled = { pine: () => set(pick('pine_tree', 3), 'pine', x, z, size * 5.4, 0.1), round: () => set(pick('common_tree', 3), 'plain', x, z, size * 4.6, 0.1), maple: () => set(pick('common_tree', 3), random() < 0.3 ? 'ginkgo' : 'maple', x, z, size * 4.4, 0.1), blossom: () => set('common_tree_2', 'blossom', x, z, size * 5.02, 0.1) }[kind];
    if (modelled?.()) return;
    if (set('common_tree_2',kind,x,z,size*5.1,.1)) return;
    const y = height(x, z);
    for (const part of treeParts(x, z, size, kind)) greens.push([part[0], [part[1][0], part[1][1] + y, part[1][2]], part[2], part[3], part[4]]);
  };
  /** Whether a spot in the yard is open ground: not paved, not built on, not water. */
  const open = (x, z) => Math.abs(x) > 3.6 && !(Math.abs(x) < 12 && z < HALL_AT.z + 15) && ![-11.5, -0.5, 10.5].some((row) => Math.abs(z - row) < 1.4) && !SEAT_PLOTS.some((plot) => Math.abs(x - plot.x) < 5.4 && Math.abs(z - plot.z) < 5.4) && ((x - POND.x) / (POND.rx + 1)) ** 2 + ((z - POND.z) / (POND.rz + 1)) ** 2 > 1;
  // Grass in tufts, wild flowers and leafy plants wherever the yard is left alone, and thicker outside the wall.
  for (let i = 0; i < (low ? 300 : 500); i++) {
    const x = (random() - 0.5) * 2 * (edge - 1),
      z = (random() - 0.5) * 2 * (edge - 1);
    if (!open(x, z) || (Math.abs(x-LANDMARK_AT.x)<7.7 && z<LANDMARK_AT.z+6.7)) continue;
    if (sectId==='kunlun' || (sectId==='mingjiao' && random()<.75)) {
      set('stone_3',sectId==='mingjiao'?'rust':'snow',x,z,.2+random()*.58,.12);
      continue;
    }
    const roll = random();
    if (roll < 0.72) set(pick('grass', 4), 'plain', x, z, 0.35 + random() * 0.4);
    else if (roll < 0.86) set(pick('flower', 3), ['plain', 'white', 'pink'][Math.floor(random() * 3)], x, z, 0.4 + random() * 0.25);
    else set(pick('plant', 3), 'plain', x, z, 0.45 + random() * 0.4);
  }
  for (const s of [-1,1]) {
    for (const z of [-30,-27,-23]) {
      set('bush_2',sectId==='kunlun'?'snow':sectId==='mingjiao'?'rust':'moss',s*11.2,z,1+random(),.08);
      set('stone_3','moss',s*(11.6+random()),z-.4,.9+random(),.22);
    }
    for (const z of [1.7,8,16,24]) for (let j=-2;j<=2;j++) {
      set('bush_4',sectId==='kunlun'?'snow':'plain',s*4.3,z+j*.53,.55+random()*.18,.05);
    }
  }
  for(const [x,z] of [[-29,27],[-27,25.5],[-18,24.7],[-16,26],[-14,31],[-24,32.7]]) {
    for(let j=0;j<4;j++) set('bush_2','moss',x+random()*1.7,z+random(),.82+random()*.77,.13);
  }
  for (const sx of [-1, 1]) {
    plant(sx * 16.4, HALL_AT.z + 3.5, 1.32, region.near);
    plant(sx * 14, HALL_AT.z - 6, 1.53, region.far);
    for (const z of [-30, -12, 0, 12]) plant(sx * (edge - 2.4), z + random() * 3, 1.2 + random() * 0.5, random()<.65?region.far:region.near);
  }
  plant(POND.x - 6.5, POND.z + 2.4, 1.5, region.far);
  plant(POND.x - 1, POND.z - 4.4, 1.1, region.near);
  // Shrubs against the walls and tufts of grass in the yard's quiet corners.
  for (let i = 0; i < 60; i++) {
    const along = (random() - 0.5) * 2 * (edge - 2),
      sx = random() < 0.5 ? -1 : 1;
    const [x, z] = random() < 0.6 ? [sx * (edge - 1.2), along] : [along, -(edge - 1.2)];
    if (set(pick('bush', 5), sectId==='kunlun'?'snow':sectId==='mingjiao'?'rust':'plain', x, z, 0.8 + random() * 0.7, 0.05)) continue;
    greens.push([BALL, [x, 0.35, z], [0.6 + random() * 0.5, 0.45 + random() * 0.3, 0.6 + random() * 0.5], grad(shade(0x416450, 0.8 + random() * 0.4), 0.6, 1.15)]);
  }
  const landscape=mountainForest(node,height,low,sectId);
  shadows(node,shadowsAt);
  // The road out of the gate, with milestones.
  for (const z of [44, 54, 64]) for (const sx of [-1, 1]) parts.push([BOX, [sx * 3.4, height(sx * 3.4, z) + 0.4, z], [0.4, 0.8, 0.3], 0x9a978d]);
  // Poles for the banners; the cloth itself is hung separately so that it can move.
  const banners = [];
  const flags = [...[-6, 8, 22.55].flatMap((z) => [-1, 1].map((sx) => [sx * 5.4, z])), [-6.5, edge + 0.5], [6.5, edge + 0.5]];
  const cloth = banner(sectColor,region);
  for (const [x, z] of flags) {
    parts.push([ROD, [x, 2.6, z], [0.06, 5.2, 0.06], 0x5a4632], [BALL, [x, 5.25, z], 0.11, 0xc59e5b], [BOX, [x, 0.15, z], [0.5, 0.3, 0.5], 0x8f8a7c]);
    const flag = new Mesh3D(cloth.geometry, cloth.material);
    flag.castShadow = true;
    flag.setPosition(x + 0.05, 4.0, z);
    node.addChild(flag);
    banners.push(flag);
  }
  node.addChild(model(parts));
  if (greens.length) node.addChild(model(greens, FOLIAGE));
  const turned = new Float32Array(4);
  for (const [key, spots] of planted) {
    const [name, variant] = key.split('|');
    const grown = new InstancedMesh3D(floraGeometry(name, variant), /stone|stump|dead/.test(name) ? TOON : FOLIAGE, spots.length);
    spots.forEach(([x, y, z, tall, turn], i) => grown.setTransformAt(i, [x, y, z], quatFromEuler(turned, 0, turn, 0), tall));
    // Grass and flowers are too small to be worth a shadow.
    grown.castShadow = !/grass|flower|plant/.test(name);
    grown.receiveShadow = true;
    node.addChild(grown);
  }
  node.addChild(model(lit, LAMP, false));
  return { node, lamps, trees, banners, setLots, ripples, landscape, plants: plantVisibility(node,!low), glow: lanternLight(node,lamps), censer: ceremony.smoke ? [censer[0], ceremony.smoke, censer[2]] : null };
}

/** What someone with a job does on screen: where they stand and which actions they cycle through. */
function routine(person, sites) {
  const job = person.job ?? { kind: 'rest' };
  const near = (kinds, fallback) => kinds.map((kind) => sites[kind]).find(Boolean) ?? fallback;
  const court = { x: 0, z: 6, spread: 9 };
  if (job.kind === 'train') {
    const klass = ART_BY_ID[job.art]?.klass;
    if (klass === 'inner') return { at: near(['cell', 'library'], court), actions: ['sit'], spread: 3 };
    if (klass === 'light') return { at: court, actions: ['run'], spread: 14, roam: true };
    const strike = STRIKE_OF[klass] ?? 'punch';
    return { at: near(CLASSES[klass]?.family === 'hand' ? ['yard', 'range'] : ['range', 'yard'], court), actions: [strike, 'guard', strike, strike === 'slash' ? 'thrust' : 'guard'], spread: 3.6 };
  }
  if (job.kind === 'seclude') return { at: near(['cell'], { x: -2, z: -7 }), actions: ['sit'], spread: 2 };
  if (job.kind === 'gather') return { at: near([{ gold: 'goldPit', wood: 'lumber', stone: 'quarry', iron: 'ironPit', herb: 'garden' }[job.res]], { x: 2, z: 20 }), actions: ['work'], spread: 3.4 };
  if (job.kind === 'craft') return { at: near([{ weapon: 'forge', armor: 'loom', pill: 'still' }[job.make]], court), actions: ['work'], spread: 2.6, front: true };
  if (job.kind === 'patrol' || job.kind === 'extort') return { at: { x: 0, z: 14 }, actions: ['walk'], spread: 9, roam: true };
  return { at: near(['mess', 'dorm'], court), actions: ['idle', 'walk'], spread: 4, roam: true, front: true };
}

const weaponSlotOf = (person) => person.gear?.weapon?.slot ?? null;

/**
 * @param stage  the stage from stage.mjs
 * @param world  the world; read, never changed
 * @param placeId which stronghold to show
 * @param options.layer   optional standalone model tool label host (not used by the game)
 * @param options.nameOf  gives a building kind its name
 * @param options.canBuild whether the current view should show available plots
 * @param options.onSelect receives a building index or plot ID when the canvas is tapped
 */
export function createSeat(stage, world, placeId, { layer = null, nameOf = (kind) => kind, onHour = () => {}, onAudio, canBuild = () => false, onSelect } = {}) {
  const spec = PLACE_BY_ID[placeId];
  const random = scatter(spec.id.length * 7919 + spec.at.x * 31 + spec.at.y);
  const scene = new Scene3D();
  const camera = createPerspectiveCamera3D({ fov: 42, near: 0.5, far: 700 });
  scene.addChild(camera);
  let hallLevel=1;
  const tour=createCourtTour(stage.orbit,stage.canvas,()=>owner,()=>hallLevel);
  const light = lightScene(scene, 'day', stage.quality, { sun: 1.04, fill: .86, courtyard:true });
  scene.fog = { ...scene.fog, near: 53, far: 176 };
  if (stage.quality !== 'low') light.sun.shadow.cascadeDistance = 96;
  light.aim(0, 0, 0);
  // The day turns in about four minutes; it begins at a different hour in every place.
  let hour = 7.05 + ((spec.at.x * 7 + spec.at.y * 3) % 7) * .21;
  const phase = random()*6.28;
  const atmosphere=courtSky(scene,stage.quality==='low');
  const envoy=createCourtEnvoy(scene,stage.quality==='low');
  let weather='clear',preview=0,still=false;

  let land, region;

  let dressing = null,
    built = new Object3D(),
    signature = null,
    owner;
  scene.addChild(built);
  /** Where smoke rises from: chimneys, fires and the censer. */
  let smokes = [];
  const smoke = smokePlumes(scene);
  const feet = shadows(scene, Array.from({length:CROWD[stage.quality] ?? 12}, () => [0,0,.85,.62]));
  // Clouds drift across; birds wheel over the yard; petals fall from the trees by the hall; carp swim in the pond.
  const clouds = Array.from({ length: stage.quality === 'low' ? 5 : 11 }, () => {
    const cloud = new Mesh3D(build([0, 1, 2, 3].map((i) => [BALL, [(i - 1.5) * 9 + random() * 4, random() * 2.5, random() * 5], [8 + random() * 7, 2.6 + random() * 2, 5 + random() * 4], 0xffffff])), CLOUD);
    cloud.castShadow = false;
    scene.addChild(cloud);
    return { node: cloud, x: (random() - 0.5) * 420, y: 62 + random() * 30, z: -150 + random() * 240, pace: 1.2 + random() * 1.6 };
  });
  const birdShape = build([[BALL, [0, 0, 0], [0.16, 0.12, 0.34], 0x2c2c30], [SPIKE, [0, 0, 0.38], [0.05, 0.12, 0.05], 0xd9a23a, [Math.PI / 2, 0, 0]]]),
    wingShape = build([[BOX, [0.42, 0, 0], [0.84, 0.03, 0.3], 0x3a3a40]]);
  const birds = Array.from({ length: stage.quality === 'low' ? 3 : 7 }, (_, i) => {
    const node = new Object3D(),
      wings = [new Mesh3D(wingShape, TOON), new Mesh3D(wingShape, TOON)];
    node.addChild(new Mesh3D(birdShape, TOON));
    wings[1].setScale(-1, 1, 1);
    wings.forEach((wing) => node.addChild(wing));
    scene.addChild(node);
    return { node, wings, radius: 16 + i * 5 + random() * 8, height: 15 + random() * 12, pace: (0.25 + random() * 0.2) * (i % 2 ? 1 : -1), phase: random() * 6.283, cx: (random() - 0.5) * 20, cz: (random() - 0.5) * 24 };
  });
  const PETALS = stage.quality === 'low' ? 24 : 70;
  const petals = new InstancedMesh3D(build([[BOX, [0, 0, 0], [0.16, 0.012, 0.1], 0xffffff]]), TOON, PETALS);
  petals.castShadow = false;
  scene.addChild(petals);
  const drift = Array.from({ length: PETALS }, (_, i) => ({ x: (i % 2 ? 1 : -1) * 13.5 + (random() - 0.5) * 9, z: HALL_AT.z + 4.5 + (random() - 0.5) * 9, y: random() * 5, spin: random() * 6.283, pace: 0.5 + random() * 0.5 }));
  const carp = new InstancedMesh3D(build([[BALL, [0, 0, 0], [0.09, 0.05, 0.3], 0xffffff], [SPIKE, [0, 0, -0.36], [0.1, 0.16, 0.02], 0xffffff, [-Math.PI / 2, 0, 0]]]), TOON, 5);
  carp.castShadow = false;
  scene.addChild(carp);
  for (let i = 0; i < 5; i++) carp.setColorAt(i, ...[[0.9, 0.22, 0.05], [0.95, 0.9, 0.85], [0.9, 0.45, 0.05]][i % 3]);
  const turned = new Float32Array(4);
  let clock = random() * 100;

  /** Where each kind of building ended up, for sending people to work. */
  let sites = {};
  let drillActivity = 0, forgeActivity = 0;
  let tags = [], marks = null, emptyPlots = [], highlightedPlot = null;
  const buildingIndices = new WeakMap();
  const ray = new Raycaster3D();
  const plotFrames = new InstancedMesh3D(PLOT_FRAME, PLOT_INK, SEAT_PLOTS.length);
  plotFrames.visible = false;
  plotFrames.castShadow = false;
  plotFrames.pickable = false;
  scene.addChild(plotFrames);
  /** Figures by person id. */
  const cast = new Map();
  let disposed = false;
  // These two local construction roots contain fresh merged meshes.
  // Their instance batches use shared foliage, effects and boat templates.
  // Keep this away from the scene root (sun, stars and plot markers),
  // and from actors whose hand props are shared with other characters.
  function retireConstruction(root) {
    scene.removeChild(root);
    const owned = new Set();
    root.traverse(node => {
      if (node instanceof Mesh3D && !(node instanceof InstancedMesh3D)) owned.add(node.geometry);
    });
    for (const geometry of owned) geometry.dispose();
    root.removeChildren();
  }
  function retireActor(actor) {
    scene.removeChild(actor.figure.node);
    actor.figure.mesh.geometry.dispose();
  }
  let seniorId, watchPair=null, focus;

  function addTag(type, id, at, y, text) {
    tags.push({ type, id, text, target: [at.x, y, at.z], marker: null });
  }
  function paintPlotFrames(selectedPlot) {
    highlightedPlot = selectedPlot;
    emptyPlots.forEach((plot, i) => {
      const rgb = plot === selectedPlot ? [1, 0.74, 0.36] : [0.54, 0.42, 0.25];
      plotFrames.setColorAt(i, ...rgb);
    });
  }

  let lots, lotPlants, plantedRevision, season = -1;
  function plantLots(layout) {
    if (lots) scene.removeChild(lots);
    lots = new Object3D();
    gardenLots(lots,layout,season,region);
    if (stage.quality === 'low') lotPlants = plantVisibility(lots);
    scene.addChild(lots);
  }

  let lamplight, castSun;
  function layBuildings(place) {
    const architecture=[];
    retireConstruction(built);
    built = new Object3D();
    scene.addChild(built);
    sites = {};
    for(const tag of tags)if(tag.type!=='pupil')tag.marker?.dispose();
    tags=tags.filter(t=>t.type==='pupil');
    const layout = seatLayout(place.buildings);
    dressing?.setLots?.(layout);
    emptyPlots = layout.emptyPlots;
    plantLots(layout);
    smokes = [];
    for (const { building, index, at } of layout.placements) {
      const node = batchSeatBuilding(createBuilding(building.kind, building.level, place.owner, stage.quality));
      // The hall stands on its terrace. Buildings beside the avenue face it; those behind them face south.
      const turn = at.column === 1 ? -Math.sign(at.x) * (Math.PI / 2) : 0,
        scale = building.kind === 'hall' ? 1.35 : 1;
      node.setPosition(at.x, building.kind === 'hall' ? 0.6 : 0, at.z);
      node.setRotation(0, turn, 0);
      node.setScale(scale);
      built.addChild(node);
      buildingIndices.set(node, index);
      if (node.lanterns?.length || stage.quality==='low') {
        const sample=lightFootprint(node, at, turn, scale);
        if (['yard','range','quarry','garden','goldPit','ironPit','lumber'].includes(building.kind))sample.h=0;
        architecture.push(sample);
      }
      const fx = Math.sin(turn),
        fz = Math.cos(turn);
      if (node.smoke) smokes.push([at.x + (node.smoke[0] * fz + node.smoke[2] * fx) * scale, node.smoke[1] * scale, at.z + (-node.smoke[0] * fx + node.smoke[2] * fz) * scale]);
      sites[building.kind] ??= { x: at.x, z: at.z + (building.kind === 'hall' ? 8 : 0), fx, fz };
      const labelY = building.kind === 'hall' || building.kind === 'tower' ? 9 : 5;
      addTag('building', index, at, labelY, nameOf(building.kind) + (building.level > 1 ? ' ' + building.level : ''));
    }
    const low=stage.quality==='low';
    lamplight=courtLamps(built,architecture,dressing?.lamps??[],low);
    if(low)castSun=courtSun(built,architecture,dressing?.trees??[],CROWD.low);
    plotFrames.count = emptyPlots.length;
    emptyPlots.forEach((plot, i) => {
      const at = SEAT_PLOTS[plot];
      plotFrames.setTransformAt(i, [at.x, PLOT_HEIGHT, at.z], [0, 0, 0, 1], 1);
      addTag('plot', plot, at, PLOT_HEIGHT, '+');
    });
    paintPlotFrames(highlightedPlot);
  }

  function pick(x, y) {
    const width = stage.canvas?.clientWidth, height = stage.canvas?.clientHeight;
    if (!(width && height) || !onSelect) return;
    // The labels do not own pointer contacts. A tap on their displayed
    // bounds selects the labelled object; a tap elsewhere is a real ray.
    const marked = tags.find(tag => tag.marker?.hit(x, y));
    if (marked) {
      if (marked.type === 'pupil') onSelect({kind:'person',id:marked.id});
      else if (marked.type === 'building') onSelect({ kind: 'building', index: marked.id });
      else if (canBuild()) onSelect({ kind: 'plot', plot: marked.id });
      return;
    }
    ray.setFromCamera(2 * x / width - 1, 1 - 2 * y / height, camera);
    const [rx, ry, rz] = ray.origin, [dx, dy, dz] = ray.direction;
    const groundDistance = dy < 0 ? (PLOT_HEIGHT - ry) / dy : Infinity;
    const hit = ray.intersect(built, { firstHitOnly: true, far: groundDistance + PLOT_HEIGHT })[0];
    if (stage.game) {
      let best = hit?.distance ?? groundDistance, personId;
      for (const [id, actor] of cast) {
        if (!actor.figure.node.visible) continue;
        const found = ray.intersect(actor.figure.node, {firstHitOnly: true, far: best})[0];
        if (found && found.distance < best) best = found.distance, personId = id;
      }
      if (personId !== undefined) { onSelect({kind: 'person', id: personId}); return; }
    }
    if (hit) {
      let node = hit.object;
      while (node.parent && node.parent !== built) node = node.parent;
      const index = buildingIndices.get(node);
      if (index !== undefined) onSelect({ kind: 'building', index });
      return;
    }
    if (!canBuild() || !Number.isFinite(groundDistance) || groundDistance <= 0) return;
    const px = rx + dx * groundDistance, pz = rz + dz * groundDistance;
    const plot = emptyPlots.find((i) => Math.abs(px - SEAT_PLOTS[i].x) <= PLOT_HALF && Math.abs(pz - SEAT_PLOTS[i].z) <= PLOT_HALF);
    if (plot !== undefined) onSelect({ kind: 'plot', plot });
  }

  function refresh() {
    const place = world().places[placeId];
    const previousOwner=owner;
    const newOwner = !land || place.owner !== owner;
    const newPlants = plantedRevision !== floraRevision;
    if (newOwner) {
      owner = place.owner;
      if (region!==regionOf(owner)) {
        region=regionOf(owner);
        if (land) {
          scene.removeChild(land.mesh);
          land.mesh.geometry.dispose();
        }
        land=ground(spec,phase,region);
        scene.addChild(land.mesh);
        light.mist=region.mist;
      }
      signature = null;
    }
    if (newOwner || newPlants) {
      if (dressing) retireConstruction(dressing.node);
      dressing = surroundings(land.height, scatter(spec.at.x * 131 + spec.at.y), owner ? hexOf(SECT_BY_ID[owner].color) : 0x8a8474, owner, stage.quality === 'low');
      scene.addChild(dressing.node);
      plantedRevision = floraRevision;
    }
    const visit=owner===world().playerSect&&SECT_BY_ID[owner]?.seat===placeId?currentVisit(world()):null;
    envoy.setVisit(owner,visit?.guest,visit?.receipt?.reply);
    const now = place.buildings.map((b) => b.kind + b.level + (b.plot ?? '')).join();
    const previousSeason = season;
    season = Math.floor(world().day / 90) % 4;
    if (now !== signature) {
      signature=now;
      hallLevel=place.buildings.find(b=>b.kind==='hall')?.level??1;
      layBuildings(place);
    }
    else if (newPlants || previousSeason !== season) {
      const layout = seatLayout(place.buildings);
      if (newPlants) dressing.setLots(layout);
      plantLots(layout);
    }
    if (season !== previousSeason || previousOwner!==owner) {
      const tints = [[.96,.58,.67],[.44,.69,.36],[.92,.38,.095],[.86,.94,.99]];
      const flecks={kunlun:[.95,.99,1],mingjiao:[1,.31,.055],quanzhen:[1,.68,.16],shaolin:[.97,.74,.12],wudang:[.51,.81,.6],huashan:[.92,.23,.1],tangmen:[.85,.19,.53]};
      drift.forEach((_,i) => petals.setColorAt(i,...(flecks[owner]??tints[season])));
    }

    // Leaders and elders are always shown; the rest fill the remaining places.
    const here = Object.values(world().persons)
      .filter((person) => person.place === placeId && person.school === place.owner)
      .sort((a, b) => Number(!!watchPair?.pair.includes(b.id))-Number(!!watchPair?.pair.includes(a.id)) || b.rank - a.rank || a.id - b.id)
      .slice(0, CROWD[stage.quality] ?? 12);
    seniorId = here[0]?.id;
    drillActivity = .76;
    forgeActivity = .76;
    for (const { job } of here) {
      if (job?.kind === 'train' && CLASSES[ART_BY_ID[job.art]?.klass]?.combat) drillActivity += .10;
      if (job?.kind === 'craft' && job.make === 'weapon') forgeActivity += .12;
    }
    const wanted = new Set(here.map((person) => person.id));
    for (const [id, actor] of cast) if (!wanted.has(id)) retireActor(actor), cast.delete(id);
    const posts=new Map();
    for (const [slot,person] of here.entries()) {
      const jobKey = JSON.stringify([signature, person.job?.kind, person.job?.art, person.job?.res, person.job?.make, person.rank, weaponSlotOf(person)]);
      let actor = cast.get(person.id);
      if (actor && actor.gearKey !== `${person.rank}|${weaponSlotOf(person)}`) retireActor(actor), (actor = null);
      if (!actor) {
        const figure = createFigure({ color: hexOf(SECT_BY_ID[person.school].color), school: person.school, female: person.female, rank: person.rank, weapon: weaponSlotOf(person), seed: person.id, portraitId: person.portraitId, age: person.age, quality: stage.quality });
        actor = { figure, gearKey: `${person.rank}|${weaponSlotOf(person)}`, x: person.rank>=5 ? -2.16 : (random() - 0.5) * 3.8, z: person.rank >= 5 ? HALL_AT.z+9.7 : 19 - ((cast.size*2.7) % 25), heading: person.rank >=5 ? 0 : Math.PI, wait: random() * 2, step: 0 };
        scene.addChild(figure.node);
        cast.set(person.id, actor);
      }
      actor.person=person;
      if (actor.jobKey!==jobKey||slot!==actor.slot) {
        actor.slot=slot;
        actor.jobKey=jobKey;
        actor.job=routine(person,sites);
        actor.job.front=actor.job.at.fx!==undefined;
        actor.watch=null;
      }
      if(actor.job.front&&!actor.job.roam){
        const door=actor.job.at,queue=(posts.get(door)??0)+1;
        posts.set(door,queue);
        if(actor.job.queue!==queue)actor.watch=null;
        actor.job.queue=queue;
      }
    }
  }

  function direct(actor,dt,watch){
    const {figure}=actor;
    if(actor.drill){
      const {x,z,heading,actions}=actor.drill;
      actor.x=x;actor.z=z;actor.heading=heading;
      actor.wait-=dt;
      if(!figure.busy&&actor.wait<=0){
        figure.play(actions[actor.step++%actions.length],{base:'idle'});
        actor.wait=1.36;
      }
    }else{
      if(actor.watch!==watch){
        actor.watch=watch;
        actor.routine=assignment(actor.person,actor.slot,watch,actor.job,sites);
        actor.path=null;
        actor.wait=0;
        actor.step=0;
      }
      const plan=actor.routine;
      if(!actor.path){
        const goal=station(plan,actor.step,random);
        actor.path=courtRoute(actor,goal);
        actor.leg=0;
        actor.arrived=false;
      }
      if(!actor.arrived)actor.arrived=!walk(actor,cast,dt);
      if(actor.arrived){
        if(plan.heading!==undefined){
          const turn=plan.heading-actor.heading;
          actor.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*9);
        }
        actor.wait-=dt;
        if(plan.roam){
          if(figure.action!=='idle')figure.play('idle');
          if(actor.wait<=0){actor.path=null;actor.step++;actor.wait=1+random()*2;}
        }else if(!figure.busy&&actor.wait<=0){
          const next=plan.actions[actor.step++%plan.actions.length];
          if(figure.action!==next)figure.play(next,{base:'idle'});
          actor.wait=1.22+random()*1.48;
          if(plan.spread>1&&random()<.1&&next!=='sit')actor.path=null;
        }
      }
    }
    figure.node.setPosition(actor.x,.085,actor.z);
    figure.node.setRotation(0,actor.heading,0);
    figure.node.setScale(FIGURE_SCALE*(figure.height??1));
    figure.update(dt);
  }

  refresh();
  const scene3 = {
    showTags: true,
    weatherMode(mode,reduce=false){preview=mode;still=reduce;},
    get weather(){return weather;},
    tour,
    watchPair(request){
      if(watchPair===request)return;
      for(const a of cast.values())if(a.drill){
        a.drill=null;a.watch=null;
      }
      for(const tag of tags)if(tag.type==='pupil')tag.marker?.dispose();
      tags=tags.filter(t=>t.type!=='pupil');
      focus=null;
      watchPair=request;
      if(!request)return;
      refresh();
      const actors=request.pair.map(id=>cast.get(id)).filter(Boolean);
      if(!actors.length)return;
      const both=actors.length===2,rivals=request.style==='rivals';
      const worker=!both&&actors[0].person.job?.kind==='craft';
      const door=worker?actors[0].job.at:sites.yard??sites.range;
      const center=door?.fx!==undefined?station({at:door,front:true,spread:0,queue:1},0,()=>.5):{x:0,z:6};
      // Stage the short practice on the open lane. No scheduling, job or
      // campaign coordinates change while the camera is here.
      const x=both?0:center.x,z=both?Math.max(-8,Math.min(15,center.z)):center.z;
      const yaw=both?0:(door?.fx??0)*1.38;
      focus={x,z,yaw,span:both?(rivals?5.5:4):2.75,actors};
      for(const [i,a] of actors.entries()){
        const side=i?1:-1;
        const actions=worker?['work']:rivals?['guard','idle','guard']:i?['guard','punch']:['punch','guard'];
        const px=x+(both?side*(rivals?2.02:1.19):0);
        a.drill={x:px,z,heading:both?-side*1.43:yaw,actions};
        a.wait=0;a.step=0;
        addTag('pupil',a.person.id,{x:px,z},2.89,'◆ '+a.person.id+' '+a.person.name);
      }
    },
    get subject(){return focus??cast.get(seniorId);},
    get watch(){return watchOf(tour.hour??hour);},
    residents(){return Array.from(cast,([id,a])=>({id,x:a.x,z:a.z,action:a.figure.action}));},
    selectedBuilding: null,
    selectedPlot: null,
    emptyPlots: () => emptyPlots.slice(),
    /** The light of this place, for whoever wants to know the hour. */
    light,
    /** Sets the hour of the day, 0 to 24, for looking at the place in a given light. */
    setHour: (value) => (hour = value),
    scene,
    camera,
    placeId,
    refresh,
    soundSources() {
      const yard = sites.yard ?? sites.range;
      const quietHours = light.night ? .32 : 1;
      const sources = [];
      if (yard) sources.push({ kind: 'drill', x: yard.x, y: 1.2, z: yard.z, activity: Math.min(1, drillActivity) * quietHours });
      const forge = sites.forge;
      if (forge) sources.push({ kind: 'forge', x: forge.x, y: 1.6, z: forge.z, activity: Math.min(1, forgeActivity) * quietHours });
      if (owner === 'emei') sources.push({ kind: 'bell', ...LANDMARK_AT, y: 2.6 });
      return sources;
    },
    enter() {
      marks ??= stage.markers?.(camera, layer) ?? null;
      stage.orbit.set({ target: [0, 2.1, -5.5], yaw: -0.32, pitch: 0.49, distance: 48, minDistance: 14, maxDistance: 120, minPitch: 0.2, maxPitch: 1.3, reach: 38, drift: 0.02, dragPans: false });
      if (onSelect) stage.orbit.onTap = pick;
    },
    update(dt) {
      // A seat that was asleep when downloads finished catches up here.
      // Abandoned seats never rebuild and cannot read the next campaign.
      if (plantedRevision !== floraRevision) refresh();
      const watch=watchOf(tour.hour??hour);
      for (const actor of cast.values()) direct(actor,dt,watch);
      tour.tick(dt);
      let index = 0;
      for (const actor of cast.values()) {
        actor.figure.node.visible = !tour.obstructs(actor);
        if (actor.figure.node.visible) feet.setTransformAt(index++, [actor.x,.145,actor.z], [0,0,0,1], [.81,1,.63]);
      }
      feet.count = index;
      stage.orbit.apply(camera, dt);
      if (dressing?.plants) {
        camera.updateViewMatrices();
        dressing.plants(camera.frustum);
        lotPlants?.(camera.frustum);
      }
      clock += dt;
      // The day moves on, quicker through the night; shadows follow whatever the camera is looking at.
      const night=hour<5.1||hour>19.4;
      hour = (hour + dt * (night ? 0.3 : 0.075)) % 24;
      weather=skyAt(owner??'shaolin',world().day,preview);
      light.cloud=weather==='rain'?1:weather==='snow' ? .48:weather==='mist' ? .17:0;
      light.setHour(tour.hour??hour);
      envoy.update(light.hour,still);
      atmosphere(clock,weather,light,stage.orbit,still);
      dressing?.landscape?.(still?0:clock,light.hour);
      const range=stage.orbit.distance;
      scene.fog.near=range*.78+6;
      scene.fog.far=range+126-13*light.low-light.cloud*31;
      updateLanterns(light.hour);
      lamplight?.(light.hour,stage.orbit.yaw,clock,stage.orbit.target);
      castSun?.(light,cast);
      onHour(light.hour);
      onAudio?.(scene3, dt);
      light.aim(stage.orbit.target?.[0] ?? 0, 0, stage.orbit.target?.[2] ?? 0);
      // Banners stir in the wind.
      dressing?.banners.forEach((flag, i) => flag.setRotation(0, 0.35 * Math.sin(clock * 1.7 + i * 1.3) + 0.12 * Math.sin(clock * 4.1 + i), 0.05 * Math.sin(clock * 2.3 + i)));
      // Smoke rises from every fire and from the censer, thinning as it goes.
      const sources = [...smokes, ...(dressing?.censer ? [dressing.censer] : [])].slice(0, 8);
      smoke(sources,stage.orbit.yaw,clock,light.night);
      dressing?.ripples(still?0:clock,light.hour,stage.orbit);
      dressing?.glow(light.hour);
      clouds.forEach((cloud) => {
        // Pull the cloud out of the sightline before the camera climbs
        // through its lower surface. A steep view must leave every lot clear.
        const clearance=cloud.y-camera.position[1];
        cloud.node.visible=clearance>8;
        if(cloud.node.visible)cloud.node.setScale(Math.min(1,(clearance-8)/16));
        cloud.x += cloud.pace * dt;
        if (cloud.x > 230) cloud.x = -230;
        cloud.node.setPosition(cloud.x, cloud.y, cloud.z);
      });
      birds.forEach((bird) => {
        const a = bird.phase + clock * bird.pace;
        bird.node.setPosition(bird.cx + Math.cos(a) * bird.radius, bird.height + Math.sin(clock * 0.6 + bird.phase) * 1.5, bird.cz + Math.sin(a) * bird.radius);
        bird.node.setRotation(0, -a + (bird.pace > 0 ? 0 : Math.PI), Math.sign(bird.pace) * 0.25);
        // Keep a circling bird from filling a telephoto portrait or
        // crossing the lens as the player moves between the two courts.
        const [x,y,z]=bird.node.position,eye=camera.position;
        const range=Math.hypot(x-eye[0],y-eye[1],z-eye[2]);
        const fade=Math.min(1,Math.max(0,(range-13)/32));
        bird.node.visible=fade>0;
        if(bird.node.visible)bird.node.setScale(1.6*fade*fade);
        const flap = Math.sin(clock * 9 + bird.phase) * 0.7;
        bird.wings[0].setRotation(0, 0, flap);
        bird.wings[1].setRotation(0, 0, -flap);
      });
      const snow=owner==='kunlun',embers=owner==='mingjiao';
      drift.forEach((petal, i) => {
        petal.y -= petal.pace * dt;
        if (petal.y < 0.05) petal.y = 4 + (i % 5) * 0.5;
        petals.setTransformAt(i, [petal.x + Math.sin(clock * 0.8 + petal.spin) * 1.2, embers?5-petal.y:petal.y, petal.z + Math.cos(clock * 0.6 + petal.spin) * 0.9], quatFromEuler(turned, clock * 1.3 + petal.spin, clock + i, petal.spin), snow ? .62:1);
      });
      for (let i = 0; i < 5; i++) {
        const a = clock * (0.25 + i * 0.04) * (i % 2 ? 1 : -1) + i * 1.3,
          r = 0.35 + (i % 3) * 0.22;
        carp.setTransformAt(i, [POND.x + Math.cos(a) * POND.rx * r, 0.054, POND.z + Math.sin(a) * POND.rz * r], quatFromEuler(turned, 0, -a + (i % 2 ? 0 : Math.PI), 0), 1.1);
      }
      const showPlots = canBuild();
      plotFrames.visible = showPlots && emptyPlots.length > 0;
      if (highlightedPlot !== scene3.selectedPlot) paintPlotFrames(scene3.selectedPlot);
      // Native marker placement follows the updated 3D camera and safe
      // screen. Every label stays behind the command panels.
      if (marks && (marks.changed?.(tags,showPlots,scene3.showTags,scene3.selectedBuilding,scene3.selectedPlot)??true)) {
        for (const tag of tags) {
          const plot = tag.type === 'plot', selected = tag.id === (plot ? scene3.selectedPlot : scene3.selectedBuilding);
          tag.marker ??= marks.add(tag.text, tag.target, {kind: plot ? 'plot' : 'tag', selected});
          tag.marker.set(tag.text, {selected});
          tag.marker.setVisible(tag.type==='pupil'||(plot ? showPlots : scene3.showTags));
        }
        marks.update();
      }
    },
    // Called after stage.show() has detached this seat for good. leave()
    // alone is reversible: management and map visits reuse the seat.
    dispose() {
      if (disposed) return;
      disposed = true;
      envoy.dispose();
      retireConstruction(built);
      retireConstruction(dressing.node);
      for (const actor of cast.values()) retireActor(actor);
      cast.clear();
      land.mesh.geometry.dispose();
      for (const cloud of clouds) cloud.node.geometry.dispose();
      birdShape.dispose();
      wingShape.dispose();
      petals.geometry.dispose();
      carp.geometry.dispose();
      // A renderer may keep instance buffers until its next pruning pass.
      // Break the links from those batches back to the rest of the scene.
      scene.removeChildren();
      // lightScene paints a private sky cube for this courtyard. The
      // environment points at the same cube and does not own a second one.
      scene.background?.dispose?.();
    },
    leave() {
      tour.leave();
      if (stage.orbit.onTap === pick) stage.orbit.onTap = null;
      marks?.dispose();
      marks = null;
      for (const tag of tags) tag.marker = null;
    },
  };
  return scene3;
}

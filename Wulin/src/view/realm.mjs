// The realm as a model on a table: mountains, plains, two great rivers, a
// lake and the sea, with every stronghold built on it, roads between them,
// forests, farmland, a wall along the northern frontier and boats on the
// water. Each sect's lands are tinted in its colour and edged where they meet
// another's.
//
// The land is made from rules and the map's own data (data/places.mjs), so
// it always agrees with where the strongholds are. The scene reads the world
// and never changes it; `refresh` repaints the lands and banners when
// strongholds have changed hands.
import { InstancedMesh3D, Mesh3D, Object3D, Scene3D, createGeometry3D, createPerspectiveCamera3D, createStandardMaterial3D, createUnlitMaterial3D, quatFromEuler } from '@egret/engine/world3d';
import { PLACES } from '../data/places.mjs';
import { SECT_BY_ID } from '../data/sects.mjs';
import { createRealmBuildingPool } from './buildings.mjs';
import { boatParts } from './seat.mjs';
import { BALL, BOX, PYRAMID, ROD, SPIKE, TAPER, TOON, FOLIAGE, build, hexOf, mix, model, rgb, scatter, shade } from './shapes.mjs';
import { approachHeight } from './camera-mode.mjs';
import { lightScene } from './stage.mjs';

import { S, SPAN, kindOf, smooth, lerp, noise, inland, reliefRows, sampler } from './realm-relief.mjs';
import { REALM_FOV, addSeatLandmark, createVisitingCard, placeVisitingCard } from './realm-keepsakes.mjs';
import { woodland } from './realm-woods.mjs';
import { waterSurface, valleyMist } from './realm-water.mjs';

/** How fine the land is, how many trees stand on it and how much is built, by picture quality. */
const DETAIL = { high: { grid: 320, trees: 16000, towns: 3 }, medium: { grid: 240, trees: 9000, towns: 2 }, low: { grid: 140, trees: 2600, towns: 1 } };

/** Rounds the corners of a path of straight pieces, keeping its two ends. */
function rounded(path, times = 3) {
  for (let pass = 0; pass < times; pass++) {
    const next = [path[0]];
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, ay] = path[i],
        [bx, by] = path[i + 1];
      next.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    next.push(path[path.length - 1]);
    path = next;
  }
  return path;
}
/** The two great rivers, as points on the map's grid, from source to sea. */
const RIVERS = [
  [[8, 49], [20, 53], [30, 62], [37, 60.5], [43, 60.5], [50, 63], [57, 65.5], [63, 64], [68, 57], [73, 54], [77, 53.7], [81, 49.3], [84, 47.5], [96, 46]],
  [[6, 27], [18, 29], [28, 24], [38, 21], [44, 26], [47.5, 32], [53, 35], [61, 34], [68, 29], [78, 27.5], [96, 25]],
].map((path) => rounded(path));

function closestRiverPoint(x, z) {
  const u = x / S + 50, v = z / S + 50;
  let best = Infinity, nearU, nearV;
  for (const river of RIVERS) for (let i = 0; i < river.length - 1; i++) {
    const a = river[i], b = river[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((u - a[0]) * dx + (v - a[1]) * dz) / (dx * dx + dz * dz)));
    const px = a[0] + dx * t, pz = a[1] + dz * t;
    const distance = (u - px) ** 2 + (v - pz) ** 2;
    if (distance >= best) continue;
    best = distance;
    nearU = px;
    nearV = pz;
  }
  return { kind: 'river', x: (nearU - 50) * S, y: 0, z: (nearV - 50) * S };
}
/** The lake beside Dongting, as [u, v, radius]. */
const LAKE = [61.5, 65.5, 3.4];
/** The frontier wall, west to east. */
const WALL = [[30, 15], [40, 12], [50, 14], [60, 11.5], [70, 13], [80, 10.5]];
/** Where boats sail: down the long river, and along the coast. */
const SAILS = [RIVERS[0].slice(Math.floor(RIVERS[0].length * 0.24)), rounded([[99, 37], [97, 55], [98, 68], [94, 80], [89, 95], [77, 98], [60, 98]])];

/** Exact distance inside a river's cutting margin; farther points cannot affect the terrain. */
export function createCutDistance(path, margin) {
  const pieces=path.slice(1).map(([bx,by],i)=>{
    const [ax,ay]=path[i],dx=bx-ax,dy=by-ay;
    return {ax,ay,dx,dy,denominator:dx*dx+dy*dy,left:Math.min(ax,bx)-margin,right:Math.max(ax,bx)+margin,top:Math.min(ay,by)-margin,bottom:Math.max(ay,by)+margin};
  });
  const left=Math.min(...pieces.map(p=>p.left)),right=Math.max(...pieces.map(p=>p.right)),top=Math.min(...pieces.map(p=>p.top)),bottom=Math.max(...pieces.map(p=>p.bottom));
  return (u,v)=>{
    if(u<left||u>right||v<top||v>bottom) return Infinity;
    let best=Infinity;
    for(const p of pieces){
      if(u<p.left||u>p.right||v<p.top||v>p.bottom) continue;
      const t=Math.max(0,Math.min(1,((u-p.ax)*p.dx+(v-p.ay)*p.dy)/p.denominator));
      best=Math.min(best,Math.hypot(u-p.ax-p.dx*t,v-p.ay-p.dy*t));
    }
    return best<margin?best:Infinity;
  };
}
const riverCuts=RIVERS.map(river=>createCutDistance(river,3));
const pathLengths = new WeakMap();
/** The point a share `t` of the way along a path, and the way it is heading there. */
function along(path, t) {
  let distances = pathLengths.get(path);
  if (!distances) {
    const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
    distances = { lengths, total: lengths.reduce((a, b) => a + b, 0) };
    pathLengths.set(path, distances);
  }
  const { lengths, total } = distances;
  let left = t * total;
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) {
      const k = Math.min(1, left / lengths[i]);
      return { u: lerp(path[i][0], path[i + 1][0], k), v: lerp(path[i][1], path[i + 1][1], k), heading: Math.atan2(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]) };
    }
    left -= lengths[i];
  }
}

function terrainRows(quality) {
  return reliefRows((DETAIL[quality] ?? DETAIL.medium).grid, riverCuts, LAKE);
}
function drainRows(rows){let row;do{row=rows.next();}while(!row.done);return row.value;}
/** The model inspection tool still assembles a complete scene synchronously. */
export function buildRealmTerrain(quality){return drainRows(terrainRows(quality));}
/** Yield between bounded batches. Nothing is attached to the live view until construction completes. */
async function runRows(rows,{isCurrent=()=>true,clock=()=>performance.now(),schedule=()=>new Promise(resolve=>requestAnimationFrame(resolve)),budgetMs=5}={}){
  await schedule(); // allow the native loading picture to appear first
  while(isCurrent()){
    const started=clock();let row;
    do{
      row=rows.next();
      if(row.done) return isCurrent()?row.value:null;
    }while(clock()-started<budgetMs);
    await schedule();
  }
  rows.return();
  return null;
}
export async function prepareRealmTerrain(quality,options){return runRows(terrainRows(quality),options);}

/**
 * @param stage  the stage from stage.mjs
 * @param world  gives the world; read, never changed
 * @param options.layer  an element over the canvas for the strongholds' name tags
 */
function* realmAssembly(stage, world, { layer = null, onAudio, onSelect, terrain } = {}) {
  const detail = DETAIL[stage.quality] ?? DETAIL.medium;
  const scene = new Scene3D();
  const camera = createPerspectiveCamera3D({ fov: REALM_FOV, near: 4, far: 1400 });
  scene.addChild(camera);
  // The whole model is seen from above in full sun, so the lights are turned down a little.
  const light = lightScene(scene, 'day', stage.quality, { sun: 0.76, fill: 0.72 });
  scene.fog = { ...scene.fog, near: 330, far: 1100 };
  if (light.sun.shadow) light.sun.shadow.cascadeDistance = 300;
  const random = scatter(20261114);
  const assemblyOwners=Object.fromEntries(PLACES.map(place=>[place.id,world().places[place.id].owner]));
  yield;

  // ---- the land: heights once, colours whenever lands change hands ----------------------------------------
  const surface = terrain?.n === detail.grid ? terrain : buildRealmTerrain(stage.quality);
  const { n, heights, positions, normals, indices, uvs, base, first, second, firstDistance, secondDistance, paths, cuts } = surface;
  const groundAt = sampler(n, heights), roadCut = sampler(n, cuts);
  const land = new Mesh3D(createGeometry3D({ positions, normals, colors: new Float32Array(base.length * 3), uvs, indices }), TOON);
  land.receiveShadow = true;
  land.castShadow = stage.quality === 'high';
  scene.addChild(land);
  function paintLand(owners) {
    const colorAttribute = land.geometry.getAttribute('color');
    const colors = colorAttribute.data;
    const tints = owners.map(owner => owner ? shade(hexOf(SECT_BY_ID[owner].color), 0.87) : 0);
    for(let k=0;k<base.length;k++){
      let colour=base[k];
      const a=first[k],b=second[k],owner=a<0?null:owners[a],d1=firstDistance[k],d2=secondDistance[k];
      if(owner&&d1<14.6){
        const tint = tints[a];
        const edge=b>=0&&owners[b]!==owner?0.2*smooth(1-(d2-d1)/3):0.2*smooth((d1-11)/3.6);
        colour = mix(colour, tint, 0.115 + edge * 0.7);
      }
      const c=rgb(colour);colors[k*3]=c[0];colors[k*3+1]=c[1];colors[k*3+2]=c[2];
    }
    colorAttribute.touch();
  }
  yield;
  const water = yield* waterSurface(surface);
  scene.addChild(water);
  yield;

  /** Adds a flat ribbon along `points` ([x, y, z] each) to the lists of a mesh being built. */
  const ribbon = (out, points, width, colourOf) => {
    const start = out.p.length / 3;
    points.forEach(([x, y, z], i) => {
      const [ax, , az] = points[Math.max(0, i - 1)],
        [bx, , bz] = points[Math.min(points.length - 1, i + 1)];
      const length = Math.hypot(bx - ax, bz - az) || 1,
        ox = (-(bz - az) / length) * width,
        oz = ((bx - ax) / length) * width;
      out.p.push(x - ox, groundAt(x - ox, z - oz) + 0.11, z - oz, x + ox, groundAt(x + ox, z + oz) + 0.11, z + oz);
      out.n.push(0, 1, 0, 0, 1, 0);
      const c = rgb(colourOf(y, i));
      out.c.push(...c, ...c);
      if (i) out.i.push(start + i * 2 - 2, start + i * 2 - 1, start + i * 2, start + i * 2 - 1, start + i * 2 + 1, start + i * 2);
    });
  };
  const meshOf = (out, material) => new Mesh3D(createGeometry3D({ positions: out.p, normals: out.n, colors: out.c, indices: out.i }), material);

  // ---- borders: a clean line wherever two sects' lands meet, and round the rim of each sect's reach --------
  const borderMaterial = createStandardMaterial3D({ color: 0xffffff, vertexColors: true, roughness: 0.8, metallic: 0 });
  let borders = null;
  function drawBorders(owners) {
    const owned = PLACES.map((place,index) => ({ u: place.at.x, v: place.at.y, owner: owners[index] }));
    const out = { p: [], n: [], c: [], i: [] };
    /** Whether a point belongs to this stronghold's claim: on land, and no other stronghold nearer. */
    const nearest = (u, v, mine, also = null) => {
      const threshold = Math.max(0, Math.hypot(u - mine.u, v - mine.v) - 0.001) ** 2;
      for (const other of owned) {
        if (other === mine || other === also) continue;
        if ((u - other.u) ** 2 + (v - other.v) ** 2 < threshold) return false;
      }
      return true;
    };
    const lay = (points, colour) => {
      // Cut the line wherever it leaves the claim or runs into water.
      let run = [];
      const flush = () => {
        if (run.length > 1) ribbon(out, run, 0.19, () => colour);
        run = [];
      };
      for (const point of points) {
        if (!point) flush();
        else run.push(point);
      }
      flush();
    };
    const lift = (u, v) => {
      const x = (u - 50) * S,
        z = (v - 50) * S,
        y = groundAt(x, z);
      return y > 0.3 ? [x, y + 0.3, z] : null;
    };
    for (const mine of owned) {
      if (!mine.owner) continue;
      const colour = mix(hexOf(SECT_BY_ID[mine.owner].color), 0x684c2b, 0.22);
      // The rim of its reach, where nobody else's claim comes first.
      const rim = [];
      for (let k = 0; k <= 360; k++) {
        const angle = (k / 360) * Math.PI * 2,
          u = mine.u + Math.sin(angle) * 14.6,
          v = mine.v + Math.cos(angle) * 14.6;
        rim.push(nearest(u, v, mine) ? lift(u, v) : null);
      }
      lay(rim, colour);
      // The line half way to each neighbour of another allegiance; each side draws its own, a little apart.
      for (const other of owned) {
        if (other === mine || other.owner === mine.owner) continue;
        const gap = Math.hypot(other.u - mine.u, other.v - mine.v);
        if (gap > 29.2) continue;
        const du = (other.u - mine.u) / gap,
          dv = (other.v - mine.v) / gap,
          reach = Math.sqrt(Math.max(0, 14.6 * 14.6 - (gap / 2) ** 2));
        const line = [];
        for (let k = 0; k <= 150; k++) {
          const t = (k / 150) * 2 - 1,
            u = mine.u + du * (gap / 2 - 0.16) - dv * t * reach,
            v = mine.v + dv * (gap / 2 - 0.16) + du * t * reach;
          line.push(nearest(u, v, mine, other) ? lift(u, v) : null);
        }
        lay(line, colour);
      }
    }
    if (borders) scene.removeChild(borders);
    borders = out.i.length ? meshOf(out, borderMaterial) : null;
    if (borders) scene.addChild(borders);
  }

  /** The line each road takes, by the ids of the two strongholds it joins. */
  const roadPaths = {};
  // ---- roads, with a bridge wherever one crosses water ------------------------------------------------------
  {
    const p = [],
      nrm = [],
      col = [],
      idx = [];
    const piers = [];
    const strip = (points, width, wall = false) => {
      for (let i = 0; i < points.length; i++) {
        const [x, y, z] = points[i], a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
        const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
        const nx = Math.cos(yaw), nz = -Math.sin(yaw);
        const bridge = !wall && y < 0.99;
        const first = p.length / 3;
        for (const edge of [-1, -0.65, 0.65, 1]) {
          const px = x + nx * edge * width, pz = z + nz * edge * width;
          const py = wall || bridge ? y : Math.max(0.84, groundAt(px, pz) + 0.15);
          p.push(px, py, pz);
          nrm.push(0, 1, 0);
          const tone = wall ? 0x797468 : bridge ? (i % 2 ? 0x9e7047 : 0xb58e5c) : 0xc6a778;
          col.push(...rgb(Math.abs(edge) === 1 ? shade(tone, 0.58) : tone));
        }
        if (i > 0) for (let j = first; j < first + 3; j++) idx.push(j - 4, j, j - 3, j - 3, j, j + 1);
        if (bridge) for (const side of [-1, 1]) {
          const xx = x + nx * side * width, zz = z + nz * side * width;
          if (i % 3 === 0) piers.push([BOX, [xx, 0.41, zz], [0.15, 1.9, 0.15], 0x68432d, [0, yaw, 0]]);
          piers.push([BOX, [xx, y + 0.28, zz], [0.08, 0.09, 0.71], 0x8a3621, [0, yaw, 0]]);
        }
      }
    };
    for (const [key, line] of Object.entries(paths)) {
      const points = line.map(([u, v]) => {
        const x = (u - 50) * S, z = (v - 50) * S;
        return [x, Math.max(0.84, groundAt(x, z) + 0.15), z];
      });
      roadPaths[key] = points;
      strip(points, 0.49);
      yield;
    }
    yield;
    // The frontier wall follows the ridges.
    const wallPoints = [];
    for (let t = 0; t <= 1.0001; t += 1 / 90) {
      const at = along(WALL, Math.min(1, t));
      const x = (at.u - 50) * S,
        z = (at.v + Math.sin(t * 40) * 0.35 - 50) * S;
      wallPoints.push([x, groundAt(x, z) + 0.9, z]);
    }
    strip(wallPoints, 0.5, true);
    const roads = new Mesh3D(createGeometry3D({ positions: p, normals: nrm, colors: col, indices: idx }), borderMaterial);
    roads.receiveShadow = true;
    scene.addChild(roads);
    const towers = piers;
    wallPoints.forEach(([x, y, z], i) => {
      towers.push([BOX, [x, y - 0.55, z], [1.1, 1.3, 1.1], 0x9a9485]);
      if (i % 9 === 0) towers.push([BOX, [x, y + 0.6, z], [1.7, 2.6, 1.7], 0xa39d8d], [PYRAMID, [x, y + 2.3, z], [1.5, 0.9, 1.5], 0x4a4f55, [0, Math.PI / 4, 0]]);
    });
    scene.addChild(model(towers));
  }

  yield;
  // ---- strongholds ------------------------------------------------------------------------------------------
  /** Houses everywhere are two instanced shapes: a body and a roof. */
  const houses = [];
  const house = (x, z, size, turn, wall, roof, inside = false) => {
    if (groundAt(x, z) > 0.55 && (inside || roadCut(x, z) < 0.995)) houses.push({ x, z, size, turn, wall, roof });
  };
  const fixed = [];
  const sites = {};
  const mapBuilding = createRealmBuildingPool();
  for (const place of PLACES) {
    const kind = kindOf(place.id),
      cx = (place.at.x - 50) * S,
      cz = (place.at.y - 50) * S,
      y = groundAt(cx, cz);
    sites[place.id] = { x: cx, y, z: cz, kind };
    const put = (what, dx, dz, scale, turn = 0) => {
      if (detail.towns < 2 && what !== 'hall') return;
      const node = mapBuilding(what, what === 'hall' ? 3 : 2, assemblyOwners[place.id]);
      const floor = kind === 'mountain' ? (what === 'gate' ? 0.2 : 0.4) : 0;
      node.setPosition(cx + dx, y + floor, cz + dz);
      node.setScale(scale);
      node.setRotation(0, turn, 0);
      scene.addChild(node);
    };
    if (kind === 'city') {
      // A walled square with gate towers, streets of houses and a keep in the middle.
      const r = 4.6;
      for (const [dx, dz, w, d] of [[0, -r, 2 * r, 0.5], [-2.77, r, 3.66, 0.5], [2.77, r, 3.66, 0.5], [-r, 0, 0.5, 2 * r], [r, 0, 0.5, 2 * r]]) fixed.push([BOX, [cx + dx, y + 0.55, cz + dz], [w, 1.1, d], 0xb9b3a2], [BOX, [cx + dx, y + 1.15, cz + dz], [w + 0.2, 0.14, d + 0.2], 0x4a4f55]);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) fixed.push([BOX, [cx + sx * r, y + 0.9, cz + sz * r], [1.1, 1.8, 1.1], 0xc2bcab], [PYRAMID, [cx + sx * r, y + 2.1, cz + sz * r], [1.1, 0.7, 1.1], 0x4a4f55, [0, Math.PI / 4, 0]]);
      put('hall', 0, -0.6, 0.3);
      put('gate', 0, r, 0.36);
      fixed.push([BOX, [cx, y - 0.57, cz], [9.45, 1.14, 9.45], 0x968974],
        [BOX, [cx, y + 0.04, cz], [8.8, 0.08, 8.8], 0xb3a17c]);
      for (let j = -6; j <= 6; j++) for (const side of [-1, 1]) {
        const d = j * 0.61;
        if (side < 0 || Math.abs(d) > 1.2) fixed.push([BOX, [cx + d, y + 1.32, cz + side * r], [0.34, 0.25, 0.45], 0x878984]);
        fixed.push([BOX, [cx + side * r, y + 1.32, cz + d], [0.45, 0.25, 0.34], 0x878984]);
      }
      put('library', 2.6, 1.6, 0.24);
      put('tower', -r, -r, 0.2);
      for (let i = 0; i < 26 * detail.towns; i++) {
        const dx = (random() - 0.5) * 2 * (r - 0.9),
          dz = (random() - 0.5) * 2 * (r - 0.9);
        if (Math.abs(dx) < 0.75 || Math.abs(dx) < 1.9 && Math.abs(dz + 0.6) < 1.5) continue;
        house(cx + Math.round(dx / 0.85) * 0.85, cz + Math.round(dz / 0.85) * 0.85, 0.5 + random() * 0.2, 0, 0xe6dfcd, random() < 0.25 ? 0x7a4a3a : 0x4f565c, true);
      }
      // Houses spill outside the walls along the roads.
      for (let i = 0; i < 10 * detail.towns; i++) {
        const angle = random() * 6.28,
          far = r + 1.2 + random() * 3.5;
        house(cx + Math.cos(angle) * far, cz + Math.sin(angle) * far, 0.45 + random() * 0.15, random() * 3, 0xd9cfb6, 0x6a5a48);
      }
    } else if (kind === 'mountain') {
      // A hall on a terrace with side halls, a gate at the foot of the steps and a pagoda above.
      fixed.push([BOX, [cx, y + 0.2, cz], [7.4, 0.4, 5.6], 0xbdb7a6], [BOX, [cx, y + 0.1, cz + 3.6], [1.6, 0.2, 1.8], 0xa9a394]);
      put('hall', 0, -0.96, 0.37);
      for (const side of [-1, 1]) {
        fixed.push([BOX, [cx + side * 3.55, y + 0.62, cz + 0.18], [0.16, 0.44, 4.9], 0x9a4430],
          [BOX, [cx + side * 3.55, y + 0.89, cz + 0.18], [0.26, 0.12, 5.05], 0x263d46],
          [BOX, [cx + side * 2.2, y + 0.62, cz + 2.55], [2.7, 0.44, 0.16], 0x9a4430],
          [BOX, [cx + side * 2.2, y + 0.89, cz + 2.55], [2.86, 0.12, 0.26], 0x263d46]);
      }
      for (let k = 0; k < 4; k++) fixed.push([BOX, [cx, y + 0.36 - k * 0.09, cz + 2.84 + k * 0.55], [1.6, 0.1, 0.55], 0xc5b488]);
      put('dorm', -2.7, 0.9, 0.2, 0.3);
      put('dorm', 2.7, 0.9, 0.2, -0.3);
      put('gate', 0, 3.4, 0.29);
      // Octagonal pagoda, darker eaves and a gilded finial above the roof.
      const tx = cx + 3.8, tz = cz - 2.8;
      for (let i = 0; i < 5; i++) {
        const w = 0.74 - i * 0.085, h = y + i * 0.92;
        fixed.push([TAPER, [tx, h + 0.39, tz], [w, 0.84, w], 0xe2c89c],
          [ROD, [tx, h + 0.58, tz], [w * 0.82, 0.2, w * 0.82], 0x882d1c],
          [SPIKE, [tx, h + 0.92, tz], [w * 1.55, 0.47, w * 1.55], 0x25404a]);
      }
      fixed.push([SPIKE, [tx, y + 5.2, tz], [0.15, 0.96, 0.15], 0xe7b969]);
      for (let i = 0; i < 4 * detail.towns; i++) house(cx + (random() - 0.5) * 9, cz + 4.5 + random() * 2.5, 0.42, random() * 3, 0xd9cfb6, 0x5a5148);
    } else {
      // A stockaded town: a hall, a market of houses, and a jetty where there is water.
      for (let i = 0; i < 26; i++) {
        const angle = (i / 26) * 6.283;
        if (Math.abs(angle - Math.PI / 2) > 0.3) fixed.push([BOX, [cx + Math.cos(angle) * 4.4, y + 0.4, cz + Math.sin(angle) * 3.6], [0.25, 0.9, 1.1], 0x8a6a48, [0, -angle, 0]]);
      }
      put('hall', 0, -0.8, 0.27);
      put('tower', 3.2, -2.2, 0.18);
      for (let i = 0; i < 16 * detail.towns; i++) {
        const angle = random() * 6.28,
          far = 1.9 + random() * 2.1;
        house(cx + Math.cos(angle) * far * 1.1, cz + Math.sin(angle) * far * 0.9 + 0.5, 0.48 + random() * 0.18, random() * 3, 0xe0d6bd, random() < 0.4 ? 0x7a5a3c : 0x4f565c);
      }
    }
    addSeatLandmark(fixed, place.id, sites[place.id], groundAt, roadCut);
    // The villages that answer to the place stand a little way off, each with its own few houses.
    const count = Array.isArray(place.villages) ? place.villages.length : place.villages ?? 0;
    for (let k = 0; k < count; k++) {
      for (let tries = 0; tries < 12; tries++) {
        const angle = random() * 6.28,
          vx = cx + Math.cos(angle) * (11 + random() * 6),
          vz = cz + Math.sin(angle) * (11 + random() * 6),
          vy = groundAt(vx, vz);
        if (vy < 0.8 || vy > 6) continue;
        for (let i = 0; i < 5 + detail.towns; i++) house(vx + (random() - 0.5) * 3, vz + (random() - 0.5) * 3, 0.42, random() * 3, 0xd9cfb6, 0x8a7a52);
        break;
      }
    }
    yield;
  }
  // Pillars of rock round Guilin.
  for (let i = 0; i < 26; i++) {
    const x = (50 - 50 + (random() - 0.5) * 16) * S,
      z = (76 - 50 + (random() - 0.5) * 12) * S;
    if (Math.hypot(x - sites.guilin.x, z - sites.guilin.z) < 7) continue;
    const tall = 2.5 + random() * 3.5;
    fixed.push([TAPER, [x, groundAt(x, z) + tall / 2, z], [0.9 + random() * 0.5, tall, 0.9 + random() * 0.5], mix(0x7f8f6a, 0x8a8577, random())], [BALL, [x, groundAt(x, z) + tall, z], [0.75, 0.5, 0.75], 0x4e7563]);
  }
  // Hamlets beside the roads, each a few houses and a field or two.
  for (const path of Object.values(roadPaths)) {
    for (const share of path.length > 30 ? [0.35, 0.68] : [0.5]) {
      const [px, , pz] = path[Math.floor(path.length * share)];
      const cx = px + (random() - 0.5) * 7,
        cz = pz + (random() - 0.5) * 7,
        cy = groundAt(cx, cz);
      if (cy < 0.9 || cy > 5 || Object.values(sites).some((site) => Math.hypot(cx - site.x, cz - site.z) < 12)) continue;
      for (let i = 0; i < 3 + Math.floor(random() * 3); i++) house(cx + (random() - 0.5) * 3.4, cz + (random() - 0.5) * 3.4, 0.5 + random() * 0.2, random() * 3.14, 0xd8cdb4, random() < 0.5 ? 0x4a4f55 : 0x7a5a3e);
      for (const [x, z, tone] of [[cx + 2.6, cz + 1.2, 0x78865a], [cx - 2.4, cz - 1.6, 0xbb9448]]) {
        const level = groundAt(x, z);
        if (level < 0.65 || roadCut(x, z) > 0.93) continue;
        const tilt = Math.max(Math.abs(groundAt(x + 1, z) - groundAt(x - 1, z)), Math.abs(groundAt(x, z + 1) - groundAt(x, z - 1)));
        if (tilt < 0.35) fixed.push([BOX, [x, level - 0.06, z], [2.1, 0.26, 1.65], tone]);
      }
    }
  }
  // Pagodas on the hills, tier upon tier; a pavilion by the lake; beacons along the coast.
  const pagoda = (x, z, scale) => {
    const y = groundAt(x, z);
    for (let tier = 0; tier < 5; tier++) {
      const w = (1.0 - tier * 0.14) * scale;
      fixed.push([ROD, [x, y + (0.35 + tier * 0.62) * scale, z], [w * 0.55, 0.5 * scale, w * 0.55], 0xe4dcc8], [SPIKE, [x, y + (0.72 + tier * 0.62) * scale, z], [w, 0.3 * scale, w], 0x4a4f55]);
    }
    fixed.push([SPIKE, [x, y + 3.75 * scale, z], [0.12 * scale, 0.9 * scale, 0.12 * scale], 0xd9b04a]);
  };
  for (let tries = 0, made = 0; tries < 400 && made < 9; tries++) {
    const u = 12 + random() * 76,
      v = 16 + random() * 70,
      x = (u - 50) * S,
      z = (v - 50) * S,
      y = groundAt(x, z);
    if (y < 4 || y > 10 || Object.values(sites).some((site) => Math.hypot(x - site.x, z - site.z) < 14)) continue;
    pagoda(x, z, 0.8 + random() * 0.35);
    made++;
  }
  {
    const x = (LAKE[0] + LAKE[2] + 1.2 - 50) * S,
      z = (LAKE[1] - 1.5 - 50) * S,
      y = groundAt(x, z);
    fixed.push([ROD, [x, y + 0.2, z], [1.0, 0.4, 1.0], 0xbdb7a6], ...[0, 1.57, 3.14, 4.71].map((a) => [ROD, [x + Math.cos(a) * 0.7, y + 0.9, z + Math.sin(a) * 0.7], [0.07, 1.0, 0.07], 0x9c2f24]), [SPIKE, [x, y + 1.75, z], [1.3, 0.8, 1.3], 0x3f6a55]);
  }
  // Rice paddies in squares on the low wet ground of the south, each a little pool between banks.
  const paddies = [];
  for (const site of Object.values(sites)) {
    if (site.kind === 'mountain' || site.z < -10) continue;
    for (let i = 0; i < 26; i++) {
      const gx = Math.round((random() - 0.5) * 9) * 1.5,
        gz = Math.round((random() - 0.5) * 9) * 1.5,
        x = site.x + gx,
        z = site.z + gz,
        y = groundAt(x, z);
      if (Math.hypot(gx, gz) < 6.6 || y < 0.6 || y > 2.6) continue;
      paddies.push([x, y, z, random()]);
    }
  }
  for (const [x, y, z, tone] of paddies) fixed.push([BOX, [x, y + 0.03, z], [1.42, 0.08, 1.42], 0x686b51], [BOX, [x, y + 0.05, z], [1.22, 0.08, 1.22], mix(0x5d7e73, 0x879872, tone)]);
  scene.addChild(model(fixed));
  yield;
  {
    const turned = new Float32Array(4);
    // White shapes, coloured house by house.
    const bodies = new InstancedMesh3D(build([[BOX, [0, 0, 0], 1, 0xffffff]]), TOON, houses.length),
      roofs = new InstancedMesh3D(build([[PYRAMID, [0, 0, 0], 1, 0xffffff]]), TOON, houses.length);
    for(let i=0;i<houses.length;i++){
      if(i&&i%256===0) yield;
      const h=houses[i],y=groundAt(h.x,h.z);
      bodies.setTransformAt(i, [h.x, y + h.size * 0.35, h.z], quatFromEuler(turned, 0, h.turn, 0), [h.size * 1.3, h.size * 0.7, h.size]);
      roofs.setTransformAt(i, [h.x, y + h.size * 0.95, h.z], quatFromEuler(turned, 0, h.turn + Math.PI / 4, 0), [h.size * 1.15, h.size * 0.55, h.size * 0.95]);
      bodies.setColorAt(i, ...rgb(h.wall));
      roofs.setColorAt(i, ...rgb(h.roof));
    }
    bodies.castShadow = roofs.castShadow = stage.quality !== 'low';
    scene.addChild(bodies);
    scene.addChild(roofs);
  }

  yield;
  // ---- forests ------------------------------------------------------------------------------------------------
  {
    const spots = [[], [], [], [], [], [], []];
    const towns = Object.values(sites);
    // Reeds stand at the water's edge and boulders lie on the high ground.
    for (let i = 0; i < detail.trees * 0.5; i++) {
      if(i&&i%256===0) yield;
      const u = 50 - SPAN / 2 + random() * SPAN,
        v = 50 - SPAN / 2 + random() * SPAN,
        x = (u - 50) * S,
        z = (v - 50) * S,
        y = groundAt(x, z);
      if (roadCut(x, z) > 0.93) continue;
      if (y > 0.12 && y < 0.6 && inland(u, v) > 3) spots[5].push([x, y, z]);
      else if (y > 7.5 && y < 17 && random() < 0.5) spots[6].push([x, y, z]);
    }
    for (let tries = 0; tries < detail.trees * 4 && spots[0].length + spots[1].length < detail.trees; tries++) {
      if(tries&&tries%256===0) yield;
      const u = 50 - SPAN / 2 + random() * SPAN,
        v = 50 - SPAN / 2 + random() * SPAN,
        x = (u - 50) * S,
        z = (v - 50) * S,
        y = groundAt(x, z);
      if (y < 0.7 || y > 16 || roadCut(x, z) > 0.93) continue;
      // Woods gather in drifts, thicker in the south and on the hills, thin in the dry north-west and on farmland.
      const thick = noise(u * 0.23 + 4, v * 0.23 + 9) * (0.55 + smooth((v - 30) / 40) * 0.5 + smooth((y - 2.5) / 4) * 0.35) * (1 - 0.8 * smooth((30 - u) / 22));
      if (random() > thick * 1.94 - 0.29) continue;
      let nearest = Infinity;
      for (const site of towns) nearest = Math.min(nearest, (x - site.x) ** 2 + (z - site.z) ** 2);
      if (nearest < 58) continue;
      // Blossom round the towns, bamboo in the warm south, maples turning red across the middle of the land.
      const near = nearest < 169;
      const kind = near && random() < 0.32 ? 3 : v > 66 && y < 4.5 && random() < 0.45 ? 4 : v > 26 && v < 50 && random() < 0.2 ? 2 : v > 46 + random() * 14 && y < 6 ? 1 : 0;
      spots[kind].push([x, y, z]);
    }
    const turned = new Float32Array(4);
    const geometries = woodland();
    for(let kind=0;kind<geometries.length;kind++){
      if(!spots[kind].length) continue;
      const trees=new InstancedMesh3D(geometries[kind], kind < 5 ? FOLIAGE : TOON, spots[kind].length);
      for(let i=0;i<spots[kind].length;i++){
        if(i&&i%256===0) yield;
        const [x,y,z]=spots[kind][i];
        trees.setTransformAt(i, [x, y - 0.05, z], quatFromEuler(turned, 0, random() * 6.28, 0), 0.72 + random() * 0.8);
        const tone = 0.73 + random() * 0.4;
        trees.setColorAt(i, tone, tone, tone * (kind > 1 ? 1 : 0.94));
      }
      trees.castShadow = stage.quality === 'high' && kind < 5;
      scene.addChild(trees);
      yield;
    }
  }

  yield;
  // ---- boats, clouds, banners and the mark on the chosen stronghold -------------------------------------------
  // A river junk: a hull high at bow and stern, a cabin under matting, and two sails of brown matting stiffened with battens.
  const sail = (z, tall, wide) => [[ROD, [0, tall / 2 + 0.2, z], [0.03, tall + 0.3, 0.03], 0x4a3a2a], [BOX, [0, tall / 2 + 0.36, z + 0.03], [wide, tall * 0.84, 0.03], 0xb5884a, [0, 0.25, 0]], ...[0.2, 0.4, 0.6, 0.8].map((k) => [BOX, [0, 0.36 + tall * 0.84 * k + tall * 0.08 - tall * 0.42 + tall / 2 - tall * 0.08, z + 0.05], [wide + 0.06, 0.025, 0.035], 0x6a4a2a, [0, 0.25, 0]])];
  const boatShape = build([...boatParts(0, 0, 0, 0.62).slice(0, 6), ...sail(0.35, 1.5, 0.95), ...sail(-0.75, 1.0, 0.66), [BOX, [0, 0.3, -1.02], [0.05, 0.3, 0.3], 0x5a4632]]);
  // Convoys keep a fixed headway on each passage. The offshore leg stays
  // outside the capes even on the coarsest coastline.
  const fleet = SAILS.flatMap((path, leg) => {
    const count = (stage.quality === 'low' ? [4, 2] : [10, 4])[leg];
    return Array.from({ length: count }, (_, i) => ({
      path, t: (i + 0.42) / count, pace: leg === 0 ? 0.005 : -0.006,
    }));
  });
  const boats = new InstancedMesh3D(boatShape, TOON, fleet.length);
  boats.name = 'realm-shipping';
  scene.addChild(boats);
  // Pale streaks travel downstream and surf breaks along the coast.
  const foam = createStandardMaterial3D({ color: 0xc9dcd9, roughness: 0.6, metallic: 0, opacity: 0.5, alphaMode: 'blend' });
  const streakShape = createGeometry3D({
    positions: [0, 0, -1, -0.065, 0, 0, 0, 0, 1, 0.065, 0, 0],
    normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], indices: [0, 1, 3, 1, 2, 3],
  });
  const flow = RIVERS.flatMap((river, r) => Array.from({ length: stage.quality === 'low' ? 26 : 70 }, () => ({ river, t: random(), off: (random() - 0.5) * 1.1, pace: 0.02 + random() * 0.012 + r * 0.004 })));
  const streaks = new InstancedMesh3D(streakShape, foam, flow.length);
  streaks.castShadow = false;
  scene.addChild(streaks);
  const shore = [];
  for (let tries = 0; tries < 6000 && shore.length < (stage.quality === 'low' ? 60 : 170); tries++) {
    const u = 50 - SPAN / 2 + random() * SPAN,
      v = 50 - SPAN / 2 + random() * SPAN,
      d = inland(u, v);
    if (d > 2.6 || d < 0.8) continue;
    // Which way the land lies, so that the surf runs along the shore and rolls towards it.
    const gu = inland(u + 0.5, v) - inland(u - 0.5, v),
      gv = inland(u, v + 0.5) - inland(u, v - 0.5),
      g = Math.hypot(gu, gv) || 1;
    shore.push({ x: (u - 50) * S, z: (v - 50) * S, nx: gu / g, nz: gv / g, phase: random() * 6.283, long: 1.4 + random() * 2 });
  }
  const surf = new InstancedMesh3D(streakShape, foam, shore.length);
  surf.castShadow = false;
  scene.addChild(surf);
  // Flights of birds cross the land in arrowheads.
  const flights = Array.from({ length: stage.quality === 'low' ? 1 : 3 }, (_, i) => ({ x: (random() - 0.5) * 300, z: (random() - 0.5) * 240, heading: random() * 6.283, y: 20 + i * 4 }));
  const flock = new InstancedMesh3D(build([[BOX, [0.22, 0, 0], [0.44, 0.03, 0.16], 0x2a2a30, [0, 0.5, 0]], [BOX, [-0.22, 0, 0], [0.44, 0.03, 0.16], 0x2a2a30, [0, -0.5, 0]]]), TOON, flights.length * 7);
  flock.castShadow = false;
  scene.addChild(flock);
  const cloudCount = stage.quality === 'low' ? 0 : 28;
  const veil = cloudCount ? valleyMist() : null;
  const cloudMesh = veil ? new InstancedMesh3D(veil.geometry, veil.material, cloudCount) : null;
  if (cloudMesh) {
    cloudMesh.castShadow = false;
    scene.addChild(cloudMesh);
  }
  const clouds = Array.from({ length: cloudCount }, () => ({
    x: (random() - 0.5) * 380, y: 9 + random() * 13, z: (random() - 0.5) * 310,
    angle: (random() - 0.5) * 0.65, size: [24 + random() * 21, 1, 6 + random() * 6],
  }));
  // A band of light round the chosen stronghold.
  const band = { positions: [], normals: [], indices: [] };
  for (let i = 0; i <= 64; i++) {
    const angle = (i / 64) * Math.PI * 2;
    band.positions.push(Math.cos(angle) * 5.84, 0, Math.sin(angle) * 5.84, Math.cos(angle) * 6.1, 0, Math.sin(angle) * 6.1);
    band.normals.push(0, 1, 0, 0, 1, 0);
    if (i) band.indices.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  }
  const ring = new Mesh3D(createGeometry3D(band), createStandardMaterial3D({ color: 0xdaa353, emissive: 0x8e5416, roughness: 1 }));
  scene.addChild(ring);

  // Carts on the roads that are traded along, and a column of fighters when someone marches.
  const cartShape = build([[BOX, [0, 0.32, 0], [0.5, 0.3, 0.9], 0x8a6a48], [BOX, [0, 0.62, 0], [0.56, 0.3, 0.7], 0xe9e1cf], [BOX, [0, 0.3, 0.75], [0.22, 0.36, 0.5], 0x5a4632]]);
  const CARTS = stage.quality === 'low' ? 12 : 36;
  const carts = new InstancedMesh3D(cartShape, TOON, CARTS);
  scene.addChild(carts);
  let trade = [];
  let tradeSignature, heardCart;
  /** The road between two strongholds, from the first to the second. */
  const roadBetween = (from, to) => roadPaths[from + '|' + to] ?? [...(roadPaths[to + '|' + from] ?? [])].reverse();
  const spotOn = (path, t) => {
    const f = Math.max(0, Math.min(path.length - 1.001, t * (path.length - 1))),
      i = Math.floor(f),
      a = path[i],
      b = path[i + 1];
    return { x: lerp(a[0], b[0], f - i), y: lerp(a[1], b[1], f - i), z: lerp(a[2], b[2], f - i), heading: Math.atan2(b[0] - a[0], b[2] - a[2]) };
  };
  // The journey can be cleared or replaced independently of selection.
  // Both the travelling beads and the goal use the same coordinates as a march.
  const journey = new InstancedMesh3D(BALL, createUnlitMaterial3D({ color: [2.5, 0.81, 0.12] }), 7);
  const pennant = model([
    [ROD, [0, 2.75, 0], [0.07, 5.5, 0.07], 0x744020],
    [BOX, [0, 4.46, 0], [1.7, 2.1, 0.06], 0xffc14e],
    [BOX, [0, 4.46, 0], [1.46, 1.88, 0.09], 0xad2812],
    [BOX, [0, 4.5, 0], [0.67, 0.67, 0.12], 0xffcf5f, [0, 0, Math.PI / 4]],
    [SPIKE, [0, 5.93, 0], [0.22, 0.85, 0.22], 0xffcc55],
  ], TOON, false);
  journey.castShadow = journey.visible = pennant.visible = false;
  scene.addChild(journey);
  scene.addChild(pennant);
  const card = createVisitingCard();
  scene.addChild(card);
  let itinerary, visitor;
  function setVisitor(placeId) {
    visitor = Object.hasOwn(sites, placeId) ? placeId : null;
    if (!visitor) card.visible = false;
  }
  function setJourney(fromId, toId) {
    if (itinerary && fromId === itinerary.fromId && toId === itinerary.toId) return;
    const destination = sites[toId];
    const path = destination && sites[fromId] ? roadBetween(fromId, toId) : [];
    itinerary = destination ? { fromId, toId, path, destination } : null;
    journey.visible = path.length > 1;
    pennant.visible = !!itinerary;
  }
  const troop = new Object3D();
  troop.visible = false;
  scene.addChild(troop);
  let marching = null;
  const marchDuration = 2600;
  /** Columns of other sects on the move, shown but not followed. */
  let parades = [];
  const columnOf = (colour) => {
    const parts = [[ROD, [0, 1.6, 0], [0.06, 3.2, 0.06], 0x4a3a2a], [BOX, [0.5, 2.6, 0], [0.9, 1.1, 0.05], colour]];
    for (let i = 0; i < 10; i++) parts.push([TAPER, [((i % 2) - 0.5) * 0.7, 0.45, -0.6 - Math.floor(i / 2) * 0.7], [0.2, 0.9, 0.2], colour], [BALL, [((i % 2) - 0.5) * 0.7, 1.0, -0.6 - Math.floor(i / 2) * 0.7], 0.17, 0xe2b48c]);
    return model(parts);
  };

  let banners = new Object3D(),
    signature = '',
    chosen = null,
    glide = null;
  scene.addChild(banners);
  /** Name tags over the strongholds. */
  const tags = {};
  let marks = null;
  function* refreshSteps() {
    const owners=PLACES.map(place=>world().places[place.id].owner),now=owners.map(owner=>owner??'-').join();
    if(now===signature) return;
    signature=now;
    paintLand(owners);
    yield;
    drawBorders(owners);
    yield;
    scene.removeChild(banners);
    const parts = [];
    for (const [index,place] of PLACES.entries()) {
      const owner=owners[index],site=sites[place.id];
      const colour = owner ? hexOf(SECT_BY_ID[owner].color) : 0xb9a77d;
      // A tall banner in the owner's colour, and smaller flags round a place that is held.
      parts.push([ROD, [site.x - 3.4, site.y + 2.6, site.z + 2.6], [0.07, 5.2, 0.07], 0x4a3a2a], [BOX, [site.x - 2.75, site.y + 4.2, site.z + 2.6], [1.2, 1.9, 0.05], colour], [BOX, [site.x - 2.75, site.y + 5.2, site.z + 2.6], [1.4, 0.12, 0.09], shade(colour, 0.6)]);
      if (owner) for (const [dx, dz] of [[3.6, 3], [-3.6, -3], [3.6, -3]]) parts.push([ROD, [site.x + dx, site.y + 1.2, site.z + dz], [0.04, 2.4, 0.04], 0x4a3a2a], [BOX, [site.x + dx + 0.3, site.y + 2, site.z + dz], [0.6, 0.7, 0.04], colour]);
      const spot = sites[place.id];
      const tag = tags[place.id] ??= {marker:null, id:place.id};
      tag.target = [spot.x, spot.y + (spot.kind === 'city' ? 4.5 : 7), spot.z];
      tag.title = place.name;
      tag.detail = owner ? SECT_BY_ID[owner].name : '无主';
      tag.accent = colour;
    }
    banners = model(parts);
    scene.addChild(banners);
  }
  function refresh(){drainRows(refreshSteps());}
  /** Tells the model which roads are traded along: `[{ from, to }]`. Carts are shared out among them. */
  function setTrade(routes) {
    // Refreshing an overlay should leave moving carts and their sound positions intact.
    const signature = routes.map(({ from, to }) => from + '|' + to).join(',');
    if (signature === tradeSignature) return;
    tradeSignature = signature;
    const paths = routes.map((route) => roadBetween(route.from, route.to)).filter((path) => path.length > 1);
    trade = paths.length ? Array.from({ length: Math.min(CARTS, paths.length * 2) }, (_, i) => ({ path: paths[i % paths.length], t: random(), pace: (0.02 + random() * 0.015) * (i % 2 ? 1 : -1) })) : [];
    carts.count = trade.length;
    heardCart = undefined;
  }
  yield;
  yield* refreshSteps();

  const turned = new Float32Array(4);
  let clock = 0;
  const realm = {
    scene,
    camera,
    light,
    /** Thin air: the land is seen from far above. */
    mist: 0.00042,
    refresh,
    setTrade,
    setJourney,
    setVisitor,
    soundSources() {
      const [x, , z] = stage.orbit.target;
      const river = closestRiverPoint(x, z);
      const sources = [river];
      let nearest;
      let distance = Infinity;
      for (const cart of trade) {
        if (!cart.at) continue;
        const d = Math.hypot(cart.at.x - x, cart.at.z - z);
        if (d >= distance) continue;
        nearest = cart;
        distance = d;
      }
      // Keep tracking the same cart unless another is clearly nearer.
      if (heardCart?.at && Math.hypot(heardCart.at.x - x, heardCart.at.z - z) <= distance + 8) nearest = heardCart;
      heardCart = nearest;
      if (nearest) {
        const { x, y, z } = nearest.at;
        sources.push({ kind: 'caravan', x, y: y + .5, z });
      }
      return sources;
    },
    get isMarching() { return !!marching && performance.now() - marching.began < marchDuration; },
    /**
     * Shows a column marching from one stronghold to its neighbour under a
     * banner, then calls `arrived`. The camera follows it.
     */
    march(from, to, colour, arrived) {
      const path = roadBetween(from, to);
      if (path.length < 2) return arrived();
      for (const child of [...(troop.children ?? [])]) troop.removeChild(child);
      troop.addChild(columnOf(colour));
      troop.visible = true;
      marching = { path, t: 0, arrived, began: performance.now() };
    },
    /** Shows another sect's column going from one stronghold to its neighbour; the camera stays where it is. */
    parade(from, to, colour) {
      const path = roadBetween(from, to);
      if (path.length < 2 || parades.length > 5) return;
      const node = columnOf(colour);
      node.setScale(1.6);
      scene.addChild(node);
      parades.push({ path, node, began: performance.now() });
    },
    /** Marks a stronghold as the one being looked at, and brings the camera over to it. */
    select(placeId, move = true) {
      if (placeId === chosen) return;
      chosen = placeId;
      if (move && sites[placeId]) glide = sites[placeId];
    },
    enter() {
      marks ??= stage.markers?.(camera, layer) ?? null;
      stage.orbit.onTap = onSelect ? (x, y) => {
        const visible = Object.values(tags).find(tag => tag.marker?.hit(x, y));
        if (visible) { onSelect(visible.id); return; }
        let closest, distance = 26;
        for (const tag of Object.values(tags)) {
          const site = sites[tag.id];
          for (const at of [stage.orbit.project(...tag.target), stage.orbit.project(site.x, site.y + 1, site.z)]) {
            if (!at?.onScreen) continue;
            const near = Math.hypot(at.x - x, at.y - y);
            if (near < distance) { distance = near; closest = tag.id; }
          }
        }
        if (closest) onSelect(closest);
      } : null;
      const site = sites[chosen] ?? { x: 20, z: 0 };
      stage.orbit.set({ target: [site.x, 0, site.z], yaw: 0, pitch: 0.82, distance: 150, minDistance: 26, maxDistance: 330, minPitch: 0.3, maxPitch: 1.5, reach: 170, drift: 0, dragPans: true });
    },
    leave() {
      stage.orbit.dragPans = false;
      stage.orbit.onTap = null;
      marks?.dispose();
      marks = null;
      for (const tag of Object.values(tags)) tag.marker = null;
    },
    update(dt) {
      clock += dt;
      const orbit = stage.orbit;
      if (glide) {
        const k = Math.min(1, dt * 4);
        orbit.target[0] += (glide.x - orbit.target[0]) * k;
        orbit.target[2] += (glide.z - orbit.target[2]) * k;
        if (Math.hypot(glide.x - orbit.target[0], glide.z - orbit.target[2]) < 0.5) glide = null;
      }
      // The camera looks at the ground, not through it, and is lifted clear of any mountain it would sink into.
      orbit.target[1] = approachHeight(orbit.target[1], Math.max(0, groundAt(orbit.target[0], orbit.target[2])), dt);
      orbit.apply(camera, dt);
      for (let tries = 0; tries < 12 && orbit.position[1] < groundAt(orbit.position[0], orbit.position[2]) + 4 && orbit.pitch < orbit.maxPitch; tries++) {
        orbit.pitch = Math.min(orbit.maxPitch, orbit.pitch + 0.04);
        orbit.apply(camera, 0);
      }
      // The light swings from morning to evening and back; the map is never left in the dark.
      light.setHour(12.2 + 4.6 * Math.sin(clock / 75 - 0.9));
      scene.fog.near = orbit.distance * 0.89;
      scene.fog.far = orbit.distance * 1.75 + 137;
      water.material.map.offset[1] = (clock * 0.064) % 1;
      light.aim(orbit.target[0], 0, orbit.target[2]);
      flow.forEach((streak, i) => {
        streak.t = (streak.t + streak.pace * dt) % 1;
        const at = along(streak.river, streak.t),
          side = streak.off * S,
          x = (at.u - 50) * S + Math.cos(at.heading) * side,
          z = (at.v - 50) * S - Math.sin(at.heading) * side;
        // A streak shows only where there is water under it, and fades in and out along its run.
        const wet = groundAt(x, z) < -0.05 ? Math.sin(((streak.t * 9) % 1) * Math.PI) : 0;
        streaks.setTransformAt(i, [x, 0.05, z], quatFromEuler(turned, 0, at.heading, 0), [1, 1, 0.02 + wet]);
      });
      shore.forEach((wave, i) => {
        const roll = (clock * 0.22 + wave.phase) % 1,
          reach = (1 - roll) * 1.6;
        surf.setTransformAt(i, [wave.x + wave.nx * (1.0 - reach), 0.05, wave.z + wave.nz * (1.0 - reach)], quatFromEuler(turned, 0, Math.atan2(wave.nx, wave.nz) + Math.PI / 2, 0), [1.6 * Math.sin(roll * Math.PI), 1, wave.long * (0.3 + roll * 0.5)]);
      });
      flights.forEach((flight, f) => {
        flight.x += Math.sin(flight.heading) * 7 * dt;
        flight.z += Math.cos(flight.heading) * 7 * dt;
        if (Math.abs(flight.x) > 210 || Math.abs(flight.z) > 210) (flight.heading += Math.PI * (0.8 + 0.4 * Math.sin(clock + f))), (flight.x *= 0.98), (flight.z *= 0.98);
        for (let k = 0; k < 7; k++) {
          const row = Math.ceil(k / 2),
            wing = k % 2 ? 1 : -1;
          const bx = -row * 1.3,
            bz = wing * row * 1.1;
          flock.setTransformAt(f * 7 + k, [flight.x + Math.sin(flight.heading) * bx + Math.cos(flight.heading) * bz, flight.y + Math.sin(clock * 2 + k) * 0.3, flight.z + Math.cos(flight.heading) * bx - Math.sin(flight.heading) * bz], quatFromEuler(turned, 0, flight.heading + Math.PI / 2, Math.sin(clock * 8 + k) * 0.5), 1.5);
        }
      });
      fleet.forEach((boat, i) => {
        boat.t = (boat.t + boat.pace * dt + 1) % 1;
        const at = along(boat.path, boat.t);
        boats.setTransformAt(i, [(at.u - 50) * S, 0.05 + Math.sin(clock * 1.7 + i) * 0.04, (at.v - 50) * S], quatFromEuler(turned, 0, at.heading + (boat.pace < 0 ? Math.PI : 0), Math.sin(clock * 1.3 + i) * 0.05), 1.5);
      });
      clouds.forEach((cloud, i) => {
        cloud.x = ((cloud.x + dt * (0.45 + (i % 4) * 0.12) + 190) % 380) - 190;
        cloudMesh.setTransformAt(i, [cloud.x, cloud.y, cloud.z], quatFromEuler(turned, 0, cloud.angle, 0), cloud.size);
      });
      if (visitor) placeVisitingCard(card, tags[visitor].target, orbit, stage.canvas, itinerary?.toId === visitor, tags[visitor].detail.length);
      if (itinerary) {
        const { path, destination } = itinerary;
        const scale = Math.max(0.72, Math.min(1.65, orbit.distance / 135));
        pennant.setPosition(destination.x + 4.45, destination.y, destination.z + 1);
        pennant.setRotation(0, orbit.yaw, 0);
        pennant.setScale(scale);
        if (journey.visible) for (let i = 0; i < journey.count; i++) {
          const phase = (clock * 0.35 + i / journey.count) % 1;
          const at = spotOn(path, 0.14 + phase * 0.72);
          journey.setTransformAt(i, [at.x, at.y + 0.56, at.z], [0, 0, 0, 1], (i === 0 ? 0.52 : 0.31) * scale);
        }
      }
      trade.forEach((cart, i) => {
        cart.t = (cart.t + cart.pace * dt + 1) % 1;
        const at = spotOn(cart.path, cart.t);
        cart.at = at;
        carts.setTransformAt(i, [at.x, at.y, at.z], quatFromEuler(turned, 0, at.heading + (cart.pace < 0 ? Math.PI : 0), 0), 1.3);
      });
      for (const parade of parades) {
        const t = (performance.now() - parade.began) / 6000,
          at = spotOn(parade.path, Math.min(1, t));
        parade.node.setPosition(at.x, at.y, at.z);
        parade.node.setRotation(0, at.heading, 0);
        if (t >= 1) scene.removeChild(parade.node), (parade.done = true);
      }
      if (parades.some((parade) => parade.done)) parades = parades.filter((parade) => !parade.done);
      if (marching) {
        // By the clock, not by frames, so a slow device does not hold the fight up.
        marching.t = (performance.now() - marching.began) / marchDuration;
        const at = spotOn(marching.path, Math.min(1, marching.t));
        troop.setPosition(at.x, at.y, at.z);
        troop.setRotation(0, at.heading, 0);
        troop.setScale(1.6);
        glide = at;
        if (marching.t >= 1) {
          const { arrived } = marching;
          marching = null;
          troop.visible = false;
          // The arrival callback can switch scenes and remove these map labels.
          arrived();
          return;
        }
      }
      onAudio?.(realm, dt);
      const site = sites[chosen];
      ring.visible = !!site;
      if (site) ring.setPosition(site.x, site.y + 0.25, site.z), ring.setScale(1 + 0.018 * Math.sin(clock * 3));
      // Stronghold seals retain their colours and use the native scene
      // projection, clipping at the safe area on every screen shape.
      if (marks && (marks.changed?.(signature,chosen)??true)) {
        const compact = orbit.distance > 210 || (stage.canvas?.clientWidth ?? Infinity) < 575;
        for (const tag of Object.values(tags)) {
          const options = { detail: tag.detail, accent: tag.accent, selected: tag.id === chosen, compact };
          tag.marker ??= marks.add(tag.title, tag.target, options);
          tag.marker.set(tag.title, options);
        }
        marks.update();
      }
    },
  };
  return realm;
}

export function createRealm(stage,world,options={}){return drainRows(realmAssembly(stage,world,options));}
/** Build the same scene in ordered slices. An abandoned scene never enters the renderer or installs markers. */
export async function createRealmAsync(stage,world,options={}){
  const terrain=options.terrain??await prepareRealmTerrain(stage.quality,options);
  if(!terrain||options.isCurrent?.()===false) return null;
  return runRows(realmAssembly(stage,world,{...options,terrain}),options);
}

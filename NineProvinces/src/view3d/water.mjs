// 水：东边和南边的海是一整片有浪的水面；每条江河是一条顺着河道铺的水带，水位从源头到入海一路降低；湖是按湖岸
// 铺的平水面。画质低时用不折射的简单水面。
// Water: the seas to the east and south are one wide surface with waves; each river is a ribbon laid along its bed, its
// level falling from source to mouth; each lake a level sheet within its shore. At low quality the water is a simple
// surface without refraction.
import { Mesh3D, createCustomShader3D, createGeometry3D, createStandardMaterial3D, createWater3D, createWaterMaterial3D } from '@egret/engine/world3d';
import { MAP } from '../data/map.mjs';
import { LAKE_SHAPES, RIVER_LINES } from '../sim/land.mjs';
import {spatialGeometryBatches} from './static-triangle-batches.mjs';

// A single opaque pass for low quality and distant views. Static glints stay fixed
// to world coordinates across cell boundaries. The existing ribbon UV gives the
// cross-stream distance, so both banks brighten without a depth or colour copy.
const GLINT_GLSL = /* glsl */ `
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
  vec2 p = worldPosition.xz;
  float pixel = max(length(dFdx(p)), length(dFdy(p)));
  float detail = 1.0 - smoothstep(0.065, 0.23, pixel);
  float wind = sin(dot(p, vec2(0.24, -0.43)));
  float swell = sin(dot(p, vec2(0.55, 1.41)) + 1.7 * wind);
  float wave = sin(dot(p, vec2(-1.12, 7.8)) + wind + 1.3 * swell);
  float ripple = sin(dot(p, vec2(2.36, 9.1)) - 1.7 * swell);
  float shoal = abs(uv.x * 2.0 - 1.0) * uCustom[0].x;
  float bank = smoothstep(0.19, 0.83, shoal + 0.064 * swell);
  float fringe = smoothstep(0.62, 0.77, shoal + wave * 0.036 * detail);
  float sparkle = smoothstep(1.65, 2.02, wave + ripple + 0.22 * swell) * detail * (0.69 + 0.31 * wind);
  vec3 surface = color.rgb * (0.91 + 0.096 * wind + 0.10 * swell + detail * (0.092 * wave + 0.067 * ripple));
  surface = mix(surface, vec3(0.13, 0.31, 0.242), bank * 0.54);
  surface += vec3(0.38, 0.44, 0.34) * (sparkle * 0.45 + fringe * (0.13 + 0.075 * swell));
  return vec4(surface, color.a);
}`;
const GLINT_WGSL = /* wgsl */ `
fn customFragment(color: vec4f, worldPosition: vec3f, normal: vec3f, uv: vec2f) -> vec4f {
  let p = worldPosition.xz;
  let pixel = max(length(dpdx(p)), length(dpdy(p)));
  let detail = 1.0 - smoothstep(0.065, 0.23, pixel);
  let wind = sin(dot(p, vec2f(0.24, -0.43)));
  let swell = sin(dot(p, vec2f(0.55, 1.41)) + 1.7 * wind);
  let wave = sin(dot(p, vec2f(-1.12, 7.8)) + wind + 1.3 * swell);
  let ripple = sin(dot(p, vec2f(2.36, 9.1)) - 1.7 * swell);
  let shoal = abs(uv.x * 2.0 - 1.0) * material.custom[0].x;
  let bank = smoothstep(0.19, 0.83, shoal + 0.064 * swell);
  let fringe = smoothstep(0.62, 0.77, shoal + wave * 0.036 * detail);
  let sparkle = smoothstep(1.65, 2.02, wave + ripple + 0.22 * swell) * detail * (0.69 + 0.31 * wind);
  var surface = color.rgb * (0.91 + 0.096 * wind + 0.10 * swell + detail * (0.092 * wave + 0.067 * ripple));
  surface = mix(surface, vec3f(0.13, 0.31, 0.242), bank * 0.54);
  surface += vec3f(0.38, 0.44, 0.34) * (sparkle * 0.45 + fringe * (0.13 + 0.075 * swell));
  return vec4f(surface, color.a);
}`;

function paintedWater(color, bank) {
  const material = createStandardMaterial3D({ color, roughness: 0.42, metallic: 0 });
  material.shader = createCustomShader3D({
    key: 'nine-water-glints', glsl: GLINT_GLSL, wgsl: GLINT_WGSL, uniforms: [bank]
  });
  return material;
}

function ribbon(line, stride = 1) {
  const samples = [];
  for (let i = 0; i < line.points.length - 1; i += stride) samples.push(i);
  samples.push(line.points.length - 1);
  const n = samples.length,
    positions = new Float32Array(n * 2 * 3),
    normals = new Float32Array(n * 2 * 3),
    uvs = new Float32Array(n * 2 * 2),
    indices = [];
  let along = 0;
  for (let i = 0; i < n; i++) {
    const source = samples[i];
    const p = line.points[source],
      a = line.points[samples[Math.max(0, i - 1)]],
      b = line.points[samples[Math.min(n - 1, i + 1)]];
    if (i > 0) along += Math.hypot(p[0] - a[0], p[1] - a[1]);
    let tx = b[0] - a[0],
      tz = b[1] - a[1];
    const len = Math.hypot(tx, tz) || 1;
    tx /= len;
    tz /= len;
    // A little wider than the bed, so the edges lie under the banks; narrow at the source.
    const w = (line.half + 0.9) * Math.min(1, 0.35 + source / 12);
    const y = line.levels[source] + 0.02;
    for (let s = 0; s < 2; s++) {
      const k = i * 2 + s,
        sign = s ? 1 : -1;
      positions[k * 3] = p[0] - tz * w * sign;
      positions[k * 3 + 1] = y;
      positions[k * 3 + 2] = p[1] + tx * w * sign;
      normals[k * 3 + 1] = 1;
      uvs[k * 2] = s;
      uvs[k * 2 + 1] = along / 8;
    }
    if (i < n - 1) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  return createGeometry3D({ positions, normals, uvs, indices });
}

function sheet(lake) {
  const n = lake.poly.length,
    positions = new Float32Array((n + 1) * 3),
    normals = new Float32Array((n + 1) * 3),
    uvs = new Float32Array((n + 1) * 2),
    indices = [];
  positions.set([lake.cx, lake.level, lake.cz], 0);
  normals[1] = 1;
  // A half-ribbon from lake centre to shore. Near refractive water uses world space.
  uvs[0] = 0.5;
  for (let i = 0; i < n; i++) {
    const p = lake.poly[i];
    // A little beyond the shore, under the banks.
    const dx = p[0] - lake.cx,
      dz = p[1] - lake.cz,
      d = Math.hypot(dx, dz) || 1;
    positions.set([p[0] + (dx / d) * 1.2, lake.level, p[1] + (dz / d) * 1.2], (i + 1) * 3);
    normals[(i + 1) * 3 + 1] = 1;
    uvs.set([1, dz / 8], (i + 1) * 2);
    indices.push(0, 1 + ((i + 1) % n), 1 + i);
  }
  return createGeometry3D({ positions, normals, uvs, indices });
}

/** The seas, rivers and lakes. Returns `update(seconds)`. */
export function createWaters(scene, { quality = 'medium', spatialBatches=true } = {}) {
  const fancy = quality !== 'low';
  const SEA = 0x376b76,
    RIVER = 0x527d72;
  const simpleSea = paintedWater(0x2e5365, 0);
  const simpleRiver = paintedWater(0x335b5b, 1);
  let sea, riverMaterial;
  if (fancy) {
    sea = createWater3D({
      width: MAP.width + 2400,
      depth: MAP.height + 2400,
      segments: 96,
      color: SEA,
      deepColor: 0x163f55,
      amplitude: 0.12,
      wavelength: 14,
      speed: 0.6,
      rippleStrength: 0.18,
      rippleLength: 1.6,
      clarity: 0.7,
      depthFade: 5,
      foamWidth: 0.35,
      caustics: 0.25,
      reflectionSize: 0
    });
    riverMaterial = createWaterMaterial3D({ color: RIVER, deepColor: 0x2c4d4a, amplitude: 0.03, wavelength: 4, speed: 0.9, rippleStrength: 0.22, rippleLength: 0.8, clarity: 0.55, depthFade: 1.8, foamWidth: 0.25, caustics: 0.2, reflectionSize: 0 });
  } else {
    const geometry = createGeometry3D({
      positions: new Float32Array([-1200, 0, -1200, MAP.width + 1200, 0, -1200, -1200, 0, MAP.height + 1200, MAP.width + 1200, 0, MAP.height + 1200]),
      normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
      indices: [0, 2, 1, 1, 2, 3]
    });
    sea = new Mesh3D(geometry, simpleSea);
    riverMaterial = simpleRiver;
  }
  if (fancy) sea.setPosition(MAP.width / 2, 0, MAP.height / 2);
  sea.receiveShadow = true;
  scene.addChild(sea);
  const detailedSeaGeometry = sea.geometry, detailedSeaMaterial = sea.material;
  const halfW = (MAP.width + 2400) / 2, halfD = (MAP.height + 2400) / 2;
  const proxySeaGeometry = fancy ? createGeometry3D({ positions: new Float32Array([-halfW, 0, -halfD, halfW, 0, -halfD, -halfW, 0, halfD, halfW, 0, halfD]), normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), indices: [0, 2, 1, 1, 2, 3] }) : detailedSeaGeometry;
  let detailed = true;
  const stats = { detail: fancy ? 'near' : 'simple', triangles: 0, switches: 0 };
  const rivers=[],lakes=[];
  function riverBatches(geometry,material,name,visible){
    return spatialGeometryBatches(geometry,spatialBatches,128).map(geometry=>{
      const mesh=new Mesh3D(geometry,material);
      mesh.userData={landscape:'river-ribbon',river:name};
      mesh.receiveShadow=true;mesh.visible=visible;scene.addChild(mesh);
      return mesh;
    });
  }
  for (const line of RIVER_LINES) {
    // Split the already sampled whole ribbon, so shared vertices, tangent
    // directions and accumulated UV coordinates match the original exactly.
    const near=riverBatches(ribbon(line),riverMaterial,line.name,true),
      far=riverBatches(ribbon(line,4),simpleRiver,line.name,false);
    rivers.push({near,far});
  }
  for (const lake of LAKE_SHAPES) {
    const mesh = new Mesh3D(sheet(lake), riverMaterial);
    mesh.receiveShadow = true;
    scene.addChild(mesh);
    lakes.push(mesh);
  }
  // These geometry sets are immutable. The counts are landscape diagnostics,
  // not the renderer's per-frame culled draw count; calculate each once.
  const count=meshes=>meshes.reduce((n,mesh)=>n+mesh.geometry.drawCount/3,0),
    nearRiverTriangles=rivers.reduce((n,item)=>n+count(item.near),0),
    farRiverTriangles=rivers.reduce((n,item)=>n+count(item.far),0),
    lakeTriangles=count(lakes);
  return {
    sea,
    stats,
    update(seconds, zoom = 70, forceDetail = false) {
      const near = forceDetail || zoom < (detailed ? 156 : 126);
      if (near !== detailed) {
        detailed = near;
        stats.switches++;
        sea.geometry = near ? detailedSeaGeometry : proxySeaGeometry;
        sea.material = near ? detailedSeaMaterial : simpleSea;
        for(const item of rivers){
          for(const mesh of item.near)mesh.visible=near;
          for(const mesh of item.far)mesh.visible=!near;
        }
        for(const mesh of lakes)mesh.material=near?riverMaterial:simpleRiver;
      }
      stats.detail = fancy ? (near ? 'near' : 'far') : (near ? 'simple-near' : 'simple-far');
      stats.triangles=sea.geometry.drawCount/3+lakeTriangles+(near?nearRiverTriangles:farRiverTriangles);
      if (fancy) {
        sea.update(seconds);
        riverMaterial.shader.uniforms[0] += seconds;
      }
    }
  };
}

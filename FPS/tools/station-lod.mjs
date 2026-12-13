// Offline only. From FPS, set NODE_PATH to a directory holding meshoptimizer@1.0.1,
// three@0.176.0 and three-mesh-bvh@0.9.1. Then run node tools/station-lod.mjs.
// Three's BVH is an offline measurement aid. The shipping pack contains just
// Egret-compatible indices; no alternate textures, vertex streams or decoder.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import '../vendor/node-register.mjs';
const { PLACES } = await import('../src/level.mjs');
const { Scene3D, loadGltf3D, decodeMeshopt3D } = await import('@egret/engine/world3d');
const { describeModel, stationLayoutHash } = await import('../src/asset-models.mjs');
const { buildScenery } = await import('../src/scenery.mjs');
const { createSurfaces } = await import('../src/textures.mjs');
const require = createRequire(import.meta.url);
const { MeshoptSimplifier, MeshoptEncoder } = require('meshoptimizer');
const { BufferGeometry, BufferAttribute, Vector3 } = require('three');
const { MeshBVH } = require('three-mesh-bvh');
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);

// Use the actual assembled station. Cut panels and variable-length stacks have
// different vertex layouts from their source GLBs and sometimes even each other.
async function station() {
  const dir = new URL('../assets/models/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('index.json', dir), 'utf8'));
  const models = {}, cache = new Map();
  for (const [role, spec] of Object.entries(manifest)) {
    if (/^(soldier-|operator-|weapon-|grenade|helicopter|tree-)/.test(role)) continue;
    if (!cache.has(spec.file)) {
      const bytes = await readFile(new URL(spec.file, dir));
      cache.set(spec.file, await loadGltf3D(bytes, {
        decodeImage: async () => ({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) }),
      }));
    }
    models[role] = { ...describeModel(cache.get(spec.file).scene, spec), name: role };
  }
  const scene = new Scene3D(), selected = new Map();
  buildScenery(scene, createSurfaces(), models);
  for (const mesh of scene.children) {
    if (!mesh.isInstanced || !Object.hasOwn(models, mesh.name)) continue;
    if (mesh.geometry.index.data.length < 24000 || mesh.name === 'pipe-rack') continue;
    if (!selected.has(mesh.geometry)) selected.set(mesh.geometry, { names: new Set(), instances: 0 });
    const record = selected.get(mesh.geometry);
    record.names.add(mesh.name);
    record.instances += mesh.count;
  }
  // These rigid meshes live under interactive pivots. Keep separate streams
  // for the shell and lid, each in the local space of its authored hinge.
  for (const [role, sites] of [['terminal', PLACES.terminals], ['supply-crate', PLACES.crates]]) {
    for (const { geometry } of models[role].meshes) {
      selected.set(geometry, { names: new Set([role]), instances: sites.length });
    }
  }
  return selected;
}

function weldCorners(g, p, normals, uv) {
  // The clipper emits triangle-local vertices. Reuse an existing corner only
  // when position, normal, UV and tangent handedness agree. Sparse mode below
  // ignores any newly unused vertices when classifying boundary edges.
  const tangent = g.getAttribute('tangent')?.data, indices = Uint32Array.from(g.index.data);
  if (!tangent) return indices;
  const table = new Map(), remap = new Uint32Array(p.length / 3);
  for (let i = 0; i < remap.length; i++) {
    const a = i * 3;
    const key = [p[a], p[a+1], p[a+2], normals[a], normals[a+1], normals[a+2], uv[2*i], uv[2*i+1], tangent[4*i+3]].join(',');
    const prior = table.get(key);
    if (prior === undefined) table.set(key, i);
    remap[i] = prior ?? i;
  }
  return indices.map(i => remap[i]);
}

// Measure the largest sampled distance in object units. The simplifier's
// reported error includes weighted attributes, not a Hausdorff bound. Check
// all source vertices plus face centres in both directions for extra margin.
function measure(p, source, target, checkVertices) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(p, 3));
  geometry.setIndex(new BufferAttribute(target.slice(), 1));
  const bvh = new MeshBVH(geometry), point = new Vector3(), hit = {};
  let max = 0;
  function sample() {
    const result = bvh.closestPointToPoint(point, hit, max);
    assert(Number.isFinite(result?.distance));
    max = Math.max(max, result.distance);
  }
  if (checkVertices) {
    for (let i = 0; i < p.length; i += 3) {
      point.fromArray(p, i);
      sample();
    }
  }
  for (let i = 0; i < source.length; i += 3) {
    const a = source[i] * 3, b = source[i+1] * 3, c = source[i+2] * 3;
    point.set((p[a]+p[b]+p[c])/3, (p[a+1]+p[b+1]+p[c+1])/3, (p[a+2]+p[b+2]+p[c+2])/3);
    sample();
  }
  return max;
}

// Repeated sections have seams at most cuts. Keep every open border locked,
// plus discontinuous UV islands on interiors where interpolation is visible.
// The simplifier's Protect bit preserves a seam without freezing the surface.
function protectSeams(p, uv, threshold) {
  const locks = new Uint8Array(p.length / 3), table = new Map();
  const PROTECT = 2;
  for (let i = 0; i < locks.length; i++) {
    const key = [p[3*i], p[3*i+1], p[3*i+2]].join(',');
    const prior = table.get(key);
    if (prior === undefined) table.set(key, i);
    else if (Math.abs(uv[2*i] - uv[2*prior]) > threshold ||
             Math.abs(uv[2*i+1] - uv[2*prior+1]) > threshold) locks[i] = locks[prior] = PROTECT;
  }
  return locks;
}

// Error budgets in assembled model units, and UV jump thresholds for cut
// parts only. The wide facade and the narrow corrugations need tighter seams.
const budgets = new Map([
  ['plant', [.006, .025]], ['office', [.006, .22]],
  ['barrier', [.004, .25]], ['crate', [.005, .32]],
  ['sandbag', [.0035, .32]], ['container', [.0046, .18]],
  ['truck', [.00155]], ['dam', [.002]], ['canopy', [.002]],
]);

// Reuse recently transformed vertices within these repeated props. The
// remap is local to the encoder: all LODs still share the same vertex buffer.
// Keep the original face order on facades and overlapping container panels.
function orderForVertexCache(indices, names) {
  if (!names.has('barrier') && !names.has('crate') && !names.has('sandbag')) return;
  const [remap, count] = MeshoptEncoder.reorderMesh(indices, true, false);
  const original = new Uint32Array(count);
  for (let i = 0; i < remap.length; i++) if (remap[i] < count) original[remap[i]] = i;
  for (let i = 0; i < indices.length; i++) indices[i] = original[indices[i]];
}

function simplify(g, names) {
  const p = g.getAttribute('position').data, normals = g.getAttribute('normal').data, uv = g.getAttribute('uv').data;
  const vertices = p.length / 3, attributes = new Float32Array(vertices * 5);
  for (let i = 0; i < vertices; i++) {
    for (let c = 0; c < 3; c++) attributes[5*i+c] = normals[3*i+c];
    attributes[5*i+3] = uv[2*i];
    attributes[5*i+4] = uv[2*i+1];
  }
  const base = weldCorners(g, p, normals, uv);
  const [limit, seam] = budgets.get([...names][0]) ?? [.004];
  const flags = ['LockBorder', 'Sparse', 'ErrorAbsolute'];
  const locks = seam ? protectSeams(p, uv, seam) : null;
  if (locks) flags.push('Permissive');
  const [reduced, estimate] = MeshoptSimplifier.simplifyWithAttributes(
    base, p, 3, attributes, 5, [0.003, 0.003, 0.003, 0.07, 0.07], locks,
    Math.floor(base.length * (locks ? .10 : .26) / 3) * 3, limit, flags,
  );
  assert(reduced.length > 0 && reduced.length < base.length && reduced.length % 3 === 0);
  const sampled = Math.max(measure(p, base, reduced, true), measure(p, reduced, base, false));
  const error = Math.max(estimate, sampled * 1.2);
  orderForVertexCache(reduced, names);
  const raw = vertices <= 65535 ? Uint16Array.from(reduced) : reduced;
  const stride = raw.BYTES_PER_ELEMENT, count = raw.length;
  const coded = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(raw.buffer), count, stride, 'TRIANGLES');
  const bytes = decodeMeshopt3D(coded, count, stride, 'TRIANGLES');
  const decoded = new raw.constructor(bytes.buffer, bytes.byteOffset, count);
  for (let j = 0; j < count; j += 3) {
    // This codec may rotate a face's first vertex. Winding and all three
    // corners must still match the simplifier output.
    const k = reduced[j] === decoded[j] ? 0 : reduced[j+1] === decoded[j] ? 1 : 2;
    for (let i = 0; i < 3; i++) assert.equal(reduced[j + (k+i)%3], decoded[j+i]);
  }
  return { vertices, original: base.length, hash: stationLayoutHash(g), stride, count, coded, error, estimate, sampled };
}

const entries = [], chunks = [], report = [];
let offset = 0;
for (const [geometry, { names, instances }] of await station()) {
  const { coded, sampled, estimate, ...layout } = simplify(geometry, names);
  const entry = { names: [...names].sort(), ...layout, offset, length: coded.length };
  entries.push(entry);
  chunks.push(coded);
  offset += coded.length;
  report.push({ ...entry, sampled, estimate, instances });
}
// CLD1 + little-endian JSON length + JSON directory + tightly packed streams.
const encoded = Buffer.from(JSON.stringify(entries));
const json = Buffer.concat([encoded, Buffer.alloc((-encoded.length) & 3, 32)]), prefix = Buffer.alloc(8, 0);
prefix.write('CLD1');
prefix.writeUInt32LE(json.length, 4);
const data = Buffer.concat([prefix, json, ...chunks]);
assert(data.length < 2500000, 'Revisit the far-detail budget');
await writeFile(process.argv[2] ?? new URL('../assets/station.lod', import.meta.url), data);
console.log(JSON.stringify({ bytes: data.length, layouts: report }, null, 2));

// Lossless GLB transport for the prepared station meshes. Run from FPS.
// MESHOPT_MODULE=/absolute/path/to/meshoptimizer node tools/pack-models.mjs input-dir empty-output-dir
// Only offline encoding needs meshoptimizer@0.24.0. The shipping Egret decoder verifies every stream.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import '../vendor/node-register.mjs';
const { decodeMeshopt3D } = await import('@egret/engine/world3d');

const ext = 'EXT_meshopt_compression';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const align = (chunk, pad = 0) => Buffer.concat([chunk, Buffer.alloc((-chunk.length) & 3, pad)]);
function words(...values) {
  const bytes = Buffer.alloc(values.length * 4);
  values.forEach((v, index) => bytes.writeUInt32LE(v, index * 4));
  return bytes;
}

function pack(source, encoder) {
  assert.equal(source.readUInt32LE(0), 0x46546c67);
  assert.equal(source.readUInt32LE(4), 2);
  assert.equal(source.readUInt32LE(8), source.length);
  const size = source.readUInt32LE(12);
  assert.equal(source.readUInt32LE(16), 0x4e4f534a);
  assert.equal(source.readUInt32LE(24 + size), 0x004e4942);
  const doc = JSON.parse(source.toString('utf8', 20, 20 + size));
  const bin = source.subarray(28 + size);
  assert.equal(doc.buffers.length, 1);
  assert.equal(doc.buffers[0].byteLength, bin.length);
  assert(!doc.extensionsUsed?.includes(ext), 'Expected an unpacked source');
  const indices = new Set(doc.meshes.flatMap(m => m.primitives.map(p => p.indices)));
  const chunks = [];
  let offset = 0, virtual = 0;
  for (const [index, view] of doc.bufferViews.entries()) {
    assert.equal(view.buffer, 0);
    const start = view.byteOffset ?? 0;
    const raw = bin.subarray(start, start + view.byteLength);
    assert.equal(raw.length, view.byteLength);
    view.byteOffset = offset;
    let bytes = raw;
    const at = doc.accessors.findIndex(a => a.bufferView === index);
    if (at !== -1) {
      // Prepared meshes have one dense accessor per view. Never reinterpret image data.
      const accessor = doc.accessors[at], { count } = accessor;
      assert(!accessor.sparse && !accessor.byteOffset);
      assert.equal(doc.accessors.filter(a => a.bufferView === index).length, 1);
      const byteStride = raw.length / count;
      assert(Number.isInteger(byteStride) && (!view.byteStride || view.byteStride === byteStride));
      let mode = indices.has(at) ? 'INDICES' : 'ATTRIBUTES';
      let coded = encoder.encodeGltfBuffer(raw, count, byteStride, mode);
      // TRIANGLES may rotate the first corner. Permit it only for a byte-exact round-trip.
      if (mode === 'INDICES' && count % 3 === 0) {
        const triangles = encoder.encodeGltfBuffer(raw, count, byteStride, 'TRIANGLES');
        if (triangles.length < coded.length && raw.equals(decodeMeshopt3D(triangles, count, byteStride, 'TRIANGLES'))) {
          mode = 'TRIANGLES';
          coded = triangles;
        }
      }
      if (coded.length + 160 < raw.length) {
        assert(raw.equals(decodeMeshopt3D(coded, count, byteStride, mode)), 'Lossy encoding');
        view.buffer = 1;
        view.byteOffset = virtual;
        virtual += (raw.length + 3) & ~3;
        view.extensions = { ...view.extensions, [ext]: {
          buffer: 0, byteOffset: offset, byteLength: coded.length, byteStride, count, mode,
        } };
        bytes = coded;
      }
    }
    const chunk = align(bytes);
    chunks.push(chunk);
    offset += chunk.length;
  }
  // Buffer 1 describes the decoded layout. It has no physical copy or external URI.
  assert(virtual > 0);
  doc.buffers[0].byteLength = offset;
  doc.buffers.push({ byteLength: virtual, extensions: { [ext]: { fallback: true } } });
  (doc.extensionsUsed ??= []).push(ext);
  (doc.extensionsRequired ??= []).push(ext);
  const json = align(Buffer.from(JSON.stringify(doc)), 32);
  return Buffer.concat([
    words(0x46546c67, 2, 28 + json.length + offset, json.length, 0x4e4f534a),
    json, words(offset, 0x004e4942), ...chunks,
  ]);
}

const [from, to] = process.argv.slice(2);
assert(from && to, 'Expected input-dir and empty-output-dir');
await mkdir(to, { recursive: true });
assert.equal((await readdir(to)).length, 0, 'Output directory must be empty');
const { MeshoptEncoder } = createRequire(import.meta.url)(process.env.MESHOPT_MODULE || 'meshoptimizer');
await MeshoptEncoder.ready;
const report = [];
for (const file of (await readdir(from)).filter(f => f.endsWith('.glb')).sort()) {
  const source = await readFile(join(from, file));
  const compact = pack(source, MeshoptEncoder);
  assert(compact.length < source.length, file);
  await writeFile(join(to, file), compact, { flag: 'wx' });
  report.push({ file, sourceBytes: source.length, bytes: compact.length, sourceSha256: sha(source), sha256: sha(compact) });
}
console.log(JSON.stringify(report, null, 2));

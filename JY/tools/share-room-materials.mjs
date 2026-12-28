// Rebuild from the last independent room files. No external packer, resize,
// texture re-encode or vertex quantisation. glTF samplers stay per material.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const revision = '824fa1c8a1944153644c6c0b9b93bdcccb80211f';
const root = new URL('../web/jyx2/', import.meta.url);
const sources = ['home3d/scene.glb', 'inn3d/scene.glb', 'scene/heluo-scene.glb'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const align = length => (length + 3) & ~3;
const shared = new Map();
const models = sources.map(path => {
  const raw = execFileSync('git', ['show', revision + ':JY/web/jyx2/' + path], {cwd:root, maxBuffer: 32 << 20});
  const end = 20 + raw.readUInt32LE(12);
  const doc = JSON.parse(raw.subarray(20, end));
  const data = doc.bufferViews.map(({ byteOffset=0, byteLength }) =>
    raw.subarray(end + 8 + byteOffset, end + 8 + byteOffset + byteLength));
  const keys = doc.images.map(image => {
    assert.equal(image.mimeType, 'image/png');
    const bytes = data[image.bufferView], key = hash(bytes);
    if (!shared.has(key)) shared.set(key, { bytes, users: new Set() });
    shared.get(key).users.add(path);
    return key;
  });
  return { path, doc, data, keys, oldBytes:raw.length };
});
const check = process.argv.includes('--check');
let before = 0, after = 0;
function emit(path, bytes) {
  const url = new URL(path, root);
  if (check) assert.ok(readFileSync(url).equals(bytes), path);
  else writeFileSync(url, bytes);
  after += bytes.length;
}
if (!check) mkdirSync(new URL('room-textures/', root), { recursive: true });
for (const [key, {users,bytes}] of shared) {
  if (users.size > 1) emit('room-textures/' + key.slice(0, 24) + '.png', bytes);
}
for (const {path, doc, data, keys, oldBytes} of models) {
  before += oldBytes;
  const usedViews = new Set(doc.accessors.map(a => a.bufferView));
  assert.ok(doc.accessors.every(a => !a.sparse && a.bufferView != null));
  const images = new Map();
  const slots = keys.map((key, i) => {
    if (!images.has(key)) {
      const image = doc.images[i];
      if (shared.get(key).users.size > 1) {
        image.uri = '../room-textures/' + key.slice(0, 24) + '.png';
        delete image.bufferView;
      } else usedViews.add(image.bufferView);
      images.set(key, { image, slot: images.size });
    }
    return images.get(key).slot;
  });
  for (const texture of doc.textures) texture.source = slots[texture.source];
  doc.images = Array.from(images.values(), e => e.image);
  const indices = [...usedViews].sort((a,b) => a-b);
  const mapping = new Map(indices.map((i,slot) => [i,slot]));
  for (const a of doc.accessors) a.bufferView = mapping.get(a.bufferView);
  for (const i of doc.images) if (i.bufferView != null) i.bufferView = mapping.get(i.bufferView);
  let offset = 0;
  doc.bufferViews = indices.map(i => {
    const view = { ...doc.bufferViews[i], byteOffset:offset };
    offset += align(view.byteLength);
    return view;
  });
  doc.buffers[0].byteLength = offset;
  const json = Buffer.from(JSON.stringify(doc)), end = 20 + align(json.length);
  const glb = Buffer.alloc(end + 8 + offset);
  const word = (value, at) => glb.writeUInt32LE(value, at);
  word(0x46546c67,0); word(2,4); word(glb.length,8); word(end-20,12);
  word(0x4e4f534a,16); glb.fill(32,20,end); json.copy(glb,20);
  word(offset,end); word(0x004e4942,end+4);
  indices.forEach((i,slot) => data[i].copy(glb, end + 8 + doc.bufferViews[slot].byteOffset));
  emit(path,glb);
  console.log(path,oldBytes,glb.length,keys.length,images.size);
}
console.log({before, after, saved:before-after, shared:[...shared.values()].filter(item=>item.users.size>1).length});

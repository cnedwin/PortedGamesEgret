import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import '../vendor/node-register.mjs';
import { horizonDetail } from '../src/view/environment-detail.mjs';

const { loadGltf3D, Mesh3D } = await import('@egret/engine/world3d');
const { PLACE_LOOK, describePlace } = await import('../src/view/stage.mjs');
const assets = new URL('../assets/props/', import.meta.url);
const arenas = Object.keys(PLACE_LOOK);
const levels = ['low', 'mid', 'high'];

// Decode the exact public files through the vendored engine. Only GPU upload and
// JPEG decompression are stubbed here. No offline authoring dependencies in CI.
test('all arena props are self-contained single-draw meshes with three quality tiers', async () => {
  const props = new Set(arenas.flatMap(name => describePlace(name).layout.map(item => item.prop)));
  const expected = [...props].flatMap(name => levels.map(level => name + '-' + level + '.glb')).sort();
  assert.equal(props.size, 32);
  assert.deepEqual((await readdir(assets)).filter(file => file.endsWith('.glb')).sort(), expected);
  for (const name of props) {
    let previous = 0;
    for (const level of levels) {
      const id = name + '-' + level;
      const glb = await readFile(new URL(id + '.glb', assets));
      const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
      assert.equal(json.asset.generator, 'Imperial Arena • Courtyard', id);
      assert.ok(json.images.every(item => !item.uri && item.bufferView !== undefined), id);
      const model = await loadGltf3D(glb, { decodeImage: async ({ bytes, mimeType }) => {
        assert.equal(mimeType, 'image/jpeg', id);
        assert.equal(bytes[0], 255);
        assert.equal(bytes[1], 216);
        return { width: 1, height: 1, data: new Uint8Array(4) };
      }});
      try {
        const meshes = [];
        model.scene.traverse(node => { if (node instanceof Mesh3D) meshes.push(node); });
        assert.equal(meshes.length, 1, id);
        const { geometry, material } = meshes[0];
        assert.equal(meshes[0].name, id);
        assert.equal(material.alphaMode, 'opaque');
        assert.ok(material.vertexColors && material.map && material.normalMap && material.metallicRoughnessMap);
        assert.equal(model.textures.length, 3);
        assert.ok(geometry.drawCount > 0 && geometry.drawCount >= previous, id);
        previous = geometry.drawCount;
        assert.ok(geometry.vertexCount < 65535, id);
        for (const attr of ['position', 'normal', 'uv', 'color']) {
          const data = geometry.getAttribute(attr).data;
          assert.ok(data.every(Number.isFinite), id + ' ' + attr);
          if (attr === 'color' || attr === 'uv') assert.ok(data.every(x => x >= 0 && x <= 1), id);
        }
        const positions = geometry.getAttribute('position').data;
        const index = geometry.index.data;
        for (let i = 0; i < index.length; i += 3) {
          const a = index[i] * 3, b = index[i+1] * 3, c = index[i+2] * 3;
          const x = positions[b] - positions[a], y = positions[b+1] - positions[a+1], z = positions[b+2] - positions[a+2];
          const u = positions[c] - positions[a], v = positions[c+1] - positions[a+1], w = positions[c+2] - positions[a+2];
          assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u) > 0, id + ' degenerate face ' + i/3);
        }
      } finally {
        model.dispose();
      }
    }
  }
});

test('the skyline is deterministic and outside all play surfaces and shoulder cameras', () => {
  for (const name of arenas) for (const quality of ['low', 'medium', 'high']) {
    const mesh = horizonDetail(name, quality);
    const { positions, colors, indices } = mesh;
    assert.deepEqual(mesh, horizonDetail(name, quality));
    assert.equal(positions.length, colors.length);
    assert.ok(positions.every(Number.isFinite));
    assert.ok(colors.every(x => x >= 0 && x <= 1));
    assert.ok(indices.every(i => Number.isInteger(i) && i >= 0 && 3*i < positions.length));
    assert.ok(indices.length <= 3600 * 3);
    for (let i = 0; i < positions.length; i += 3) {
      assert.ok(Math.hypot(positions[i], positions[i+2]) > PLACE_LOOK[name].radius + 15);
    }
  }
});

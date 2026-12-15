import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cast } from '../tools/assets/imperial/roster.mjs';
import '../vendor/node-register.mjs';
const { loadGltf3D } = await import('@egret/engine/world3d');

// Decode via the shipped engine, including EXT_meshopt_compression. The JS
// generator and its build-time dependencies do not participate in this check.
const tiers = { high: 42000, mid: 18000, low: 7000 };
const roster = { yulin: 'male', tiger: 'female', vanguard: 'male', plume: 'male', archer: 'female' };
test('the five adult soldiers have the designated identities and distinct costumes', () => {
  assert.deepEqual(Object.keys(cast).sort(), Object.keys(roster).sort());
  for (const [id, gender] of Object.entries(roster)) {
    assert.equal(cast[id].gender, gender, id);
    assert.equal(cast[id].kit, gender === 'female' ? 'light' : 'heavy', id);
    assert.ok(cast[id].wardrobe);
  }
  assert.equal(new Set(Object.values(cast).map(c => c.wardrobe)).size, 5);
});
const imageStub = async ({ mimeType, bytes }) => {
  assert.equal(mimeType, 'image/jpeg');
  assert.equal(bytes[0], 0xff);
  assert.equal(bytes[1], 0xd8);
  return { width: 1, height: 1, data: new Uint8Array(4) };
};

function checkGeometry(mesh, limit, id) {
  const g = mesh.geometry;
  const { bones } = mesh.skeleton;
  const indices = g.index.data;
  const positions = g.getAttribute('position').data;
  const normals = g.getAttribute('normal').data;
  const joints = g.getAttribute('joints').data;
  const weights = g.getAttribute('weights').data;
  const active = new Set();
  assert.ok(indices.length > 0 && indices.length % 3 === 0 && indices.length / 3 <= limit);
  assert.ok(positions.every(Number.isFinite));
  assert.ok(g.getAttribute('uv').data.every(x => x >= 0 && x <= 1));
  const vertexMap = new Map(), vertices = [];
  for (let i = 0; i < g.vertexCount; i++) {
    const k = 3 * i;
    const key = positions[k] + ',' + positions[k + 1] + ',' + positions[k + 2];
    if (!vertexMap.has(key)) vertexMap.set(key, i);
    vertices.push(vertexMap.get(key));
    assert.ok(Math.abs(Math.hypot(normals[k], normals[k + 1], normals[k + 2]) - 1) < .01);
    let sum = 0;
    for (let j = 4 * i; j < 4 * i + 4; j++) {
      assert.ok(joints[j] < bones.length && weights[j] >= 0);
      sum += weights[j];
      if (weights[j]) active.add(bones[joints[j]].name);
    }
    assert.ok(Math.abs(sum - 1) < 1e-5);
  }
  // UV seams are legitimate, coincident triangles with two sets of UVs are not.
  const triangles = new Set();
  for (let i = 0; i < indices.length; i += 3) {
    const tri = [vertices[indices[i]], vertices[indices[i + 1]], vertices[indices[i + 2]]].sort((a, b) => a - b);
    assert.ok(tri[0] < tri[1] && tri[1] < tri[2]);
    triangles.add(tri[0] * 2 ** 32 + tri[1] * 65536 + tri[2]);
  }
  assert.equal(triangles.size, indices.length / 3);
  const root = id === 'horse' ? 'tripo::Root' : 'root';
  for (const bone of bones) if (bone.name !== root) assert.ok(active.has(bone.name), 'unweighted ' + bone.name);
  return indices.length / 3;
}

for (const id of [...Object.keys(roster), 'horse']) {
  test(id + ' has one skinned surface, unique triangles and one motion rig at three LODs', async t => {
    let hierarchy, last = Infinity;
    for (const [tier, limit] of Object.entries(tiers)) {
      const bytes = readFileSync(new URL('../assets/characters/' + id + '-' + tier + '.glb', import.meta.url));
      const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
      assert.equal(gltf.meshes.length, 1);
      assert.equal(gltf.meshes[0].primitives.length, 1);
      if (id !== 'horse') {
        assert.deepEqual(gltf.meshes[0].extras, {
          regiment: id, ageGroup: 'adult', gender: roster[id],
          kit: cast[id].kit, wardrobe: cast[id].wardrobe
        }, id + '-' + tier);
      }
      assert.equal(gltf.materials.length, 1);
      assert.equal(gltf.skins.length, 1);
      assert.equal(gltf.images.length, 3);
      const asset = await loadGltf3D(bytes, { decodeImage: imageStub });
      try {
        const meshes = [];
        asset.scene.traverse(n => { if (n.skeleton) meshes.push(n); });
        assert.equal(meshes.length, 1);
        const signature = { nodes: gltf.nodes, joints: gltf.skins[0].joints, bind: meshes[0].skeleton.inverseBindMatrices };
        hierarchy ??= signature;
        assert.deepEqual(signature, hierarchy);
        const count = checkGeometry(meshes[0], limit, id);
        assert.ok(count < last);
        t.diagnostic(tier + ' ' + count + ' triangles, ' + bytes.length + ' bytes');
        last = count;
      } finally {
        asset.dispose();
      }
    }
  });
}

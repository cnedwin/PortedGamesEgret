import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { register } from 'node:module';
import { test } from 'node:test';
import { triangleCorners } from './geometry-attributes.mjs';

register('../tools/egret-resolve.mjs', import.meta.url);
const { createGeometry3D, createStandardMaterial3D, Texture3D, Object3D, Mesh3D, loadGltf3D } = await import('@egret/engine/world3d');
const { describeModel } = await import('../src/asset-models.mjs');
const { cropSceneModel, repeatSceneModel, mergeSceneReliefs } = await import('../src/scene-modules.mjs');

// The surface fingerprints come from main at eba554c7, before the engine upgrade.
// Egret 7.2.1 rounds face tangents to Float32 and splits mirrored UV seams.
// Keep a second, exact fingerprint of 7.2.1's buffer order, indices and tangents.
function digest(model, source) {
  return { surface: fingerprint(model, source, true), buffers: fingerprint(model, source, false) };
}

function fingerprint(model, source, surface) {
  const hash = createHash('sha256');
  function bytes(view) {
    hash.update(view.constructor.name + ':' + view.length + ':');
    hash.update(Buffer.from(view.buffer, view.byteOffset, view.byteLength));
  }
  bytes(new Float64Array(model.bounds));
  for (const part of model.meshes) {
    assert(source.meshes.some(original => original.material === part.material));
    bytes(part.matrix);
    for (const [name, attr] of part.geometry.attributes) {
      if (surface && name === 'tangent') continue;
      hash.update(name + ':');
      bytes(surface ? triangleCorners(attr, part.geometry.index.data) : attr.data);
    }
    if (!surface) bytes(part.geometry.index.data);
  }
  return hash.digest('hex');
}

function source() {
  const positions = [-2,-1,-0.2, -1,-1,0, -1,1,0, -0.5,-0.5,0, 0.8,-0.5,0, 0.8,0.8,0, 1,-1,0, 2,-1,0, 1,1,0.3];
  const normals = Array.from({ length: positions.length }, (_, i) => i % 3 === 2 ? 1 : 0);
  const uvs = Array.from({ length: positions.length / 3 * 2 }, (_, i) => (i % 7) / 6);
  const root = new Object3D();
  const material = createStandardMaterial3D({ color: 0xffffff, normalMap: new Texture3D({width:1,height:1,data:new Uint8Array([127,127,255,255])}) });
  root.addChild(new Mesh3D(createGeometry3D({ positions, normals, uvs, indices:[0,1,2,3,4,5,6,7,8] }), material));
  return describeModel(root);
}

const fixtures = [
  ['inside', model => cropSceneModel(model, [-3,-2,-1,3,2,1])],
  ['outside', model => cropSceneModel(model, [3,-2,-1,4,2,1])],
  ['mixed', model => cropSceneModel(model, [-1.2,-0.6,-0.1,1.2,0.7,0.2])],
  ['boundary', model => cropSceneModel(model, [-1,-1,-0.2,1,1,0.3])],
  ['nonfinite', model => cropSceneModel(model, [Infinity,NaN,Infinity,-Infinity,NaN,-Infinity])],
  ['repeat', model => repeatSceneModel(model, 0, 9.5, 1.4)]
];

test('clipped and repeated geometry preserves byte order in interior, exterior, mixed and boundary cases', () => {
  const model = source();
  const actual = Object.fromEntries(fixtures.map(([name, run]) => [name, digest(run(model), model)]));
  assert.deepEqual(actual, {
    inside: {
      surface: 'e3f551cf7f5424931b6c2528d3dc462230a5e59b40b0c098efb3dfad68d9bc8c',
      buffers: 'd71e969e158323c093fe8e0c94fa39b099d46efa5184cda53ca2097abe42a7ec'
    },
    outside: {
      surface: '627818f966d4f7475b8fe81ce925b4bd4567b859fdb5e5c35b79959e582f4163',
      buffers: '627818f966d4f7475b8fe81ce925b4bd4567b859fdb5e5c35b79959e582f4163'
    },
    mixed: {
      surface: 'f7612c7f735668927b47ce0776e639e64742129e17c6656748ae5e730793596f',
      buffers: '765028d3232d1a6b0cb8179055e91d0f6e003e04c4b79370ea2c5bca02e50257'
    },
    boundary: {
      surface: '08330f741cdb27da46828a521fbca562a756c53d52b9c1fcabe3311f588353f4',
      buffers: 'bde673f4b758b304e411e028baf2bc2a9d29caf6b1e3f9bf1ee31b694fa80eb0'
    },
    nonfinite: {
      surface: 'e3f551cf7f5424931b6c2528d3dc462230a5e59b40b0c098efb3dfad68d9bc8c',
      buffers: 'd71e969e158323c093fe8e0c94fa39b099d46efa5184cda53ca2097abe42a7ec'
    },
    repeat: {
      surface: '13fe5d7e7137fbfce1c124a85324d9054cff5f409e570d3ef19629b9b76e0112',
      buffers: '9cb1be5ae859c2bf59c889a575f51d17014d370fe1882e967b252850e0adba1d'
    }
  });
});

test('wholly inside faces do not copy read-only vertex arrays for every clipping plane', () => {
  const model = source();
  const original = Array.prototype.slice;
  let copies = 0;
  Array.prototype.slice = function (...args) {
    if (this.length === 8 && args.length === 0) copies++;
    return original.apply(this, args);
  };
  let result;
  try { result = cropSceneModel(model, [-3,-2,-1,3,2,1]); }
  finally { Array.prototype.slice = original; }
  assert(result.meshes[0].geometry.index.data.length > 0);
  assert.equal(copies, 0, 'fully inside vertices need no defensive clone');
});

test('shared indexed vertices keep exact transformed attributes and are transformed once per part', () => {
  const root = new Object3D();
  const material = createStandardMaterial3D({ color:0xffffff, normalMap:new Texture3D({width:1,height:1,data:new Uint8Array([127,127,255,255])}) });
  const geometry = createGeometry3D({
    positions:[-1,-1,-0.4, 1,-1,0, 1,1,0.2, -1,1,0.1],
    normals:[0.2,0,1, 0,0.3,1, 0.2,0.2,0.9, 0.1,0.5,0.9],
    uvs:[0,0, 1,0, 1,1, 0,1], indices:[0,1,2,0,2,3]
  });
  const mesh = new Mesh3D(geometry, material);
  mesh.setPosition(0.37,-0.21,0.51).setScale(1.3,0.8,1.1).setRotation(0.12,0.39,-0.2);
  root.addChild(mesh);
  const model=describeModel(root), part=model.meshes[0];
  const sourcePositions=part.geometry.getAttribute('position').data;
  const original=Float32Array.prototype.set;
  let transforms=0;
  Float32Array.prototype.set=function(values,...rest){
    // Count source-position conversion into the reusable three-component Float32 point only.
    if(this.length===3&&values?.length===3&&values.buffer===sourcePositions.buffer)transforms++;
    return original.call(this,values,...rest);
  };
  let result;
  try { result=cropSceneModel(model,[-0.7,-0.65,-1.1,1.3,0.45,1.5]); }
  finally { Float32Array.prototype.set=original; }
  assert.deepEqual(digest(result, model), {
    surface: '56c35216771e66e71f494d04cda831dce6cbc3633bc3e1faf93b844f6eb2b46b',
    buffers: '8a232ee9175bbc7cc851d36dfb994b014a7306381a66eb94c50aee49e48b46a5'
  });
  assert.equal(transforms,new Set(part.geometry.index.data).size,'a repeated index reuses its converted position, normal and UV');
});

test('authored scene module crops retain exact geometry and original PBR materials', async () => {
  const actual = {};
  for (const name of ['container','plant']) {
    const bytes = await readFile(new URL('../assets/models/' + name + '.glb', import.meta.url));
    const asset = await loadGltf3D(bytes, { decodeImage: async () => ({ width:1,height:1,data:new Uint8Array([255,255,255,255]) }) });
    const model = describeModel(asset.scene);
    const axis = name === 'container' ? 2 : 0;
    const span = model.bounds[axis+3]-model.bounds[axis];
    const expanded = repeatSceneModel(model, axis, span*2.7, 1.3);
    const range = expanded.bounds.slice();
    range[axis] += (range[axis+3]-range[axis])*0.19;
    range[axis+3] -= (range[axis+3]-range[axis])*0.31;
    const cropped = cropSceneModel(expanded, range);
    actual[name] = {repeat:digest(expanded, model), crop:digest(cropped, model)};
    for (const part of [...expanded.meshes, ...cropped.meshes]) part.geometry.dispose();
    asset.dispose();
  }
  assert.deepEqual(actual, {
    container: {
      repeat: {
        surface: 'e372a7f30449826d732b7b895aa3dfbf179cb1f2e3edeaa90a55ac0f3627654b',
        buffers: '6a9e4d00b8aea396d9e7572b82fcdff8f2e0ef7face8a89c72fea5676da88183'
      },
      crop: {
        surface: 'eaa740201281700cdcf7867950614fdcd1f0046f3cf702e15d9bc3fe0b57c3e2',
        buffers: 'a043d64bcc5064a54753ec52d7be86d5836c22ba1bf261f894623163c2d1ff99'
      }
    },
    plant: {
      repeat: {
        surface: 'e2ccf1791e1978a8439937e87987b20655a8e4707a3638dd9c212d802d90c339',
        buffers: 'ccb02bfe70deba00fb7feb026b79c171c42a662b9538e87ad39cdbc2e5d84efc'
      },
      crop: {
        surface: '186e782acc7997a9a31fe5a0435694269bb187dd0f71d407c3b97f1705d7cb5c',
        buffers: 'b968ed210a79f798acae32e358187fd82c75b5282ed6321500d86af47bbf5517'
      }
    }
  });
});

test('a non-rendered facade template defers tangents without changing the final relief', () => {
  const original = source();
  const template = repeatSceneModel(original, 0, 9.5, 1.4, { facadeTemplate: true });
  const regular = repeatSceneModel(original, 0, 9.5, 1.4);
  assert(regular.meshes.every(p => p.geometry.getAttribute('tangent')));
  assert(template.meshes.every(p => !p.geometry.getAttribute('tangent')));
  const relief = input => {
    const part = cropSceneModel(input, [-3, -2, -1, 3, 2, 1]);
    return mergeSceneReliefs('cut', [{ model:part, origin:[1,0,0], at:[2,0,3], yaw:0.17, depth:0.65 }]);
  };
  const merged = relief(template), reference = relief(regular);
  // The original full-tangent path at f06c68a4, including all seam vertices.
  assert.deepEqual(digest(merged, original), {
    surface: 'cbd5889d8f9ba80f136008ce57f2f69c3bcf35079337338ab9324d0d246b876d',
    buffers: '10d44b4b346a6341f721e2e29cb4d5e07ff79bfa3ee1857c9602480df6430d4f',
  });
  assert.deepEqual(digest(merged, original), digest(reference, original));
  assert(merged.meshes.every(p => p.geometry.getAttribute('tangent')));
});

test('a disjoint identity crop rejects triangles before transforming their attributes', () => {
  const model = source();
  const part = model.meshes[0], geometry = part.geometry;
  // The identity fast path should need only positions and indices to decide.
  part.geometry = {
    index: geometry.index,
    getAttribute(name) {
      if (name === 'position') return geometry.getAttribute(name);
      return { data: new Proxy([], { get() { assert.fail('read a rejected face attribute: ' + name); } }) };
    },
  };
  assert.deepEqual(cropSceneModel(model, [3,-3,-3,4,3,3]).meshes, []);
});

test('background facade cuts transfer identical Egret buffers, preserve PBR objects and reuse workers', async () => {
  const { buildPanels } = await import('../src/panel-layout.mjs');
  const { preparePanels, PANEL_ROLES } = await import('../src/prepare-panels.mjs');
  const { packPanel, unpackPanel } = await import('../src/panel-data.mjs');
  const manifest = JSON.parse(await readFile(new URL('../assets/models/index.json', import.meta.url)));
  const inputs = new Map(), assets = [], results = [], progress = [];
  let created = 0, closed = 0;
  const pool = preparePanels(new AbortController().signal, () => {
    created++;
    return {
      postMessage(message) {
        const { role, source, normals } = structuredClone(message);
        queueMicrotask(() => {
          const materials = normals.map(normalMap => ({ normalMap }));
          const transfer = new Set();
          const entries = [...buildPanels(role, unpackPanel(source, materials))]
            .map(([key, value]) => [key, packPanel(value, materials, transfer)]);
          this.onmessage({ data: structuredClone(entries, { transfer: [...transfer] }) });
        });
      },
      terminate() { closed++; }
    };
  });
  try {
    for (const role of PANEL_ROLES) {
      const spec = manifest[role];
      const bytes = await readFile(new URL('../assets/models/' + spec.file, import.meta.url));
      const asset = await loadGltf3D(bytes, { decodeImage: async () => ({ width:1, height:1, data:new Uint8Array(4) }) });
      assets.push(asset);
      inputs.set(role, { ...describeModel(asset.scene, spec), name:role });
    }
    for (const [role, model] of inputs) pool.enqueue(role, model);
    const panels = await pool.complete(n => progress.push(n));
    assert.equal(created, 2);
    assert.equal(closed, created);
    assert.equal(progress.at(-1), 1);
    assert.deepEqual(progress, [...progress].sort((a, b) => a - b));
    for (const [role, model] of inputs) {
      for (const [key, expected] of buildPanels(role, model)) {
        results.push(key);
        assert.equal(fingerprint(panels.get(key), model, false), fingerprint(expected, model, false), key);
      }
    }
    assert.equal(results.length, 13);
    assert.equal(panels.size, results.length);
  } finally {
    for (const asset of assets) asset.dispose();
  }
});

test('blocked and cancelled panel jobs settle without keeping a worker or detaching the source', async () => {
  const { preparePanels } = await import('../src/prepare-panels.mjs');
  const controller = new AbortController(), model = source();
  const blocked = preparePanels(controller.signal, () => { throw Error('Blocked worker'); });
  blocked.enqueue('office', model);
  assert.equal((await blocked.complete()).size, 0);
  let started = 0, closed = 0;
  const running = preparePanels(controller.signal, () => {
    started++;
    return { postMessage() {}, terminate() { closed++; } };
  });
  for (const role of ['office', 'plant', 'sandbag']) running.enqueue(role, model);
  controller.abort();
  assert.equal((await running.complete()).size, 0);
  assert.equal(started, 2);
  assert.equal(started, closed);
  assert.ok(model.meshes[0].geometry.getAttribute('position').data.byteLength > 0);
});

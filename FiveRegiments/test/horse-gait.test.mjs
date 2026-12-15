// Sample real skinned sole vertices. An ankle alone does not tell us whether
// the shoe is embedded in the ground, especially on the asymmetric rear rig.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { loadGltf3D, Scene3D } = await import('@egret/engine/world3d');
const { createHorse } = await import('../src/view/horse.mjs');

async function fixture(lod) {
  const body = await loadGltf3D(readFileSync(new URL('../assets/characters/horse-' + lod + '.glb', import.meta.url)), {
    decodeImage: async () => ({ data: new Uint8Array(4), width: 1, height: 1 })
  });
  const horse = createHorse({ world: new Scene3D(), body });
  let skin;
  body.scene.traverse((node) => {
    if (node.skeleton) skin = node;
  });
  const attr = (name) => skin.geometry.getAttribute(name).data;
  const positions = attr('position'),
    joints = attr('joints'),
    weights = attr('weights');
  const rig = skin.skeleton,
    matrices = rig.boneMatrices;
  const vertex = (i) => {
    const [x, y, z] = positions.subarray(3 * i, 3 * i + 3),
      out = [0, 0, 0];
    for (let k = 4 * i; k < 4 * i + 4; k++) {
      const j = 16 * joints[k];
      for (let a = 0; a < 3; a++)
        out[a] += weights[k] * (x * matrices[j + a] + y * matrices[j + a + 4] + z * matrices[j + a + 8] + matrices[j + a + 12]);
    }
    return out;
  };
  let frame = 0;
  const pose = { x: 0, z: 0, speed: 0, face: 0, alive: true };
  function tick(speed, air = 0, tilt = 0) {
    Object.assign(pose, { z: pose.z + speed / 60, speed, air, tilt });
    horse.update(Object.freeze({ ...pose }), 1 / 60);
    horse.holder.updateWorldMatrices(true);
    rig.update(++frame);
  }
  tick(0);
  const soles = [[], [], [], []];
  for (let i = 0; i < positions.length / 3; i++) {
    const [x, y, z] = vertex(i);
    if (y < 0.002) soles[(x > 0 ? 0 : 1) + (z > 0 ? 0 : 2)].push(i);
  }
  assert.ok(soles.every((set) => set.length >= 8));
  const feet = () =>
    soles.map((set) => {
      const points = set.map(vertex);
      return { y: Math.min(...points.map((p) => p[1])), z: points.reduce((sum, p) => sum + p[2], 0) / points.length };
    });
  return {
    tick,
    feet,
    horse,
    rig,
    dispose() {
      horse.dispose();
      body.dispose();
    }
  };
}

for (const lod of ['high', 'mid', 'low'])
  test('horse ' + lod + ' soles separate from ground then hold it through each gait', async () => {
    const f = await fixture(lod);
    try {
      for (const speed of [1.8, 5.5, 9.2, -1.3]) {
        let prev,
          hover = 0;
        const supports = [0, 0, 0, 0],
          swing = [0, 0, 0, 0],
          slide = [];
        for (let i = 0; i < 210; i++) {
          f.tick(speed);
          if (i < 60) continue;
          const feet = f.feet();
          if (feet.every((p) => p.y > 0.025)) hover++;
          for (const [k, p] of feet.entries()) {
            assert.ok(p.y > -0.005 && p.y < 0.35, 'unphysical sole height ' + p.y + ' at ' + speed);
            if (p.y < 0.003) supports[k]++;
            if (p.y > 0.07) swing[k]++;
            if (prev && p.y < 0.025 && prev[k].y < 0.025) slide.push(Math.abs(p.z - prev[k].z));
          }
          prev = feet;
        }
        assert.ok(Math.min(...supports) > 15 && Math.min(...swing) > 15);
        assert.ok(hover < 60 && (Math.abs(speed) > 2 || hover === 0));
        slide.sort((a, b) => a - b);
        assert.ok(slide[Math.floor(slide.length * 0.5)] < 0.005);
        assert.ok(slide[Math.floor(slide.length * 0.95)] < 0.08);
      }
    } finally {
      f.dispose();
    }
  });

test('the saddle stays stable at rest and all four feet tuck for a jump', async () => {
  const f = await fixture('high');
  try {
    const seat = f.horse.seat().at;
    for (let i = 0; i < 90; i++) f.tick(0);
    assert.deepEqual(f.horse.seat().at, seat);
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      f.tick(0, 2.36 * u * (1 - u), 0.14 * Math.sin(u * 2 * Math.PI));
      const feet = f.feet();
      assert.ok(feet.every((p) => p.y > -0.005));
      if (i === 16) assert.ok(feet.every((p) => p.y > 0.65));
      if (i === 32) assert.ok(feet.every((p) => p.y < 0.005));
    }
  } finally {
    f.dispose();
  }
});

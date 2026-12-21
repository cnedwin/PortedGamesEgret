import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, createBoxGeometry3D } = await import('@egret/engine/world3d');
const { buildScenery } = await import('../src/view/scenery.mjs');
const { PLACES, ROUNDS, WALLS } = await import('../src/rules/arena.mjs');

const scene = new Scene3D(), stock = createBoxGeometry3D({});
const built = buildScenery(scene, new Proxy({}, { get: () => stock }), { density: 0.001 });
const fixtures = scene.getObjectByName('yard-and-road-fixtures');
const glow = scene.children.find(mesh => mesh.material === built.glowMaterial);

function vertices(mesh) {
  const position = mesh.geometry.getAttribute('position').data;
  const normal = mesh.geometry.getAttribute('normal').data;
  const result = [];
  for (let i = 0; i < position.length; i += 3) {
    result.push({ x: position[i], y: position[i + 1], z: position[i + 2],
      nx: normal[i], ny: normal[i + 1], nz: normal[i + 2] });
  }
  return result;
}

test('both fireboxes stay inside the obstacles and open below the flame sources', () => {
  const braziers = ROUNDS.filter(item => item.kind === 'brazier');
  assert.equal(braziers.length, 2);
  for (const { x, z, r } of braziers) {
    const lamp = built.lights.find(light => light.fire && light.x === x && light.z === z);
    const radial = p => Math.hypot(p.x - x, p.z - z);
    const metal = vertices(fixtures).filter(p => radial(p) < 1);
    const embers = vertices(glow).filter(p => radial(p) < 1);
    assert.ok(metal.some(p => p.y <= 0), 'feet reach the ground');
    assert.ok([...metal, ...embers].every(p => radial(p) <= r && p.y < lamp.y - 0.4));
    const inward = metal.filter(p => (p.x - x) * p.nx + (p.z - z) * p.nz < -0.25 && p.ny > 0.25);
    assert.ok(inward.some(p => p.y > 0.82) && inward.some(p => p.y < 0.71), 'recessed inner wall faces the fuel');
    assert.ok(embers.some(p => p.y < 0.73) && embers.some(p => p.y > 0.85), 'ember bed and hot seams');
    assert.ok(embers.every(p => p.ny > 0.9 && radial(p) < 0.36), 'upward surfaces inside the lip');
  }
});

test('the broken rails, bindings and accumulated snow remain inside both fence colliders', () => {
  for (const wall of WALLS.slice(2)) {
    const dx = wall.bx - wall.ax, dz = wall.bz - wall.az;
    const fence = vertices(fixtures).filter(p => Math.sign(p.x) === Math.sign(wall.ax) && p.z > 14 && p.z < 17);
    assert.ok(fence.some(p => p.y < 0) && fence.some(p => p.y > 1));
    for (const p of fence) {
      const t = Math.min(1, Math.max(0, ((p.x - wall.ax) * dx + (p.z - wall.az) * dz) / (dx * dx + dz * dz)));
      assert.ok(Math.hypot(p.x - wall.ax - dx * t, p.z - wall.az - dz * t) <= wall.r);
    }
  }
});

test('the roof fades independently of the gate and the two fixture batches stay within their former costs', () => {
  const roof = built.tall.find(thing => thing.z === PLACES.gate.z);
  const wall = scene.getObjectByName('gate-wing-foundation');
  assert.notEqual(roof.material, wall.material);
  for (const door of built.doors) assert.equal(door.hinge.children[0].material, wall.material);
  for (const material of [roof.material, wall.material]) {
    assert.ok(material.emissive[2] > material.emissive[0] && material.emissive[2] < 0.04);
    assert.ok(!material.shader);
  }
  assert.ok(fixtures.castShadow && !glow.castShadow);
  assert.ok(fixtures.geometry.drawCount / 3 <= 2768 && glow.geometry.drawCount / 3 <= 432);
  assert.ok(fixtures.geometry.vertexCount <= 2958 && glow.geometry.vertexCount <= 504);
});

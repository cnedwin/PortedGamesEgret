import { test } from 'node:test';
import assert from 'node:assert/strict';
import { portraits, portraitLayout } from '../src/art/living-landmarks.mjs';
import { portraitRig } from '../src/art/living-rig.mjs';
import { createBonesRig, createBonesPlayer } from '../lib/egret-bones/egret-bones.mjs';

const atlas = [
  'living.png', 'size: 780,1008', 'figure', 'bounds: 0,0,780,900',
  'flush', 'bounds: 0,906,216,96', 'lip1', 'bounds: 225,906,72,48',
  'lip2', 'bounds: 303,906,72,48', 'lip3', 'bounds: 381,906,72,48', '',
].join('\n');

test('the two hero sources have distinct jaw and eye positions', () => {
  assert.equal(portraitLayout({ name: 'hero', image: { width: 464, height: 696 } }), 'hero-accessories');
  assert.equal(portraitLayout({ name: 'hero', image: { width: 613, height: 920 } }), 'hero');
  assert.notDeepEqual(portraits.hero, portraits['hero-accessories']);
});

function checkMesh(frame, name) {
  let triangles = 0;
  for (const { slot, binding, positions: p, triangles: indices } of frame.draws) {
    assert.ok(binding, name + ' ' + slot);
    triangles += indices.length / 3;
    for (let i = 0; i < indices.length; i += 3) {
      const a = 2 * indices[i], b = 2 * indices[i + 1], c = 2 * indices[i + 2];
      const area = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]);
      if (!(area > 0)) assert.fail(name + ' folded mesh ' + slot);
    }
  }
  assert.ok(triangles <= 1800, name + ' dialogue mesh budget');
  // Every band has the same boundary vertices on the neighbouring mesh.
  for (let i = 1; i < 3; i++) {
    const [prev, curr] = frame.draws.slice(i - 1, i + 1);
    const rowWidth = 2 * curr.triangles[1];
    assert.deepEqual(prev.positions.slice(-rowWidth), curr.positions.slice(0, rowWidth), name);
  }
}

test('35 dialogue paintings can blink, show emotion, speak and return to the same listening loop', () => {
  assert.equal(Object.keys(portraits).length, 35);
  for (const name of Object.keys(portraits)) {
    const doc = portraitRig(name);
    assert.equal(doc.format, 'egret.bones/1');
    const actor = createBonesPlayer(createBonesRig(doc, atlas), { gpu: true });
    try {
      actor.play('listen');
      const firstBlink = doc.animations.listen.bones.eye0.scaley[2].time;
      for (const [expr, dt] of [['normal0', 0], ['angry1', firstBlink], ['shy3', .35], ['normal0', .1]]) {
        assert.ok(actor.setExpression(expr), name + ' ' + expr);
        actor.update(dt);
        const frame = actor.pose();
        checkMesh(frame, name);
        const slots = frame.draws.map(d => d.slot);
        assert.equal(slots.includes('cheeks'), expr === 'shy3');
        assert.equal(slots.includes('voice'), portraits[name][2][3] <= 6 && !expr.endsWith('0'));
        const eyes = frame.bones.filter(b => b.name.startsWith('eye'));
        assert.equal(eyes.length, 2);
        for (const eye of eyes) assert.equal(eye.scaleY < .5, dt === firstBlink);
      }
    } finally { actor.dispose(); }
  }
});

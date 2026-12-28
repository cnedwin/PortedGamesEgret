import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const { Pic } = await import('../src/engine/stage.mjs');
const { Sprite } = await import('@egret/engine');

test('a portrait keeps its lease through a move and relinquishes it on parent disposal', () => {
  let releases = 0;
  const first = new Sprite(), second = new Sprite(), picture = new Pic({});
  picture.lease = { release() { releases++; } };
  first.addChild(picture.node);
  first.removeChild(picture.node);
  second.addChild(picture.node);
  first.dispose();
  assert.equal(releases, 0);
  second.dispose();
  picture.destroy();
  assert.equal(releases, 1);
  assert.equal(picture.lease, null);
});

test('a late wardrobe decode cannot paint or fail a retired screen', async () => {
  for (const success of [true, false]) {
    const job = Promise.withResolvers();
    let releases = 0;
    const picture = new Pic({ texture: () => job.promise, fail: assert.fail });
    const parent = new Sprite();
    parent.addChild(picture.node);
    const work = picture.show({});
    parent.dispose();
    if (success) job.resolve({ release() { releases++; } });
    else job.reject(new Error('retired'));
    await work;
    assert.equal(releases, Number(success));
    assert.equal(picture.bitmap, null);
  }
});

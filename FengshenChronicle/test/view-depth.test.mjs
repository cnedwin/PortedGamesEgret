import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { DisplayObjectContainer, Sprite } = await import('@egret/engine');

test('depth ordering only moves actors when their stage order changes', async () => {
  const { commitDepthOrder } = await import('../src/view.mjs');
  assert.equal(typeof commitDepthOrder, 'function');
  const lane = new DisplayObjectContainer();
  const [a, hidden, b, c] = Array.from({ length: 4 }, () => lane.addChild(new Sprite()));
  hidden.visible = false;
  let moves = 0;
  const reorder = lane.setChildIndex.bind(lane);
  lane.setChildIndex = (child, index) => { moves++; reorder(child, index); };
  const order = () => Array.from({ length: lane.numChildren }, (_, index) => lane.getChildAt(index));
  commitDepthOrder(lane, [{ node: b }, { node: a }, { node: c }]);
  assert.deepEqual(order(), [hidden, b, a, c]);
  assert.ok(moves > 0);
  moves = 0;
  commitDepthOrder(lane, [{ node: b }, { node: a }, { node: c }]);
  assert.equal(moves, 0);
  commitDepthOrder(lane, [{ node: c }, { node: b }, { node: a }]);
  assert.deepEqual(order(), [hidden, c, b, a]);
});

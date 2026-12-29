import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newLog } from '../src/sim/career.mjs';
import { words } from '../src/i18n.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { DisplayObjectContainer } = await import('@egret/engine');
const { createAtlas } = await import('../src/atlas.mjs');

test('a pending basemap never hides the passage, its destinations or the world overview', () => {
  const requests = [], owned = [], labels = [], buttons = [];
  const game = {
    scope: { use(node) { owned.push(node); return node; } },
    loadTexture(url) { requests.push(url); return new Promise(() => {}); },
  };
  const c = newLog(), names = words('zh').ports;
  const atlas = createAtlas(game, new DisplayObjectContainer(), { c });
  const ui = {
    text(label) { labels.push(label); },
    button(id, name, x, y, w, h, press) { buttons.push({ id, press }); },
  };
  let selected = 0;
  const choose = id => { selected = id; };
  try {
    for (const target of [1, 2, 3]) {
      buttons.length = 0;
      atlas.hide();
      atlas.draw(ui, 0, 0, 450, 0, target, null, names, choose, c.world, null, false, 1);
      assert.ok(labels.includes(names[0]));
      assert.equal(buttons.length, 3);
      buttons.find(b => b.id === 'sailTo' + target).press();
      assert.equal(selected, target);
    }
    for (const overview of [false, true]) {
      atlas.hide();
      labels.length = buttons.length = 0;
      atlas.draw(ui, 0, 0, 540, 0, 7, null, names, choose, c.world, null, overview, 1);
      assert.ok(labels.some(s => s.includes(names[0])));
      assert.ok(labels.some(s => s.includes(names[7])));
      if (overview) assert.ok(buttons.some(b => b.id.startsWith('pin')));
    }
    assert.equal(requests.length, 2);
  } finally {
    for (const node of owned.reverse()) node.dispose();
  }
});

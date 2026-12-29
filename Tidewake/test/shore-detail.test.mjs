import test from 'node:test';
import assert from 'node:assert/strict';
import { createShore, groundHeight } from '../src/sim/shore.mjs';
import { celadonTray, coralRelic, landing, tideChest } from '../src/view/shore-relics.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { loft } = await import('../src/view/ship.mjs');

function checkBatch(builder, textured, checkVertex) {
  const g = builder.build();
  try {
    assert.ok(g.vertexCount > 0);
    assert.ok(g.index.data.every((v) => v < g.vertexCount));
    if (textured) assert.equal(g.getAttribute('uv').count, g.vertexCount);
    const xyz = g.getAttribute('position').data;
    for (let i = 0; i < xyz.length; i += 3) checkVertex(xyz[i], xyz[i + 1], xyz[i + 2]);
  } finally {
    g.dispose();
  }
}

test('chest straps, shard edges and cut arch stones stay inside each survey disc', () => {
  for (const port of [0, 1, 2, 3, 10]) {
    const shore = createShore(port);
    for (const stop of port === 10 ? [0, 1, 2] : port === 0 ? [1, 2] : [2]) {
      const { x, z } = shore.sites[stop],
        y = groundHeight(shore, x, z);
      const stone = loft(),
        paint = loft();
      if (stop === 2) tideChest(paint, x, y, z, port);
      else if (port === 0) celadonTray(paint, x, y, z);
      else coralRelic(stone, paint, stop === 1, x, y, z, 0xbca389, 0xe6d5a3);
      const inside = (u, v, w) => {
        assert.ok(Math.hypot(u - x, w - z) < 0.75);
        assert.ok(v - y < (stop === 2 ? 0.87 : 1.62), 'leave room for the survey marker');
      };
      checkBatch(paint, false, inside);
      if (stone.positions.length) checkBatch(stone, true, inside);
    }
  }
});

test('the stepped seaward landing and mooring posts stay beyond the walking ellipse', () => {
  for (let port = 4; port < 28; port++) {
    const land = loft(),
      props = loft();
    const outside = (x, y, z) => assert.ok(Math.hypot(x / 9.4, z / 10.55) > 1);
    landing(land, props, port, createShore(port).sites[2], 0xbca389, 0xe6d5a3, outside, 0x446632);
    checkBatch(land, true, outside);
    if (props.positions.length) checkBatch(props, false, outside);
  }
});

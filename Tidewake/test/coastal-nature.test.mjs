import assert from 'node:assert/strict';
import { test } from 'node:test';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { coastalRock, shoreGrove } = await import('../src/view/coastal-nature.mjs');
const { loft } = await import('../src/view/ship.mjs');

test('fractured stones stay inside their horizontal bounds and share the existing UV stream', () => {
  for (const kind of ['basalt', 'granite', 'sandstone', 'cobble']) {
    const b = loft();
    for (const x of [-2, 0, 2]) coastalRock(b, kind, x, -0.3, 0, 0.8, 1.7, 0xaa9877, x + 1, 0.93, true);
    const g = b.build();
    try {
      const p = g.getAttribute('position').data;
      assert.equal(g.getAttribute('uv').count, g.vertexCount);
      assert.ok(g.index.data.every(i => i < g.vertexCount));
      for (let i = 0; i < p.length; i += 3) {
        const x = Math.round(p[i] / 2) * 2;
        assert.ok(Math.hypot(p[i] - x, p[i + 2]) <= 0.800001);
        assert.ok(p[i + 1] >= -0.300001 && p[i + 1] <= 1.400001);
      }
    } finally { g.dispose(); }
  }
});

test('salt grass and ferns follow the tide and leave the survey trail clear', () => {
  const place = dry => shoreGrove(7, (_, z) => z < 0 ? 0.17 : 0.79, x => Math.abs(x), dry);
  const points = place(false);
  assert.deepEqual(points, place(false));
  assert.equal(new Set(points.map(p => p.kind)).size, 2);
  assert.ok(points.length > place(true).length);
  assert.ok(points.every(p => Math.abs(p.x) >= 96 && p.z >= 0 && p.y === 79));
  for (const a of points) for (const b of points) if (a !== b)
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= Math.max(a.spacing, b.spacing));
});

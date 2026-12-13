import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const { createTerrainStream, chunkSize } = await import('../web/jyx2/scene/world-terrain-stream.mjs');

const edge = 292;
const turn = () => new Promise(resolve => setImmediate(resolve));
function fixture(t) {
  const calls = [];
  const stream = createTerrainStream(edge, (pixels, x, y, start, end) => {
    calls.push({ x, y, start, end });
    pixels.fill(17, start * edge * 4, end * edge * 4);
  });
  t.after(() => stream.dispose());
  async function advance(x, y, frames = 1) {
    for (let i = 0; i < frames; i++) {
      const n = calls.length;
      stream.update(x, y);
      await turn();
      assert.ok(calls.length - n <= 1, 'one paint step per frame');
    }
  }
  return { stream, calls, advance };
}

test('travel keeps a full foreground and publishes only fully painted incoming chunks', async t => {
  const { stream, calls, advance } = fixture(t);
  await advance(10, 10, 5);
  assert.equal(calls.length, 0);
  await advance(13, 10, 3);
  assert.equal(stream.pixels(48, 0), undefined);
  await advance(23, 10, 40);
  for (let j = -2; j <= 1; j++) {
    const payload = stream.pixels(48, j * chunkSize);
    assert.equal(payload.byteLength, edge * edge * 4);
    assert.ok(payload.every(value => value === 17));
  }
  assert.equal(calls.length, 4 * Math.ceil(edge / 48));
  assert.ok(calls.every(({start, end}) => end - start <= 48));
  const retained = stream.pixels(48, 0);
  await advance(24, 10);
  assert.equal(stream.pixels(48, 0), undefined);
  assert.ok(retained.every(value => value === 17), 'eviction preserves the foreground texture');
});

test('a diagonal move covers the incoming corner and abandons interrupted rows on reversal', async t => {
  const { stream, calls, advance } = fixture(t);
  await advance(8, 8);
  await advance(20, 20, 85);
  assert.equal(new Set(calls.map(c => [c.x, c.y].join(','))).size, 9);
  assert.ok(stream.pixels(48, 48));
  await advance(6, 6, 3);
  assert.equal(stream.pixels(48, 48), undefined);
  await advance(18, 18, 90);
  assert.equal(stream.pixels(-72, -72), undefined);
  assert.ok(stream.pixels(48, 48));
  await advance(-26, -26, 2);
  stream.dispose();
  const stop = calls.length;
  await turn();
  assert.equal(calls.length, stop);
  assert.equal(stream.pixels(48, 48), undefined);
});

test('an idle display tick cannot evict the prepared strip just before a crossing', async t => {
  const { stream, advance, calls } = fixture(t);
  await advance(358, 233, 1);
  for (let i = 0; i < 40; i++) { stream.pump(); await turn(); }
  assert.equal(calls.length, 4 * Math.ceil(edge / 48));
  const slab = Array.from({ length: 4 }, (_, j) => stream.pixels(384, (7 + j) * chunkSize));
  assert.ok(slab.every(data => data?.every(v => v === 17)));
  const departed = slab.map((_, j) => new Uint8Array(edge * edge * 4).fill(20 + j));
  departed.forEach((data, j) => stream.retire(288, (7 + j) * chunkSize, data));
  await advance(361, 233);
  await advance(360, 233, 40);
  assert.equal(calls.length, 4 * Math.ceil(edge / 48), 'returning does not repaint retired pixels');
  for (const [j, data] of departed.entries()) {
    assert.equal(stream.pixels(288, (7 + j) * chunkSize), data);
    assert.equal(stream.pixels(288, (7 + j) * chunkSize), undefined);
  }
});

test('only the last strip remains in memory and disposal releases every spare', t => {
  const { stream } = fixture(t);
  for (let i = 0; i < 5; i++) stream.retire(i * chunkSize, 0, Uint8Array.of(i));
  assert.equal(stream.pixels(0, 0), undefined);
  assert.deepEqual(stream.pixels(chunkSize, 0), Uint8Array.of(1));
  stream.dispose();
  assert.equal(stream.pixels(4 * chunkSize, 0), undefined);
  assert.throws(() => createTerrainStream(edge, () => {}, 0), RangeError);
});

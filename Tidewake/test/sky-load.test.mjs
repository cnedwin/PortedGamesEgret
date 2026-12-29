import { test } from 'node:test';
import assert from 'node:assert/strict';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { seaSky, prepareSky } = await import('../src/view/sea-sky.mjs');

test('incremental sky keeps every channel of all six full resolution faces', async () => {
  const expected = seaSky();
  const actual = await prepareSky();
  assert.equal(actual.mipmaps, true);
  assert.equal(actual.faces.length, 6);
  for (const [i, face] of actual.faces.entries()) {
    assert.equal(face.width, 416);
    assert.equal(face.height, 416);
    assert.deepEqual(face.data, expected.faces[i].data);
  }
});

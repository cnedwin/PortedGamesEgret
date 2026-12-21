import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { plates } = await import('../src/ui/insignia.mjs');

test('each action, lesson and chapter has a distinct crop in a complete transparent sheet', async () => {
  const names = new Set();
  let bytes = 0;
  for (const [sheet, { columns, size, names: crops }] of Object.entries(plates)) {
    const file = await readFile(new URL('../assets/insignia/' + sheet + '.webp', import.meta.url));
    bytes += file.length;
    assert.equal(file.toString('ascii', 8, 16), 'WEBPVP8X', sheet);
    assert.equal(file.readUInt32LE(4) + 8, file.length, sheet);
    assert.ok(file[20] & 16, 'alpha channel on ' + sheet);
    assert.equal(file.readUIntLE(24, 3) + 1, columns * size, sheet);
    assert.equal(file.readUIntLE(27, 3) + 1, Math.ceil(crops.length / columns) * size, sheet);
    for (const crop of crops) {
      assert.ok(!names.has(crop), crop);
      names.add(crop);
    }
  }
  assert.equal(names.size, 22);
  assert.ok(plates.deeds.names.includes('attack') && plates.deeds.names.includes('counter'));
  assert.ok(bytes <= 1100 * 1024, 'illustrations must fit their download budget');
});

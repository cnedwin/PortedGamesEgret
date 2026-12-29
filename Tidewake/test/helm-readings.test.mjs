import test from 'node:test';
import assert from 'node:assert/strict';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { layoutBitmapText } = await import('@egret/engine/bitmapfont');
const { createReadings, helmFont } = await import('../src/helm-readings.mjs');

function sample() {
  return {
    font: {
      base: 46, lineHeight: 69,
      glyph: id => ({ id, x: id, y: 0, width: 60, height: 69, page: 0 }),
    },
  };
}

test('course, yard, rig and both battery timers fit the helm alphabet in both languages', () => {
  const font = helmFont(sample());
  for (const text of ['↑0°', '右 120°', 'L 27°', 'R 9°', '帆角 -20°', '最佳 +19°', '帆量 74%',
    '1.6 m/s', '180 m', '船体 58/92', '帆况 97%', '左舷 2.1', '右舷 0.9', 'Port 1.7', 'Stbd 3.4',
    'Yard +29°', 'Aim -35°', 'Set 100%', 'Hull 83/92', 'Rig 100%']) {
    const line = layoutBitmapText(font, text);
    assert.equal(line.missing, 0, text);
    assert.deepEqual(line.lines.map(row => row.text), [text]);
  }
  assert.equal(layoutBitmapText(font, '1.0').width, layoutBitmapText(font, '8.9').width);
  assert.ok(layoutBitmapText(font, '1.0').width < layoutBitmapText(font, '100').width);
});

test('warming is single-flight, optional and cannot replace unsupported characters', async () => {
  let starts = 0;
  const game = {
    scope: { state: 'open' },
    async createGlyphFont({characters}) {
      starts++;
      assert.ok([...characters].length <= 64);
      assert.equal(new Set(characters).size, characters.length);
      return sample();
    },
  };
  const readings = createReadings(game, null);
  readings.warm();
  readings.warm();
  assert.equal(readings.draw('1.6 m/s'), false);
  await Promise.resolve();
  assert.equal(starts, 1);
  assert.equal(readings.draw('焰 300 m'), false);
  readings.end();
});

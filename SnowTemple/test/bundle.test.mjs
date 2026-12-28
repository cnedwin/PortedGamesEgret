import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkBundle } from '../tools/bundle-start.mjs';

test('the browser launch matches its sources, version and pinned Egret copy', async () => {
  const record = await checkBundle();
  assert(record.inputs.includes('src/ui/host.mjs'));
  assert(record.external.includes('@egret/engine/display'));
  assert(record.external.includes('@egret/engine/webgl2/world3d'));
  assert(!record.inputs.includes('vendor/engine/dist/web/world3d/WebGL2Renderer3D.js'));
  assert.ok(record.parts.filter(part => part.startup).length <= 3);
  for (const entry of ['src/view/journey-scene.mjs', 'src/rules/journey.mjs', 'test/journey-bot.mjs']) {
    assert.equal(record.parts.find(part => part.entry === entry)?.startup, false, entry);
  }
  assert(record.inputs.includes('test/bot.mjs'), 'The opt-in browser diagnostics remain available');
});

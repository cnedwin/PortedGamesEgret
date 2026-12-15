import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {instrumentEnginePlugin as engine} from './perf/engine-instrument.mjs';
import {instrumentEnginePlugin as spine} from './perf/spine-instrument.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const targets = {
  'vendor/engine/dist/web/platform/BrowserFrameLoop.js': ['engine.frame.cpu', 'engine.frame.render', 'backpressure?.('],
  'vendor/engine/dist/web/play/BrowserPlay.js': ['engine.ui.views', 'engine.ui.labels'],
  'vendor/engine/dist/web/platform/BrowserSemantics.js': ['engine.ui.semantics.projection'],
  'vendor/engine/dist/core/Engine.js': ['engine.frame.capture'],
  'vendor/engine/dist/web/webgl2/WebGL2Host.js': ['engine.webgl2.prepare.geometry', 'engine.webgl2.prepare.batch', 'engine.webgl2.draw'],
  'src/main.mjs': ['demo.frame.update', 'demo.spine.advance']
};
for (const [name, plugin] of [['engine', engine], ['spine', spine]]) {
  test(name+' profiler instruments the checked-in engine modules and game', () => {
    let load;
    plugin({root, backpressure:true}).setup({onLoad({filter}, callback) {
      load = path => filter.test(path) && callback({path});
    }});
    const expected = {...targets};
    if (plugin === spine) {
      expected['vendor/spine/dist/instance.js'] = ['spine.animation.update'];
      expected['vendor/spine/dist/display.js'] = ['spine.display.extract'];
      expected['vendor/engine/dist/web/platform/BrowserFrameLoop.js'] = [...expected['vendor/engine/dist/web/platform/BrowserFrameLoop.js'], '__lanternSpineQA.beforeRender()'];
    }
    for (const [path, labels] of Object.entries(expected)) {
      const result = load(root+path);
      for (const label of labels) assert.ok(result?.contents.includes(label), path+' missing '+label);
    }
  });
}

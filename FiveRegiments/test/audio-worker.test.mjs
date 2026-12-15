import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const { createScoreRenderer } = await import('../src/audio.mjs');
const { RATE, TRACKS } = await import('../src/audio-synthesis.mjs');
const { encodeWav } = await import('@egret/engine/kit');

test('the worker transfers bit-identical Egret WAV loops for every scene', async () => {
  const previous = globalThis.self;
  const messages = [];
  globalThis.self = {
    postMessage(data, transfers) {
      assert.deepEqual(transfers, [data.buffer]);
      messages.push(structuredClone(data, { transfer: transfers }));
      assert.equal(data.byteLength, 0);
    }
  };
  try {
    await import('../src/audio-worker.mjs');
    for (const [name, make] of Object.entries(TRACKS)) {
      self.onmessage({ data: name });
      assert.deepEqual(messages.shift(), encodeWav([make()], RATE));
    }
    assert.throws(() => self.onmessage({ data: 'toString' }), /Unknown score/);
  } finally {
    if (previous === undefined) delete globalThis.self;
    else globalThis.self = previous;
  }
});

test('a score renderer releases its module URL and worker after completion, error or disposal', async t => {
  const previous = globalThis.Worker;
  const workers = [], released = [];
  t.mock.method(URL, 'createObjectURL', () => 'blob:score-' + workers.length);
  t.mock.method(URL, 'revokeObjectURL', url => released.push(url));
  globalThis.Worker = class {
    constructor(url, opts) {
      assert.equal(opts.type, 'module');
      this.url = url;
      workers.push(this);
    }
    postMessage(name) { this.track = name; }
    terminate() { this.ended = true; }
  };
  const renderer = createScoreRenderer('/* module */');
  try {
    const air = renderer.render('air');
    const drums = renderer.render('drums');
    const court = renderer.render('court');
    assert.deepEqual(workers.map(w => w.track), ['air', 'drums', 'court']);
    const data = new Uint8Array(80);
    workers[1].onmessage({ data });
    assert.equal(await drums, data);
    workers[0].onerror({ preventDefault() {} });
    assert.equal(await air, null);
    assert.equal(renderer.render('air'), null, 'avoid retrying a blocked Worker');
    renderer.dispose();
    assert.equal(await court, null);
    workers[2].onmessage({ data });
    assert.deepEqual(released.sort(), workers.map(w => w.url));
    assert.ok(workers.every(w => w.ended));
  } finally {
    renderer.dispose();
    if (previous === undefined) delete globalThis.Worker;
    else globalThis.Worker = previous;
  }
});

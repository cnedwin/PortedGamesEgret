import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const { createScoreRenderer } = await import('../src/audio.mjs');
const { RATE, TRACKS } = await import('../src/audio-synthesis.mjs');
const { encodeWav } = await import('@egret/engine/kit');

test('transferred PCM produces bit-identical Egret WAV loops for every scene', async () => {
  const previous = globalThis.self;
  const previousWorker = globalThis.Worker;
  const messages = [];
  globalThis.self = {
    postMessage(data, transfers) {
      assert.ok(data instanceof Float32Array);
      assert.deepEqual(transfers, [data.buffer]);
      messages.push(structuredClone(data, { transfer: transfers }));
      assert.equal(data.byteLength, 0);
    }
  };
  globalThis.Worker = class {
    postMessage(name) {
      self.onmessage({ data: name });
      this.onmessage({ data: messages.shift() });
    }
    terminate() {}
  };
  const renderer = createScoreRenderer('/* module */');
  try {
    await import('../src/audio-worker.mjs');
    for (const [name, make] of Object.entries(TRACKS)) {
      const bytes = await renderer.render(name);
      assert.ok(bytes instanceof Uint8Array);
      assert.deepEqual(bytes, encodeWav([make()], RATE));
    }
    assert.throws(() => self.onmessage({ data: 'toString' }), /Unknown score/);
  } finally {
    renderer.dispose();
    if (previousWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = previousWorker;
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
    const data = new Float32Array([0, -0.4, 0.2]);
    workers[1].onmessage({ data });
    assert.deepEqual(await drums, encodeWav([data], RATE));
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

test('a long loop yields during encoding and can be cancelled after the worker exits', async () => {
  const previous = globalThis.Worker;
  const previousScheduler = globalThis.scheduler;
  let ended = false, yields = 0;
  globalThis.Worker = class {
    postMessage() { this.onmessage({ data: new Float32Array(256000) }); }
    terminate() { ended = true; }
  };
  const renderer = createScoreRenderer('/* module */');
  globalThis.scheduler = {
    async yield() {
      assert.ok(ended);
      yields++;
      renderer.dispose();
    }
  };
  try {
    assert.equal(await renderer.render('drums'), null);
    assert.equal(yields, 1);
  } finally {
    renderer.dispose();
    if (previousScheduler === undefined) delete globalThis.scheduler;
    else globalThis.scheduler = previousScheduler;
    if (previous === undefined) delete globalThis.Worker;
    else globalThis.Worker = previous;
  }
});

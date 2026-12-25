import test from 'node:test';
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { createPreparationController, registerPackWorker } from '../browser/preparation-controller.mjs';

test('preparation is a single cancellable job with independently visible progress', async () => {
  let finish;
  const seen = [];
  const controller = createPreparationController({
    prepare: ({ signal, report }) => new Promise((resolve, reject) => {
      finish = resolve;
      report({ phase: 'downloading', done: 7, total: 10 });
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    }),
    changed: state => seen.push(state.phase)
  });
  const running = controller.start();
  assert.deepEqual(controller.state, { phase: 'downloading', done: 7, total: 10 });
  assert.equal(await controller.start(), false);
  controller.cancel();
  assert.equal(await running, false);
  assert.equal(controller.state.phase, 'cancelled');
  finish({ id: 'late' });
  const retry = controller.start('local file');
  finish({ id: 'ready' });
  assert.deepEqual(await retry, { id: 'ready' });
  assert.equal(controller.state.phase, 'ready');
  assert(seen.includes('cancelled'));
});

test('preparation failure can be retried and completion does not conceal a failure', async () => {
  let calls = 0;
  const controller = createPreparationController({ prepare: async ({ report }) => {
    if (++calls === 1) throw Error('file unavailable');
    report({ phase: 'validating' });
    return { id: 'ok' };
  } });
  assert.equal(await controller.start(), false);
  assert.equal(controller.state.phase, 'error');
  assert.match(controller.state.error, /file unavailable/);
  assert.deepEqual(await controller.start(), { id: 'ok' });
  assert.equal(controller.state.phase, 'ready');
});

const flush = () => new Promise(resolve => setImmediate(resolve));

test('a worker module disconnect retries registration while the original archive keeps progressing', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let downloads = 0, attempts = 0, job, finish;
  const controller = createPreparationController({ prepare: async ({signal, report}) => {
    job = signal;
    const pack = new Promise(resolve => { downloads++; finish = resolve; });
    const worker = registerPackWorker(async () => {
      if (++attempts === 1) throw TypeError('Failed to register a ServiceWorker: ServiceWorker cannot be started');
      report({ phase:'downloading', done:7, total:10 });
      return 'registered';
    }, signal, pack);
    return Promise.all([worker, pack]);
  }});
  const result = controller.start();
  await flush();
  t.mock.timers.tick(600);
  await flush();
  assert.equal(controller.state.done, 7);
  assert.equal(job.aborted, false);
  assert.equal(getEventListeners(job, 'abort').length, 0);
  finish('validated');
  assert.deepEqual(await result, ['registered','validated']);
  assert.equal(downloads, 1);
  assert.equal(attempts, 2);
});

test('after two retries, a persistent network failure lets the single archive finish before showing retry', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let attempts = 0, job, finish;
  const controller = createPreparationController({ prepare: ({signal}) => {
    job = signal;
    const pack = new Promise(resolve => { finish = resolve; });
    return registerPackWorker(() => {
      attempts++;
      throw new DOMException('network unavailable', 'NetworkError');
    }, signal, pack);
  }});
  const result = controller.start();
  for (const delay of [600,1800,60000]) { await flush(); t.mock.timers.tick(delay); }
  assert.equal(attempts, 3);
  assert.equal(controller.pending, true);
  assert.equal(job.aborted, false);
  finish('validated');
  assert.equal(await result, false);
  assert.equal(controller.state.error, 'network unavailable');
  assert.equal(getEventListeners(job, 'abort').length, 0);
});

test('worker retry cancellation releases the delay and never launches another request', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const request = new AbortController();
  let attempts = 0;
  const result = registerPackWorker(() => {
    attempts++;
    throw TypeError('Failed to fetch');
  }, request.signal, Promise.resolve());
  await flush();
  request.abort(Error('user cancelled'));
  await assert.rejects(result, error => error === request.signal.reason);
  t.mock.timers.tick(60000);
  assert.equal(getEventListeners(request.signal, 'abort').length, 0);
  assert.equal(attempts, 1);
});

test('worker permission, policy and permanent script errors never retry', async () => {
  for (const error of [
    new DOMException('denied', 'SecurityError'), new DOMException('denied', 'NotAllowedError'),
    TypeError('Failed to fetch script: HTTP 404'), TypeError('Unsupported MIME type'),
    TypeError('ServiceWorker script evaluation failed'), Error('application failure')
  ]) {
    let attempts = 0;
    const controller = createPreparationController({ prepare: ({signal}) =>
      registerPackWorker(() => { attempts++; throw error; }, signal, Promise.resolve())
    });
    assert.equal(await controller.start(), false);
    assert.equal(attempts, 1);
    if (error instanceof DOMException) assert.equal(controller.state.blocked, 'service');
    else assert.equal(controller.state.error, error.message);
  }
});

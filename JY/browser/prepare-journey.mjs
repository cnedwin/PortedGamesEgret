import { findHostedPack } from './hosted-pack.mjs';
import { importGamePack, openPackStore, prepareHostedStore } from './pack-import.mjs';
import { createPreparationController, registerPackWorker, requirePackSupport, withPackAccess } from './preparation-controller.mjs';

async function checkPack(store) {
  const { createPackData } = await import('./pack-data.mjs');
  const pack = await createPackData(store);
  pack.dispose?.();
}

function prepare(source, signal, report) {
  const options = { signal, onProgress: progress => report(progress.phase === 'complete' ? { phase: 'initializing' } : progress), validate: checkPack };
  const preparePack = async () => {
    let pack;
    if (!source) {
      // Recheck storage after acquiring the cross-tab lock; do not replace an active generation until validated.
      const cached = await withPackAccess('storage', openPackStore);
      if (cached) {
        await cached.warm?.('core', options);
        return cached;
      }
      const hosted = await findHostedPack(signal);
      if (!hosted) throw Error('站點未提供線上資料，請從本機匯入。');
      pack = await prepareHostedStore(hosted, options);
    } else pack = await importGamePack(source, options);
    navigator.serviceWorker.controller?.postMessage({ type: 'pack-replaced' });
    return pack;
  };
  return navigator.locks ? navigator.locks.request('ported-games-egret:jy:prepare', { signal }, preparePack) : preparePack();
}

async function readyWorker(registration, signal) {
  const pending = registration.installing ?? registration.waiting;
  const subscription = new AbortController();
  const updated = pending && new Promise((resolve, reject) => {
    function checkState() {
      if (pending.state === 'activated') resolve();
      else if (pending.state === 'redundant') reject(Error('遊戲服務啟動失敗。'));
    }
    pending.addEventListener('statechange', checkState, { signal: subscription.signal });
    checkState();
  });
  let timer;
  try {
    await Promise.race([
      Promise.all([navigator.serviceWorker.ready, updated]),
      new Promise((_, reject) => { timer = setTimeout(() => reject(Error('遊戲服務啟動逾時。')), 12000); }),
      new Promise((_, reject) => {
        if (signal.aborted) reject(signal.reason);
        else signal.addEventListener('abort', () => reject(signal.reason), { once: true, signal: subscription.signal });
      })
    ]);
  } finally {
    clearTimeout(timer);
    subscription.abort();
  }
}

async function prepareOfflineClient(worker, signal, report) {
  const { port1, port2 } = new MessageChannel();
  let timer, cancel;
  try {
    await new Promise((resolve, reject) => {
      let previous = -1;
      cancel = () => { port1.postMessage('cancel'); reject(signal.reason); };
      function watch() {
        clearTimeout(timer);
        timer = setTimeout(() => {
          port1.postMessage('cancel');
          reject(Error('離線資料下載逾時。'));
        }, 60000);
      }
      signal.addEventListener('abort', cancel, { once: true });
      port1.onmessage = ({ data }) => {
        if (data.phase === 'error') return reject(Error(data.error));
        if (data.phase === 'complete') return resolve();
        watch();
        const percent = Math.floor(data.done * 100 / data.total);
        if (percent !== previous) { previous = percent; report(data); }
      };
      watch();
      worker.postMessage({ type: 'offline-client' }, [port2]);
    });
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
    port1.close();
  }
}

// Start verification alongside the native title's module graph. The same job
// survives an early UI mount, a slow network or a change to local import.
let notify;
export function onPreparationChange(handler) {
  notify = handler;
  notify(controller.state);
}
export const controller = createPreparationController({
  changed(state) {
    globalThis.egretLaunch?.stage('assets', state.ratio ?? 0);
    notify?.(state);
  },
  async prepare({ source, signal, report }) {
    requirePackSupport();
    const worker = new URL('../browser-sw.mjs', import.meta.url);
    const pendingPack = prepare(source, signal, report);
    const [registration, pack] = await Promise.all([
      registerPackWorker(() => navigator.serviceWorker.register(worker, { type: 'module', updateViaCache: 'none' }), signal, pendingPack),
      pendingPack
    ]);
    signal.throwIfAborted();
    const offline = new URLSearchParams(location.search).get('offline') === '1';
    if (offline) await pack.cacheAll?.({ signal, onProgress: report });
    report({ phase: 'worker' });
    await withPackAccess('service', () => readyWorker(registration, signal));
    signal.throwIfAborted();
    if (offline) await prepareOfflineClient(registration.active, signal, report);
    signal.throwIfAborted();
    return pack;
  }
});

export const firstPreparation = controller.start();

export function enterRuntime(pack) {
  const target = new URL('../play/', import.meta.url);
  target.search = location.search;
  target.searchParams.delete('offline');
  if (!['title', 'preview', 'play'].some(key => target.searchParams.has(key))) target.searchParams.set('title', '1');
  target.searchParams.set('pack', pack.id);
  location.replace(target);
}

// Before the selector subscribes, a verified pack can go straight to the
// playable title. Once subscribed, the selector owns every transition so
// preparation never interrupts settings, import, cancellation or retry.
export let entering = false;
firstPreparation.then(pack => {
  if (pack && !notify) {
    entering = true;
    enterRuntime(pack);
  }
});

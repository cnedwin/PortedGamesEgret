import { maxArchiveBytes } from './pack-format.mjs';

const manifestUrl = new URL('../data/full-game.json', import.meta.url);
const requestOptions = { credentials: 'omit', redirect: 'error' };

export async function findHostedPack(signal) {
  // Keep one ordinary controller alive throughout both the fetch and body read.
  // In WebKit, cancellation of a held manifest was not reliable with an inline composite signal.
  const request = new AbortController();
  const forwardAbort = () => request.abort(signal?.reason);
  if (signal?.aborted) forwardAbort();
  else signal?.addEventListener('abort', forwardAbort, { once: true });
  const timer = setTimeout(() => request.abort(new DOMException('Game data request timed out.', 'TimeoutError')), 8000);
  try {
    request.signal.throwIfAborted();
    const response = await fetch(manifestUrl, {
      ...requestOptions, cache: 'no-cache', signal: request.signal,
    });
    request.signal.throwIfAborted();
    if (response.status === 404) return;
    if (!response.ok) throw Error('暂时无法获取在线游戏数据。');

    const { version, enabled, archive, bytes } = (await response.json()) ?? {};
    request.signal.throwIfAborted();
    if (version === 1 && enabled === false) return;
    if (version !== 1 || (enabled !== undefined && enabled !== true) || typeof archive !== 'string' || !archive
      || !Number.isSafeInteger(bytes) || bytes < 1 || bytes > maxArchiveBytes) {
      throw Error('在线游戏数据的配置有误。');
    }
    const url = new URL(archive, manifestUrl);
    const sameOriginHttp = url.protocol === 'http:' && url.origin === manifestUrl.origin;
    if ((url.protocol !== 'https:' && !sameOriginHttp)
      || url.username || url.password || url.hash || !/\.7z$/i.test(url.pathname)) {
      throw Error('在线游戏数据的地址无效。');
    }
    return { url, bytes };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

// The two sites publish the same immutable archive. Never build a secondary
// request from a custom manifest URL or forward the player's query string.
const publicArchive = 'https://egret.com/Demo/JY/data/jy-original.7z';
const alternateArchive = 'https://cnedwin.github.io/PortedGamesEgret/JY/data/jy-original.7z';
const archiveIntegrity = 'sha256-mgkZlFMCjNX8F5dxLvulsNPUB+EZD9ISuh+XByKiEHw=';

async function readArchive(url, bytes, signal, report, extra) {
  const response = await fetch(url, { ...requestOptions, cache: 'no-store', signal, ...extra });
  if (!response.ok || !response.body) throw Error('暂时无法下载在线游戏数据。');

  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  const cancelRead = () => { void reader.cancel().catch(() => {}); };
  signal?.addEventListener('abort', cancelRead, { once: true });
  try {
    signal?.throwIfAborted();
    while (true) {
      const { value, done } = await reader.read();
      signal?.throwIfAborted();
      if (done) break;
      if (!value.byteLength) continue;
      received += value.byteLength;
      if (received > bytes) throw Error('下载的文件大小与游戏数据配置不符。');
      chunks.push(value);
      report(received);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    signal?.removeEventListener('abort', cancelRead);
    reader.releaseLock();
  }
  if (received !== bytes) throw Error('在线游戏数据下载不完整。');
  return new Blob(chunks, { type: 'application/x-7z-compressed' });
}

export async function downloadHostedPack({ url, bytes }, { signal, onProgress }) {
  signal?.throwIfAborted();
  onProgress({ phase: 'downloading', done: 0, total: bytes });
  // Keep the percentage monotonic across transfers and avoid rebuilding
  // the native screen for each stream chunk.
  let percent = 0;
  const report = done => {
    const next = Math.floor(done / bytes * 100);
    if (next > percent) {
      percent = next;
      onProgress({ phase: 'downloading', done, total: bytes });
    }
  };
  if (url?.href !== publicArchive || bytes !== 37440245 ||
      globalThis.location?.origin !== 'https://egret.com' || !location.pathname.startsWith('/Demo/JY/') ||
      globalThis.navigator?.connection?.saveData || !('integrity' in Request.prototype)) {
    return readArchive(url, bytes, signal, report);
  }

  // Start just one verified backup on a broken connection or a sustained
  // slow transfer. A failed or stale backup cannot terminate a healthy read.
  const local = new AbortController(), backup = new AbortController();
  let begin, watch, idle, deadline, received = 0, last = 0;
  const requested = new Promise(resolve => { begin = resolve; });
  const cancel = () => { local.abort(signal?.reason); backup.abort(signal?.reason); begin(); };
  signal?.addEventListener('abort', cancel, { once: true });
  function checkSpeed() {
    if (received - last < 1024 * 1024) { begin(); return; }
    last = received;
    watch = setTimeout(checkSpeed, 6000);
  }
  function resetIdle() {
    clearTimeout(idle);
    idle = setTimeout(() => local.abort(new DOMException('Game data stalled.', 'TimeoutError')), 35000);
  }
  try {
    signal?.throwIfAborted();
    resetIdle();
    watch = setTimeout(checkSpeed, 6000);
    const primary = readArchive(url, bytes, local.signal, done => {
      received = done;
      resetIdle();
      report(done);
    }).catch(error => { begin(); throw error; });
    const alternate = requested.then(() => {
      clearTimeout(watch);
      backup.signal.throwIfAborted();
      if (navigator.connection?.saveData) throw Error('Save-Data');
      deadline = setTimeout(() => backup.abort(), 90000);
      // Fetch verifies the full response against this digest before exposing
      // bytes. Keep both reads independent, without mixing partial archives.
      return readArchive(alternateArchive, bytes, backup.signal, report, {
        integrity: archiveIntegrity, mode: 'cors', referrerPolicy: 'no-referrer',
      });
    });
    return await Promise.any([primary, alternate]);
  } catch (error) {
    signal?.throwIfAborted();
    throw error.errors?.[0] ?? error;
  } finally {
    clearTimeout(watch);
    clearTimeout(idle);
    clearTimeout(deadline);
    signal?.removeEventListener('abort', cancel);
    cancel();
  }
}

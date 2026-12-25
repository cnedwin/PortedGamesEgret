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
    validateOfficialArchive(url, bytes);
    return { url, bytes };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

// Only the bundled public pack is pinned. Other hosts can provide their own manifests.
const archiveBytes = 37440245;
const archiveDigest = '9a09199453028cd5fc1797712efba5b0d3d407e1190fd212ba1f970722a2107c';

function validateOfficialArchive(url, bytes) {
  const site = globalThis.location;
  if ((site?.origin === 'https://egret.com' || site?.origin === 'https://www.egret.com') &&
      (site.pathname === '/Demo/JY' || site.pathname.startsWith('/Demo/JY/'))) {
    const official = site.origin + '/Demo/JY/data/jy-original.7z';
    if (url?.href !== official || bytes !== archiveBytes) throw Error('在线游戏数据的配置有误。');
    return official;
  }
}

async function readBody(response, signal, append) {
  const reader = response.body.getReader();
  const cancelRead = () => { void reader.cancel().catch(() => {}); };
  signal?.addEventListener('abort', cancelRead, { once: true });
  try {
    signal?.throwIfAborted();
    while (true) {
      const { value, done } = await reader.read();
      signal?.throwIfAborted();
      if (done) break;
      if (value.byteLength) append(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    signal?.removeEventListener('abort', cancelRead);
    reader.releaseLock();
  }
}

// Range requests cannot use Fetch integrity for the whole archive. Check the
// assembled bytes before reporting completion or handing anything to 7-Zip.
async function readOfficialArchive(url, signal, report) {
  const data = new Uint8Array(archiveBytes);
  let received = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    signal?.throwIfAborted();
    const request = new AbortController();
    const cancel = () => request.abort(signal.reason);
    signal?.addEventListener('abort', cancel, { once: true });
    let idle, retryable = true;
    const watch = () => {
      clearTimeout(idle);
      idle = setTimeout(() => request.abort(new DOMException('Game data stalled.', 'TimeoutError')), 15000);
    };
    try {
      watch();
      const response = await fetch(url, {
        ...requestOptions, mode: 'same-origin', cache: 'no-store', signal: request.signal,
        headers: received ? { Range: 'bytes=' + received + '-' } : undefined,
      });
      if (response.status === 200) {
        // Servers that ignore Range return the entire file. Never append it to a prefix.
        received = 0;
      } else if (response.status !== 206 || !received ||
          response.headers.get('Content-Range') !== 'bytes ' + received + '-' + (archiveBytes - 1) + '/' + archiveBytes) {
        retryable = response.status >= 500;
        throw Error('在线游戏数据续传响应无效。');
      }
      if (!response.body) throw Error('暂时无法下载在线游戏数据。');
      await readBody(response, request.signal, chunk => {
        if (chunk.byteLength > data.length - received) {
          retryable = false;
          throw Error('下载的文件大小与游戏数据配置不符。');
        }
        data.set(chunk, received);
        received += chunk.byteLength;
        watch();
        if (received < data.length) report(received);
      });
      if (received !== data.length) throw Error('在线游戏数据下载不完整。');
      break;
    } catch (error) {
      signal?.throwIfAborted();
      if (!retryable || attempt === 2 || received === data.length) throw request.signal.reason ?? error;
    } finally {
      clearTimeout(idle);
      signal?.removeEventListener('abort', cancel);
      request.abort();
    }
  }
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  signal?.throwIfAborted();
  if (Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('') !== archiveDigest) {
    throw Error('在线游戏数据校验失败，请重新下载。');
  }
  report(data.length);
  signal?.throwIfAborted();
  return new Blob([data], { type: 'application/x-7z-compressed' });
}

export async function downloadHostedPack({ url, bytes }, { signal, onProgress }) {
  signal?.throwIfAborted();
  onProgress({ phase: 'downloading', done: 0, total: bytes });
  // Keep progress monotonic even when a server restarts the transfer.
  let percent = 0;
  const report = done => {
    const next = Math.floor(done / bytes * 100);
    if (next > percent) {
      percent = next;
      onProgress({ phase: 'downloading', done, total: bytes });
    }
  };
  const official = validateOfficialArchive(url, bytes);
  if (official) return readOfficialArchive(official, signal, report);

  const response = await fetch(url, { ...requestOptions, cache: 'no-store', signal });
  if (!response.ok || !response.body) throw Error('暂时无法下载在线游戏数据。');
  const chunks = [];
  let received = 0;
  await readBody(response, signal, chunk => {
    received += chunk.byteLength;
    if (received > bytes) throw Error('下载的文件大小与游戏数据配置不符。');
    chunks.push(chunk);
    report(received);
  });
  if (received !== bytes) throw Error('在线游戏数据下载不完整。');
  return new Blob(chunks, { type: 'application/x-7z-compressed' });
}

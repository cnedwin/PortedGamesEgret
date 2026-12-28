// Full public client prefetch is opt-in. Normal play uses read-through caching.
// The title owns a cancellable MessagePort and the worker resolves Pages GLBs.
import { sha256 } from './group-store.mjs';
import { clientGeneration } from './offline-generation.mjs';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
async function hash(path, bytes) {
  const text = /\.(?:m?js|html|css|json|md)$/.test(path);
  return sha256(text ? encoder.encode(decoder.decode(bytes).replaceAll('\r\n','\n')) : bytes);
}

export async function cacheClient(port, root, publicCache, shippedFetch) {
  const job = new AbortController();
  const { signal } = job;
  const options = { signal, mode: 'same-origin', credentials: 'omit', redirect: 'error', cache: 'no-cache' };
  port.onmessage = () => job.abort();
  try {
    const response = await fetch(new URL('data/offline-client.json', root), options);
    if (!response.ok) throw Error('无法加载离线清单。');
    const bytes = await response.arrayBuffer();
    if (await sha256(bytes) !== clientGeneration) throw Error('离线清单版本不符，请刷新后重试。');
    const files = JSON.parse(decoder.decode(bytes));
    const cache = await publicCache();
    let cursor = 0, done = 0;
    async function next() {
      while (cursor < files.length) {
        signal.throwIfAborted();
        const [path, digest] = files[cursor++];
        const url = new URL(path,root);
        const existing = await cache.match(url);
        if (!existing || await hash(path, await existing.arrayBuffer()) !== digest) {
          const fresh = path.startsWith('web/') ? await shippedFetch(path.slice(4), options) : await fetch(url, options);
          if (fresh.status !== 200) throw Error('离线资源不可用：' + path);
          const body = await fresh.arrayBuffer();
          if (await hash(path, body) !== digest) throw Error('离线资源校验失败：' + path);
          const headers = new Headers(fresh.headers);
          for (const key of ['Content-Encoding','Content-Length','Vary']) headers.delete(key);
          await cache.put(url,new Response(body,{headers}));
        }
        port.postMessage({ phase:'saving', done:++done, total:files.length });
      }
    }
    await Promise.all([next(),next()]);
    port.postMessage({ phase:'complete' });
  } catch(error) {
    job.abort();
    port.postMessage({ phase:'error', error:String(error.message ?? error) });
  } finally { port.close(); }
}

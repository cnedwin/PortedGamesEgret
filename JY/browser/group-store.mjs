// One reader for the browser service worker, CLI verifier and Node fixtures.
// The pinned manifest owns both each digest and all offsets. No pack selects
// its own paths or inflate sizes, including a pack recovered from IndexedDB.
import { inflateSync } from '../third-party/fflate/index.js';
import { generation } from './hosted-generation.mjs';
import { checkPackEntries, normalizedPath } from './pack-format.mjs';

const decoder = new TextDecoder();
export async function sha256(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, '0')).join('');
}

export async function parseHostedIndex(bytes) {
  if (await sha256(bytes) !== generation) throw Error('游戏资料索引版本不符，请重新加载页面。');
  return JSON.parse(decoder.decode(bytes));
}

export function groupFile(name, group) {
  if (!/^[a-z0-9-]+$/.test(name) || !/^[0-9a-f]{64}$/.test(group.hash)) throw Error('无效的资料分组。');
  return name + '-' + group.hash.slice(0, 16) + '.jyg';
}

export async function checkGroup(bytes, group) {
  return bytes?.byteLength === group.bytes && await sha256(bytes) === group.hash;
}

export function createGroupStore(index, load, { id = generation, memoryLimit = 8 * 1024 ** 2 } = {}) {
  const directory = new Map(), groups = new Map();
  for (const [name, group] of Object.entries(index.groups)) {
    let offset = 0;
    for (const [path, size] of group.files) {
      if (directory.has(path)) throw Error('资料索引重复。');
      directory.set(path, { name, path, size, offset });
      offset += size;
    }
    groups.set(name, { ...group, name, rawBytes: offset });
  }
  const paths = Object.freeze([...directory.keys()].filter(path => !path.startsWith('@')).sort());
  if (checkPackEntries(paths.map(path => directory.get(path))) !== index.bytes) throw Error('资料索引不完整。');

  // Requests for a hundred tiles share a single in-flight transfer and decode.
  // Keep large out-of-region packs out of memory once the new region is active.
  let resident = 0, active = 0;
  const cache = new Map(), pending = new Map(), queue = [];
  async function unpack(group, options) {
    if (active >= 3) await new Promise(resolve => queue.push(resolve));
    else active++;
    try {
      options?.signal?.throwIfAborted();
      const compressed = await load(group, options);
      const data = inflateSync(compressed, { out: new Uint8Array(group.rawBytes) });
      if (data.byteLength !== group.rawBytes) throw Error('资料分组解压尺寸不符。');
      cache.set(group.name, data);
      resident += data.byteLength;
      while (cache.size > 1 && resident > memoryLimit) {
        const [key, bytes] = cache.entries().next().value;
        resident -= bytes.byteLength;
        cache.delete(key);
      }
      return data;
    } finally {
      if (queue.length) queue.shift()();
      else active--;
    }
  }
  function obtain(name, options) {
    const data = cache.get(name);
    if (data) {
      cache.delete(name);
      cache.set(name, data);
      return Promise.resolve(data);
    }
    const prior = pending.get(name);
    if (prior) {
      // Cancelling one tab's speculative request must not cancel an ordinary
      // read in another tab. Retry only when the speculative owner cancelled.
      if (options?.signal || !prior.signal) return prior.result;
      return prior.result.catch(error => {
        if (prior.signal.aborted) return obtain(name);
        throw error;
      });
    }
    const group = groups.get(name);
    if (!group) throw Error('找不到资料分组。');
    const result = unpack(group, options).finally(() => pending.delete(name));
    pending.set(name, { result, signal: options?.signal });
    return result;
  }

  async function raw(key) {
    const entry = directory.get(key);
    if (!entry) return;
    const data = await obtain(entry.name);
    return data.subarray(entry.offset, entry.offset + entry.size);
  }

  let frames;
  async function interior() {
    frames ??= JSON.parse(decoder.decode(await raw('@frames')));
    return frames;
  }
  async function tiles() {
    const files = new Map(), offsets = new Map();
    for (const frame of await interior()) {
      const [id, , , , , dx, dy] = frame;
      files.set(id, frame);
      offsets.set(id, { dx, dy });
    }
    return { files, offsets, type: 'image/png', async image(id) {
      const frame = files.get(id);
      if (!frame) return;
      const [, key, begin, size, expected] = frame;
      const bytes = await raw(key);
      return inflateSync(bytes.subarray(begin, begin + size), { out: new Uint8Array(expected) });
    } };
  }

  // The playable client obtains only the requested tile records. Offline
  // diagnostics can still recover the exact original ZIP, including its index.
  async function read(path) {
    const key = normalizedPath(path);
    if (!key || key.startsWith('@')) return;
    const data = await raw(key);
    if (key !== 'resource/smap.zip') return data;
    const archive = data.slice();
    const parts = new Map();
    for (const [, name, begin, size, , , , offset] of await interior()) {
      if (!parts.has(name)) parts.set(name, await raw(name));
      archive.set(parts.get(name).subarray(begin, begin + size), offset);
    }
    return archive;
  }

  return Object.freeze({
    id, kind: 'groups', paths, size: index.bytes, saveIdentity: index.saveIdentity,
    list: (prefix = '') => paths.filter(path => path.startsWith(prefix.toLowerCase())),
    read, tiles,
    async tables() { return JSON.parse(decoder.decode(await raw('@tables'))); },
    async file(path) { const data = await read(path); return data && new Blob([data]); },
    async warm(name, options) { await obtain(name, options); },
    async cacheAll({ signal, onProgress } = {}) {
      // An explicit download for offline use. Bound concurrency and decode
      // one group at a time. Already cached groups are verified and reused.
      const total = [...groups.values()].reduce((sum, group) => sum + group.bytes, 0);
      let done = 0;
      const report = current => onProgress?.({ phase: 'downloading', done: done + current, total });
      for (const group of groups.values()) {
        signal?.throwIfAborted();
        await obtain(group.name, { signal, onProgress: event => report(event.done) });
        done += group.bytes;
        report(0);
      }
    },
    stats() { return { resident, active, pending: pending.size, cached: [...cache.keys()] }; },
  });
}

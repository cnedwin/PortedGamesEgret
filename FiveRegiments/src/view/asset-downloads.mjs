// Warm only the exact title asset dependencies. The first real reader consumes the
// in-flight buffer; we do not retain a second copy of decoded scene assets.
const records = [];
const profiling = typeof location !== 'undefined' && new URLSearchParams(location.search).has('startup-profile');
export const startupTrace = records;
export async function startupSpan(phase, name, operation) {
  if (!profiling) return operation();
  const start = performance.now();
  try { return await operation(); }
  finally { records.push({ phase, name: String(name), start, end: performance.now() }); }
}
export function createAssetDownloads(fetcher = globalThis.fetch.bind(globalThis)) {
  const warming = new Map();
  // All 34 title dependencies can be requested before the first model is
  // decoded. Hold each slot through EOF, not just until headers arrive.
  const waiting = [];
  let active = 0;
  const transfer = url => startupSpan('download', url, async () => {
    const response = await fetcher(url);
    return { ok: response.ok, status: response.status, type: response.headers.get('Content-Type') ?? '',
      bytes: response.ok ? await response.arrayBuffer() : null };
  });
  async function download(url, retry = true) {
    if (active < 6) ++active;
    else await new Promise(resolve => waiting.push(resolve));
    try {
      const asset = await transfer(url);
      if (!retry || (asset.status !== 408 && asset.status < 500)) return asset;
    } catch (error) {
      if (!retry || !(error instanceof TypeError)) throw error;
    } finally {
      if (waiting.length) waiting.shift()();
      else --active;
    }
    // If a whole HTTP/2 connection was reset, let the other queued files
    // proceed first. Reuse the exact asset URL and the normal packed loader.
    return download(url, false);
  }
  return {
    warm(urls) {
      for (const url of urls) {
        const key = String(url);
        if (warming.has(key)) continue;
        const promise = download(key);
        warming.set(key, promise);
        // A failed speculative request never blocks a subsequent real read.
        const evict = () => { if (warming.get(key) === promise) warming.delete(key); };
        promise.then(value => { if (!value.ok) evict(); }, evict);
      }
    },
    read(url) {
      const key = String(url), warm = warming.get(key);
      if (!warm) return download(key);
      warming.delete(key);
      return warm;
    },
    get pending() { return warming.size; }
  };
}
export const assetDownloads = createAssetDownloads();
export function titleAssetUrls(base, { look, layout }, order, regiments, quality) {
  const paths = [
    'skies/' + look.sky + '.jpg',
    ...['diff', 'nor', 'arm'].map(map => 'materials/' + look.ground.material + '_' + map + '.jpg'),
    ...order.flatMap(id => ['motion/' + id + '.json', 'motion/' + id + '.bin'])
  ];
  if (['low', 'medium', 'high'].includes(quality)) {
    const props = quality === 'low' ? 'low' : quality === 'medium' ? 'mid' : 'high';
    const characters = quality === 'high' ? 'mid' : 'low';
    // Start one real actor before the scenery queue. The first actor can
    // compile the shared skin and equipment variants while the rest arrive.
    if (order.length) paths.unshift('characters/' + order[0] + '-' + characters + '.glb');
    for (const id of new Set(layout.map(item => item.prop))) paths.push('props/' + id + '-' + props + '.glb');
    for (const id of order) {
      paths.push('characters/' + id + '-' + characters + '.glb');
      if (regiments[id].horse) paths.push('characters/horse-' + characters + '.glb');
    }
  }
  return [...new Set(paths)].map(path => new URL(path, base));
}

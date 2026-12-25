// A service worker can fulfil the first script with a zero transferSize.
// A fast or missing sample must never disable recovery of a later stalled pack.
export function snowAssetRoute(request, env = globalThis) {
  if (env.location.origin !== 'https://egret.com' || env.navigator?.connection?.saveData) return request;
  const script = env.location.origin + '/Demo/SnowTemple/bundle/start.mjs';
  let slow;
  return (input, init, file) => {
    if (!file?.integrity || file.compressed < 256 * 1024 || !file.url.pathname.endsWith('.pack')) {
      return request(input, init, file);
    }
    slow ??= env.performance?.getEntriesByType?.('resource').some(r =>
      r.name.split('?')[0] === script && r.duration > 800 && r.transferSize / r.duration < 750);
    return request(input, init, slow ? { ...file, early: true } : file);
  };
}

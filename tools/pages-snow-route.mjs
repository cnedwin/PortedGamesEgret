// Inlined only on the published Snow Temple page. A slow first module is a
// signal to try the verified static copy, never to defer the local request.
export function snowAssetRoute(request, hashes, env = globalThis) {
  if (env.location.origin !== 'https://egret.com' || env.navigator?.connection?.saveData ||
      !env.AbortSignal?.any || !('integrity' in env.Request.prototype)) return request;
  const root = '/Demo/SnowTemple/';
  const backup = 'https://cnedwin.github.io/PortedGamesEgret/SnowTemple/';
  let slow;
  return async (input, init) => {
    if (!(input instanceof env.Request) || input.method !== 'GET') return request(input, init);
    const url = new URL(input.url);
    if (url.origin !== env.location.origin || !url.pathname.startsWith(root)) return request(input, init);
    const file = url.pathname.slice(root.length);
    if (!Object.hasOwn(hashes, file)) return request(input, init);
    slow ??= env.performance.getEntriesByType('resource').some(r =>
      r.name.split('?')[0] === url.origin + root + 'bundle/start.mjs' &&
      r.transferSize > 0 && r.duration > 800 && r.transferSize / r.duration < 750);
    if (!slow) return request(input, init);

    // Start locally. Keep its streaming body intact if Pages is unreachable,
    // out of date, or slower. Never forward request headers or query strings.
    const local = new AbortController(), remote = new AbortController();
    const signal = init?.signal ?? input.signal;
    const source = request(input, { ...init, signal: env.AbortSignal.any([signal, local.signal]) });
    let timer, deadline, probe;
    let fromBackup = false;
    const alternate = new Promise(resolve => {
      timer = setTimeout(() => {
        const integrity = hashes[file];
        const target = new URL(file, backup);
        target.searchParams.set('v', integrity.slice(7, 23));
        resolve(request(target, {
          integrity, mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
          signal: env.AbortSignal.any([signal, remote.signal])
        }).then(r => {
          if (r.status !== 200) return source;
          fromBackup = true;
          return r;
        }, () => source));
      }, 300);
    });
    const ready = source.then(async r => {
      if (!r.ok) return alternate;
      // Drain the probe without making another materialized copy. Stop probing
      // once the time budget ends so the game can stream the local body.
      probe = r.clone().body.getReader();
      while (!(await probe.read()).done) { /* discard */ }
      return r;
    }).catch(error => {
      if (signal.aborted) throw error;
      return alternate;
    });
    const bound = new Promise(resolve => { deadline = setTimeout(() => resolve(source), 5200); });
    try {
      const winner = await Promise.race([ready, alternate, bound]);
      if (fromBackup) local.abort();
      return winner;
    } finally {
      clearTimeout(timer);
      clearTimeout(deadline);
      if (probe) void probe.cancel().catch(() => {});
      if (!local.signal.aborted) remote.abort();
    }
  };
}

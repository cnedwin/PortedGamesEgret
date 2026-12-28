import { browserEngineRoot, makeGameImports, shippedGameFile } from './src/browser-imports.mjs';
import { startupModules } from './src/browser-startup-modules.mjs';
import { createPackData } from './browser/pack-data.mjs';
import { createPackFetch } from './browser/pack-api.mjs';
import { clientGeneration } from './browser/offline-generation.mjs';
import { cacheClient } from './browser/offline-cache.mjs';
import { setSqliteTransport } from './browser/pack-sqlite.mjs';
import { openPackStore } from './browser/pack-import.mjs';

const root = new URL('./', self.location.href);
const play = new URL('play/', root);
const engine = new URL(browserEngineRoot, root);
const library = 'third-party/spessasynth_lib/spessasynth_processor.min.js';
const preloads = startupModules.map(path => `<link rel="modulepreload" href="${new URL(path, root).href}">`).join('');
let gameImports;
let active;
const sessions = new Map();
const prefetches = new Map();
const cachePrefix = 'jy-client:760:' + root.pathname + ':';
const cacheName = cachePrefix + clientGeneration;
setSqliteTransport(url => publicAsset(url));
let cache;
async function publicCache() {
  cache ??= caches.open(cacheName).catch(error => { cache = undefined; throw error; });
  return cache;
}

// Only static, same-origin game client resources enter the offline cache.
// Keep normal revalidation online (including engine upgrades). Never cache
// requests to the virtual save, game data, or imported media handlers.
async function publicAsset(url, request = () => fetch(url), event) {
  let response;
  try { response = await request(); }
  catch (error) {
    if (error?.name === 'AbortError') throw error;
    const saved = await (await publicCache()).match(url);
    if (saved) return saved;
    throw error;
  }
  if (response.status !== 200 || response.redirected || event?.request.method === 'HEAD') return response;
  const copy = response.clone();
  const saved = publicCache().then(store => store.put(url, copy)).catch(error => {
    console.warn('游戏客户端离线缓存写入失败。', error);
  });
  if (event) event.waitUntil(saved);
  else await saved;
  return response;
}

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
  // Limit stale *public client* data to one previous build. Leave IndexedDB,
  // other games and caches from unrelated scopes alone.
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(name => name.startsWith(cachePrefix) && name !== cacheName)
    .slice(0, -1).map(name => caches.delete(name)))).catch(error => console.warn('离线缓存检查失败。', error)));
});
self.addEventListener('message', event => {
  const { type } = event.data ?? {};
  if (type === 'pack-replaced') active = undefined;
  if (type === 'offline-client' && event.ports[0]) {
    event.waitUntil(cacheClient(event.ports[0], root, publicCache, shippedFetch));
    return;
  }
  const id = event.source?.id;
  if (!id) return;
  if (type === 'cancel-prefetch') prefetches.get(id)?.abort();
  if (type !== 'prefetch-world' || prefetches.has(id) || self.navigator.connection?.saveData) return;
  const job = new AbortController();
  prefetches.set(id, job);
  event.waitUntil((async () => {
    try {
      const pack = await sessionPack(id, { referrer: event.source.url });
      await pack?.store.warm?.('world', { signal: job.signal });
    } catch (error) {
      if (!job.signal.aborted) console.warn('大地图预取失败，将在进入时重试。', error);
    } finally {
      prefetches.delete(id);
    }
  })());
});

function importedModules() {
  const manifest = new URL('vendor/importmap.json', root);
  gameImports ??= publicAsset(manifest, () => fetch(manifest, { cache: 'no-cache' })).then(async response => {
    // Revalidate the actual vendored entry closure when a worker starts after an engine upgrade.
    if (!response.ok) throw Error('Cannot load the engine import map.');
    return response.json();
  }).then(manifests => makeGameImports(manifests,
    (folder, name) => new URL(`${folder}/${name}`, engine).href,
    name => new URL(`third-party/${name}/index.js`, root).href)).catch(error => {
    gameImports = undefined;
    throw error;
  });
  return gameImports;
}

async function openActivePack() {
  const store = await openPackStore();
  if (!store) {
    active = undefined;
    return;
  }
  if (active?.id !== store.id) {
    // The generation is tied to a full-game page. A replaced pack cannot be mixed into an open game.
    const state = { id: store.id, store };
    active = state;
  }
  return active;
}

function responseText(message, status) {
  return new Response(message, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

async function gameShell(url, event) {
  const shellParts = Promise.all([publicAsset(new URL('web/index.html', root)), importedModules()]);
  // A missing or outdated pack redirects without waiting for the public shell.
  void shellParts.catch(() => {});
  const pack = await openActivePack();
  if (!pack || url.searchParams.has('pack') && url.searchParams.get('pack') !== pack.id) {
    const target = new URL(root);
    target.search = url.search;
    target.searchParams.delete('pack');
    return Response.redirect(target, 302);
  }
  if (!url.searchParams.has('pack')) {
    url.searchParams.set('pack', pack.id);
    return Response.redirect(url, 302);
  }
  if (event.resultingClientId) {
    // Client URLs provide the same generation if the browser restarts this worker.
    sessions.set(event.resultingClientId, pack.id);
    if (sessions.size > 32) sessions.delete(sessions.keys().next().value);
  }
  // The first private request will reuse this handler for the verified generation.
  event.waitUntil(packHandler(pack).catch(() => {}));
  const [shell, imports] = await shellParts;
  if (!shell.ok) return responseText('无法载入游戏客户端。', 503);
  const head = '<script type="importmap">' + JSON.stringify({ imports }) + '</script>'
    + '<meta name="jy-music-processor" content="' + new URL(library, root).href + '">';
  const html = (await shell.text())
    .replace(/<head\b[^>]*>/i, value => value + head)
    .replace(/<\/head>/i, preloads + '</head>');
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

async function sessionPack(clientId, request) {
  let id = sessions.get(clientId);
  if (!id) {
    const client = clientId && await self.clients.get(clientId);
    const page = client?.url || request.referrer;
    if (page && page !== 'about:client') id = new URL(page).searchParams.get('pack');
  }
  if (!id) return;
  const pack = active ?? await openActivePack();
  return pack?.id === id ? pack : undefined;
}

function packHandler(pack) {
  pack.handler ??= createPackData(pack.store, { lazy: pack.store.kind === 'groups' }).then(data => createPackFetch(pack.store, data, url => publicAsset(url))).catch(error => {
    pack.handler = undefined;
    throw error;
  });
  return pack.handler;
}

// This literal fetch is also the single integration point used by the Pages
// exporter for packed GLBs. Offline and interactive paths share the mapping.
function shippedFetch(path, options) {
  return fetch(new URL(shippedGameFile(path), root), options);
}

async function shippedResponse(path, request, event) {
  if (!/^[a-z0-9_./-]+$/i.test(path) || path.split('/').some(part => part === '.' || part === '..')) {
    return responseText('Invalid game resource path.', 400);
  }
  const source = new URL(shippedGameFile(path), root);
  const response = await publicAsset(source, () =>
    shippedFetch(path, { method: request.method, signal: request.signal }), event);
  if (!response.ok) return responseText('Game resource not found.', response.status);
  const headers = new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.delete('Content-Length');
  // A synthetic response keeps relative imports on the virtual play path.
  return new Response(response.body, { status: response.status, headers });
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== root.origin) return;
  if (request.mode === 'navigate' && [root.pathname, root.pathname + 'index.html'].includes(url.pathname)) {
    event.respondWith(fetch(request).catch(async () => {
      const pack = await openActivePack();
      if (!pack) return responseText('联网准备游戏资料后即可继续。', 503);
      const target = new URL(play);
      target.search = url.search;
      target.searchParams.set('pack', pack.id);
      return Response.redirect(target, 302);
    }));
    return;
  }
  const client = url.pathname.startsWith(root.pathname) &&
    /^(?:(?:vendor|third-party|web)\/|cast\.html$)/.test(url.pathname.slice(root.pathname.length));
  // Never claim an entire shared directory. Only this build's engine modules
  // are public client resources, under the same cache keys as offline setup.
  const module = !url.search && url.pathname.startsWith(engine.pathname) &&
    /^(?:engine|contracts|runtime|robust-predicates|chunks)\/[a-zA-Z0-9_./-]+\.js$/.test(url.pathname.slice(engine.pathname.length));
  if ((client || module) && request.method === 'GET' && !request.headers.has('Range')) {
    const key = new URL(url);
    if (key.pathname.endsWith('/cast.html')) key.search = '';
    event.respondWith(publicAsset(key, () => fetch(request), event));
    return;
  }
  const inGame = url.pathname.startsWith(play.pathname);
  const route = inGame ? url.pathname.slice(play.pathname.length) : url.pathname.slice(1);
  const privateData = /^(?:api|art|audio)\//.test(route);
  const gameAsset = /^(?:jyx2|music-lib|vendor)\//.test(route);
  if (!inGame && !privateData && !gameAsset) return;
  event.respondWith((async () => {
    if (inGame && request.mode === 'navigate' && (route === '' || route === 'index.html')) {
      return gameShell(url, event);
    }
    if (privateData) {
      const pack = await sessionPack(event.clientId, request);
      if (!pack) return responseText('请重新打开游戏，准备浏览器中的游戏数据。', 409);
      const serve = await packHandler(pack);
      // Original data and save bodies are resolved here without a network fallback.
      return serve('/' + route + url.search, request);
    }
    if (!['GET', 'HEAD'].includes(request.method)) return responseText('Method not allowed.', 405);
    return shippedResponse(route, request, event);
  })().catch(error => {
    console.error('JY browser runtime', error);
    return responseText('读取游戏数据失败。请重新打开游戏检查浏览器中的游戏数据。', 500);
  }));
});

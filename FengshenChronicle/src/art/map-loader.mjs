import { mapPages } from './map-pages.mjs';
import { landscapePainters, loadRegion } from './landscape.mjs';
import { yieldArtPreparation } from './prepare.mjs';

const localCanvas = (width, height) => Object.assign(document.createElement('canvas'), {width, height});

// Copy each decoded source only once. A worker receives the canvases as transferable
// bitmaps and returns unpremultiplied pixels, the same format as textureFromCanvas.
async function sendSources({tiles, ...sheets}) {
  const sources = {tiles: {}}, transfer = [];
  for (const [dest, originals] of [[sources, sheets], [sources.tiles, tiles]]) {
    for (const [key, original] of Object.entries(originals)) {
      dest[key] = await createImageBitmap(original);
      transfer.push(dest[key]);
      await yieldArtPreparation();
    }
  }
  return {sources, transfer};
}

export function createMapLoader(game, scope, maps, landscape) {
  let worker, initialized = false;
  let supported = typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function';
  const stop = () => { worker?.terminate(); worker = null; };
  scope.use({dispose: stop});
  async function paint(id) {
    if (!worker) {
      const url = new URL('./map-worker.mjs', import.meta.url);
      worker = new Worker(url, {type: 'module'});
      worker.onerror = event => { event.preventDefault(); stop(); };
    }
    const {sources, transfer} = initialized ? {transfer: []} : await sendSources(landscape.sources);
    if (!worker) throw new Error('Map worker unavailable');
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => fail(new Error('Map painter timeout')), 20000);
      function fail(error) { clearTimeout(timer); reject(error); }
      worker.onmessage = ({data}) => {
        clearTimeout(timer);
        if (data.error) fail(new Error(data.error));
        else resolve(data.pages);
      };
      worker.onerror = event => { event.preventDefault(); fail(event.error); };
      worker.onmessageerror = fail;
      try {
        worker.postMessage({id, map: maps[id], sources}, transfer);
        initialized = true;
      } catch (error) { fail(error); }
    });
  }

  async function prepare(id, onPage) {
    let pages;
    if (supported && id !== 'city') {
      try { pages = await paint(id); }
      catch { supported = false; stop(); } // A blocked worker falls back to the same sheets on demand.
    }
    const leases = [];
    if (!pages) await loadRegion(landscape.sources, id);
    const local = pages || id === 'city' ? landscape : landscapePainters(landscape.sources);
    for (const page of pages ?? mapPages(local, id, maps[id], localCanvas)) {
      const lease = pages ? await game.textureFromPixels(page.width, page.height, page.data)
        : await game.textureFromCanvas(page.image);
      if (!pages) page.image.width = page.image.height = 0;
      const { image, ...placement } = pages ? page.placement : page;
      leases.push({ ...placement, lease });
      if (pages) await game.prepareTextures([lease]);
      onPage?.('map', id);
      if (pages || leases.length % 3 === 1) await yieldArtPreparation();
    }
    const [ground, ...structures] = leases;
    return {ground, structures};
  }

  // Serialize reads to limit peak memory. An immediate save resume can move its
  // destination ahead of the speculative queue and share an in-flight request.
  const pending = new Map();
  let tail = Promise.resolve(), completed = 0;
  function load(id, onPage) {
    if (pending.has(id)) return pending.get(id);
    const result = tail.then(() => prepare(id, onPage));
    pending.set(id, result);
    tail = result.then(() => {
      if (++completed === Object.keys(maps).length) {
        stop();
        landscape = null; // all regions now own their final Egret textures
      }
    }, () => pending.delete(id));
    return result;
  }
  return { load, get background() { return supported; } };
}

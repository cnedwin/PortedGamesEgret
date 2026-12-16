// node test/county-map-worker.mjs. Render through an actual module worker,
// compare with a new synchronous map, and time the main thread separately.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serve } from '../../tools/lib/browser.mjs';

const server = await serve({ root: fileURLToPath(new URL('../', import.meta.url)) });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage();
  const url = server.url + 'county-worker-test.html';
  await page.route(url, route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><style>canvas{width:95vw;height:90vh}</style>'
  }));
  await page.goto(url);
  const reports = await page.evaluate(async () => {
    const { MAP, paintCounty, loadMapAssets } = await import('./src/paint.mjs');
    const { BUILDINGS, FINAL_RANK } = await import('./src/sim/data.mjs');
    const { createCounty, wardIsOpen, RIVERSIDE } = await import('./src/sim/world.mjs');
    const { createMapRenderer } = await import('./src/map-renderer.mjs');
    const results = [];
    const frames = () => new Promise(done => requestAnimationFrame(done));
    const assets = await loadMapAssets();
    if (!assets.every(Boolean)) throw Error('Terrain or building images failed to decode');
    const state = createCounty();
    const options = {
      state, season: 0, night: 0, weather: 'clear', building: new Set(),
      wardOpen: i => wardIsOpen(state, i),
      labels: { ward: i => 'Ward ' + (i + 1), side: i => ['North', 'East', 'South', 'West'][i], yamen: () => 'County' }
    };
    const view = document.body.appendChild(document.createElement('canvas'));
    const front = view.getContext('2d');
    const renderer = createMapRenderer(front);
    let scale;
    const resize = value => {
      scale = value;
      view.width = Math.ceil(MAP.width * value);
      view.height = Math.ceil(MAP.height * value);
      front.setTransform(scale, 0, 0, scale, 0, 0);
    };
    const require = (condition, name) => {
      if (!condition) throw Error(name + ' ' + JSON.stringify(renderer.status()));
    };
    const compare = (name, timing = {}) => {
      const { width, height } = view;
      const surface = Object.assign(document.createElement('canvas'), { width, height });
      const reference = surface.getContext('2d', { willReadFrequently: true });
      reference.scale(scale, scale);
      paintCounty(reference, options);
      const left = front.getImageData(0, 0, width, height).data;
      const right = reference.getImageData(0, 0, width, height).data;
      let max = 0, pixels = 0;
      for (let i = 0; i < left.length; i += 4) {
        const delta = Math.max(Math.abs(left[i] - right[i]), Math.abs(left[i + 1] - right[i + 1]),
          Math.abs(left[i + 2] - right[i + 2]), Math.abs(left[i + 3] - right[i + 3]));
        if (delta > 2) pixels++;
        if (delta > max) max = delta;
      }
      const stats = renderer.status();
      results.push({ name, max, pixels, area: stats.pixels, total: width * height,
        workerMs: +stats.workerMs.toFixed(2), presentMs: +stats.presentMs.toFixed(2), ...timing });
      surface.width = 1;
    };
    async function change(name, values) {
      Object.assign(options, values);
      await frames();
      const start = performance.now();
      const finished = renderer.paint(options);
      const dispatchMs = performance.now() - start;
      let beats = 0;
      const timer = setInterval(() => { beats++; }, 5);
      const visible = await finished;
      clearInterval(timer);
      const elapsed = performance.now() - start;
      const stats = renderer.status();
      require(visible && await renderer.ready() && stats.mode === 'worker', name);
      require(!stats.pending && stats.requested === stats.presented, name + ' delivery');
      compare(name, { dispatchMs: +dispatchMs.toFixed(2), elapsed: +elapsed.toFixed(2), beats });
    }
    resize(1);
    await change('arrival', {});
    await change('unchanged', {});
    require(renderer.status().pixels === 0, 'repeat should skip the copy');
    options.building.add(0);
    await change('scaffold', {});
    require(renderer.status().pixels > 0 && renderer.status().pixels < view.width * view.height / 10, 'small crop');
    options.building.clear();
    state.plots[1] = { kind: 'market', level: 1 };
    await change('market', {});
    await change('summer', { season: 1 });
    await change('night', { night: 1 });
    await change('mist', { weather: 'mist' });
    require(renderer.status().pixels === view.width * view.height, 'weather refresh');
    await change('autumn rain', { season: 2, weather: 'rain', night: .5, scenic: true });
    await change('autumn dusk', { night: 1 });
    await change('autumn morning', { weather: 'clear', night: 0 });
    await change('winter snow', { season: 3, weather: 'snow', night: 0, scenic: false });

    // The final request matches the skipped in-flight frame. A worker cache
    // hit must still repair the old visible surface, even after later edits.
    Object.assign(options, { season: 0, weather: 'clear', planning: true });
    const before = renderer.paint(options);
    const waiting = renderer.ready();
    const middle = renderer.paint({ ...options, season: 2 });
    const after = renderer.paint(options);
    state.plots[1].level = 40;
    require(!(await before) && !(await middle) && await after && await waiting, 'superseded frames');
    state.plots[1].level = 1;
    require(renderer.status().skipped === 2 && renderer.status().pixels === view.width * view.height, 'full repair');
    compare('latest only');
    resize(Math.sqrt(6_400_000 / (MAP.width * MAP.height)));
    await change('resize', { planning: false });
    state.rank++;
    await change('promotion', {});
    state.neighbors = [0, 7, 14, 21].map(tile => ({ tile }));
    state.mail = state.neighbors.map(n => ({ album: [n.tile] }));
    await change('quay keepsakes', {});
    require(renderer.status().pixels === view.width * view.height, 'new landmarks');
    options.labels = { ward: i => '坊 ' + (i + 1), side: i => ['北门', '东门', '南门', '西门'][i], yamen: () => '县衙' };
    await change('language', {});
    state.rank = FINAL_RANK;
    state.districts.forEach(d => { d.open = true; });
    state.nodes.forEach(node => Object.assign(node, { found: true, level: 16 }));
    const kinds = Object.keys(BUILDINGS).filter(kind => kind !== 'dock');
    state.plots.forEach((plot, i) => {
      plot.kind = RIVERSIDE.has(i) ? 'dock' : kinds[i % kinds.length];
      plot.level = [1, 16, 42][i % 3];
    });
    await change('grown town', { season: 3, night: 1, weather: 'snow' });
    await change('town in mist', { season: 0, night: 0, weather: 'mist', scenic: true });
    // A restored surface starts empty even if the worker bitmap did not change.
    front.clearRect(0, 0, MAP.width, MAP.height);
    view.dispatchEvent(new Event('contextrestored'));
    require(await renderer.ready() && renderer.status().pixels === view.width * view.height, 'restore');
    compare('restored canvas');
    const pending = renderer.paint({ ...options, season: 3 });
    const ready = renderer.ready();
    renderer.dispose();
    renderer.dispose();
    require(!(await pending) && !(await ready) && !(await renderer.paint(options)), 'cancel on close');
    require(renderer.status().mode === 'disposed' && !renderer.status().pending, 'closed');
    return results;
  });
  console.table(reports);
  for (const result of reports) {
    // Small edge differences are expected for a clipped draw.
    assert.ok(result.max <= 40 && result.pixels / result.total < .0002, JSON.stringify(result));
  }

  // No pixel readback in this pass. Observe frame pacing on a visible canvas
  // while the two real painting paths receive the same sequence of changes.
  // These are diagnostics for the browser in use, not device speed guarantees.
  const pacing = await page.evaluate(async () => {
    const { MAP, paintCounty } = await import('./src/paint.mjs');
    const { createCounty, wardIsOpen } = await import('./src/sim/world.mjs');
    const { createMapRenderer } = await import('./src/map-renderer.mjs');
    const state = createCounty();
    const input = { state, wardOpen: i => wardIsOpen(state, i), labels: { ward: i => 'Ward ' + i } };
    const tick = () => new Promise(done => requestAnimationFrame(done));
    const samples = [[1, 0, 'clear'], [1, 1, 'clear'], [2, .5, 'rain'], [2, 0, 'mist'],
      [3, 1, 'snow'], [3, 0, 'snow'], [0, 1, 'clear'], [0, 0, 'clear']];
    async function run(background) {
      const canvas = Object.assign(document.createElement('canvas'), MAP);
      document.body.replaceChildren(canvas);
      const g = canvas.getContext('2d');
      const renderer = background ? createMapRenderer(g) : null;
      const draw = async (season, night, weather) => {
        Object.assign(input, { season, night, weather });
        if (renderer) {
          if (!await renderer.paint(input) || renderer.status().mode !== 'worker') throw Error('Worker unavailable');
        } else paintCounty(g, input);
      };
      await draw(0, 0, 'clear');
      await tick();
      await tick();
      const long = [], gaps = [];
      const observer = new PerformanceObserver(list => long.push(...list.getEntries()));
      observer.observe({ type: 'longtask' });
      let last = performance.now(), handle;
      const pulse = () => {
        const current = performance.now();
        gaps.push(current - last);
        last = current;
        handle = requestAnimationFrame(pulse);
      };
      handle = requestAnimationFrame(pulse);
      for (const sample of samples) {
        await tick();
        await draw(...sample);
        await tick();
        await tick();
      }
      cancelAnimationFrame(handle);
      long.push(...observer.takeRecords());
      observer.disconnect();
      renderer?.dispose();
      canvas.width = 1;
      return {
        mode: background ? 'worker' : 'sync', changes: samples.length, frames: gaps.length,
        maxFrameIntervalMs: +Math.max(...gaps).toFixed(1),
        longTasks: long.length, maxLongTaskMs: Math.max(0, ...long.map(entry => entry.duration))
      };
    }
    return [await run(false), await run(true)];
  });
  console.table(pacing);

  // Refuse the actual worker URL to exercise the synchronous compatibility
  // path. This does not patch the renderer or require a product test flag.
  await page.route(server.url + 'src/map-worker.mjs', route => route.abort());
  await page.reload();
  const fallback = await page.evaluate(async () => {
    const { createMapRenderer } = await import('./src/map-renderer.mjs');
    const { createCounty } = await import('./src/sim/world.mjs');
    const canvas = document.createElement('canvas');
    canvas.width = 2960;
    canvas.height = 1620;
    const renderer = createMapRenderer(canvas.getContext('2d'));
    const shown = await renderer.paint({ state: createCounty(), wardOpen: i => i < 3, scenic: true });
    const result = { shown, ...renderer.status() };
    renderer.dispose();
    return result;
  });
  assert.ok(fallback.shown && fallback.mode === 'sync' && fallback.reason && fallback.pixels > 0, JSON.stringify(fallback));
  console.log('Worker delivery, latest-frame repair, cancellation and local fallback passed.');
} finally {
  await browser?.close();
  await server.close();
}

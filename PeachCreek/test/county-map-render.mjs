// Run with node test/county-map-render.mjs. Compare the retained map with a
// fresh full draw after each change. This never reads or updates a baseline.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serve } from '../../tools/lib/browser.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const map = await readFile(new URL('../vendor/importmap.json', import.meta.url), 'utf8');
const server = await serve({ root });
let browser;
try {
  // This CPU comparison uses Chromium's default headless Canvas 2D path.
  // The complete game's GPU and input checks remain in test/accept.mjs.
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage();
  const url = server.url + 'map-test.html';
  await page.route(url, route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><script type="importmap">' + map + '</script>'
  }));
  await page.goto(url);
  const report = await page.evaluate(async () => {
    const { loadMapAssets, LAYOUT, MAP, paintCounty } = await import('./src/paint.mjs');
    const { createCounty, expansionQuote, wardIsOpen } = await import('./src/sim/world.mjs');
    const { width, height } = MAP;
    const defaultScale = Math.sqrt(6_400_000 / (width * height));
    const canvas = (scale) => {
      const surface = document.createElement('canvas');
      surface.width = Math.ceil(width * scale);
      surface.height = Math.ceil(height * scale);
      // Both sides are read in full after every operation. Ask for the same
      // readback path up front, before Chromium migrates a repeatedly-read
      // surface to CPU while leaving each fresh reference accelerated.
      const g = surface.getContext('2d', { willReadFrequently: true });
      g.scale(scale, scale);
      return g;
    };
    await loadMapAssets();
    const results = [];
    for (const scale of [1, defaultScale]) {
      const state = createCounty(), building = new Set();
      const options = {
        state, season: 0, night: 0, building,
        wardOpen: i => wardIsOpen(state, i),
        wardState: i => wardIsOpen(state, i) ? 'owned' :
          ['adjacent', 'none'].includes(expansionQuote(state, i).why) ? 'locked' : 'available',
        labels: { ward: i => 'Ward ' + (i + 1), side: i => ['North', 'East', 'South', 'West'][i], yamen: () => 'County' }
      };
      const view = canvas(scale);
      const check = (name, expectedMarkers) => {
        const clean = canvas(scale);
        const expected = JSON.stringify(state);
        const start = performance.now();
        paintCounty(view, options);
        const { width: w, height: h } = view.canvas;
        view.getImageData(0, 0, 1, 1);
        const readbackMs = +(performance.now() - start).toFixed(2);
        paintCounty(clean, options);
        if (JSON.stringify(state) !== expected) throw Error('Painting changed county state');
        const a = view.getImageData(0, 0, w, h).data;
        const b = clean.getImageData(0, 0, w, h).data;
        if (expectedMarkers !== undefined) {
          // Sample both arms of the cream cross in world coordinates. These
          // checks are independent of the fresh-vs-retained comparison below.
          const markers = [];
          LAYOUT.plots.forEach((r, i) => {
            const cream = (dx, dy) => {
              const x = Math.floor((r.x + 51 + dx) * scale);
              const y = Math.floor((r.y + 36 + dy) * scale);
              const at = (y * w + x) * 4;
              return Math.abs(a[at] - 255) < 12 && Math.abs(a[at + 1] - 242) < 12 && Math.abs(a[at + 2] - 189) < 12;
            };
            if (cream(-4, 0) && cream(4, 0) && cream(0, -4) && cream(0, 4)) markers.push(i);
          });
          if (String(markers) !== String(expectedMarkers)) {
            throw Error(name + ' markers: expected ' + expectedMarkers + ', got ' + markers);
          }
        }
        let max = 0, pixels = 0;
        for (let i = 0; i < a.length; i += 4) {
          const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]),
            Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]));
          if (delta > 2) pixels++;
          max = Math.max(delta, max);
        }
        results.push({ name, width: w, height: h, pixels, max, readbackMs });
        clean.canvas.width = 1;
      };
      check('spring', [1]);
      check('unchanged', [1]);
      const freeSites = Array.from({ length: 36 }, (_, i) => i).filter(i => i !== 0 && i !== 27);
      options.planning = true;
      check('planning', freeSites);
      options.scenic = true;
      check('scenic overrides planning', []);
      options.night = 1;
      check('river at night', []);
      options.scenic = false;
      check('planning at night', freeSites);
      options.planning = false;
      check('normal at night', [1]);
      options.night = 0;
      check('morning', [1]);
      state.plots[1] = { kind: 'market', level: 0 };
      building.add(1);
      check('works', [2]);
      state.plots[1].level = 1;
      building.clear();
      check('market', [2]);
      state.plots[1].level = 2;
      check('upgrade');
      state.districts[0].zone = 'market';
      check('district');
      state.nodes[2].found = true;
      state.nodes[2].level = 1;
      check('survey');
      state.rank = 3;
      check('rank');
      state.districts[3].open = true;
      check('open');
      state.districts[10].open = true;
      state.plots[120] = { kind: 'dock', level: 15 };
      check('dock');
      options.planning = true;
      check('reserve quay');
      options.planning = false;
      check('leave quay');
      state.plots[120].level = 42;
      check('jetty');
      state.defence.tower[1] = 6;
      check('east tower');
      state.defence.troops[2] = 5;
      check('south guard');
      state.defence.troops[2] = 1;
      state.defence.troops[3] = 4;
      check('guards');
      state.defence.camp = 1;
      check('camp');
      state.defence.wall[0] = 7;
      check('wall');
      options.night = 1;
      check('lamps');
      options.weather = 'rain';
      check('rain');
      state.plots[4] = { kind: 'house', level: 5 };
      check('house');
      state.plots[4] = { kind: null, level: 0 };
      check('removed');
      options.weather = 'mist';
      check('mist');
      options.weather = 'snow';
      check('snow');
      options.weather = 'clear';
      check('clear');
      options.labels.ward = i => 'Site ' + (i + 1);
      check('labels');
      for (const season of [1, 2, 3, 0]) {
        options.season = season;
        check('season ' + season);
      }
      view.canvas.width = 1;
    }
    return results;
  });
  console.table(report);
  for (const result of report) {
    // Clip boundaries affect edge antialiasing. Track both the peak channel
    // error and total area outside two channel values. Time is diagnostic only.
    assert.ok(result.max <= 40 && result.pixels / (result.width * result.height) < .0002, JSON.stringify(result));
  }
} finally {
  await browser?.close();
  await server.close();
}

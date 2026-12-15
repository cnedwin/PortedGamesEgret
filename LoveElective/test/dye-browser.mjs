// Confirm the pixels of each equipped dye channel, not only the save record.
import assert from 'node:assert/strict';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const site = await serve();
const browser = await launch().catch(async e => { await site.close(); throw e; });
try {
  const page = await openPage(browser, site.url + 'LoveElective/', {width: 1280, height: 720});
  await page.waitForFunction(() => window.loveElective?.stage);
  const results = await page.evaluate(async () => {
    const { stage, spec } = window.loveElective;
    const { loadFullFigure, fitAtlas, sourceWear } = await import('./src/art/avatar-atlas.mjs');
    const { rigs } = await import('./src/art/avatar-rig.mjs');
    const { pieces } = await import('./src/sim.mjs');
    const { CLOTHES } = await import('./src/data/items.mjs');
    const failed = [];
    let channels = 0;
    for (const name of Object.keys(rigs)) {
      const image = await loadFullFigure(name);
      const actor = { ...spec(name.split('-')[0]), wear: structuredClone(sourceWear(name)) };
      const raster = () => {
        const { pages, layers, splitBase } = fitAtlas(stage, image, name, actor);
        const g = (splitBase?.() ?? pages[0]).getContext('2d');
        for (const layer of layers) {
          if (layer.page < 2) continue;
          g.drawImage(pages[layer.page], ...layer.region, layer.x, layer.y, layer.w, layer.h);
        }
        return g.getImageData(0, 0, g.canvas.width, g.canvas.height).data;
      };
      const original = raster();
      for (const piece of pieces(actor.wear)) {
        const old = piece.c;
        for (const i of CLOTHES[piece.id].singleDye ? [0] : [0, 1]) {
          piece.c = [...(old ?? [])];
          piece.c[i] = i ? '#ffcc11' : '#00afb6';
          const tinted = raster();
          let changed = 0;
          for (let p = 0; p < tinted.length; p += 4) {
            if (original[p+3] > 100 && Math.abs(tinted[p]-original[p]) + Math.abs(tinted[p+1]-original[p+1])
              + Math.abs(tinted[p+2]-original[p+2]) > 54) changed++;
          }
          if (changed < 24) failed.push([name, piece.id, i, changed]);
          channels++;
        }
        piece.c = old;
      }
    }
    return { channels, failed };
  });
  console.log('Dye channels checked', results.channels, results.failed);
  assert.deepEqual(results.failed, []);
  assert.deepEqual(page.problems, []);
} finally { await browser.close(); await site.close(); }

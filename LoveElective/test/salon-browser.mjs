// Compare the art that actually reaches each consumer, not just item ids.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const server = await serve();
const browser = await launch().catch(async error => { await server.close(); throw error; });
const shots = process.env.LOVE_QA_SHOTS;
try {
  const page = await openPage(browser, server.url + 'LoveElective/?lang=zh-TW', { width: 1280, height: 720 });
  await page.waitForFunction(() => window.loveElective?.stage);
  const { scores, photos } = await page.evaluate(async capture => {
    const game = window.loveElective;
    const { preloadCharacterArt, loadStoryPortrait } = await import('./src/art/character-art.mjs');
    const { loadFullFigure, fitAtlas } = await import('./src/art/avatar-atlas.mjs');
    const { newGame, buy } = await import('./src/sim.mjs');
    const { HAIRSTYLES } = await import('./src/data/items.mjs');
    const [tee, shirt] = await Promise.all([loadFullFigure('hero'), loadFullFigure('hero-tailored'), preloadCharacterArt()]);
    function canvas(w, h) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c.getContext('2d', { willReadFrequently: true });
    }
    function changed(a, b) {
      let count = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (Math.abs(a[i + 3] - b[i + 3]) > 75 || (a[i + 3] > 100 &&
          Math.abs(a[i] - b[i]) + Math.abs(a[i+1] - b[i+1]) + Math.abs(a[i+2] - b[i+2]) > 70)) count++;
      }
      return count;
    }
    const state = newGame(), cuts = Object.keys(HAIRSTYLES);
    const samples = [[], [], [], []], photos = [];
    const pigment = state.hero.hair.color;
    for (const color of [pigment, '#7fa3c7']) {
      const picture = canvas(300 * cuts.length, 916);
      picture.fillStyle = '#fff1da';
      picture.fillRect(0, 0, picture.canvas.width, picture.canvas.height);
      for (const [i, cut] of cuts.entries()) {
        const s = newGame();
        if (i && (!buy(s, 'salon', cut) || s.hero.hair.bangs !== cut)) throw Error('Hair purchase failed: ' + cut);
        s.hero.hair.color = color;
        const spec = game.spec('hero', 'smile', s);
        const face = game.face('hero', 'smile', { hair: spec.hair });
        const story = await loadStoryPortrait(spec);
        const casual = fitAtlas(game.stage, tee, 'hero', spec).pages[0];
        spec.wear.top = { id: 'shirt' };
        spec.wear.bottom = { id: 'slacks' };
        const tailored = fitAtlas(game.stage, shirt, 'hero-tailored', spec).pages[0];
        const x = 300 * i;
        const row = (index, source, left, top, w, h, targetX, targetY) => {
          const g = canvas(w, h);
          g.drawImage(source, left, top, w, h, 0, 0, w, h);
          samples[index].push(g.getImageData(0, 0, w, h).data);
          picture.drawImage(g.canvas, x + targetX, targetY);
        };
        row(0, face, 0, 0, 160, 160, 70, 0);
        row(1, story.image, 146, 0, 300, 292, 0, 160);
        row(2, casual, 190, 0, 300, 232, 0, 452);
        row(3, tailored, 190, 0, 300, 232, 0, 684);
      }
      if (capture) photos.push(picture.canvas.toDataURL('image/png').split(',')[1]);
    }
    const scores = samples.map(rows => {
      let different = Infinity;
      for (let i = 0; i < rows.length; i++) {
        for (let j = 0; j < i; j++) different = Math.min(different, changed(rows[i], rows[j]));
      }
      return different;
    });
    return { scores, photos };
  }, Boolean(shots));
  if (shots) {
    await mkdir(shots, { recursive: true });
    for (const [i, data] of photos.entries()) await writeFile(resolve(shots, i ? 'salon-dye.png' : 'salon.png'), Buffer.from(data, 'base64'));
  }
  assert.deepEqual(page.problems, []);
  for (const score of scores) assert.ok(score > 250, 'Indistinguishable hairstyles: ' + scores);
  console.log('Five hairstyles × two colours, minimum differing pixels (salon, story, tee, shirt):', scores);
} finally {
  await browser.close();
  await server.close();
}

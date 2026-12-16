// Bake the original vector emblems into a shared 6 × 4 board texture and five
// transparent card images. Chromium is a build tool only. No font or remote input.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { ELEMENT_ORDER } from '../src/core/cards.mjs';

const svg = await readFile(new URL('tile-emblems.svg', import.meta.url));
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage();
  const images = await page.evaluate(async ({ source, elements }) => {
    const image = new Image();
    image.src = 'data:image/svg+xml;base64,' + source;
    await image.decode();

    const cell = 128, kinds = elements.length + 1, rows = 4;
    if (image.width !== cell * kinds || image.height !== cell * 2) throw Error('Unexpected emblem layout');
    function canvas(width, height) {
      const target = document.createElement('canvas');
      target.width = width;
      target.height = height;
      const ctx = target.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      return ctx;
    }
    const sample = 4;
    const art = canvas(image.width * sample, image.height * sample);
    art.drawImage(image, 0, 0, art.canvas.width, art.canvas.height);
    const atlas = canvas(cell * kinds, cell * rows);
    const side = cell * sample;
    for (let row = 0; row < rows; row++) {
      // Keep the marks clear of the flame and leaf tips on line clears.
      const inset = [0, 10, 10, 4][row];
      for (let column = 0; column < kinds; column++) {
        const x = column * cell, y = row * cell;
        atlas.shadowColor = 'rgba(1, 9, 7, .65)';
        atlas.shadowOffsetY = 3;
        atlas.shadowBlur = 4;
        atlas.drawImage(art.canvas, column * side, 0, side, side,
          x + inset, y + inset, cell - 2 * inset, cell - 2 * inset);
        atlas.shadowColor = 'transparent';
        if (row) atlas.drawImage(art.canvas, (row - 1) * side, side, side, side, x, y, cell, cell);
      }
    }
    const png = ctx => ctx.canvas.toDataURL('image/png').split(',')[1];
    const output = { 'tiles.png': png(atlas) };
    // Share the first-row artwork without the drop shadows from the board.
    const inset = 6, edge = cell - 2 * inset;
    for (const [column, name] of elements.entries()) {
      const icon = canvas(edge, edge);
      icon.drawImage(art.canvas, column * side + inset * sample, inset * sample,
        edge * sample, edge * sample, 0, 0, edge, edge);
      output['ui/' + name + '.png'] = png(icon);
    }
    return output;
  }, { source: svg.toString('base64'), elements: ELEMENT_ORDER });
  for (const [name, data] of Object.entries(images)) {
    await writeFile(new URL('../assets/art/' + name, import.meta.url), Buffer.from(data, 'base64'));
  }
  console.log('Board atlas and five card icons rendered from tile-emblems.svg');
} finally {
  await browser.close();
}

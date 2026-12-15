import assert from 'node:assert/strict';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const server = await serve();
const browser = await launch().catch(async error => { await server.close(); throw error; });
try {
  const page = await openPage(browser, server.url + 'LoveElective/?lang=zh-TW', { width: 1280, height: 720 });
  await page.waitForFunction(() => window.loveElective?.stage);
  const checked = await page.evaluate(async () => {
    const { stage } = window.loveElective;
    const { preloadCharacterArt, loadStoryPortrait, paintStoryCharacter } = await import('./src/art/character-art.mjs');
    const { sourceWear } = await import('./src/art/avatar-atlas.mjs');
    const { characterSpec } = await import('./src/art/story-looks.mjs');
    const { CLOTHES } = await import('./src/data/items.mjs');
    const { fittings } = await import('./src/art/living-accessories.mjs');
    const { mountPortrait } = await import('./src/art/living-portrait.mjs');
    await preloadCharacterArt();

    const paper = document.createElement('canvas');
    paper.width = 520;
    paper.height = 600;
    const g = paper.getContext('2d', { willReadFrequently: true });
    function pixels(art) {
      g.clearRect(0,0,520,600);
      paintStoryCharacter(g,art.image,520);
      return g.getImageData(0,0,520,600).data;
    }
    function changes(a,b,x = 260,y = 300,w = 260,h = 300) {
      let count = 0;
      for (let j = y - h; j < y + h; j++) {
        for (let i = 4*(j*520+x-w), end = i + w*8; i < end; i+=4) {
          if (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2]) > 22) count++;
        }
      }
      return count;
    }

    const subject = characterSpec('xinglan');
    const clothing = Object.entries(CLOTHES).filter(([,v]) => v.motif);
    for (const [id, {slot}] of clothing) {
      const dress = c => {
        const wear = { ...sourceWear('xinglan-casual') };
        wear[slot] = slot === 'acc' ? [{ id, c }] : { id, c };
        return loadStoryPortrait({ ...subject, wear });
      };
      const art = await dress();
      const recolor = await dress(['#38df91','#690046']);
      if (art.key === recolor.key || !art.key.includes(id) || changes(pixels(art),pixels(recolor)) < 55) {
        throw Error('Missing dye response: ' + id);
      }
    }
    for (const [name,[nx,ny,px,py]] of Object.entries(fittings)) {
      const spec = characterSpec(name.split('-')[0]);
      spec.wear = structuredClone(sourceWear(name === 'qingge-date' ? 'qingge-festival' : name === 'bailu-stargazing' ? 'bailu-casual' : name));
      if (name === 'bailu-stargazing') spec.wear.outer = { id: 'cardigan' };
      spec.wear.acc = [];
      const original = await loadStoryPortrait(spec);
      const before = pixels(original);
      for (const [item,x,y] of [['moon-wrap',nx,ny],['fox-rosette',px,py]]) {
        if (name === 'hero' && CLOTHES[item].only) continue;
        spec.wear.acc = [{ id: item }];
        const worn = await loadStoryPortrait(spec);
        if (worn.name !== name || changes(before,pixels(worn),x,y,23,22) < 240) throw Error(name + ' ' + item);
      }
      spec.wear.acc = [];
      if (changes(before,pixels(await loadStoryPortrait(spec)))) throw Error('Polluted artwork: ' + name);
    }

    const models = ['hero','hero-hoodie','qingge-date','linxia-date','wanqing-date','xinglan-date','zhiwei-date','tangmi-date','bailu-date'];
    for (const name of models) {
      const spec = characterSpec(name.split('-')[0]);
      spec.wear = { ...sourceWear(name === 'qingge-date' ? 'qingge-festival' : name), acc: [{ id: 'moon-frames' }] };
      const art = await loadStoryPortrait(spec);
      const actor = await mountPortrait(stage,art,spec);
      try {
        if (!art.underFrames || !actor.info.slots.includes('frames')) throw Error(name + ' eyewear slot');
        actor.advance(2.2,true,.7);
      } finally { actor.dispose(); }
    }
    return [clothing.length,Object.keys(fittings).length,models.length];
  });
  assert.deepEqual(checked, [80,26,9]);
  assert.deepEqual(page.problems ?? [], []);
  console.log('PASS', ...checked, 'dyed pieces / undamaged original paintings / head-bound frames');
} finally { await browser.close(); await server.close(); }

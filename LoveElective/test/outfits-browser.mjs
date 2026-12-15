// Check the actual atlas cuts, bindings and poses in the browser. No player
// progress or saved data is needed for this costume inventory.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const server = await serve();
const browser = await launch().catch(async error => { await server.close(); throw error; });
const out = process.env.LOVE_QA_SHOTS;
const names = ['hero','qingge','linxia','wanqing','xinglan','zhiwei','tangmi','bailu'];
try {
  if (out) await mkdir(out, {recursive:true});
  const page = await openPage(browser, server.url + 'LoveElective/?lang=zh-TW', { width: 1920, height: 1080 });
  await page.waitForFunction(() => window.loveElective?.stage && window.loveElective?.ui?.panels?.length);
  const sets = [
    names,
    ['hero-hoodie', ...names.slice(1).map(id => id + '-casual')],
    ['hero-blazer','qingge-festival',...names.slice(2).map(id => id + '-date')],
    ['hero-tailored','hero-pool','linxia-pool','hero-pajama','tangmi-pajama','hero-lounge','bailu-lounge','hero-sport'],
  ];
  const hashes = new Set();
  for (const [index, looks] of sets.entries()) {
    const result = await page.evaluate(async looks => {
      const { stage, spec } = window.loveElective;
      const { loadStoryPortrait } = await import('./src/art/character-art.mjs');
      const { sourceWear } = await import('./src/art/avatar-atlas.mjs');
      const { createCampusAvatar } = await import('./src/art/avatar.mjs');
      const parent = stage.group(stage.overlay);
      stage.rect(parent, 0xfff3e6);
      const actors = looks.map(() => createCampusAvatar(stage, parent));
      window.collectionReady = () => actors.every(actor => actor.animation?.tick >= 8);
      window.release = () => {
        delete window.collectionReady;
        for (const actor of actors) actor.destroy();
        parent.parent.removeChild(parent);
        parent.dispose();
      };
      return Promise.all(actors.map(async (a, i) => {
        const name = looks[i];
        const outfit = { ...spec(name.split('-')[0]), wear: structuredClone(sourceWear(name)) };
        if (name.startsWith('hero-')) {
          const art = await loadStoryPortrait(outfit);
          if (art?.name !== name || !art.image.width) throw Error('Missing illustrated outfit ' + name);
        }
        await a.show(outfit, 83 + i * 158, 598, 446);
        if (a.error) throw a.error;
        if (a.animation.format !== 'egret.bones/1' || !a.animation.meshes) throw Error('missing mesh ' + name);
        return a.atlasFingerprint;
      }));
    }, looks);
    for (const stamp of result) hashes.add(stamp);
    // A slow software renderer can still be showing the empty mount after
    // a fixed delay. Wait for the last loaded skeleton to actually advance.
    await page.waitForFunction(() => window.collectionReady(), null, {timeout: 15000});
    const screenshot=await page.screenshot(out ? {path:resolve(out,'collection-'+index+'.png')} : {});
    // A mounted skeleton can tick behind an unsubmitted frame. Read the
    // actual presentation, sampling each actor's torso against the paper.
    const coverage=await page.evaluate(async encoded=>{
      const image=new Image();
      image.src='data:image/png;base64,'+encoded;
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=160;canvas.height=90;
      const g=canvas.getContext('2d');
      g.drawImage(image,0,0,160,90);
      const pixels=g.getImageData(0,0,160,90).data;
      return Array.from({length:8},(_,i)=>{
        let dark=0;
        for (let y=26;y<64;y++) for (let x=4+i*20;x<16+i*20;x++) {
          const k=(y*160+x)*4;
          if (Math.min(pixels[k],pixels[k+1],pixels[k+2])<198) dark++;
        }
        return dark;
      });
    },screenshot.toString('base64'));
    for (const [i,count] of coverage.entries()) {
      assert.ok(count>37,looks[i]+' not presented: '+count+' foreground samples');
    }
    await page.evaluate(() => window.release());
  }
  assert.equal(hashes.size, 32);
  const layers = await page.evaluate(async () => {
    const { stage, spec } = window.loveElective;
    const { createCampusAvatar } = await import('./src/art/avatar.mjs');
    const avatar = createCampusAvatar(stage, stage.overlay);
    const hashes = new Set();
    const hero = spec('hero');
    const render = async wear => {
      await avatar.show({ ...hero, wear }, 400, 650, 495);
      if (avatar.error) throw avatar.error;
      if (wear.acc?.length && !avatar.animation.slots.includes('accessories')) throw Error('missing accessory slot');
      hashes.add(avatar.atlasFingerprint);
    };
    const accessories = ['glasses','shades','cap','headphones','necklace','tie','scarf','bag'];
    try {
      await render(hero.wear);
      for (const id of accessories) await render({ ...hero.wear, acc: [{ id }] });
      await render({ ...hero.wear, acc: [{ id: 'glasses', c: ['#2a739c'] }, { id: 'scarf' }] });
      return [hashes.size, 2 + accessories.length];
    } finally { avatar.destroy(); }
  });
  assert.equal(layers[0], layers[1]);
  assert.deepEqual(page.problems ?? [], []);
  console.log('PASS', hashes.size, 'native outfits and', layers[0], 'accessory combinations');
} finally { await browser.close(); await server.close(); }

import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { portraits } from '../src/art/living-landmarks.mjs';

const output = process.env.LOVE_QA_SHOTS;
const server = await serve();
const browser = await launch().catch(async err => { await server.close(); throw err; });
try {
  if (output) await mkdir(output, { recursive: true });
  const page = await openPage(browser, server.url + 'LoveElective/?lang=zh-TW', { width: 1600, height: 900 });
  await page.waitForFunction(() => window.loveElective?.stage);
  await page.evaluate(async () => {
    const { stage } = window.loveElective;
    const { preloadCharacterArt } = await import('./src/art/character-art.mjs');
    await preloadCharacterArt();
    const parent = stage.group(stage.overlay);
    stage.rect(parent, 0xf7ecdf);
    window.fittings = { parent, actors: [] };
  });
  const names = Object.keys(portraits);
  for (let batch = 0; batch < names.length; batch += 2) {
    await page.evaluate(async keys => {
      const { stage } = window.loveElective;
      const { parent, actors } = window.fittings;
      const { portraits } = await import('./src/art/living-landmarks.mjs');
      const { mountPortrait } = await import('./src/art/living-portrait.mjs');
      const { portraitRig } = await import('./src/art/living-rig.mjs');
      const { loadStoryPortrait } = await import('./src/art/character-art.mjs');
      const { sourceWear } = await import('./src/art/avatar-atlas.mjs');
      const { characterSpec } = await import('./src/art/story-looks.mjs');
      for (const { actor } of actors.splice(0)) actor.dispose();
      for (const [i, key] of keys.entries()) {
        const spec = characterSpec(key.split('-')[0]);
        if (key === 'hero-accessories') spec.wear.acc = [{ id: 'tie' }];
        else if (key === 'bailu-stargazing') spec.wear.outer = { id: 'cardigan' };
        else if (key !== spec.id) spec.wear = sourceWear(key === 'qingge-date' ? 'qingge-festival' : key);
        const portrait = await loadStoryPortrait(spec);
        const actor = await mountPortrait(stage, portrait, spec, () => true);
        if (actor.info.key !== key || actor.node.parent || actor.info.format !== 'egret.bones/1') {
          throw Error(key + ' mounted as ' + actor.info.key);
        }
        const [a, b] = portraits[key];
        const scale = 1.24;
        actor.node.scaleX = actor.node.scaleY = scale;
        actor.node.x = 320 + i * 640 - (a[0] + b[0]) / 2 * scale;
        actor.node.y = 220 - (a[1] + b[1]) / 2 * scale;
        parent.addChild(actor.node);
        actors.push({ actor, blink: portraitRig(key).animations.listen.bones.eye0.scaley[2].time });
      }
    }, names.slice(batch, batch + 2));
    for (const action of ['rest', 'blink', 'speech']) {
      await page.evaluate(action => {
        for (const { actor, blink } of window.fittings.actors) {
          if (action === 'blink') actor.advance(blink, false);
          if (action === 'speech') {
            actor.setExpression('shy');
            actor.advance(.35, true, 1);
            if (actor.info.mouth !== 3) throw Error('missing speech articulation');
          }
        }
      }, action);
      await page.evaluate(() => new Promise(resolve => {
        let frames = 0;
        const tick = () => ++frames >= 3 ? resolve() : requestAnimationFrame(tick);
        requestAnimationFrame(tick);
      }));
      if (output) await page.screenshot({ path: resolve(output, 'dialogue-' + batch + '-' + action + '.png') });
    }
  }
  await page.evaluate(() => {
    for (const { actor } of window.fittings.actors) {
      actor.advance(.05, false, 0);
      if (actor.info.mouth) throw Error('the voice did not stop');
      actor.dispose();
    }
  });
  assert.deepEqual(page.problems, []);
  console.log(names.length + ' dialogue portraits mounted and released');
} finally {
  await browser.close();
  await server.close();
}

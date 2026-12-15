// Emulate touch in desktop Chrome, then enter the dorm from a saved term.
// The invitation fixture supplies only the person to fit, not the cosmetics.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { newGame, serialize, deserialize } from '../src/sim.mjs';
const key = 'love-elective-save-v1';
const shots = process.env.LOVE_QA_SHOTS;
if (shots) await mkdir(shots, { recursive: true });
const server = await serve(), browser = await launch().catch(async e => { await server.close(); throw e; });
try {
  const page = await openPage(browser, server.url + 'LoveElective/?lang=zh', {
    width: 1280, height: 720, touch: true,
    before: tab => tab.addInitScript(([key, value]) => localStorage.setItem(key, value), [key,serialize(newGame())]),
  });
  async function tap(prefix) {
    const point = await page.waitForFunction(prefix => {
      const ui = window.loveElective?.ui;
      const target = ui?.semantics.publish().nodes.find(n => !n.hidden && !n.inert && !n.disabled &&
        n.name?.startsWith(prefix) && n.role !== 'group' && n.bounds?.width > 0);
      return target && ui.point(target.id);
    }, prefix, {timeout: 20000});
    const {x,y} = await point.jsonValue();
    await point.dispose();
    await page.touchscreen.tap(x,y);
    await page.waitForTimeout(125);
  }
  async function fit(name) {
    await page.waitForFunction(() => {
      const actor = window.loveElective.world.actor;
      return actor?.full && !actor.pending && actor.rig?.animation?.meshes > 0;
    });
    await page.waitForTimeout(510);
    if (shots) await page.screenshot({path: shots+'/studio-'+name+'.png'});
    return page.evaluate(() => window.loveElective.world.actor.rig.atlasFingerprint);
  }
  const saved = async () => deserialize(await page.evaluate(key => localStorage.getItem(key), key));
  await tap('繼續學期');
  await tap('宿舍');
  await page.waitForFunction(() => window.loveElective.ui.semantics.publish().nodes.some(n=>n.name==='打開衣櫥'));
  await page.waitForTimeout(450);
  await page.evaluate(async () => {
    const game = window.loveElective;
    const {openWardrobe} = await import('./src/screens/wardrobe.mjs');
    game.ui.panels.at(-1).close();
    game.hideHud();
    window.startFitting = who => { window.fitting = openWardrobe(game, who, {invited:true}); };
    window.startFitting('bailu');
  });
  const original = await fit('full');
  await tap('妝色與耳飾');
  await tap('套用個人偏好');
  assert.notEqual(await fit('signature'), original);
  assert.deepEqual((await saved()).girls.bailu.finish, {tone:'berry',stud:'star'});
  await page.setViewportSize({width:400,height:672});
  await fit('short');
  await tap('耳飾 · 珍珠');
  await tap('妝色 · 杏桃');
  const powder = await fit('peach');
  await tap('查看試穿前');
  assert.equal(await fit('before'), original);
  await tap('回到試穿');
  assert.equal(await fit('after'), powder);
  await tap('搭配簿');
  await tap('儲存搭配 01');
  await tap('設為最愛 01');
  await fit('slot');
  await tap('妝色與耳飾');
  await tap('耳飾 · 海藍');
  assert.notEqual(await fit('blue'), powder);
  await tap('穿上最愛搭配');
  assert.equal(await fit('favourite'), powder);
  await page.setViewportSize({width:844,height:390});
  await tap('妝色與耳飾');
  assert.equal(await fit('landscape'), powder);
  await tap('穿好了');
  await page.evaluate(async () => {
    await window.fitting;
    window.loveElective.setLang('en',false);
    window.startFitting('hero');
  });
  await fit('hero');
  await tap('Makeup and earrings');
  await tap('Use favourite');
  await page.setViewportSize({width:390,height:844});
  await fit('hero-en');
  await tap('Done');
  await page.evaluate(() => window.fitting);
  const copy = await saved();
  assert.deepEqual(copy.hero.finish, {tone:'tea',stud:'onyx'});
  assert.deepEqual(copy.girls.bailu.finish, {tone:'peach',stud:'pearl'});
  assert.deepEqual(copy.lookbook.bailu.slots[0].finish, copy.girls.bailu.finish);
  const plate = await page.evaluate(async () => {
    const game = window.loveElective;
    const {loadStoryPortrait} = await import('./src/art/character-art.mjs');
    const {mountPortrait} = await import('./src/art/living-portrait.mjs');
    const {sceneSpec} = await import('./src/art/story-looks.mjs');
    const now = game.spec('bailu','smile');
    const original = await loadStoryPortrait({...now, finish:undefined});
    const styled = await loadStoryPortrait(now);
    const saved = await loadStoryPortrait(sceneSpec({...now, finish:undefined}, {snapshot:game.state.lookbook.bailu.slots[0]}));
    const portrait = await mountPortrait(game.stage, saved, now);
    try {
      portrait.setExpression('shy');
      portrait.advance(.28,true,.96);
      return [styled.key !== original.key, saved.image === styled.image, portrait.info.expression, portrait.info.mouth];
    } finally { portrait.dispose(); }
  });
  assert.deepEqual(plate,[true,true,'shy',3]);
  assert.deepEqual(page.problems, []);
  console.log('Fitting studio: preferences, cosmetics, compare, favourites, orientation and save passed');
} finally {
  await browser.close();
  await server.close();
}

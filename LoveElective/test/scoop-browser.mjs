// The route uses normal game controls. The fixture only provides the stall's backdrop.
import assert from 'node:assert/strict';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { resolve } from 'node:path';

const root = await serve();
const browser = await launch().catch(async e => { await root.close(); throw e; });
const out = process.env.LOVE_QA_SHOTS;
try {
  for (const [lang, width, height] of [['zh-TW',390,844],['en',1280,720],['en',844,390]]) {
    const touch = width !== 1280;
    const page = await openPage(browser, root.url + 'LoveElective/?lang=' + lang, { width, height, touch });
    await page.waitForFunction(() => window.loveElective?.stage && window.loveElective.ui?.panels?.length);
    const enter = async () => {
      await page.evaluate(async () => {
        const { scoop } = await import('./src/screens/scoop.mjs');
        const game = window.loveElective;
        for (const p of game.ui.panels) p.node.visible=false;
        window.outcome = null;
        window.prevCount = game.ui.panels.length;
        void scoop(game).then(score => { window.outcome = score; });
      });
      await page.waitForTimeout(680);
    };
    const tap = async (x,y) => touch ? page.touchscreen.tap(x,y) : page.mouse.click(x,y);
    const coordinates = () => page.evaluate(() => {
      const { ui,stage } = window.loveElective;
      const panel = ui.panels.at(-1), box = panel.controlBoxes[0];
      const { width, height } = stage.native.screen;
      const r = stage.canvasElement.getBoundingClientRect();
      const point=(x,y)=>{
        const a=panel.node.localToGlobal(x,y);
        return [r.left+a.x*r.width/width,r.top+a.y*r.height/height];
      };
      const fish=Array.from({length:panel.node.numChildren},(_,i)=>panel.node.getChildAt(i))
        .filter(n=>n.anchorOffsetX===23 && n.visible).map(n=>point(n.x,n.y));
      const skip=panel.controlBoxes.at(-1);
      return {fish, miss:point(box.x+9,box.y+9), skip:point(skip.x+skip.width/2,skip.y+skip.height/2)};
    });
    const settle = () => page.waitForFunction(() => {
      const panel=window.loveElective.ui.panels.at(-1);
      return Array.from({ length:panel.node.numChildren },(_,i)=>panel.node.getChildAt(i))
        .some(n=>n.anchorOffsetX===54 && !n.visible);
    }, null, {timeout:6500});
    await enter();
    const start = await coordinates();
    assert.equal(start.fish.length, 6);
    if (out) await page.screenshot({path: resolve(out,'scoop-' + width + '.png')});
    await page.waitForTimeout(270);
    const next = await coordinates();
    assert.notDeepEqual(start.fish, next.fish);
    await tap(...next.fish[0]);
    await page.waitForTimeout(480);
    await settle();
    assert.equal((await coordinates()).fish.length,5);
    await tap(...(await coordinates()).miss);
    await page.waitForTimeout(480);
    await settle();
    assert.equal((await coordinates()).fish.length,5);
    await tap(...(await coordinates()).fish[1]);
    await page.waitForFunction(() => window.outcome !== null, null, {timeout:5000});
    assert.equal(await page.evaluate(()=>window.outcome),2);
    await enter();
    await tap(...(await coordinates()).skip);
    await page.waitForFunction(()=>window.outcome===0,null,{timeout:5000});
    assert.ok(await page.evaluate(()=>window.prevCount === window.loveElective.ui.panels.length));
    assert.deepEqual(page.problems, []);
    await page.close();
    console.log('Scoop, hit, miss, finish, skip and cleanup', lang, width, height);
  }
} finally {
  await browser.close();
  await root.close();
}

import {strict as assert} from 'node:assert';
import {launch, serve, openPage} from '../../tools/lib/browser.mjs';
const server = await serve();
let browser;
try {
  browser = await launch();
  const page = await openPage(browser, server.url+'FiveRegiments/?lang=zh&seed=12&quality=low', {width:1060,height:610,touch:true});
  const press = async name => {
    await page.waitForFunction(n=>window.egretGame?.tester?.exists(n),name);
    await page.evaluate(n=>egretGame.tester.press(n),name);
  };
  const screen = name => page.waitForFunction(n=>window.egretGame?.screens?.current===n,name);
  const shot = async id => {
    if (process.env.ARENA_CAPTURE_DIR) await page.screenshot({path:process.env.ARENA_CAPTURE_DIR+'/'+id+'.png'});
  };
  await press('五营擂台');
  await screen('choose');
  for (const name of ['loadout','card']) {
    await page.keyboard.press('Enter');
    await screen(name);
  }
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>egretGame.mode==='fight');
  // Only shorten the bout. A live opponent winds up and delivers the strike.
  await page.evaluate(()=>{egretGame.game.hero.hp = 1;});
  await screen('result');
  const saved = () => page.evaluate(()=>localStorage.getItem('five-regiments'));
  const before = await saved();
  await page.waitForFunction(()=>egretGame.tester.exists('拆这一招'));
  await shot('defeat');
  await press('拆这一招');
  await page.waitForFunction(()=>egretGame.defense==='review');
  await shot('slow');
  await page.waitForFunction(()=>egretGame.defense==='live');
  await shot('guard');
  await screen('result');
  assert.equal(await saved(),before);
  await press('拆这一招');
  await page.waitForFunction(()=>egretGame.defense==='live');
  await page.keyboard.press('Escape');
  await screen('result');
  assert.equal(await saved(),before);
  assert.equal(await page.evaluate(()=>egretGame.game.over),'lost');
  assert.deepEqual(page.problems,[]);
  console.log('Last blow → slow motion → defend → original result, retry and exit. Save unchanged.');
} finally {
  await browser?.close();
  await server.close();
}

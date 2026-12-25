import assert from 'node:assert/strict';
import { serve, launch, openPage } from '../../tools/lib/browser.mjs';
import { wait, activate, press } from './screen-route.mjs';

const server = await serve();
let browser, page;
try {
  browser=await launch();
  page=await openPage(browser,server.url+'Wulin/?seed=7&quality=low',{width:1280,height:800});
  const click=(act,data)=>activate(page,act,data);
  const snap=async name=>{
    await page.waitForTimeout(600);
    if(process.env.OUT)await page.screenshot({path:process.env.OUT+'/'+name+'.png'});
    console.log(name);
  };
  await wait(page,()=>window.egretGame?.ready,undefined,'title');
  await page.evaluate(()=>__wulin.native.game.canvas.focus());
  await click('page',{page:'prologue'});await click('skip-prologue');await click('sect-next');
  await click('new');await press(page,'button:确认');
  await wait(page,()=>__wulin.ui.sheet?.kind==='guide'&&__wulin.picture.stage?.frames>2,undefined,'handbook');
  await snap('handbook-start');
  await press(page,'button:跳过引导');
  assert.equal(await page.evaluate(()=>__wulin.ui.sheet),null);
  await click('guide-open');
  await click('guide-run');
  await wait(page,()=>__wulin.world.day===10&&__wulin.ui.speed===0,undefined,'auto-paused after ten days',18000);
  if(await page.evaluate(()=>__wulin.ui.sheet?.kind==='unlock'))await click('close');
  await click('goal-open');
  await click('goal-claim');
  await wait(page,()=>__wulin.ui.sheet?.kind==='guide'&&__wulin.world.goals.index===1,undefined,'second objective');
  await snap('handbook-recruit');
  await click('guide-go',{tab:'recruit'});
  await click('sheet',{kind:'applicant',index:0});
  await click('recruit',{index:0});
  await click('guide-open');
  assert.match(await page.evaluate(()=>__wulin.native.tester.outline()),/11\/12/);
  await snap('handbook-progress');
  assert.deepEqual(page.problems,[]);
} finally {
  if(page?.problems.length) console.log(page.problems);
  await browser?.close();
  await server.close();
}

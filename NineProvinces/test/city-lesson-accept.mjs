import assert from 'node:assert/strict';
import { serve, launch, openPage } from '../../tools/lib/browser.mjs';

const server=await serve();
let browser,page;
try {
  browser=await launch();
  page=await openPage(browser,server.url+'NineProvinces/?lang=zh&seed=184&faction=liubei&branch=free',{width:960,height:540});
  const wait=async fn=>page.waitForFunction(fn,null,{timeout:30000,polling:100});
  const click=async (name,surface='city')=>{
    await page.waitForFunction(({name,surface})=>{
      const {app}=egretGame, view=surface==='city'?app.hud.view:app.dialogs.view;
      return !!view?.visibleRect(name);
    },{name,surface},{timeout:12000});
    const pos=await page.evaluate(({name,surface})=>{
      const {app}=egretGame,v=surface==='city'?app.hud.view:app.dialogs.view;
      const r=v.visibleRect(name),origin=app.game.fromStage(r.x,r.y);
      return app.uiHost.designToClient(origin.x+r.width/2,origin.y+r.height/2);
    },{name,surface});
    await page.mouse.click(pos.x,pos.y);
    await page.waitForTimeout(280);
  };
  const snap=async name=>{
    await page.waitForTimeout(450);
    if(process.env.OUT)await page.screenshot({path:process.env.OUT+'/'+name+'.png'});
    console.log(name);
  };
  const status=()=>page.evaluate(()=>{
    const {app}=egretGame,world=app.map.app,c=world.renderer.canvas;
    return {software:world.softwareRenderer,scale:world.resolutionScale,size:[c.width,c.height],day:app.state.day};
  });
  const settings=async()=>{
    await page.evaluate(()=>egretGame.ui.press('button:设置'));
    await wait(()=>egretGame.app.dialogs.name==='settings');
  };
  await wait(()=>window.egretGame?.ready&&egretGame.app.hud.view?.visibleRect('lesson-next'));
  if((await status()).software) {
    await wait(()=>egretGame.app.map.app.resolutionScale>.5);
    const sharp=await status();
    await snap('city-map-paused');
    await settings();
    await click('map-clarity','settings');
    await click('dialog-close','settings');
    await page.waitForTimeout(1500);
    const standard=await status();
    await snap('city-map-dynamic');
    assert.ok(sharp.size[0]>standard.size[0]&&sharp.day===standard.day);
    console.log({sharp,standard});
    await settings();
    await click('map-clarity','settings');
    await click('dialog-close','settings');
  }
  await click('lesson-skip');
  await wait(()=>egretGame.app.firstMonth.dismissed);
  await settings();
  await click('lesson-review','settings');
  await wait(()=>!egretGame.app.firstMonth.dismissed&&egretGame.app.paused);
  await click('lesson-next');
  await snap('city-quote');
  assert.equal(await page.evaluate(()=>egretGame.state.nodes.pingyuan.work),null);
  await click('work-farm');
  await wait(()=>egretGame.state.nodes.pingyuan.work?.kind==='farm');
  await snap('city-progress');
  const startDay=(await status()).day;
  await click('lesson-next');
  await wait(()=>!egretGame.app.paused);
  await page.waitForFunction(day=>egretGame.state.day>day,startDay);
  await page.keyboard.press('Space');
  await wait(()=>egretGame.app.paused);
  await page.evaluate(()=>egretGame.days(egretGame.state.nodes.pingyuan.work.left));
  await wait(()=>egretGame.ui.exists('button:3/3 · 查看政令'));
  await snap('city-complete');
  await click('lesson-next');
  await wait(()=>egretGame.ui.exists('button:寻访'));
  assert.deepEqual(page.problems,[]);
  console.log('Real quote, time, completion, orders, skip and replay passed');
} catch(error) {
  if(page) console.log(page.problems,await page.evaluate(()=>window.egretGame?.ui?.outline()));
  throw error;
} finally {
  await browser?.close();
  await server.close();
}

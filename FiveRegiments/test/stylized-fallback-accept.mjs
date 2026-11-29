// Optional art availability must not determine whether the core game is playable.
import assert from 'node:assert/strict';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
const server=await serve(),browser=await launch();
try{
  const page=await openPage(browser,server.url+'FiveRegiments/?lang=en&quality=low&seed=3',{width:1024,height:600});
  const exceptions=[];page.on('pageerror',e=>exceptions.push(String(e)));
  const screen=kind=>page.waitForFunction(k=>window.egretGame?.screens?.current===k,kind,{timeout:180000});
  const press=async name=>{await page.waitForFunction(n=>egretGame?.tester?.exists(n),name,{timeout:30000});await page.evaluate(n=>egretGame.tester.press(n),name);};
  await screen('title');
  let refused=0;
  await page.route(/\/assets\/motion\/(?:stylized|independent|reaction-art|seated)\/[^/]+\.(?:json|bin)(?:\?.*)?$/,route=>{
    refused++;return route.fulfill({status:503,body:'optional-art fixture unavailable'});
  });
  await press('The road');await screen('choose');await press('Next');await screen('loadout');
  await press('To the field');await screen('card');await press('Fight');
  await page.waitForFunction(()=>egretGame?.mode==='fight'&&egretGame.hud.snapshot().visible,null,{timeout:180000});
  assert(refused>0);
  assert.equal(await page.evaluate(()=>egretGame.status.error),null);
  assert.deepEqual(exceptions,[]);
  console.log('PASS optional art request failed, native battle remains playable');
}finally{await browser.close();await server.close();}

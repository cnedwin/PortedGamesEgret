import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
import {serve,launch,openPage} from '../../tools/lib/browser.mjs';
import {ready} from './browser-ui.mjs';
const out=process.env.QA_DIR||'test/result';
await mkdir(out,{recursive:true});
const server=await serve();
let browser;
try{
  browser=await launch();
  const page=await openPage(browser,server.url+'SnowTemple/?seed=7&quality=high&at=yard',{width:1200,height:720,touch:false,reducedMotion:false});
  page.on('pageerror',e=>console.error(e));
  await ready(page,'button:行囊');
  console.log('active');
  // Reuse the single-blade fixture from the rule tests, then hold real guard.
  await page.evaluate(async()=>{
    const {spawn}=await import('./src/rules/game.mjs');
    const g=__snow.game;
    g.foes=[];g.shots=[];
    const foe=spawn(g,'blade',0,0);
    Object.assign(g.hero,{x:0,z:8,face:Math.PI});
    Object.assign(foe,{x:0,z:6,state:'roam',pause:.5});
    g.turnPause=.5;
    window.duelist=foe;
  });
  await page.mouse.move(600,270);
  await page.mouse.down({button:'right'});
  const wait=async fn=>{
    try{await page.waitForFunction(fn,null,{timeout:18000});}
    catch(error){
      console.error(await page.evaluate(()=>({hero:__snow.game.hero.state,hp:__snow.game.hero.hp,foe:duelist.state,hint:__snow.hud.combat.snapshot().hint,phase:__snow.hud.combat.snapshot().coach,misses:__snow.hud.combat.snapshot().misses,error:__snow.status.error})));
      await snap('failure');throw error;
    }
  };
  const snap=tag=>page.screenshot({path:out+'/'+tag+'.png'});
  await wait(()=>__snow.game.hero.counter>0);
  await snap('contact');
  await wait(()=>__snow.hud.combat.snapshot().misses===1);
  await wait(()=>__snow.hud.combat.snapshot().coach==='show');
  await page.waitForTimeout(720);
  await snap('demo');
  await wait(()=>__snow.hud.combat.snapshot().coach==='key');
  await snap('attack');
  await page.mouse.click(600,270);
  await page.mouse.up({button:'right'});
  await wait(()=>__snow.hud.combat.snapshot().coach==='mastered');
  await snap('riposte');
  assert.deepEqual(page.problems,[]);
  console.log('Two misses → timed demo → attack emphasis → Returning Spear.');
}finally{
  await browser?.close();await server.close();
}

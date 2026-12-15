// Exercise the actual desktop input route. No synthetic DOM events or direct
// simulation commands. Timing marks are game-side observations, not display latency.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../../tools/lib/browser.mjs';

const server = await serve();
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),
    args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']
  });
  for(const role of ['yulin','tiger']) {
    const page = await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const wait=(fn,value)=>page.waitForFunction(fn,value,{timeout:18000});
    const state=()=>page.evaluate(()=>{
      const {game:g,input:{state:s},mode}=egretGame;
      return {mode,view:s.view,stamina:g.hero.st,time:g.time,hp:g.hero.hp,at:[g.hero.x,g.hero.z],zoom:s.zoom};
    });
    await page.goto(server.url+'FiveRegiments/?practice='+role+'&timing&seed=42&lang=zh&quality=high');
    await wait(()=>window.egretGame?.mode==='fight');
    assert.equal((await state()).time,0);
    await page.mouse.click(640,360);
    await wait(()=>document.pointerLockElement&&egretGame.game.time>0);
    await page.mouse.down();
    await page.mouse.move(620,340);
    await wait(()=>egretGame.game.hero.act?.awaitingRelease&&egretGame.game.hero.act.direction==='UL');
    await page.keyboard.press('KeyQ');
    await page.mouse.up();
    await wait(()=>egretGame.duelTrace().some(e=>e.kind==='feint'&&e.who==='hero'));
    const before=await state();
    await page.keyboard.down('KeyW');
    await page.keyboard.press('ArrowUp');
    await wait(([x,z])=>Math.hypot(egretGame.game.hero.x-x,egretGame.game.hero.z-z)>.06,before.at);
    await page.keyboard.up('KeyW');
    await page.mouse.down({button:'right'});
    await page.mouse.move(641,320);
    await wait(()=>egretGame.game.hero.guard&&egretGame.game.hero.guardDirection==='UR');
    await page.mouse.up({button:'right'});
    await page.mouse.wheel(0,100);
    await wait(()=>egretGame.input.state.zoom>1.01);
    const zoom=(await state()).zoom;
    await page.keyboard.press('KeyV');
    await wait(()=>egretGame.input.state.view==='first');
    await page.mouse.wheel(0,100);
    await page.keyboard.press('KeyV');
    await wait(()=>egretGame.input.state.view==='third');
    assert.equal((await state()).zoom,zoom);
    await page.mouse.down();
    await page.mouse.move(662,341);
    await page.mouse.up();
    await wait(()=>egretGame.duelTrace().some(e=>e.kind==='sample'&&e.up&&e.direction==='DR'));
    await page.keyboard.press('Escape');
    await wait(()=>egretGame.screens.current==='pause'&&!document.pointerLockElement);
    const paused=await state();
    await wait(()=>egretGame.tester.exists('回看三秒'));
    await page.evaluate(()=>egretGame.tester.press('回看三秒'));
    await wait(()=>egretGame.mode==='review');
    await wait(()=>egretGame.mode==='fight'&&egretGame.screens.current==='pause');
    assert.deepEqual(await state(),paused);
    assert.deepEqual(errors,[]);
    console.log('PC practice verified',role);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}

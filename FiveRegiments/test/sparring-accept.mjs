import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve, openPage } from '../../tools/lib/browser.mjs';
const server=await serve();
let browser;
try {
  browser=await chromium.launch({
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
    args:['--enable-webgl','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader']
  });
  const page=await openPage(browser,server.url+'FiveRegiments/?quality=low&lang=zh&seed=42&timing',{width:932,height:385,touch:true});
  const engine=async (fn,x)=>page.waitForFunction(fn,x,{timeout:25000});
  const press=async text=>{
    await engine(s=>window.egretGame?.tester?.exists(s),text);
    await page.evaluate(s=>egretGame.tester.press(s),text);
  };
  const centre=(id,i=1)=>page.evaluate(([id,i])=>{
    const {uiGame:ui,touch}=egretGame,node=touch.targets[id],r=node.hitArea;
    const p=node.localToGlobal(r.width/2,r.height/2),b=ui.canvas.getBoundingClientRect();
    return {x:b.x+p.x*ui.browser.screen.scale,y:b.y+p.y*ui.browser.screen.scale,id:i,force:1};
  },[id,i]);
  const tap=async id=>{const {x,y}=await centre(id);await page.touchscreen.tap(x,y);};
  const ready=async id=>engine(id=>egretGame.mode==='fight'&&egretGame.game?.sparring&&egretGame.game.hero.regiment===id&&
    egretGame.game.time>.08 && egretGame.touch.root.visible,id);
  await press('校场试招  ·  八向对决');
  await ready('yulin');
  await tap('step');
  await engine(()=>egretGame.duelTrace().some(e=>e.kind==='land'&&e.who==='hero'));
  await engine(()=>!egretGame.game.hero.act);
  const cdp=await page.context().newCDPSession(page);
  const gesture=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const left=await centre('stick'),right=await centre('attack',2);
  await gesture('touchStart',left,right);
  const back={...left,y:left.y+39};
  await gesture('touchMove',back,{...right,x:right.x-32,y:right.y-32});
  await engine(()=>egretGame.game.hero.act?.direction==='UL' && egretGame.game.hero.moving>.2);
  await gesture('touchMove',back,right);
  await engine(()=>egretGame.input.state.touch.withdraw);
  await gesture('touchEnd');
  await engine(()=>egretGame.duelTrace().some(e=>e.kind==='feint'&&e.who==='hero'));
  await gesture('touchStart',await centre('guard'));
  await engine(()=>egretGame.game.hero.guard);
  await gesture('touchEnd');
  await tap('pause');
  const state=()=>page.evaluate(()=>[egretGame.game.time,...egretGame.game.men.map(m=>[m.hp,m.st,m.x,m.z,m.face,m.act?.t])]);
  const before=await state();
  await press('回看三秒');
  await engine(()=>egretGame.mode==='review');
  await engine(()=>egretGame.mode==='fight'&&egretGame.screens.current==='pause');
  assert.deepEqual(await state(),before);
  await press('换营');await ready('tiger');
  await tap('pause');await press('再来');await ready('tiger');
  await tap('pause');await press('离开战场');
  await engine(()=>egretGame.screens.current==='title');
  assert.deepEqual(page.problems,[]);
  console.log('Sparring passed: jump, simultaneous movement and aim, withdraw, guard, replay, swap, reset, leave.');
} finally {try {await browser?.close();} finally {await server.close();}}

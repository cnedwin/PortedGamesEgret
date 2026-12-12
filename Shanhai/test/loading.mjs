// Exercise the actual launch failure, recovery and gesture path on the public page.
import {chromium} from 'playwright';
import {serve,launch} from '../../tools/lib/browser.mjs';
import assert from 'node:assert/strict';
const host=await serve();
let browser;
try{
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  const page=await browser.newPage({viewport:{width:932,height:320},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/wuzu.glb',r=>r.abort('failed'));
  await page.goto(host.url+'Shanhai/?verify=1');
  const retry=page.getByRole('button',{name:/重试/});
  await retry.waitFor({timeout:12000});
  await page.unroute('**/wuzu.glb');
  let grunt=0,fish=0,hero=0;
  await page.route('**/wuzu.glb',async r=>{
    hero++;
    await new Promise(done=>setTimeout(done,380));
    await r.continue();
  });
  await page.route('**/creatures/grunt.glb',r=>++grunt===1?r.abort('failed'):r.continue());
  await page.route('**/creatures/fish.glb',r=>{fish++;return r.abort('failed')});
  await retry.click();
  await page.waitForFunction(()=>window.liubo?.read().ready);
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>!liubo.read().title&&liubo.read().panel===null);
  const cdp=await page.context().newCDPSession(page);
  const finger=y=>[{x:590,y,id:1}];
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:finger(210)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:finger(144)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(()=>liubo.read().zoom>1.2);
  await page.waitForFunction(()=>{
    const {ready,failed}=liubo.read().creatures;
    return ready.length+failed.length===7;
  });
  const result=await page.evaluate(()=>liubo.read());
  assert.equal(hero,1,'one warrior request per navigation');
  assert.equal(grunt,2);assert.equal(fish,2);
  assert.ok(result.creatures.ready.includes('grunt'));
  assert.deepEqual(result.creatures.failed,['fish']);
  assert.equal(result.mode,'play');
  await page.unroute('**/creatures/fish.glb');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>liubo.read().buttons.retryModels);
  const b=await page.evaluate(()=>liubo.read().buttons.retryModels);
  await page.touchscreen.tap(b.x*932,b.y*320);
  await page.waitForFunction(()=>liubo.read().creatures.ready.length===7);
  assert.equal(await page.evaluate(()=>!!liubo.read().buttons.retryModels),false);
  // Fresh run. Suppress the first encounter entirely until the explicit retry.
  await page.evaluate(()=>localStorage.clear());
  await page.unroute('**/creatures/grunt.glb');
  await page.route('**/creatures/grunt.glb',r=>r.abort('failed'));
  await page.route(/\/bundle\/chapter\.gz(?:\?.*)?$/,r=>r.abort('failed'));
  await page.reload();
  await page.waitForFunction(()=>window.liubo?.read().buttons.retryModels);
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>liubo.read().panel==='stream');
  const frozen=await page.evaluate(()=>liubo.read());
  await page.waitForTimeout(680);
  const after=await page.evaluate(()=>liubo.read());
  assert.equal(frozen.tick,0);assert.equal(after.tick,frozen.tick);
  assert.equal(after.player.hp,after.player.maxHp);
  await page.unroute('**/creatures/grunt.glb');
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>liubo.read().panel===null&&liubo.read().tick>2);
  assert.ok(await page.evaluate(()=>liubo.read().creatures.ready.includes('grunt')));
  // The trial must also be escapable with a controller if Kui is unavailable.
  await page.route('**/creatures/kui.glb',r=>r.abort('failed'));
  await page.addInitScript(()=>{
    const buttons=Array.from({length:17},()=>({pressed:false,value:0}));
    navigator.getGamepads=()=>[{id:'QA',index:0,connected:true,mapping:'standard',buttons,axes:[0,0,0,0]}];
    window.pressPad=async index=>{
      const frames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      Object.assign(buttons[index],{pressed:true,value:1});
      await frames();
      Object.assign(buttons[index],{pressed:false,value:0});
      await frames();
    };
  });
  const press=i=>page.evaluate(i=>window.pressPad(i),i);
  const tap=async id=>{
    const b=await page.evaluate(id=>liubo.read().buttons[id],id);
    await page.touchscreen.tap(b.x*932,b.y*320);
  };
  await page.reload();
  await page.waitForFunction(()=>window.liubo?.read().ready);
  await press(3); // Y opens the current hero's trial board.
  await page.waitForFunction(()=>liubo.read().buttons.spar);
  await press(1);
  await page.waitForFunction(()=>liubo.read().buttons.origins);
  await page.keyboard.press('o');
  await page.waitForFunction(()=>liubo.read().buttons.tryOrigin0);
  await page.keyboard.press('t');
  await page.waitForFunction(()=>liubo.read().buttons.duel);
  await press(1);
  await page.waitForFunction(()=>liubo.read().buttons.tryOrigin0);
  await press(1);
  await page.waitForFunction(()=>liubo.read().buttons.origins);
  await press(6); // LT
  await page.waitForFunction(()=>liubo.read().buttons.job4);
  await tap('job4');
  await page.waitForFunction(()=>liubo.read().buttons.trial);
  await tap('trial');
  await page.waitForFunction(()=>liubo.read().panel==='stream'&&liubo.read().buttons.retryModels);
  assert.equal(await page.evaluate(()=>liubo.read().tick),0);
  await press(1); // B
  await page.waitForFunction(()=>liubo.read().panel==='path'&&!liubo.read().trial);
  await page.unroute('**/creatures/kui.glb');
  await tap('trial');
  await page.waitForFunction(()=>liubo.read().buttons.retryModels);
  await press(0); // A retries
  await page.waitForFunction(()=>liubo.read().buttons.ultimate);
  await press(7); // RT
  await page.waitForFunction(()=>liubo.read().player.valor===0);
  await press(9); // Start
  await page.waitForFunction(()=>liubo.read().panel==='pause');
  const paused=await page.evaluate(()=>liubo.read().tick);
  await press(13);await press(15);await press(0); // down, right to scenic view, A
  await page.waitForFunction(()=>liubo.read().panel==='vista');
  await press(1); // back to Pause
  await page.waitForFunction(()=>liubo.read().panel==='pause');
  assert.equal(await page.evaluate(()=>liubo.read().tick),paused);
  for(let i=0;i<3;i++)await press(13); // down to Quit
  await press(0);
  await page.waitForFunction(()=>liubo.read().panel==='path'&&!liubo.read().trial);
  console.log('Controller trial, interrupted Kui load, retry, ultimate and exit passed');
  assert.deepEqual(errors,[]);
  console.log('Hero retry, delayed and unavailable enemies, input zoom, no invisible damage, direct module recovery passed');
} finally{await browser?.close();await host.close()}

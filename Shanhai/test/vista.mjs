// Exercise the actual paused camera, routed input, skyline and fallback.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {serve,launch} from '../../tools/lib/browser.mjs';
const dir=process.env.QA_DIR||'test/result';
await mkdir(dir,{recursive:true});
const host=await serve(),shots=[],errors=[];
let browser,page;
try{
  const angle=process.platform==='win32'?'d3d11':process.platform==='darwin'?'metal':'gl';
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle='+angle]}):await launch();
  const width=Number(process.env.WIDTH||1280),height=Math.round(width*9/16);
  page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  let loads=0;
  page.on('request',r=>{if(r.url().endsWith('realms.webp'))loads++});
  const read=()=>page.evaluate(()=>liubo.read());
  const wait=async k=>{
    await page.waitForFunction(k=>window.liubo?.read().ready&&liubo.read().buttons[k],k,{timeout:20000});
    return read();
  };
  const tap=async k=>{
    const b=(await wait(k)).buttons[k];
    await page.touchscreen.tap(width*b.x,height*b.y);
    await page.waitForTimeout(92);
  };
  const ready=async()=>{
    await page.goto(host.url+'Shanhai/?verify=1&quality='+(process.env.LOW?'low':'high'));
    await wait('challenge');
    await tap('challenge');await tap('hunt');await wait('chase');
  };
  const shot=async id=>{
    await page.waitForTimeout(115);
    const {chapter,tick,panel,lens,draws,triangles,skyReady}=await read();
    console.log(id,chapter,tick,panel,skyReady);
    shots.push({id,chapter,tick,panel,lens,draws,triangles,skyReady});
    await page.screenshot({path:join(dir,id+'.png')});
  };
  await ready();
  assert.equal(loads,0);
  for(let i=0;i<10;i++){
    await tap('route'+i);
    await tap('chase');
    const {chapter}=await wait('ultimate');
    if(chapter!==1)await page.waitForFunction(()=>liubo.read().skyReady,null,{timeout:7000});
    await tap('pause');
    const before=await read();
    await tap('vista');
    await page.waitForFunction(()=>liubo.read().panel==='vista');
    if(!i){
      await shot('guide');
      await tap('closer');assert.ok((await read()).lens.zoom>1);
      await tap('farther');assert.ok(Math.abs((await read()).lens.zoom-1)<1e-6);
      const session=await page.context().newCDPSession(page);
      const points=d=>[-1,1].map((sign,i)=>({x:width*(.55+d*sign),y:height*.45,id:i+1}));
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(.06)});
      for(const d of [.075,.09,.105])
        await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(d)});
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(()=>liubo.read().lens.zoom>1.45);
      assert.equal((await read()).lens.clean,false);
      await tap('reframe');
      assert.deepEqual((await read()).lens,shots[0].lens);
    }
    await page.touchscreen.tap(width*.54,height*.63);
    await page.waitForFunction(()=>liubo.read().lens?.clean);
    await shot('ch'+chapter);
    assert.deepEqual((await read()).buttons,{});
    if(!i){
      await page.mouse.move(width*.56,height*.51);await page.mouse.down();
      await page.mouse.move(width*.42,height*.43,{steps:4});await page.mouse.up();
      await page.mouse.wheel(0,-100);
      await shot('orbit');
      const {lens}=await read();
      assert.ok(lens.clean&&lens.zoom>1&&lens.pitch<.24&&lens.angle>.01);
      await page.keyboard.press('f');
      await page.waitForFunction(()=>!liubo.read().lens.clean);
      assert.deepEqual((await read()).lens,shots[0].lens);
    }else await page.touchscreen.tap(width*.54,height*.63);
    await tap('back');
    const after=await wait('quit');
    assert.equal(after.panel,'pause');
    assert.equal(after.tick,before.tick);
    assert.deepEqual(after.player,before.player);
    await tap('quit');await wait('chase');
  }
  assert.equal(loads,1);
  // An unavailable decorative atlas must leave the real boss playable.
  await page.route('**/assets/realms.webp',r=>r.abort());
  await ready();await tap('chase');await wait('ultimate');
  await page.waitForTimeout(300);await shot('fallback');
  const v=await read();
  assert.ok(!v.skyReady&&v.mode==='play'&&v.tick>0&&!v.warning);
  assert.deepEqual(errors,[]);
}finally{
  try{
    await writeFile(join(dir,'results.json'),JSON.stringify({errors,shots},null,2));
    if(page&&!page.isClosed())await page.screenshot({path:join(dir,'end.png')});
  }finally{await browser?.close();await host.close()}
}

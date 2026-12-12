// EDGE=1 QA_DIR=/tmp/liubo-armory node test/armory.mjs
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';

const dir=process.env.QA_DIR||'test/result';
await mkdir(dir,{recursive:true});
const host=await serve(),issues=[],shots=[];
let browser,page;
try{
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  page.on('pageerror',e=>issues.push(e.stack));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,270))});
  const read=()=>page.evaluate(()=>liubo.read());
  const wait=fn=>page.waitForFunction(fn,null,{timeout:45000});
  const tap=async key=>{
    const b=(await read()).buttons[key],{width,height}=page.viewportSize();
    assert.ok(b,key);
    await page.touchscreen.tap(b.x*width,b.y*height);
    await page.waitForTimeout(100);
  };
  const snap=async id=>{
    shots.push({id,...await read()});
    if(process.env.CAPTURES||['runes','forge','scorch'].includes(id))
      await page.screenshot({path:join(dir,id+'.png')});
  };
  const rack=async()=>(await read()).profile.forge;
  const title=()=>wait(()=>window.liubo?.read().ready&&liubo.read().buttons.challenge);
  await page.goto(host.url+'Shanhai/?verify=1&quality=high'+(process.env.QUERY||''));
  await title();
  await tap('begin');
  await wait(()=>!!liubo.read().buttons.pause);
  await page.keyboard.press('g');
  await wait(()=>liubo.read().panel==='forge');
  await snap('empty');
  await tap('back');await tap('back');
  await page.evaluate(async()=>{
    const {botInput}=await import('./test/sim-bot.mjs');
    liubo.drive(s=>{
      if(s.mode==='inscribe'){liubo.drive(null);return {}}
      return botInput(s,2,'all');
    },14);
  });
  await wait(()=>liubo.read().panel==='inscribe');
  await snap('runes');
  await tap('choice0');
  await tap('bag');await tap('forge');
  assert.equal((await read()).runes.picks.length,1);
  assert.ok((await rack()).items.length>=3);
  await tap('piece-1');
  const before=(await read()).profile;
  await snap('forge');
  await tap('raise');await tap('back');
  assert.deepEqual((await read()).profile,before);
  await tap('raise');await tap('acceptForge');
  assert.equal((await read()).profile.gold,before.gold-60);
  await tap('fuse');await tap('piece-2');await snap('fuse');
  await tap('back');await tap('back');
  const initial=await rack();
  for(const [width,height] of [[390,844],[932,320],[1280,720]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(350);
    if(width!==1280)await snap('forge-'+width);
    await tap('fuse');await tap('piece-2');
    if(width!==1280){
      await snap('fuse-'+width);
      await tap('back');await tap('back');
      assert.deepEqual(await rack(),initial);
    }
  }
  await tap('acceptForge');
  const after=await rack(),core=after.items.find(g=>g.id===1);
  assert.equal(core.plus,1);assert.equal(core.tier,1);
  assert.equal(core.trait,initial.items.find(g=>g.id===1).trait);
  assert.equal(after.wear[0],1);assert.ok(!after.items.find(g=>g.id===2));
  await snap('forged');
  await page.reload();await title();
  await tap('begin');await wait(()=>!!liubo.read().buttons.pause);
  assert.deepEqual(await rack(),after);
  assert.equal((await read()).runes.picks.length,1);
  // Finish both other routes and deliberately take a hit in Return I.
  // The action clock and charge must freeze under the opened satchel.
  await page.evaluate(async()=>{
    const {botInput}=await import('./test/sim-bot.mjs');
    liubo.drive(s=>{
      if(s.player.erosion>=1){liubo.drive(null);return {}}
      const input=botInput(s,2,'all');
      if(s.phase)input.dodge=false;
      return input;
    },18);
  });
  await wait(()=>liubo.read().player.erosion>=1);
  await snap('scorch');
  await tap('bag');
  const stopped=(await read()).player.erosionTicks;
  await page.waitForTimeout(180);
  assert.ok(stopped>0);
  assert.equal((await read()).player.erosionTicks,stopped);
  await tap('back');
  await page.evaluate(async()=>{
    const {botInput}=await import('./test/sim-bot.mjs');
    liubo.drive(s=>botInput(s,2,'all'),12);
  });
  await wait(()=>liubo.read().mode==='won');
  const won=await read();
  assert.equal(won.player.erosion,undefined);
  assert.equal(won.runes.picks.length,3);
  assert.equal(won.power,2);
  assert.deepEqual(issues,[]);
  console.log('Armory, choice, cancel, fuse, reload and touch passed',shots.length);
}catch(e){
  if(page)await page.screenshot({path:join(dir,'failure.png')}).catch(()=>{});
  console.error(issues.slice(0,3),await page?.evaluate(()=>window.liubo?.read().panel).catch(()=>null));
  throw e;
}finally{
  await browser?.close();
  await host.close();
  await writeFile(join(dir,'armory.json'),JSON.stringify({issues,shots},null,2));
}

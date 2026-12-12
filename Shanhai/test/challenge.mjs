// EDGE=1 QA_DIR=/tmp/liubo-storm node test/challenge.mjs
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';
import {KEY} from '../src/saves.mjs';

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
  const wait=fn=>page.waitForFunction(fn,null,{timeout:16000});
  const tap=async key=>{
    const b=(await read()).buttons[key],{width,height}=page.viewportSize();
    assert.ok(b,key);
    await page.touchscreen.tap(b.x*width,b.y*height);
    await page.waitForTimeout(100);
  };
  const snap=async id=>{
    shots.push({id,...await read()});
    await page.screenshot({path:join(dir,id+'.png')});
  };
  const record=()=>page.evaluate(key=>localStorage.getItem(key),KEY);
  const title=()=>wait(()=>window.liubo?.read().ready&&liubo.read().buttons.challenge);
  await page.goto(host.url+'Shanhai/?verify=1&quality=high'+(process.env.QUERY||''));
  await title();
  await page.waitForTimeout(315);await snap('near');
  await tap('begin');await wait(()=>!!liubo.read().buttons.pause);
  await tap('pause');await tap('quit');await title();
  const before=await record();
  assert.ok(before);
  await tap('challenge');await snap('rules');
  for(const job of [3,4,5,6]){
    await tap('job'+job);await tap('duel');
    await wait(()=>liubo.read().buttons.ultimate);
    const active=await read();
    assert.ok(active.challenge&&active.trial&&!active.buttons.potion);
    assert.equal(active.player.potions,0);
    assert.equal(active.profile.job,job);
    if(job===3){
      // Walk behind Kui, actually passing through him with a forward dash.
      await page.evaluate(()=>{
        const start=liubo.read().tick;
        liubo.drive(s=>{
          const p=s.player,b=s.enemies[0];
          if(p.z<b.z-1.85){window.crossed=true;liubo.drive(null);return {}}
          return {z:-1,dodge:s.tick===start+11};
        });
      });
      await wait(()=>window.crossed&&liubo.read().cover>.2&&liubo.read().locator);
      await snap('rear');
      await tap('pause');await tap('quit');
      await wait(()=>liubo.read().panel==='challenge');
      assert.equal(await record(),before);
      await tap('duel');await wait(()=>liubo.read().buttons.ultimate);
      // Supply only the sidestep. A real touch must consume the reply.
      await page.evaluate(()=>liubo.drive(s=>{
        if(s.player.relay){liubo.drive(null);return {}}
        if(s.hazards[0]?.t<.055&&!s.player.dodgeCd)return {dodge:true,dodgeX:1};
        return {};
      }));
      await wait(()=>!!liubo.read().player.relay);
      const p=await read();
      assert.ok(p.player.counter>0);
      assert.deepEqual(p.buttons.attack,active.buttons.attack);
      await snap('return');
      await tap('attack');
      await wait(()=>liubo.read().returns===1);
      await snap('reply');
      assert.equal((await read()).ripostes,1);
      await page.evaluate(()=>liubo.drive(()=>({}),24));
      await wait(()=>liubo.read().panel==='trialLoss');
      assert.deepEqual((await read()).trophies,[null,null,null,null]);
      await tap('again');
      await wait(()=>liubo.read().buttons.ultimate);
      assert.equal((await read()).returns,0);
    }
    await page.evaluate(async()=>liubo.drive((await import('./test/sim-bot.mjs')).botInput,14));
    await wait(()=>liubo.read().panel==='trialWin');
    const v=await read();
    assert.equal(v.phase,4);
    assert.equal(v.rank,3);
    assert.equal(v.trophies[job-3].rank,3);
    assert.equal(v.profile.clears,0);
    console.log(job,v.rank,v.ripostes,v.returns,v.tick);
    await snap('won'+job);await tap('quit');
    await wait(()=>liubo.read().panel==='challenge');
    assert.equal(await record(),before);
  }
  await page.reload();await title();await tap('challenge');
  assert.ok((await read()).trophies.every(m=>m.rank===3));
  await snap('collection');
  await page.keyboard.press('Escape');await title();
  await tap('language');
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>{
    const action=document.querySelector('[aria-label="Storm Trial"]');
    const button=liubo.read().buttons.challenge,rect=action?.getBoundingClientRect();
    // Wait for both the native HUD and its accessibility projection to
    // finish resizing. A stale landscape target is also taller than 44 px.
    return button?.x>.75&&rect?.height>=44&&rect.width>=44&&rect.right<=innerWidth&&
      Math.abs(rect.x+rect.width/2-button.x*innerWidth)<2;
  },null,{timeout:3500});
  await tap('challenge');
  await wait(()=>liubo.read().panel==='challenge');
  for(const [width,height] of [[932,320],[390,844]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(230);
    await snap('english'+width);
    await tap('job4');
    assert.equal((await read()).panel,'challenge');
  }
  assert.deepEqual(issues,[]);
}catch(e){
  if(page)await page.screenshot({path:join(dir,'failure.png')}).catch(()=>{});
  console.error(issues.slice(0,3));
  throw e;
}finally{
  await browser?.close();
  await host.close();
  await writeFile(join(dir,'challenge.json'),JSON.stringify({issues,shots},null,2));
}

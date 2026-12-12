// EDGE=1 QA_DIR=/tmp/shanhai-hunt node test/threefold.mjs
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';
import {routes} from '../src/sim/hunt.mjs';
import {collectibles} from '../src/actors/collection.mjs';
import {KEY} from '../src/saves.mjs';

const dir=process.env.QA_DIR||'test/result';
await mkdir(dir,{recursive:true});
const host=await serve(),shots=[],issues=[];
let browser,page;
try{
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  page.on('pageerror',e=>{console.log(e.message);issues.push(e.stack)});
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,280))});
  const read=()=>page.evaluate(()=>liubo.read());
  const wait=async key=>{
    await page.waitForFunction(k=>window.liubo?.read().ready&&!!liubo.read().buttons[k],key,{timeout:24000});
    return read();
  };
  const press=async key=>{
    const b=(await wait(key)).buttons[key],{width,height}=page.viewportSize();
    await page.touchscreen.tap(b.x*width,b.y*height);
    await page.waitForTimeout(95);
  };
  const snap=async id=>{
    const state=await read();
    console.log(id,state.chapter,state.mode,state.panel,state.hunt?.ticks,state.rank);
    shots.push({id,...state});
    await page.screenshot({path:join(dir,id+'.png')});
  };
  const saved=()=>page.evaluate(key=>localStorage.getItem(key),KEY);
  const drive=()=>page.evaluate(async()=>{
    const {botInput}=await import('./test/sim-bot.mjs');
    liubo.drive(botInput,24);
  });
  const go=async lang=>{
    await page.goto(host.url+'Shanhai/?verify=1&lang='+lang);
    await wait('challenge');
  };
  await go('zh');
  await press('begin');await press('pause');await press('quit');await wait('challenge');
  const original=await saved();
  assert.ok(original);
  await page.keyboard.press('t');await wait('hunt');await snap('challenge');
  await page.keyboard.press('h');await wait('chase');await snap('tracks');
  const count=Number(process.env.ROUTES||10);
  for(let i=0;i<count;i++){
    if(!i)await page.keyboard.press('1');
    else await press('route'+i);
    assert.equal((await read()).route,i);
    if(i===2)await snap('last-night');
    await press('chase');
    for(let leg=0;leg<3;leg++){
      const state=await wait('ultimate'),chapter=routes[i][leg];
      assert.ok(state.trial&&state.hunt&&!state.warning);
      assert.equal(state.chapter,chapter);
      assert.equal(state.hunt.leg,leg);
      assert.ok(state.creatures.ready.includes(collectibles(state)?.kui??'kui'));
      assert.ok(state.creatures.ready.length<=4);
      assert.ok(!state.buttons.bag&&!state.buttons.map);
      if(i===0||i===2)await snap('fight-'+i+'-'+leg);
      await drive();
      const result=await wait(leg===2?'again':'gift0');
      assert.equal(result.panel,leg===2?'huntWin':'huntPick');
      if(leg!==2){
        if(i===0)await snap('gifts-'+leg);
        const choice=(i+leg)%3;
        if(i===0&&leg===1)await page.keyboard.press(''+(choice+1));
        else await press('gift'+choice);
        const next=await wait('ultimate');
        assert.equal(next.hunt.gifts.at(-1),result.hunt.offers[choice]);
        assert.equal(next.player.potions,result.player.potions);
      }else{
        assert.ok(result.rank>0);
        assert.equal(result.records[i].rank,result.rank);
        await snap('won-'+i);
        if(i===0){
          await press('again');const retry=await wait('ultimate');
          assert.equal(retry.hunt.seed,result.hunt.seed);
          assert.equal(retry.hunt.leg,0);
          await press('pause');
        }
        await press('quit');await wait('chase');
        assert.equal(await saved(),original);
      }
    }
  }
  await page.setViewportSize({width:390,height:844});
  await go('en');
  await press('challenge');await press('hunt');
  const restored=await wait('chase');
  assert.equal(restored.records.filter(Boolean).length,count);
  await snap('portrait');
  await press('back');await press('job4');await press('hunt');
  assert.equal((await wait('chase')).records.filter(Boolean).length,0);
  await press('back');await press('back');await press('origins');
  await press('origin2');await press('tryOrigin2');await press('hunt');await press('chase');
  const guest=await wait('ultimate');
  assert.equal(guest.originPreview,2);assert.equal(guest.active,0);
  await drive();await wait('gift0');await snap('guest');
  await press('quit');await press('back');await press('back');await press('back');await wait('challenge');
  assert.equal(await saved(),original);
  assert.deepEqual(issues,[]);
}finally{
  try{
    if(page&&!page.isClosed()){
      await page.screenshot({path:join(dir,'end.png')});
      await writeFile(join(dir,'receipts.json'),JSON.stringify({issues,shots,final:await page.evaluate(()=>window.liubo?.read())},null,2));
    }
  }finally{await browser?.close();await host.close()}
}

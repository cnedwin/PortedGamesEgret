// EDGE=1 QA_DIR=/tmp/shanhai-origins node test/origins.mjs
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
  const wait=fn=>page.waitForFunction(fn,null,{timeout:18000});
  const tap=async key=>{
    const b=(await read()).buttons[key],{width,height}=page.viewportSize();
    assert.ok(b,key);
    await page.touchscreen.tap(b.x*width,b.y*height);
    await page.waitForTimeout(100);
  };
  const title=()=>wait(()=>window.liubo?.read().ready&&liubo.read().buttons.origins);
  const names=['wuzu','youxia','fangshi','wuzhu'];
  const loaded=[];
  page.on('request',req=>{
    const match=req.url().match(/\/assets\/(?:heroes\/)?(\w+)\.glb/);
    if(match)loaded.push(match[1]);
  });
  await page.goto(host.url+'Shanhai/?verify=1&quality=high');
  await title();
  assert.deepEqual(loaded,['wuzu']);
  await page.keyboard.press('o');
  await wait(()=>liubo.read().panel==='origins');
  await tap('origin1');
  await page.keyboard.press('Escape');
  await title();
  assert.equal((await read()).active,0);
  for(const id of [0,1,2,3,0]){
    await tap('origins');
    await wait(()=>liubo.read().panel==='origins');
    if((await read()).active!==id)await tap('origin'+id);
    await page.waitForFunction(i=>{
      const s=liubo.read();
      return s.originError||s.originPreview===i&&s.buttons['selectOrigin'+i];
    },id,{timeout:15000});
    assert.equal((await read()).originError,false);
    const previous=(await read()).originSlots;
    if(id===0&&shots.length)assert.ok(previous.every(Boolean));
    if(id===2)await page.setViewportSize({width:932,height:430});
    await page.waitForTimeout(350);
    await page.screenshot({path:join(dir,'select-'+id+'.png')});
    await tap('selectOrigin'+id);
    await wait(()=>liubo.read().buttons.pause);
    const s=await read();
    assert.equal(s.profile.origin??0,id);
    assert.equal(s.active,id);
    assert.equal(s.level,1);
    assert.equal(s.trial,false);
    assert.equal(s.warning,false);
    if(id===0&&shots.length)assert.ok(s.tick>=shots[0].tick);
    await page.keyboard.down('w');
    await page.waitForTimeout(620);
    await page.keyboard.up('w');
    await page.keyboard.down('d');
    await wait(()=>Math.abs(liubo.read().player.angle-Math.PI/2)<.05);
    await page.keyboard.up('d');
    await page.keyboard.down('j');
    await wait(()=>liubo.read().player.attack>0);
    await page.screenshot({path:join(dir,'strike-'+id+'.png')});
    await page.keyboard.up('j');
    assert.equal((await read()).warning,false);
    await tap('pause');
    const frozen=await read();
    assert.equal(frozen.panel,'pause');
    shots.push({name:names[id],tick:frozen.tick,z:frozen.player.z,previous});
    console.log(names[id],frozen.tick,frozen.player.z);
    await tap('quit');
    await title();
    loaded.length=0;
    await page.reload();
    await title();
    const hero=await read();
    assert.equal(hero.active,id);
    assert.equal(hero.level,1);
    assert.equal(hero.trial,false);
    assert.equal(hero.profile.origin??0,id);
    assert.deepEqual(loaded,[names[id]]);
    if(id===2){
      await page.setViewportSize({width:1280,height:720});
      await page.waitForTimeout(400); // wait for the Egret stage to relayout
    }
  }
  assert.deepEqual(issues,[]);
}catch(e){
  if(page)await page.screenshot({path:join(dir,'failure.png')}).catch(()=>{});
  console.error(issues.slice(0,3),await page?.evaluate(()=>{
    const s=window.liubo?.read();
    return s&&[s.active,s.panel,s.originPreview,s.originError,Object.keys(s.buttons)];
  }).catch(()=>null));
  throw e;
}finally{
  await browser?.close();
  await host.close();
  await writeFile(join(dir,'receipts.json'),JSON.stringify({issues,shots},null,2));
}

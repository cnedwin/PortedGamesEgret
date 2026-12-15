// EDGE=1 QA_DIR=/tmp/shanhai-realms node test/realms.mjs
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
  const wait=fn=>page.waitForFunction(fn,null,{timeout:90000});
  const tap=async key=>{
    const b=(await read()).buttons[key],{width,height}=page.viewportSize();
    assert.ok(b,key);
    await page.touchscreen.tap(b.x*width,b.y*height);
    await page.waitForTimeout(100);
  };
  const snap=async (id,capture=false)=>{
    const {chapter,mode,panel,profile,phase,warning,keys,entry,tick,draws,triangles}=await read();
    shots.push({id,chapter,mode,panel,profile,phase,warning,keys,entry,tick,draws,triangles});
    console.log(id,chapter,mode,phase,tick,keys,profile.codex,profile.dust,warning);
    if(capture||process.env.CAPTURES)await page.screenshot({path:join(dir,id+'.png')});
    assert.equal(warning,false,id);
  };
  const title=()=>wait(()=>window.liubo?.read().ready&&liubo.read().buttons.realms);
  await page.goto(host.url+'Shanhai/?verify=1&quality=high'+(process.env.QUERY||''));
  await title();
  await tap('realms');
  assert.ok(!(await read()).buttons.realm2);
  await tap('realm1');
  const final=Number(process.env.UNTIL??10);
  assert.ok([3,6,10].includes(final));
  for(let chapter=1;chapter<=final;chapter++){
    await wait(()=>liubo.read().buttons.pause);
    assert.equal((await read()).chapter,chapter);
    if(chapter===5){
      await tap('bag');await tap('pacts');await tap('pact4');
      assert.equal((await read()).profile.pact,undefined);
      await tap('pact4');await tap('back');await tap('back');
      assert.equal((await read()).profile.pact,4);
    }
    await tap('map');
    await tap('trail1');
    assert.equal((await read()).target,13);
    await tap('back');
    await page.evaluate(async()=>{
      const {botInput}=await import('./test/sim-bot.mjs');
      const pilot=s=>botInput(s,1,'all');
      liubo.drive(s=>{
        if(s.chapter&&s.phase)liubo.drive(pilot,1);
        return pilot(s);
      },24);
    });
    if(chapter>1){
      await wait(()=>liubo.read().phase>0);
      await page.waitForTimeout(1300);
      await snap('battle-'+chapter,[4,6,8,10].includes(chapter));
      await page.evaluate(async()=>{
        const {botInput}=await import('./test/sim-bot.mjs');
        liubo.drive(s=>botInput(s,1,'all'),24);
      });
    }
    await wait(()=>liubo.read().mode==='won'&&liubo.read().buttons.quit);
    await snap('won-'+chapter);
    const {profile,keys}=await read();
    assert.equal(keys,3);
    assert.equal((await read()).trail,undefined);
    assert.equal(profile.clears,chapter);
    assert.equal(profile.codex,16**chapter-1);
    if(chapter>1)assert.equal(profile.pearls,7);
    if(chapter>=4)assert.equal(profile.fragments,8**(chapter-3)-1);
    if(chapter<final)await tap('realmNext');
  }
  const won=await read();
  assert.equal(won.profile.dust,12);
  assert.equal(won.profile.forge.items.length,final*9-2);
  if(final===10)assert.ok(!won.buttons.realmNext);
  await tap('quit');
  await title();
  await tap('realms');
  await tap('bestiary');
  await tap('entry'+(final*4-1));
  assert.equal((await read()).entry,final*4-1);
  if(final>3)await tap('bookPrev');
  if(final>3)await tap('bookNext');
  await snap('bestiary');
  await tap('back');
  await tap('realm3');
  await wait(()=>liubo.read().buttons.bag);
  await tap('bag');
  if(final>=4){
    await tap('pacts');
    await tap('pact'+final);
    await tap('back');
    assert.equal((await read()).profile.pact,final);
  }
  await tap('forge');
  if((await read()).buttons.wear)await tap('wear');
  const before=(await read()).profile.forge.items.at(-1);
  await tap('etch');
  const next=(await read()).shop.quote.next;
  assert.notEqual(before.extra,next);
  await tap('acceptForge');
  await snap('etched');
  const initial=(await read()).profile;
  await tap('recycle');
  const quote=(await read()).shop.quote;
  assert.ok(quote.ids.length>0);
  await tap('back');
  assert.deepEqual((await read()).profile,initial);
  await tap('recycle');
  await tap('acceptForge');
  await snap('salvaged');
  await page.reload();
  await title();
  const {chapter,profile}=await read();
  assert.equal(chapter,3);
  assert.equal(profile.dust,11);
  if(final>=4)assert.equal(profile.pact,final);
  assert.equal(profile.gold,initial.gold-quote.cost);
  assert.deepEqual(profile.forge.items,initial.forge.items.filter(g=>!quote.ids.includes(g.id)));
  assert.deepEqual(profile.forge.wear,initial.forge.wear);
  assert.equal(profile.forge.items.at(-1).extra,next);
  await tap('realms');
  await tap('realm2');
  assert.equal((await read()).panel,'switchRealm');
  await tap('back');
  assert.equal((await read()).chapter,3);
  await tap('realm2');
  await tap('travel');
  await wait(()=>liubo.read().buttons.pause);
  assert.equal((await read()).chapter,2);
  await snap('travel');
  await page.keyboard.press('Tab');
  await wait(()=>liubo.read().buttons.trail2);
  await page.keyboard.press('3');
  await wait(()=>liubo.read().target===20);
  await page.keyboard.press('3');
  await wait(()=>liubo.read().target===2);
  await tap('back');
  assert.deepEqual(issues,[]);
}catch(e){
  if(page)await page.screenshot({path:join(dir,'failure.png')}).catch(()=>{});
  console.error(issues.slice(0,3),await page?.evaluate(()=>{
    const s=window.liubo?.read();
    return s&&[s.chapter,s.panel,s.mode,s.room,s.phase,s.tick,Object.keys(s.buttons)];
  }).catch(()=>null));
  throw e;
}finally{
  await browser?.close();
  await host.close();
  await writeFile(join(dir,'receipts.json'),JSON.stringify({issues,shots},null,2));
}

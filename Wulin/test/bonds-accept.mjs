import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {serve,launch,openPage} from '../../tools/lib/browser.mjs';
import {wait,activate,press} from './screen-route.mjs';
import {riteView} from '../src/core/rites.mjs';
const out=process.env.OUT,server=await serve(),browser=await launch();
try{
  if(out)await mkdir(out,{recursive:true});
  const page=await openPage(browser,server.url+'Wulin/?seed=7&quality=low',{width:1280,height:800});
  const click=(action,data)=>activate(page,action,data);
  const snap=async name=>{
    await page.waitForTimeout(1350);
    if(out)await page.screenshot({path:out+'/'+name+'.png'});
    console.log(name);
  };
  await wait(page,()=>window.egretGame?.ready,undefined,'title ready');
  await page.evaluate(()=>__wulin.native.game.canvas.focus());
  await click('page',{page:'prologue'});await click('skip-prologue');await click('sect-next');
  await click('new');await press(page,'button:确认');
  await wait(page,()=>__wulin.picture.stage?.frames>3,undefined,'initial seat',120000);
  await click('guide-go',{tab:'recruit'});
  await click('page',{page:'disciples'});
  await snap('roster');
  await click('find-pupil');
  await snap('portrait');
  await click('command-toggle');
  await click('page',{page:'disciples'});
  await click('list-page',{key:'roster',page:1});
  const smith=await page.evaluate(()=>Object.values(__wulin.world.persons).find(p=>p.school===__wulin.world.playerSect&&p.job?.kind==='craft').id);
  await click('find-pupil',{id:smith});
  await snap('workshop');
  const view=async()=>riteView(await page.evaluate(()=>__wulin.world));
  const play=move=>click('rite-play',{move});
  for(let season=0;season<3;season++){
    // Only skip the interval. Pick, play and return via real controls.
    if(season)await page.evaluate(()=>__wulin.world.day+=90);
    await click('sheet',{kind:'rites'});
    await click('rite-begin');
    const {code,pair}=await view();
    if(season===1){await snap('pledge');await click('rite-confer',{choice:'pledge'});}
    await play(season?code[0]:1-code[0]);await play(season===2?1-code[1]:code[1]);
    if(season===2){await snap('revise');await click('rite-confer',{choice:'revise'});}
    await play(code[2]);
    const {receipt}=await view();
    assert.equal(receipt.won,!!season);
    assert.equal(!!receipt.awards,season===1);
    await snap('receipt-'+season);
    await click('find-pupil');
    await page.waitForTimeout(1400);
    for(let i=0;i<4&&await page.evaluate(()=>!!__wulin.ui.sheet);i++){
      console.log('closing',await page.evaluate(()=>__wulin.ui.sheet.kind));
      await click('close');await page.waitForTimeout(550);
    }
    await snap('pair-'+season);
    const here=await page.evaluate(()=>__wulin.picture.seat.residents());
    const [a,b]=pair.map(id=>here.find(p=>p.id===id));
    assert.ok(a&&b&&a.z===b.z&&Math.abs(a.x-b.x)>2);
    assert.equal(Math.abs(a.x-b.x)>3,!season);
  }
  assert.deepEqual(page.problems,[]);
}finally{await browser.close();await server.close();}

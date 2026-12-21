import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {serve,launch,openPage} from '../../tools/lib/browser.mjs';
const dir=process.env.QA_DIR||'test/result';
await mkdir(dir,{recursive:true});
const host=await serve();
let browser;
try {
  browser=await launch();
  const page=await openPage(browser,host.url+'Shanhai/?verify=1&quality=high',{width:1280,height:720,touch:true,reducedMotion:false});
  const wait=fn=>page.waitForFunction(fn);
  const read=()=>page.evaluate(()=>liubo.read());
  const snap=name=>page.screenshot({path:dir+'/'+name+'.png'});
  const tap=async id=>{
    await page.waitForFunction(id=>!!liubo.read().buttons[id],id);
    const p=(await read()).buttons[id];
    await page.touchscreen.tap(p.x*1280,p.y*720);
  };
  await wait(()=>window.liubo?.read().ready);
  await tap('challenge');
  await tap('job3');
  await tap('duel');
  for(const kind of ['outside','late','sent']){
    await wait(()=>liubo.read().buttons.ultimate);
    if(kind==='outside'){
      await page.addStyleTag({content:'canvas { filter:grayscale(1) }'});
      await page.evaluate(()=>liubo.drive(s=>{
        window.bolt=s.hazards.find(h=>h.lightning)?.t;
        if(window.bolt<.055&&!s.player.dodgeCd)return {dodge:true,dodgeX:1};
        return s.player.relay?{x:1}:{};
      }));
      await wait(()=>window.bolt>0);
      await snap('windup-gray');
      await wait(()=>window.bolt<.21);
      await snap('strike-gray');
      await wait(()=>liubo.read().player.relay);
      await snap('reply-gray');
      await page.addStyleTag({content:'canvas { filter:none }'});
    }
    await page.evaluate(mode=>liubo.drive(s=>{
      const p=s.player;
      if(s.lastRelay)return {};
      if(p.relay){
        if(mode==='outside')return Math.hypot(p.x-p.relay.x,p.z-p.relay.z)>p.relay.r?{attack:true}:{x:1};
        if(mode==='sent')return {attack:true};
        return {};
      }
      if(s.hazards.some(h=>h.lightning&&h.t<.055)&&!p.dodgeCd)return {dodge:true,dodgeX:1};
      return {};
    },20),kind);
    await wait(()=>liubo.read().panel==='trialLoss');
    const r=(await read()).review;
    assert.equal(r?.outcome,kind);
    await page.waitForTimeout(150);
    await snap('relay-'+kind);
    console.log(r);
    if(kind==='sent')break;
    await tap('again');
    await wait(()=>liubo.read().buttons.ultimate);
    assert.equal((await read()).coach,kind);
  }
  assert.deepEqual(page.problems,[]);
} finally {
  await browser?.close();
  await host.close();
}

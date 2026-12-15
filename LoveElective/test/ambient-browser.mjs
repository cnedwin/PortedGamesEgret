import assert from 'node:assert/strict';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { resolve } from 'node:path';

// The fixture selects a normal term with the requested forecast. Suppress
// the optional first encounter so the real map-to-entrance route is repeatable.
const root=await serve();
const browser=await launch().catch(async error=>{await root.close();throw error;});
const out=process.env.LOVE_QA_SHOTS;
try {
  for(const [weather,slot,width,height] of [['rain',0,390,844],['clear',0,1152,648],['clear',3,390,655],['cloud',0,844,390]]) {
    const page=await openPage(browser,root.url+'LoveElective/?lang=en',{width,height,touch:true,reducedMotion:false});
    await page.waitForFunction(()=>window.loveElective?.stage&&window.loveElective.ui?.panels?.length);
    await page.evaluate(async ({slot,weather})=>{
      const game=window.loveElective;
      for(const p of game.ui.panels)p.node.visible=false;
      for(let i=0;i<game.ui.layer.numChildren;i++)game.ui.layer.getChildAt(i).visible=false;
      const { forecast }=await import('./src/outings.mjs');
      const { campus }=await import('./src/screens/campus.mjs');
      const { newGame, clock }=await import('./src/sim.mjs');
      const s=game.state=newGame();
      for(let seed=1;seed<=10000;seed++){
        s.seed=seed;
        if(forecast(s)===weather)break;
      }
      if(forecast(s)!==weather)throw Error('No seed for '+weather);
      s.slot=slot;
      s.encounterDay=s.day;
      s.eventDay=clock(s).absolute;
      void campus(game);
    },{slot,weather});
    async function control(name) {
      return await page.evaluate(n=>{
        const {ui}=window.loveElective;
        const box=ui.semantics.publish().nodes.find(node=>node.name?.startsWith(n)&&!node.inert&&!node.hidden);
        return box&&ui.point(box.name);
      },name);
    }
    async function ready(name) {
      for(let t=0;t<90;t++){
        if(await control(name))return;
        await page.waitForTimeout(180);
      }
      console.log(page.problems,await page.evaluate(()=>window.loveElective.ui.panels.at(-1)?.words.map(x=>x.text)));
      throw Error('Missing '+name);
    }
    const tap=async name=>{
      const pt=await control(name);
      assert.ok(pt,name);
      await page.touchscreen.tap(pt.x,pt.y);
    };
    async function snap(tag){
      await page.waitForTimeout(780);
      if(out)await page.screenshot({path:resolve(out,'ambient-'+width+'-'+height+'-'+tag+'.png')});
    }
    await ready('Main Gate');
    await snap('map');
    await tap('Main Gate');
    await ready('Back to the campus map');
    await snap('gate');
    await page.evaluate(()=>{window.loveElective.stage.native.reducedMotion=true;});
    await snap('still');
    await tap('Back to the campus map');
    await ready('Main Gate');
    await page.waitForTimeout(300);
    const budget=await page.evaluate(()=>{
      const s=window.loveElective.state;
      return [s.day,s.slot,s.energy];
    });
    assert.deepEqual(budget,[1,slot,100]);
    assert.deepEqual(page.problems,[]);
    console.log(weather,slot,width,height,'campus, gate, reduced motion, return OK');
    await page.context().close();
  }
} finally {
  await browser.close();
  await root.close();
}

import assert from 'node:assert/strict';
import {launch,serve,openPage} from '../../tools/lib/browser.mjs';
import {serialize,newGame,sleep} from '../src/sim.mjs';
import {offerFirstEvening} from '../src/first-evening.mjs';
const server=await serve(),browser=await launch();
async function tap(page,text) {
  await page.waitForFunction(prefix=>{
    const ui=window.loveElective?.ui;
    return ui?.semantics.publish().nodes.some(n=>n.name?.startsWith(prefix)&&!n.inert&&!n.hidden&&!n.disabled&&n.role==='button'&&ui.point(n.id));
  },text,{timeout:25000}).catch(async e=>{
    throw Error(text+' missing. '+await page.evaluate(()=>window.loveElective?.ui.semantics.publish().nodes.map(n=>n.name).join('/')),{cause:e});
  });
  await page.waitForTimeout(360);
  const {x,y}=await page.evaluate(prefix=>{
    const ui=window.loveElective.ui;
    return ui.point(ui.semantics.publish().nodes.find(n=>n.name?.startsWith(prefix)&&!n.inert&&!n.hidden&&!n.disabled&&n.role==='button').id);
  },text);
  await page.touchscreen.tap(x,y);
}
try {
  for(const [lang,missed] of [['en',false],['en',true],['zh-TW',true]]){
    const s=newGame({seed:123});offerFirstEvening(s);s.slot=2;
    if(missed)sleep(s);
    const page=await openPage(browser,server.url+'LoveElective/?lang='+lang,{touch:true,width:390,height:844,
      before:p=>p.addInitScript(value=>localStorage.setItem('love-elective-save-v1',value),serialize(s))});
    const go=(en,zh)=>tap(page,lang==='en'?en:zh);
    const shot=async id=>{
      await page.waitForTimeout(750);
      if(process.env.LOVE_SHOTS)await page.screenshot({path:process.env.LOVE_SHOTS+'/lap-'+lang+'-'+id+'.png'});
    };
    await go('Continue','繼續學期');
    await page.waitForTimeout(2200);
    await shot(missed?'missed':'invitation');
    if(missed){
      await go('Phone','手機');
      await shot('message');
      await go('Reply · There','回覆 · 昨天忙');
      await shot('reply');
      assert.equal(await page.evaluate(()=>window.loveElective.state.firstEvening.lapNote.reply),lang==='en'?0:1);
    }
    assert.deepEqual(page.problems,[]);
    await page.context().close();
  }
  console.log('Passed campus invite and both next-day reply routes.');
} finally {await browser.close();await server.close();}

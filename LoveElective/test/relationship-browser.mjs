// Browser route from a public-format save, with real taps on native controls.
// No changes to the running simulation. Replay and a failed asset stay isolated.
import assert from 'node:assert/strict';
import { launch, serve, openPage } from '../../tools/lib/browser.mjs';
import { serialize,newGame } from '../src/sim.mjs';

const server=await serve(),browser=await launch().catch(async e=>{await server.close();throw e;});
const key='love-elective-save-v1';
const base=server.url+'LoveElective/';
const old=newGame();
old.day=11;
old.partner='qingge';
Object.assign(old.girls.qingge,{met:true,chapter:4,aff:71,bond:{called:9,kept:9,secret:10},
  heart:{step:'partners',day:10,diary:[{day:10,answer:1}]}});
const prepare=p=>p.addInitScript(([name,value])=>localStorage.setItem(name,value),[key,serialize(old)]);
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
  const retry=await openPage(browser,base+'?lang=en',{touch:true,width:390,height:844,before:async page=>{
    await prepare(page);
    await page.route('**/src/main.mjs',r=>r.abort(),{times:1});
    await page.route('**/characters/professor.webp',r=>r.abort(),{times:1});
  }});
  await retry.getByRole('button',{name:'Retry',exact:true}).click();
  await tap(retry,'Continue');
  await tap(retry,'Retry portraits');
  await retry.waitForFunction(()=>window.loveElective?.state?.day===11);
  assert.deepEqual(retry.problems.filter(e=>!e.includes('ERR_FAILED')),[]);
  await retry.context().close();
  console.log('Boot and portrait retry OK');

  for(const en of [false,true]){
    const page=await openPage(browser,base+'?lang='+(en?'en':'zh-TW'),{width:393,height:852,touch:true,before:prepare});
    const go=(zh,english)=>tap(page,en?english:zh);
    await go('繼續學期','Continue');
    await go('手機','Phone');
    await go('心事','Hearts');
    await go('我們的故事','Our story');
    await go('戀人日常','Our diary');
    await page.waitForFunction(()=>window.loveElective.ui.panels.at(-1)?.words?.some(w=>/第 12 天|Day 12/.test(w.text)));
    await go('收好日記','Close diary');
    await go('光影集','Films');
    const save=()=>page.evaluate(k=>localStorage.getItem(k),key);
    const before=await save();
    await page.evaluate(()=>{window.stageBefore=window.loveElective.stage.native;});
    for(const [width,height] of [[852,393],[393,852]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(650);
      assert.ok(await page.evaluate(()=>window.stageBefore===window.loveElective.stage.native));
      await go('下一位','Next senior');
      await go('上一位','Previous senior');
    }
    await go('重溫 · 多出來','Replay · Seven');
    await go('退出回看','Exit replay');
    await go('收起相簿','Close films');
    await go('回到心事','Back to Hearts');
    assert.equal(await save(),before);
    assert.deepEqual(page.problems,[]);
    await page.context().close();
    console.log(en?'en':'zh-TW','diary, gallery, rotation and replay isolation OK');
  }
}finally{
  await browser.close();
  await server.close();
}

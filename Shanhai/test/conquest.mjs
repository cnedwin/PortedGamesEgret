// EDGE=1 QA_DIR=/tmp/shanhai-conquest node test/conquest.mjs
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';
import {createGame,step} from '../src/sim/game.mjs';
import {marks,markCount} from '../src/sim/conquest.mjs';
import {KEY,save,load} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

// Earn the profile through normal combat and actual save round-trips. Only
// transfer the title save into a fresh context, once, before the first load.
function firstClear(){
  const slot={getItem(){return this.raw??null},setItem(_,raw){this.raw=raw}};
  const settings={en:false,muted:true};
  for(let chapter=1;chapter<=10;chapter++){
    const s=createGame(722,load(slot).profile,chapter);
    for(let i=0;i<60*250&&s.mode!=='won';i++)step(s,botInput(s,1,'all'));
    assert.equal(s.mode,'won','story '+chapter);
    assert.ok(save(slot,s,settings));
  }
  const p=load(slot).profile;
  assert.equal(p.nightClears,1);
  assert.equal(p.dust,12);
  assert.equal(p.conquest,undefined);
  assert.ok(save(slot,null,settings,p));
  return slot.raw;
}

const dir=process.env.QA_DIR||'test/result',fixture=firstClear();
await mkdir(dir,{recursive:true});
const host=await serve(),issues=[],shots=[];
let browser,context,page;
try{
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  context=await browser.newContext({viewport:{width:1280,height:720},hasTouch:true,
    storageState:{cookies:[],origins:[{origin:new URL(host.url).origin,localStorage:[{name:KEY,value:fixture}]}]}});
  page=await context.newPage();
  page.on('pageerror',e=>issues.push(e.stack));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,270))});
  const read=()=>page.evaluate(()=>liubo.read());
  const record=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
  const panel=async(name,key)=>{
    await page.waitForFunction(([name,key])=>{
      const s=window.liubo?.read();
      return s?.ready&&s.panel===name&&!!s.buttons[key];
    },[name,key],{timeout:30000});
    return read();
  };
  const tap=async key=>{
    const b=(await read()).buttons[key],{width,height}=page.viewportSize();
    assert.ok(b&&b.x>0&&b.y>0&&b.x<1&&b.y<1,'missing or offscreen '+key);
    await page.touchscreen.tap(b.x*width,b.y*height);
    await page.waitForTimeout(100);
  };
  const snap=async id=>{
    const {chapter,volume,panel,mode,profile,power,depth,keys,ripostes,tick,warning,buttons}=await read();
    const shot={id,chapter,volume,panel,mode,power,depth,keys,ripostes,tick,warning,buttons:Object.keys(buttons),
      marks:markCount(profile),dust:profile.dust,lang:await page.locator('html').getAttribute('lang'),...page.viewportSize()};
    shots.push(shot);
    console.log(id,chapter,panel,shot.marks,shot.dust,shot.lang);
    await page.screenshot({path:join(dir,id+'.png')});
    assert.equal(warning,false,id);
  };
  const title=()=>panel(null,'realms');
  async function board(){
    await tap('realms');
    await panel('realms','conquest');
    await tap('conquest');
    await panel('conquest','pursue');
  }
  async function quitRun(){
    await tap('pause');await panel('pause','quit');
    await tap('quit');await title();
  }
  await page.goto(host.url+'Shanhai/?verify=1&quality=high'+(process.env.QUERY||''));
  assert.equal((await title()).profile.nightClears,1);
  await page.keyboard.press('v');await panel('realms','conquest');
  await page.keyboard.press('u');await panel('conquest','pursue');
  await page.keyboard.press('0');
  await page.waitForFunction(()=>liubo.read().volume===10);
  await page.keyboard.press('Escape');await panel('realms','conquest');
  await page.keyboard.press('Escape');await title();
  await board();
  for(let n=1;n<=10;n++){
    await tap('volume'+n);
    assert.equal((await read()).volume,n);
  }
  await snap('01-ten-realms');
  await tap('volume1');await tap('pursue');
  assert.equal((await panel(null,'map')).chapter,1);
  await tap('map');await panel('map','conquest');
  await tap('conquest');
  const progress=await panel('conquest','back');
  assert.equal(progress.volume,1);
  assert.ok(!progress.buttons.pursue&&!progress.buttons.volume2,'map progress must not replace a run');
  await snap('02-progress');
  await tap('back');await panel('map','back');
  await tap('back');await panel(null,'pause');
  await page.evaluate(async()=>{
    const {botInput}=await import('./test/sim-bot.mjs');
    liubo.drive(s=>{
      if(s.mode==='altar'){liubo.drive(null);return {}}
      return botInput(s,1,'all');
    },24);
  });
  await page.waitForFunction(()=>liubo.read().buttons.choice2&&liubo.read().mode==='altar',null,{timeout:90000});
  assert.equal((await read()).keys,3);
  await tap('choice2');await panel('returnDepth','depth3');
  await tap('depth3');await panel(null,'pause');
  assert.equal((await read()).depth,3);
  await page.evaluate(async()=>{
    const {botInput}=await import('./test/sim-bot.mjs');
    liubo.drive(s=>botInput(s,1,'all'),24);
  });
  await page.waitForFunction(()=>liubo.read().mode==='won'&&liubo.read().buttons.quit,null,{timeout:90000});
  await snap('03-marks-earned');
  const won=await read(),receipt=(await record()).state;
  assert.equal(won.power,2);
  assert.ok(won.ripostes>=3);
  assert.equal(won.conquestReward,7);
  assert.equal(receipt.deaths,0);
  assert.equal(receipt.lastReward.conquest,7);
  assert.equal(receipt.lastReward.dust,6);
  assert.equal(won.profile.dust,18);
  assert.equal(marks(won.profile,1),7);
  await page.reload();
  assert.deepEqual((await title()).profile,won.profile);
  await tap('language');
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(450);
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  await board();await tap('volume1');
  await snap('04-english-portrait');
  await tap('volume10');await tap('pursue');
  assert.equal((await panel(null,'pause')).chapter,10);
  await quitRun();
  const saved=(await record()).state;
  assert.equal(saved.chapter,10);
  await board();await tap('volume10');await tap('pursue');
  const resumed=await panel(null,'pause');
  assert.equal(resumed.chapter,10);
  assert.ok(resumed.tick>=saved.tick);
  await quitRun();
  const before=await record();
  await board();await tap('volume1');await tap('pursue');
  await panel('switchRealm','travel');
  await snap('05-switch-warning');
  await tap('back');
  assert.deepEqual(await record(),before);
  assert.equal((await read()).chapter,10);
  await panel('conquest','volume1');
  await tap('volume1');await tap('pursue');
  await panel('switchRealm','travel');await tap('travel');
  const moved=await panel(null,'pause');
  assert.equal(moved.chapter,1);
  assert.equal(moved.profile.conquest,7);
  assert.equal(moved.profile.dust,18);
  assert.deepEqual(issues,[]);
}catch(e){
  if(page)await page.screenshot({path:join(dir,'failure.png')}).catch(()=>{});
  console.error(issues.slice(0,3),await page?.evaluate(()=>{
    const s=window.liubo?.read();
    return s&&[s.chapter,s.panel,s.mode,s.tick,Object.keys(s.buttons)];
  }).catch(()=>null));
  throw e;
}finally{
  try{await writeFile(join(dir,'receipts.json'),JSON.stringify({issues,shots},null,2))}
  finally{
    try{await context?.close()}
    finally{try{await browser?.close()}finally{await host.close()}}
  }
}

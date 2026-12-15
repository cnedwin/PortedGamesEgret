// EDGE=1 QA_DIR=/tmp/shanhai-roster node test/trial-roster.mjs
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';
import {ACTIVE_ORIGIN} from '../src/origins.mjs';
import {KEY} from '../src/saves.mjs';
import {medalKey} from '../src/medals.mjs';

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
  const panel=async(name,key)=>{
    await page.waitForFunction(([name,key])=>{
      const v=window.liubo?.read();
      return v?.ready&&v.panel===name&&!!v.buttons[key];
    },[name,key],{timeout:20000});
    return read();
  };
  const title=()=>panel(null,'origins');
  const tap=async key=>{
    const b=(await read()).buttons[key],{width,height}=page.viewportSize();
    assert.ok(b,'missing '+key);
    await page.touchscreen.tap(b.x*width,b.y*height);
    await page.waitForTimeout(90);
  };
  const snap=async id=>{
    shots.push({id,...await read()});
    await page.screenshot({path:join(dir,id+'.png')});
  };
  const records=()=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),
    [KEY,...[1,2,3].map(n=>KEY+'.origin'+n),ACTIVE_ORIGIN]);
  const quit=async()=>{
    await tap('pause');await panel('pause','quit');await tap('quit');
  };
  const preview=async id=>{
    await tap('origins');await panel('origins','origin'+id);
    await tap('origin'+id);
    const selected=await panel('origins','tryOrigin'+id);
    assert.equal(selected.originPreview,id);
    assert.ok(!selected.originLoading&&!selected.originError);
    assert.equal(selected.active,0);
  };
  const checkTrial=async(origin,job,active,challenge)=>{
    const v=await panel(null,'ultimate');
    assert.ok(v.trial&&!v.title&&!v.warning);
    assert.equal(v.active,active);
    assert.equal(v.originPreview,origin);
    assert.equal(v.profile.origin,origin);
    assert.equal(v.profile.job,job);
    assert.equal(v.level,45);
    assert.equal(v.challenge,challenge);
    assert.equal(!!v.buttons.potion,!challenge);
  };
  await page.goto(host.url+'Shanhai/?verify=1&quality=high');
  await title();
  await tap('begin');await panel(null,'pause');await quit();await title();
  const original=await records();
  assert.ok(original[0]);
  const empty=[null,null,null,null],expected=[];
  // Each preview has a real body but never takes over the selected save.
  for(const id of [1,2,3]){
    const job=id+3;
    await preview(id);
    if(id===1)await snap('ranger-preview');
    await tap('tryOrigin'+id);
    const menu=await panel('challenge','spar');
    assert.deepEqual(menu.trophies,empty);
    assert.equal(menu.originPreview,id);
    assert.equal(menu.active,0);
    await tap('job'+job);
    await tap('spar');await checkTrial(id,job,0,false);
    await quit();
    assert.deepEqual((await panel('challenge','duel')).trophies,empty);
    assert.deepEqual(await records(),original);
    await tap('duel');await checkTrial(id,job,0,true);
    // Only the fighting uses scripted controller input. The award must
    // come from a complete four-phase clear with an actual returned bolt.
    await page.evaluate(async()=>liubo.drive((await import('./test/sim-bot.mjs')).botInput,24));
    const v=await panel('trialWin','quit');
    assert.ok(v.ripostes>=4&&v.returns>=1);
    assert.equal(v.phase,4);
    assert.equal(v.rank,3);
    assert.equal(v.awardState,'earned');
    const medals=empty.slice();
    medals[job-3]={rank:3,tick:v.tick};
    expected[id]=medals;
    assert.deepEqual(v.trophies,medals);
    console.log('gold',id,job,v.ripostes,v.returns,v.tick);
    await snap('gold-'+id);
    await tap('quit');
    assert.deepEqual((await panel('challenge','duel')).trophies,medals);
    await tap('back');
    assert.equal((await panel('origins','tryOrigin'+id)).originPreview,id);
    await tap('back');
    const home=await title();
    assert.equal(home.active,0);
    assert.equal(home.originPreview,0);
    assert.deepEqual(home.trophies,empty);
    assert.deepEqual(await records(),original);
  }
  await page.reload();await title();
  for(const id of [3,2,1]){
    const record=await page.evaluate(k=>localStorage.getItem(k),medalKey(id+3,id));
    assert.deepEqual(JSON.parse(record),expected[id][id]);
    await preview(id);await tap('tryOrigin'+id);
    assert.deepEqual((await panel('challenge','duel')).trophies,expected[id]);
    await tap('back');await panel('origins','selectOrigin'+id);
    if(id===1)break;
    await tap('back');await title();
  }
  assert.deepEqual(await records(),original);
  // Actually start the Ranger, then enter both doors from her title.
  await tap('selectOrigin1');await panel(null,'pause');await quit();await title();
  await tap('language');
  await page.waitForFunction(()=>document.documentElement.lang==='en');
  await page.reload();
  const home=await title(),ranger=await records();
  assert.equal(home.active,1);
  assert.ok(ranger[1]&&ranger[4]==='1');
  assert.equal(ranger[0],original[0]);
  await tap('challenge');
  assert.deepEqual((await panel('challenge','duel')).trophies,expected[1]);
  for(const [width,height] of [[390,844],[932,320]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(350);
    await tap('job4');
    await snap('english-'+width);
  }
  await tap('duel');await checkTrial(1,4,1,true);
  await quit();await panel('challenge','back');await tap('back');await title();
  await tap('path');await panel('path','job6');await tap('job6');
  await panel('path','trial');await snap('ranger-path');
  await tap('trial');await checkTrial(1,6,1,false);
  await quit();await panel('path','back');
  assert.deepEqual(await records(),ranger);
  assert.deepEqual((await read()).trophies,expected[1]);
  assert.deepEqual(issues,[]);
}catch(e){
  await page?.screenshot({path:join(dir,'failure.png')}).catch(()=>{});
  console.error(issues.slice(0,3),await page?.evaluate(()=>{
    const s=window.liubo?.read();
    return s&&[s.active,s.originPreview,s.panel,s.originError,Object.keys(s.buttons)];
  }).catch(()=>null));
  throw e;
}finally{
  try{await browser?.close()}
  finally{
    await host.close();
    await writeFile(join(dir,'trial-roster.json'),JSON.stringify({issues,shots},null,2));
  }
}

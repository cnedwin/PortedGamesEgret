// EDGE=1 QA_DIR=/tmp/shanhai-paths node test/paths.mjs
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';
import {createGame} from '../src/sim/game.mjs';
import {KEY,save} from '../src/saves.mjs';

const dir=process.env.QA_DIR||'test/result';
await mkdir(dir,{recursive:true});
const host=await serve();
const url=host.url+'Shanhai/?verify=1&lang=zh'+(process.env.QUERY||'');
const issues=[],checks=[];
let browser,page;
try{
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  const width=1280,height=720;
  page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>issues.push(e.stack));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,300))});
  const read=()=>page.evaluate(()=>liubo.read());
  const panel=async(name,key)=>{
    await page.waitForFunction(([name,key])=>{
      const v=window.liubo?.read();
      return v?.ready&&v.panel===name&&!!v.buttons[key];
    },[name,key],{timeout:18000});
    return read();
  };
  const tap=async key=>{
    const p=(await read()).buttons[key];
    assert.ok(p,'missing '+key);
    await page.touchscreen.tap(p.x*width,p.y*height);
    await page.waitForTimeout(85);
  };
  const snap=id=>page.screenshot({path:join(dir,id+'.png')});
  const record=()=>page.evaluate(k=>localStorage.getItem(k),KEY);
  const reload=async()=>{await page.reload();await panel(null,'begin')};
  const practice=async job=>{
    await tap('job'+job);
    await panel('path','trial');
    await tap('trial');
    const v=await panel(null,'ultimate');
    assert.ok(v.trial&&!v.title&&!v.buttons.map&&!v.buttons.bag&&!v.buttons.path);
    assert.equal(v.level,45);
    assert.equal(v.profile.job,job);
    assert.equal(v.player.valor,100);
    assert.equal(v.room,5);
  };
  await page.goto(url);
  await panel(null,'begin');
  await tap('path');
  await panel('path','job3');
  await practice(3);
  await reload();
  assert.equal((await read()).level,1);
  assert.equal((await read()).trial,false);
  // Seed an existing campaign once, then only use the on-screen controls.
  const slot={getItem(){return this.value??null},setItem(k,v){this.value=v}};
  assert.ok(save(slot,createGame(314,{gold:811,clears:1,xp:4600,essence:1,job:0}),{en:false,muted:true}));
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[KEY,slot.value]);
  await reload();
  await tap('path');
  await panel('path','adopt1-0');
  await tap('adopt1-0');
  await tap('job4');
  await panel('path','adopt4-1');
  await tap('adopt4-1');
  await tap('job2');
  // Deliver two simultaneous presses to the old target in a single frame.
  const pick=(await read()).buttons['adopt2-4'];
  const cdp=await page.context().newCDPSession(page);
  const touchPoints=[-13,13].map((dx,i)=>({id:i+1,x:pick.x*width+dx,y:pick.y*height}));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await cdp.detach();
  await panel('changePath','back');
  assert.equal((await read()).profile.essence,1);
  await tap('back');
  assert.equal((await read()).profile.job,4);
  await tap('adopt2-4');
  await panel('changePath','confirmPath2-4');
  await tap('confirmPath2-4');
  await tap('job6');
  await tap('adopt6-2');
  await reload();
  const home=await read(),original=await record();
  assert.equal(home.profile.job,6);
  assert.equal(home.profile.essence,0);
  await tap('path');
  await panel('path','job3');
  await practice(3);
  await tap('pause');await panel('pause','quit');
  await tap('quit');await panel('path','job3');
  assert.equal(await record(),original);
  await practice(3);
  await reload();
  assert.equal(await record(),original);
  await tap('path');
  for(const job of [3,4,5,6]){
    console.log('trial',job);
    await practice(job);
    if(job===3){
      await page.evaluate(()=>liubo.drive(()=>({}),24));
      await panel('trialLoss','again');
      await snap('defeat');
      await tap('again');
      assert.equal((await panel(null,'ultimate')).player.valor,100);
    }
    await page.waitForTimeout(530);
    if(job===6)await snap('ready');
    await tap('ultimate');
    const cast=await read();
    assert.ok(cast.player.valor<100);
    await page.waitForTimeout(102);
    await snap('ultimate'+job);
    await page.evaluate(async()=>liubo.drive((await import('./test/sim-bot.mjs')).botInput,16));
    const win=await panel('trialWin','quit');
    assert.equal(win.phase,3);
    assert.equal(win.profile.clears,0);
    checks.push({job,ticks:win.tick,hp:win.player.hp,chain:win.maxChain,ripostes:win.ripostes});
    await snap('clear'+job);
    await tap('quit');await panel('path','job3');
    assert.deepEqual((await read()).profile,home.profile);
    assert.equal(await record(),original);
  }
  await tap('back');await panel(null,'begin');
  await tap('begin');
  const resumed=await panel(null,'ultimate');
  assert.deepEqual(resumed.profile,home.profile);
  assert.ok(!resumed.trial&&resumed.room===0);
  assert.deepEqual(issues,[]);
  console.log(checks);
}catch(e){
  console.error(issues.slice(0,3));
  if(page)await page.screenshot({path:join(dir,'failure.png')}).catch(()=>{});
  throw e;
}finally{
  await browser?.close();
  await host.close();
  await writeFile(join(dir,'paths.json'),JSON.stringify({issues,checks},null,2));
}

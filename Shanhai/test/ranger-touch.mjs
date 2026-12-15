// EDGE=1 QA_DIR=/tmp/shanhai-ranger node test/ranger-touch.mjs
// Run the shipped game in a fresh context per gesture. Only the archer
// response is delayed. All inputs go through Chromium's touch dispatch.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {serve,launch} from '../../tools/lib/browser.mjs';

const dir=process.env.QA_DIR||'test/result';
const width=932,height=320;
const host=await serve(),results=[];
let browser;
async function exercise(name){
  const result={name,errors:[],samples:[],passed:false};
  results.push(result);
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  let resume;
  try{
    page.on('pageerror',e=>result.errors.push(e.message));
    const read=()=>page.evaluate(()=>liubo.read());
    const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:30000});
    const tap=async id=>{
      const b=(await read()).buttons[id];
      assert.ok(b,id);
      await page.touchscreen.tap(b.x*width,b.y*height);
    };
    const sample=async stage=>{
      const {tick,panel,zoom,player:{x,z,skillCd,moving}}=await read();
      const row={stage,tick,panel,zoom,x,z,skillCd,moving};
      result.samples.push(row);
      return row;
    };
    if(name==='stream'){
      const barrier=new Promise(resolve=>{resume=resolve});
      await page.route('**/creatures/archer.glb',async route=>{
        await barrier;
        await route.continue();
      });
    }
    await page.goto(host.url+'Shanhai/?verify=1');
    await wait(()=>window.liubo?.read().buttons.origins);
    await tap('origins');
    await wait(()=>liubo.read().buttons.origin1);
    await tap('origin1');
    await wait(()=>liubo.read().buttons.selectOrigin1);
    await tap('selectOrigin1');
    await wait(()=>liubo.read().buttons.pause);
    const initial=await read();
    assert.equal(initial.active,1);
    assert.equal(initial.level,1);
    const cdp=await page.context().newCDPSession(page);
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    const point=(id,x,y)=>({id,x,y});
    const skill=initial.buttons.skill;
    const right=point(9,skill.x*width,skill.y*height);
    let held,axis;
    if(name==='stream'){
      await touch('touchStart',point(1,75,250));
      await touch('touchMove',point(1,75,179));
      await wait(()=>liubo.read().panel==='stream');
      const frozen=await sample('waiting');
      await page.waitForTimeout(160);
      assert.equal((await read()).tick,frozen.tick);
      resume();
      await wait(()=>liubo.read().buttons.pause&&liubo.read().creatures.ready.includes('archer'));
      await sample('loaded');
      held=[point(1,75,135)];
      axis='z';
    }else if(name==='pinch'){
      const left=point(1,290,196);
      await touch('touchStart',left);
      await touch('touchStart',left,point(2,515,196));
      for(const x of [550,590,640])await touch('touchMove',left,point(2,x,196));
      await wait(()=>liubo.read().zoom>1.12);
      // Only the right finger lifts. The original left contact stays down.
      await touch('touchEnd',point(2,640,196));
      await sample('pinch released');
      held=[point(1,202,196)];
      axis='x';
    }else{
      const old=point(1,143,227);
      await touch('touchStart',point(1,65,227));
      await touch('touchMove',old);
      await wait(()=>liubo.read().player.x>.55);
      await touch('touchStart',old,point(2,80,199));
      await sample('second thumb');
      held=[old,point(2,23,199)];
      axis='x';
    }
    await touch('touchMove',...held);
    await touch('touchStart',...held,right);
    // Measure only after the new touch takes effect. With a slow renderer
    // the old stick can still move the hero between protocol commands.
    await wait(()=>liubo.read().player.skillCd>0);
    const before=await sample('cast');
    await wait(tick=>liubo.read().tick>=tick+18,before.tick);
    const after=await sample('moving with skill');
    await touch('touchEnd');
    await wait(tick=>liubo.read().tick>=tick+4,after.tick);
    const end=await sample('released');
    result.distance=before[axis]-after[axis];
    assert.ok(after.skillCd>0,'the skill should fire while moving');
    assert.ok(result.distance>.35&&after.moving,'the left thumb must control movement');
    assert.equal(end.moving,false,'the stick must stop on release');
    assert.deepEqual(result.errors,[]);
    result.passed=true;
  }catch(error){
    result.errors.push(error.message);
    await page.screenshot({path:join(dir,'ranger-'+name+'.png')}).catch(()=>{});
  }finally{
    resume?.();
    await page.close();
    await writeFile(join(dir,'ranger-touch.json'),JSON.stringify(results,null,2));
    console.log(name,result.passed,result.distance,result.errors);
  }
}
try{
  await mkdir(dir,{recursive:true});
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  for(const name of ['stream','pinch','takeover'])await exercise(name);
  assert.deepEqual(results.filter(r=>!r.passed).map(r=>r.name),[]);
}finally{
  await browser?.close();
  await host.close();
}

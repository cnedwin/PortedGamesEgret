// Use a fresh PC browser profile for each route. Only the combat simulation
// is accelerated. All menu transitions use pointer clicks on native Play UI.
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serve } from '../../tools/lib/browser.mjs';

const routes={
  frontier:[1,3], frontierHard:[1,3],
  expedition:[1,3], expeditionHard:[2,3],
  road:[303734083,5],ring:[1,5],series:[1,3]
};
const list=process.argv.length>2?process.argv.slice(2):Object.keys(routes);
const out=process.env.ARENA_CAPTURE_DIR;
if(out)await mkdir(out,{recursive:true});
const server=await serve(),reports=[];
let browser;
async function verify(name){
  const [seed,rounds]=routes[name], type=name.replace('Hard',''),hard=name!==type;
  const result={name,seed,rounds:[],errors:[]};
  reports.push(result);
  const page=await browser.newPage({viewport:{width:1440,height:810},hasTouch:false});
  page.setDefaultTimeout(16000);
  page.on('pageerror',e=>result.errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)result.errors.push(r.url());});
  const frames=async n=>page.waitForFunction(i=>egretGame.status.frames>=i,await page.evaluate(()=>egretGame.status.frames)+n);
  async function screen(id){
    await page.waitForFunction(id=>window.egretGame?.screens?.current===id&&egretGame.screens.view?.visible,id);
    await frames(3);
  }
  async function press(id){
    const point=await page.evaluate(id=>{
      const ui=egretGame.uiGame,r=egretGame.screens.view?.visibleRect(id);
      if(!r||r.width<20||r.height<20)return null;
      const c=ui.canvas.getBoundingClientRect(),s=ui.screen;
      return [c.x+(r.x+r.width/2-s.x)*c.width/s.width,c.y+(r.y+r.height/2-s.y)*c.height/s.height];
    },id);
    assert.ok(point,'visible control: '+id);
    await page.mouse.click(...point);
    await frames(2);
  }
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('five-regiments')).data);
  const shot=async id=>{if(out)await page.screenshot({path:out+'/'+name+'-'+id+'.png'});};
  const reload=async at=>{
    const before=await saved();
    await page.reload();await screen('title');
    if(type==='frontier')await shot('resume-'+at);
    await press('continue');await screen(at);
    const after=await saved();
    assert.deepEqual(after.service,before.service,'reopening must not award again');
    assert.deepEqual(after.tours,before.tours,'reload preserves equipment, modifiers and round');
  };
  try{
    await page.goto(server.url+'FiveRegiments/?lang=zh&auto&fixed&quality=high&seed='+seed);
    await screen('title');
    if(name==='frontier'){
      await shot('title');await press('settings');await screen('settings');
      await press('set-stroke-6');await press('set-buffer-120');await shot('settings');
      await press('done');await screen('title');
      const s=(await saved()).settings;assert.equal(s.stroke,6);assert.equal(s.buffer,120);
    }
    if(type==='series'){
      await press('series');await screen('free');await press('me-tiger');await press('foe-yulin');await press('go');
    }else{
      await press(type==='frontier'?'expedition':type);await screen('choose');
      if(type==='frontier')await press('route-frontier');
      if(hard)await press('difficulty-veteran');
      await press('look-tiger');
      if(name==='frontier')await shot('choose');
      await press('pick');await screen('loadout');await press('done');
    }
    await screen('card');await reload('card');
    for(let i=1;i<=rounds;i++){
      const start=(await saved()).tours[0];assert.equal(start.type,type);assert.equal(start.at,i-1);
      assert.equal(start.veteran,hard);assert.equal(start.regiment,'tiger');
      if(type==='frontier')await shot('order-'+i);
      await press('go');await page.waitForFunction(()=>egretGame.mode==='fight');
      await page.waitForFunction(()=>egretGame.game.time>.32);
      const fight=await page.evaluate(()=>({buffer:egretGame.game.buffer,objective:egretGame.game.mission?.kind}));
      if(name==='frontier')assert.equal(fight.buffer,.12);
      if(type==='frontier')assert.equal(fight.objective,['relay','hold','hunt'][i-1]);
      if(type==='frontier'||type==='expedition'||i===rounds)await shot('field-'+i);
      await page.evaluate(()=>egretGame.run(240));await screen('result');
      const s=await saved(),last=await page.evaluate(()=>egretGame.status.last);
      result.rounds.push({...last,merit:s.service?.tiger?.merit??0});console.log(name,i,last);
      if(type==='frontier'||i===rounds)await shot('result-'+i);
      if(type!=='series')assert.equal(last.won,true,name+' '+i);
      if(!s.tours?.length)break;
      if(i===1&&s.tours[0].pending)await reload('result');
      await press('next');await screen('card');
      if(i===1)await reload('card');
    }
    const data=await saved();
    assert.equal(data.tours.length,0);assert.equal(data.service.tiger.runs,1);
    assert.ok(data.service.tiger.medals[type]);if(hard)assert.ok(data.service.tiger.medals.veteran);
    assert.equal(data.service.tiger.wins,type==='series'?2:rounds);
    result.service=data.service.tiger;
    await press('title');await screen('title');await press('career');await screen('career');
    if(name==='frontier'){
      await press('wear-swift');await frames(5);
      assert.equal((await saved()).service.tiger.worn,'swift');await shot('honours');
      await page.reload();await screen('title');assert.equal((await saved()).service.tiger.worn,'swift');
    }
    assert.deepEqual(result.errors,[]);
  }catch(e){
    await shot('error').catch(()=>{});
    result.errors.push(e.message);console.error(name,e.message);process.exitCode=1;
  }finally{await page.close();result.closed=page.isClosed();}
}
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  for(const key of list)await verify(key);
}finally{
  await browser?.close();await server.close();
  if(out)await writeFile(out+'/tours.json',JSON.stringify({reports,closed:!browser?.isConnected()},null,2));
}

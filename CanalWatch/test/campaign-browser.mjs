// Real input and overlay projection through the shipped entry. Only the ends of
// waves are abbreviated, for exercising the choice, result and unlock screens.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const host=await serve(), browser=await launch(), out=process.env.CANAL_QA_SHOTS;
const url=host.url+'CanalWatch/?quality=low&lang=zh&seed=3'+(process.argv.includes('--source')?'&source=1':'');
let page;
const read=fn=>page.evaluate(fn);
const wait=fn=>page.waitForFunction(fn,null,{timeout:30000,polling:80});
const tick=()=>read(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
const point=async name=>{
  const p=await page.evaluate(key=>window.canalWatch.ui.point(key),name);
  assert.ok(p,'Missing control '+name);
  return p;
};
async function press(name,touch=false){
  const p=await point(name);
  if(touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);
  await tick();
}
async function shot(name){
  if(!out)return;
  await mkdir(out,{recursive:true});
  await page.screenshot({path:join(out,'campaign-'+name+'.png')});
}
async function aligned(){
  const error=await read(()=>{
    const {app,game,chart,ui}=window.canalWatch;
    const box=game.canvas.getBoundingClientRect(),screen=game.screen;
    return Math.max(...app.world.plots.map(([x,y],i)=>{
      const p=chart.project(x,y), target=ui.point('plot-'+i), back=chart.unproject(p.x,p.y);
      return Math.max(Math.hypot(back.x-x,back.y-y), target?Math.hypot(target.x-box.left-p.x*box.width/screen.width,
        target.y-box.top-p.y*box.height/screen.height):Infinity);
    }));
  });
  assert.ok(error<1,'Plot projection drift '+error);
}
try{
  page=await openPage(browser,url,{width:940,height:560,touch:true});
  page.on('pageerror',error=>console.error(error.stack));
  await wait(()=>window.canalWatch?.ready && !document.querySelector('#egret-launch'));
  assert.equal(await read(()=>window.canalWatch.ui.focused),'campaign');
  await press('campaignBook');
  await press('officer-steward');
  await press('begin');
  await wait(()=>window.canalWatch.screen==='play');
  assert.ok(await read(()=>window.canalWatch.app.three && window.canalWatch.app.world.campaign.officer==='steward'));
  await tick();await aligned();await shot('river');
  await press('reset',true);
  assert.equal(await read(()=>window.canalWatch.chart.scene.zoom),1.8);
  await press('reset',true);
  assert.equal(await read(()=>window.canalWatch.chart.scene.zoom),1);
  const plot=await point('plot-5');
  await page.mouse.move(plot.x,plot.y);
  await page.mouse.wheel(0,-230);
  await wait(()=>window.canalWatch.chart.scene.zoom>1.1);
  await page.mouse.down();
  await page.mouse.move(plot.x+88,plot.y+30,{steps:2});
  await page.mouse.up();await tick();
  assert.ok(await read(()=>!window.canalWatch.ui.view('picker')),'Drag opened plot');
  await press('reset');await aligned();
  await press('plot-5',true);await press('kind-crossbow',true);
  assert.equal(await read(()=>window.canalWatch.app.world.towers[5]),null);
  await press('build-confirm',true);
  assert.equal(await read(()=>window.canalWatch.app.world.towers[5]?.kind),'crossbow');
  await press('dock');await press('dispatch');await press('skill');
  assert.ok(await read(()=>{const c=window.canalWatch.app.world.campaign;return c.dock.level===2&&c.barges.length===1&&c.skillLeft>0;}));
  await press('call');
  const gate=await point('gate-0');
  await page.mouse.move(gate.x,gate.y);
  await page.mouse.down();await tick();
  const snapshot=await read(()=>window.canalWatch.app.world.time);
  await shot('forecast');await tick();
  assert.equal(await read(()=>window.canalWatch.app.world.time),snapshot,'Preview changed the clock');
  await page.mouse.move(plot.x,plot.y);
  await page.mouse.move(gate.x,gate.y);
  await page.mouse.up();await tick();
  assert.equal(await read(()=>window.canalWatch.app.world.gates[0].shutLeft),0,'Sliding off must cancel');
  await page.setViewportSize({width:393,height:852});
  await wait(()=>window.canalWatch.layout.mode==='portrait');
  const narrow=await point('gate-0');
  await page.mouse.move(narrow.x,narrow.y);
  await page.mouse.down();await tick();
  await shot('forecast-portrait');
  await page.mouse.move(66,200);
  await page.mouse.up();await tick();
  assert.equal(await read(()=>window.canalWatch.app.world.gates[0].shutLeft),0);
  await page.setViewportSize({width:940,height:560});
  await wait(()=>window.canalWatch.layout.mode!=='portrait');
  await press('gate-0',true);
  assert.ok(await read(()=>window.canalWatch.app.world.gates[0].shutLeft>0));
  await wait(()=>window.canalWatch.app.world.campaign.barges.some(b=>b.blocked && b.wait>=1));
  await shot('held');
  const elapsed=await read(()=>window.canalWatch.app.world.campaign.barges[0].wait);
  assert.ok(elapsed>=1 && elapsed<7);
  await press('gate-0',true);
  assert.equal(await read(()=>window.canalWatch.app.world.gates[0].shutLeft),0);
  await wait(()=>window.canalWatch.app.world.campaign.barges.every(b=>!b.blocked));
  assert.ok(await read(()=>window.canalWatch.app.world.campaign.barges[0].wait)>=elapsed);
  await press('bypass',true);
  assert.ok(await read(()=>window.canalWatch.app.world.campaign.floodLeft>0));
  await read(()=>{const w=window.canalWatch.app.world;w.queue=[];w.raiders=[];});
  await wait(()=>!!window.canalWatch.ui.view('event'));await tick();await shot('orders');
  await press('choice-1',true);
  assert.equal(await read(()=>window.canalWatch.app.world.campaign.choices.length),1);
  await page.setViewportSize({width:393,height:852});
  await wait(()=>window.canalWatch.layout.mode==='portrait');await tick();await aligned();
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
  await touch('touchStart',[[130,352],[254,352]]);
  await touch('touchMove',[[88,352],[304,352]]);
  await touch('touchEnd',[]);
  await wait(()=>window.canalWatch.chart.scene.zoom>1.15);
  assert.ok(await read(()=>!window.canalWatch.ui.view('picker')));
  await press('reset',true);await aligned();await shot('portrait');
  await read(()=>window.dispatchEvent(new Event('blur')));
  await wait(()=>window.canalWatch.screen==='menu'&&window.canalWatch.game.paused);
  await press('resume',true);
  await read(()=>{const w=window.canalWatch.app.world;w.state='wave';w.wave=w.waves.length-1;
    w.queue=[];w.raiders=[];w.campaign.delivered=w.campaign.quota;});
  await wait(()=>!!window.canalWatch.ui.view('end'));await tick();await shot('win');
  assert.ok(await read(()=>{const p=window.canalWatch.app.save.data.campaign;return p.unlocked===2&&p.ranks.steward===2;}));
  await press('next',true);
  await wait(()=>window.canalWatch.screen==='play'&&window.canalWatch.app.chapter===1);
  await aligned();await shot('chapter-two');
  assert.deepEqual(page.problems,[]);
  console.log('Passed World3D projection, drag, pinch, gate hold/cancel, construction, grain, officer, flood, event, pause and unlock.');
}finally{
  if(page)await page.context().close();
  await browser.close();await host.close();
}

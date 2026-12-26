// TEA_METAL=1 node test/haul.mjs /path/to/evidence
// Run two carrier routes, choosing real touch, keyboard and mouse actions.
// Between decisions the convoy steers itself, advancing 30 Hz vehicle ticks.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { tapControl, waitFor, checkpoint } from './play.mjs';

const out=resolve(process.argv[2] ?? 'haul-evidence');
await mkdir(out,{recursive:true});
const server=await serve();
let browser;
const report=[];

function burst({phase, location}) {
  const g=window.teaHorseRoad, truck=g.convoy.lead;
  const [x,,z]=truck.chassis.position;
  if(!g.land.readyAround(x,z,90))return {wait:true};
  for(let i=0;i<8 && g.state==='drive';i++){
    const o=g.haul,s=truck.s;
    if(phase && o.phase===phase || location && s>=location) break;
    let target=11.7;
    if(s>790 && s<905) target=7.5;
    if(o.mode && s>o.start-30 && s<o.end+2){
      target=o.mode==='rush' ? (s<o.end-49 ? 14.2 : 6.1) : (o.cap-3)/3.6;
    }
    // Do not need to sacrifice the bridge and snow climb road seals for a rush order.
    if(o.mode==='rush' && ((s>=2440&&s<2625)||(s>=3350&&s<3570))) target=Math.min(target,9.8);
    const error=target-truck.vehicle.speed;
    g.sim(4/30,{throttle:Math.min(1,Math.max(0,error)),brake:Math.min(.7,Math.max(0,-error*.35))},true);
  }
  return {state:g.state,s:truck.s,kmh:truck.vehicle.speed*3.6,order:g.haul,upset:g.convoy.leadUpset};
}
async function drive(p,stop={}) {
  let last=0,idle=0;
  for(let block=0;block<400;block++){
    const data=await p.read(burst,stop);
    if(data.wait){await p.page.waitForTimeout(45);continue;}
    assert.ok(!data.upset,'Truck overturned');
    if(data.state!=='drive' || stop.phase && data.order.phase===stop.phase || stop.location && data.s>=stop.location)return data;
    idle=data.s<last+.25?idle+1:0;
    assert.ok(idle<10,'Stalled at '+data.s);
    last=data.s;
  }
  throw new Error('Missed checkpoint '+JSON.stringify(stop)+' at '+last);
}

async function run(touch,seed) {
  const en=!touch;
  const mode=touch?'gentle':'rush';
  const page=await openPage(browser,server.url+'TeaHorseRoad/?quiet&seed='+seed+'&lang='+(en?'en':'zh'),
    {width:touch?852:1112,height:touch?393:630,touch,reducedMotion:false});
  const p={page,read:(fn,arg)=>page.evaluate(fn,arg),expect:(ok,why)=>assert.ok(ok,why)};
  const shot=async name=>{await page.waitForTimeout(210);await page.screenshot({path:resolve(out,mode+'-'+name+'.png')});};
  try{
    await page.waitForFunction(()=>window.egretGame?.ready);
    await tapControl(p,en?'New journey':'出发 新的旅程');
    await waitFor(p,()=>window.teaHorseRoad.state==='drive',null,'departure',12000);
    for(let leg=0;leg<3;leg++){
      const info={mode,seed,leg};report.push(info);
      const a=info.offer=await drive(p,{phase:'offer'});
      assert.equal(a.order.phase,'offer');
      assert.equal(a.order.seed,seed);
      const action=touch?'稳送':'Express';
      await waitFor(p,name=>window.teaHorseRoad.ui.semantics.snapshot.nodes.some(n=>n.name===name&&!n.hidden&&!n.disabled),action,'choice',5500);
      info.geometry=await checkpoint(p,'pickup');
      await shot('offer-'+leg);
      if(touch && leg===0) {
        await page.setViewportSize({width:568,height:320});
        await shot('narrow');
        info.narrow=await checkpoint(p,'short-screen pickup');
        await page.setViewportSize({width:852,height:393});
        await page.waitForTimeout(240);
      }
      if(touch || leg===1) await tapControl(p,action);
      else {
        await page.keyboard.down('Digit2');
        try{await waitFor(p,()=>window.teaHorseRoad.haul.mode==='rush',null,'key choice',3000);}
        finally{await page.keyboard.up('Digit2');}
      }
      await waitFor(p,choice=>window.teaHorseRoad.haul?.mode===choice,mode,'choice accepted',4000);
      const goal=a.order.end;
      info.active=await drive(p,{location:a.order.start+88});
      assert.equal(info.active.order.phase,'running');
      await shot('running-'+leg);
      if(leg===0){
        await tapControl(p,touch?'暂停 Pause':'Pause');
        await waitFor(p,()=>window.teaHorseRoad.paused,null,'pause',5000);
        const elapsed=await p.read(()=>window.teaHorseRoad.haul.elapsed);
        await page.waitForTimeout(240);
        assert.equal(await p.read(()=>window.teaHorseRoad.haul.elapsed),elapsed);
        await tapControl(p,touch?'继续':'Resume');
        await waitFor(p,()=>!window.teaHorseRoad.paused,null,'resume',5000);
      }
      info.approach=await drive(p,{location:goal-65});
      await shot('approach-'+leg);
      info.drop=await drive(p,{phase:'won',location:goal+4});
      await shot('handoff-'+leg);
      console.log(mode,leg,info.drop.order);
      assert.equal(info.drop.order.phase,'won');
      await drive(p);
      const snapshot=info.checkpoint=await p.read(()=>window.teaHorseRoad.save.data);
      const bill=snapshot.journey?.bill;
      const receipt=(snapshot.journey?.hauls ?? snapshot.lastHauls)[leg];
      assert.equal(receipt.reward,touch?10:16);
      if(leg===2) continue;
      assert.deepEqual(receipt,bill.haul);
      assert.equal(snapshot.journey.station,leg+1);
      await waitFor(p,()=>window.teaHorseRoad.card?.open,null,'station',5000);
      await shot('bill-'+leg);
      await tapControl(p,touch?'继续上路':'Drive on');
      await waitFor(p,()=>window.teaHorseRoad.state==='drive',null,'new leg',5000);
    }
    await waitFor(p,()=>window.teaHorseRoad.state==='end' && window.teaHorseRoad.card?.open,null,'closing film',60000);
    await shot('final');
    assert.deepEqual(page.problems,[]);
  } catch (e) {
    console.log('Failure state',await p.read(()=>({state:window.teaHorseRoad?.state,haul:window.teaHorseRoad?.haul})),page.problems);
    await shot('failure');throw e;
  } finally {
    await page.context().close();
    await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));
  }
}

try {
  browser=process.env.TEA_METAL==='1'?await chromium.launch({channel:'msedge',
    args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}):await launch();
  console.log(browser.version());
  await run(true,80);
  await run(false,55);
  console.log('Six consignments passed');
} finally {
  try {await browser?.close();} finally {await server.close();}
  console.log('Closed',!browser?.isConnected(),server.url);
}

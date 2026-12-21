import assert from 'node:assert/strict';
import {launch, openPage, serve} from '../../tools/lib/browser.mjs';
import {createSession,dispatch,update} from '../src/sim/world.mjs';
import {MAPS} from '../src/sim/data.mjs';
import {writeSlot} from '../src/saves.mjs';

const host=await serve(),browser=await launch();
try {
  // Start from a genuine first kill. Reload the autosave in the city so the
  // native comparison can be checked without an approaching enemy.
  const state=createSession();
  const visit=npc=>{
    Object.assign(state.hero,{x:npc.x,y:npc.y});
    assert(dispatch(state,{type:'interact',id:npc.id}));
  };
  visit(MAPS.city.npcs[0]);visit(MAPS.city.portal);
  const foe=state.enemies[0];
  Object.assign(state.hero,{x:foe.x,y:foe.y+45});
  foe.hp=1;
  dispatch(state,{type:'target',id:foe.id});
  for(let i=0;i<50;i++)update(state,1/60);
  const drop=state.drops.find(d=>d.id===state.flags.firstWeaponDrop);
  Object.assign(state.hero,{x:drop.x,y:drop.y});
  assert(dispatch(state,{type:'pickup',id:drop.id}));
  visit(MAPS.trail.portal);
  const slot={};
  assert(writeSlot({setItem(key,value){slot[key]=value;}},1,state));
  const page=await openPage(browser,host.url+'FengshenChronicle/',{width:1280,height:720});
  await page.evaluate(seed=>{for (const [k,v] of Object.entries(seed)) localStorage.setItem(k,v);},slot);
  await page.reload();
  await page.waitForFunction(()=>window.egretGame?.inspect().ready && !document.querySelector('#egret-launch'));
  const hit=async(id,ui='mainUi')=>{
    const target=await page.waitForFunction(({id,ui})=>window.egretGame[ui]().find(n=>n.id===id&&!n.hidden&&!n.inert&&!n.disabled)?.bounds,{id,ui},{timeout:7000});
    const {x,y,width,height}=await target.jsonValue();
    await page.mouse.click(x+width/2,y+height/2);
    await page.waitForTimeout(250);
  };
  const shot=async(name)=>{if(process.env.FENGSHEN_QA_SHOTS) await page.screenshot({path:process.env.FENGSHEN_QA_SHOTS+'/'+name+'.png'});};
  await hit('continue-game');
  await shot('weapon-offer');
  await hit('compare-weapon');
  await shot('weapon-gear');
  await hit('bag-gear-'+state.flags.firstWeaponUid,'ui');
  assert.equal(await page.evaluate(()=>window.egretGame.inspect().state.equipment.weapon),state.flags.firstWeaponUid);
  await page.keyboard.press('Escape');await page.waitForTimeout(300);
  await shot('weapon-equipped');
  assert.deepEqual(page.problems,[]);
  console.log('Passed first weapon save, direct item comparison and equipment.');
} finally { await browser.close();await host.close(); }

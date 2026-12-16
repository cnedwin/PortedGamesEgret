// Actual browser keyboard workflow. The controller is a simulated standard
// browser gamepad, not a physical device. No ui.press/state mutations.
import {dirname,relative,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROOT,launch,openPage,report,serve} from '../../tools/lib/browser.mjs';
const game=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const path=relative(ROOT,game).split('\\').join('/');
const server=await serve(),browser=await launch(),checks=[];let page;
function check(ok,name){checks.push([Boolean(ok),name]);if(!ok)throw Error(name);}
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:30000});
async function tabTo(part,byLabel=false){
 for(let i=0;i<180;i++){
  const focused=await page.evaluate(({part,byLabel})=>{const {app}=egretGame;return document.activeElement===app.game.canvas&&app.uiHost.semantics.publish().nodes.some(n=>n.focused&&!n.disabled&&!n.hidden&&!n.inert&&(byLabel?n.name===part||n.label===part:n.id.endsWith(':'+part)));},{part,byLabel});
  if(focused)return i;
  await page.keyboard.press('Tab');await page.waitForTimeout(40);
 }
 throw Error('Could not reach native focus using Tab: '+part);
}
async function keyPart(part,byLabel=false){await tabTo(part,byLabel);await page.keyboard.press('Enter');await page.waitForTimeout(250);}
// A software-rendered frame may last longer than a fixed 200 ms simulated pulse.
// Keep the injected controller button held until real Play polling produces its
// expected observable effect, then require a later hardware sample of its release.
// Neither a missing poll nor a missing game action can pass by waiting longer.
async function pad(index,effect){
 const pressed=await page.evaluate(i=>{const n=window.nineTestPadSamples.held[i];window.nineTestPadButtons[i]=true;return n;},index);
 try{
  await page.waitForFunction(({i,n})=>window.nineTestPadSamples.held[i]>n,{i:index,n:pressed},{timeout:10000});
  await page.waitForFunction(effect,null,{timeout:10000});
 }finally{
  const released=await page.evaluate(i=>{const n=window.nineTestPadSamples.released[i];window.nineTestPadButtons[i]=false;return n;},index);
  await page.waitForFunction(({i,n})=>window.nineTestPadSamples.released[i]>n,{i:index,n:released},{timeout:10000});
 }
}
const snapshot=async army=>page.evaluate(id=>({day:egretGame.state.day,mode:egretGame.app.mode,selected:egretGame.app.sel?.army,army:egretGame.state.armies[id]}),army);
try{
 page=await openPage(browser,`${server.url}${path}/?seed=1&lang=zh&quality=medium`,{width:1280,height:720,before:page=>page.addInitScript(()=>{
   window.nineTestPadButtons=Array(17).fill(false);window.nineTestPadSamples={held:Array(17).fill(0),released:Array(17).fill(0)};const controller={id:'Standard test controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],timestamp:0};Object.defineProperty(controller,'buttons',{get:()=>window.nineTestPadButtons.map(x=>({pressed:x,touched:x,value:Number(x)}))});Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{window.nineTestPadButtons.forEach((held,i)=>window.nineTestPadSamples[held?'held':'released'][i]++);return [controller,null,null,null];}});
 })});
 await wait(()=>window.egretGame?.ready&&egretGame.screen==='title');
 await keyPart('title-new');await wait(()=>egretGame.screen==='setup');check(true,'keyboard Enter opens native campaign');
 await keyPart('branch-liubei');await wait(()=>egretGame.app.nativeTitle.snapshot().setup.pick.faction==='liubei');check(true,'keyboard Tab chooses the native campaign branch');
 await keyPart('setup-start');await wait(()=>egretGame.app.dialogs.name==='story');check(await page.evaluate(()=>egretGame.state.player==='liubei'),'keyboard starts the intended original campaign');
 await keyPart('story-next');await wait(()=>!egretGame.app.dialogOpen);check(true,'keyboard closes the event with its normal action');
 check(await page.evaluate(()=>!egretGame.app.coach.view&&!!egretGame.app.sel),'city selection leaves the map free of coaching overlays');
 await keyPart('realm-close');await wait(()=>!!egretGame.app.coach.view);
 await keyPart('coach-dismiss');check(await page.evaluate(()=>egretGame.app.firstMonth.dismissed),'keyboard dismisses native first-month coach');
 await page.keyboard.press('h');await wait(()=>egretGame.app.sel?.node==='pingyuan');
 await keyPart('realm-tab-orders');check(await page.evaluate(()=>egretGame.ui.state('tab:政令').selected),'keyboard reaches city orders');
 await keyPart('muster');await wait(()=>egretGame.app.dialogs.name==='muster');await keyPart('muster-confirm');await wait(()=>!egretGame.app.dialogOpen&&egretGame.app.sel?.army);const army=await page.evaluate(()=>egretGame.app.sel.army);check(Boolean(army),'keyboard confirms existing campaign modal');
 // Cancel is tested before dispatching the same normal destination by keyboard.
 const before=await snapshot(army);await keyPart('army-destination-list');await wait(()=>egretGame.app.game.asking);await page.keyboard.press('Escape');await wait(()=>!egretGame.app.game.asking);check(JSON.stringify(await snapshot(army))===JSON.stringify(before),'Escape cancels native destination list without changing selected army/mode/day');
 await keyPart('army-destination-list');await wait(()=>egretGame.app.game.asking);await keyPart('冀州',true);await wait(()=>egretGame.app.game.asking);await keyPart('南皮',true);await wait(()=>!egretGame.app.game.asking);await wait(id=>egretGame.state.armies[id]?.target==='nanpi',army);check(await page.evaluate(id=>egretGame.app.mode===null&&egretGame.app.sel?.army===id,army),'native list dispatches the existing exact game destination, preserving selection');
 // A simulated standard controller enters the actual engine gamepad polling;
 // this only establishes browser input mapping, not a physical controller.
 await keyPart('army-destination-list');await wait(()=>egretGame.app.game.asking);const issued=await snapshot(army);check(await page.evaluate(()=>egretGame.app.game.device==='keyboard'),'keyboard owns the last input before the controller switch');await pad(13,()=>egretGame.app.game.device==='gamepad');check(await page.evaluate(()=>egretGame.app.game.device==='gamepad'),'simulated standard controller reaches actual Play polling');await pad(1,()=>!egretGame.app.game.asking);await wait(()=>!egretGame.app.game.asking);check(JSON.stringify(await snapshot(army))===JSON.stringify(issued),'simulated controller B cancels native destination with no command');
 check(page.problems.length===0,'zero browser errors');
}catch(error){checks.push([false,`native input route stopped: ${error.message.split('\n')[0]}`]);}
finally{const problems=page?.problems??[];await browser.close();await server.close();report('NineProvinces native input acceptance (headless Chromium, software; controller simulated)',checks,problems);}

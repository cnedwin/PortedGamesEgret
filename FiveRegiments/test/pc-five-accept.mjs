// Desktop game entry, five starting stances, kit, replay and swap.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../../tools/lib/browser.mjs';
import { ORDER } from '../src/sim/regiments.mjs';
import { writeFile } from 'node:fs/promises';
const server=await serve();
const out=process.env.ARENA_CAPTURE_DIR;
let browser;
try {
  browser=await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),
    args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']
  });
  const address=server.url+'FiveRegiments/?lang=zh&quality=high&timing&seed=42';
  for(const role of (process.argv.length>2?process.argv.slice(2):[...ORDER,'school','loadout','cycle'])){
    const page=await browser.newPage({viewport:{width:1440,height:810}});
    const errors=[],mountAssets=[];
    page.on('request',r=>{if(/\/horse-|\/seated\/archer/.test(r.url()))mountAssets.push(r.url())});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url())});
    const wait=async(fn,x)=>{
      try{await page.waitForFunction(fn,x,{timeout:7000});}
      catch(error){throw new Error(String(fn)+' '+x+' '+error.message)}
    };
    const press=async label=>{
      await wait(s=>window.egretGame?.tester?.exists(s),label);
      await page.evaluate(x=>egretGame.tester.press(x),label);
    };
    const snap=async label=>{if(out)await page.screenshot({path:out+'/'+role+'-'+label+'.png'})};
    const key=k=>page.keyboard.press(k,{delay:35});
    const event=k=>wait(kind=>egretGame.duelTrace().some(e=>e.kind===kind&&e.who==='hero'),k);
    const show=()=>page.evaluate(()=>{const e=window.egretGame,g=e?.game,h=g?.hero;
      return [e?.mode,e?.screens.current,h?.regiment,h?.mounted,h?.knife,h?.act?.kind,h?.hp,g?.time,g?.men[1].regiment,g?.fullKit]});
    try{
      const query=role==='cycle'?'&duel=yulin,tiger,vanguard':
        role==='school'||role==='loadout'?'':'&kit=full&practice='+role+(role==='archer'?'&vs=archer&riding=1':'');
      await page.goto(address+query);
      if(role==='loadout'){
        await press('五营演武');
        await press('全技能配招');
        await wait(()=>egretGame.screens.current==='loadout');
        await press('出阵');
      }else if(role==='school'){
        await press('五营演武');
        await wait(()=>egretGame.screens.current==='free');
        await snap('menu');
        await press('基础试招');
        await press('强敌');
        await press('出阵');
      }
      await wait(()=>window.egretGame?.mode==='fight');
      await page.mouse.click(720,405);
      await wait(()=>document.pointerLockElement&&egretGame.game.time>0);
      if(role==='cycle'){
        const focus=()=>page.evaluate(()=>egretGame.game.hero.focusId);
        await key('KeyC');await wait(()=>!!egretGame.game.hero.focusId);
        const first=await focus();
        await key('KeyC');await wait(id=>egretGame.game.hero.focusId!==id,first);
        const second=await focus();
        assert.ok(second && second!==first);
        await page.waitForTimeout(160);
        assert.equal(await focus(),second);
        await key('KeyC');await wait(id=>egretGame.game.hero.focusId===id,first);
        assert.deepEqual(errors,[]);
        console.log('PASS',role);
        continue;
      }
      if(role==='loadout')assert.equal(await page.evaluate(()=>egretGame.game.fullKit),true);
      if(role==='school') {
        assert.ok(await page.evaluate(()=>!egretGame.game.fullKit));
        await key('KeyR');
        assert.equal(await page.evaluate(()=>egretGame.game.hero.act?.kind),undefined);
      } else if(role==='plume'){
        await page.keyboard.down('KeyW');
        await key('Space');await wait(()=>egretGame.game.hero.horse.air>.28);
        await snap('jump');await event('land');await page.keyboard.up('KeyW');
        await wait(()=>!egretGame.game.hero.horse.jumpTime);
        await key('KeyE');await event('dismounted');
      } else if(role==='archer') {
        await key('KeyE');await key('KeyU');
        assert.ok(await page.evaluate(()=>egretGame.game.men.every(m=>!m.horse&&!m.mounted)));
        assert.deepEqual(mountAssets,[]);
        await page.mouse.down();
        await wait(()=>egretGame.game.hero.draw?.t>.18);
        await key('KeyQ');await page.mouse.up();await event('feint');
        assert.ok(await page.evaluate(()=>!egretGame.game.hero.draw && !egretGame.game.shots.some(s=>s.by==='hero')));
        const releases=()=>page.evaluate(()=>egretGame.duelTrace().filter(e=>e.kind==='loose'&&e.who==='hero').length);
        assert.equal(await releases(),0,'cancelling the first draw released no projectile');
        await page.mouse.down();
        // PNG encoding can outlast the draw and let the rival stagger the
        // player. Hold only the evidence frame, with real pointer input.
        await wait(capture=>{
          const g=egretGame.game;
          if(!(g.hero.draw?.t>.23))return false;
          if(capture)egretGame.holdAt(g.time);
          return true;
        },Boolean(out));
        try {
          await snap('draw');
          await page.mouse.up();
        } finally {
          if(out)await page.evaluate(()=>egretGame.holdAt(null));
        }
        await event('loose');
        assert.equal(await releases(),1,'the second draw released exactly one projectile');
        await key('Digit2');await wait(()=>egretGame.game.hero.knife);
      }
      if(role!=='school'){
        await wait(()=>{const h=egretGame.game.hero;return !h.act&&h.stun<=0});
        await page.mouse.down();await page.mouse.move(700,385);
        await wait(()=>egretGame.game.hero.act?.direction==='UL');
        await key('KeyQ');await page.mouse.up();
        await wait(()=>!egretGame.game.hero.act&&egretGame.game.hero.stun<=0);
        await key('KeyR');await event('skill');await page.waitForTimeout(325);
        await snap('skill');
      }
      await key('Escape');await wait(()=>egretGame.screens.current==='pause');
      const paused=await show();
      await press('回看三秒');await wait(()=>egretGame.mode==='review');
      await wait(()=>egretGame.screens.current==='pause'&&egretGame.mode==='fight');
      assert.deepEqual(await show(),paused);
      await press('换营');
      await wait(()=>egretGame.mode==='fight'&&egretGame.screens.current!=='pause'&&egretGame.game.time===0);
      const swapped=await show();
      assert.deepEqual([swapped[2],swapped[8],swapped[9]],[paused[8],paused[2],paused[9]]);
      assert.equal(await page.evaluate(()=>egretGame.game.men.some(m=>m.regiment!=='plume'&&(m.horse||m.mounted))),false);
      assert.deepEqual(errors,[]);
      console.log('PASS',role);
    }catch(e){
      console.error('FAIL',role,e.message.slice(0,140),await show().catch(()=>null),errors.slice(0,3));
      console.log((await page.evaluate(()=>egretGame.duelTrace().filter(e=>e.who==='hero'||e.kind==='sample'||e.kind==='keydown').slice(0,18))).map(e=>[e.sim,e.kind,e.direction??e.key??e.line??''].join(' ')));
      await snap('failed');process.exitCode=1;
    }finally{
      if(out)await writeFile(out+'/'+role+'-status.json',JSON.stringify({errors,game:await show().catch(()=>null)}));
      await page.close();
    }
  }
} finally { await browser?.close();await server.close() }

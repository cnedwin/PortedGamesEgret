// Playwright dispatch -> first pose submission and Q -> resolved cancel.
// Neither timestamp includes the screen panel or physical mouse.
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
import { serve } from '../../tools/lib/browser.mjs';
import { ORDER } from '../src/sim/regiments.mjs';

const runs = Number(process.argv[2] ?? 8);
if (!Number.isInteger(runs) || runs < 1) throw Error('Provide a positive number of runs per regiment');
const server=await serve(), cases=[];
let browser;
try {
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH || undefined,
    args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']
  });
  for (let iteration=0; iteration<runs; iteration++) for (const role of ORDER) {
    const page=await browser.newPage({viewport:{width:1440,height:810},hasTouch:false});
    const sample={role,iteration,errors:[]};
    cases.push(sample);
    page.setDefaultTimeout(12000);
    page.on('pageerror',e=>sample.errors.push(e.message));
    try {
      await page.goto(server.url+'FiveRegiments/?practice='+role+'&vs=tiger&kit=full&quality=high&timing&seed=42');
      await page.waitForFunction(()=>window.egretGame?.mode==='fight');
      await page.mouse.click(720,405);
      await page.waitForFunction(()=>document.pointerLockElement&&egretGame.game.time>0);
      if (role==='archer') {
        await page.keyboard.press('Digit2');
        await page.waitForFunction(()=>egretGame.game.hero.knife);
      }
      if (role==='plume') {
        await page.keyboard.press('KeyE');
        await page.waitForFunction(()=>!egretGame.game.hero.mounted&&!egretGame.game.hero.act);
      }
      await page.waitForTimeout(70+7*(iteration%10));
      await page.mouse.down();
      await page.mouse.move(701,386);
      await page.waitForTimeout(110);
      await page.keyboard.press('KeyQ',{delay:28});
      await page.mouse.up();
      await page.waitForTimeout(85);
      const t=sample.trace=await page.evaluate(()=>egretGame.duelTrace());
      const down=t.findLast(e=>e.kind==='pointerdown'&&e.button===0);
      const action=t.find(e=>e.kind==='pose'&&e.ms>=down.ms);
      const cancel=t.find(e=>e.kind==='keydown'&&e.key==='KeyQ');
      const free=t.find(e=>e.kind==='feint'&&e.ms>=cancel.ms&&e.who==='hero');
      if(action&&action.ms<cancel.ms) sample.response=+(action.ms-down.ms).toFixed(2);
      if(free) sample.cancel=+(free.ms-cancel.ms).toFixed(2);
      if(sample.response==null||sample.cancel==null) sample.errors.push('missing input response');
    } catch (err) {
      sample.errors.push(err.message);
    } finally {
      await page.close();
      if (sample.errors.length) {
        process.exitCode=1;
        console.error(role,iteration,sample.errors);
      }
      if (process.argv[3]) await writeFile(process.argv[3],JSON.stringify(cases));
    }
  }
  for(const name of ['response','cancel']){
    const data=cases.map(r=>r[name]).filter(Number.isFinite).sort((a,b)=>a-b);
    const n=data.length;
    const median=(data[Math.floor(n/2)] + data[Math.ceil(n/2)-1])/2;
    console.log(name,{n,median,p95:data[Math.ceil(.95*n)-1],max:data.at(-1)});
  }
} finally {await browser?.close(); await server.close()}

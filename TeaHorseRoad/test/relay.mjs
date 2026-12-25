// Exercise the production bundle with assisted steering between horn calls.
// TEA_METAL=1 node test/relay.mjs /path/to/output
import { strict as assert } from 'node:assert';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { tapControl, waitFor } from './play.mjs';

const out = process.argv[2];
if (out) await mkdir(out, { recursive: true });
const server = await serve();
let browser;
try {
  browser = process.env.TEA_METAL === '1' ? await chromium.launch({ channel: 'msedge',
    args: ['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist'] }) : await launch();
  const page = await openPage(browser, server.url+'TeaHorseRoad/?quiet&lang=zh', {width:852,height:393,touch:true});
  const player = {page, read: (f,p) => page.evaluate(f,p)};
  await tapControl(player, '出发 新的旅程');
  await waitFor(player, () => window.teaHorseRoad?.state === 'drive',null,'departure');
  for (const [i, [to, target]] of [[87,8.5],[162,11.7],[229,8.9]].entries()) {
    // Use the regular accelerated physics harness for driving only.
    const sample = await player.read(([to,target])=>{
      const g = window.teaHorseRoad, truck = g.convoy.lead;
      for (let n=0;n<180 && truck.s<to;n++) {
        const error=target-truck.vehicle.speed;
        g.sim(4/30, {throttle: Math.min(1,Math.max(0,error)), brake:Math.min(.65,Math.max(0,-error*.35))},true);
      }
      return {s:truck.s,kmh:truck.vehicle.speed*3.6,mask:g.dispatch.calls??0};
    },[to,target]);
    console.log('bend',i+1,sample);
    assert.equal(sample.mask,(1<<i)-1);
    await waitFor(player, () => window.teaHorseRoad.ui.semantics.snapshot.nodes.some(n =>
      n.id === 'hud-relay' && !n.hidden && n.name.includes('点喇叭')),null,'horn prompt',7000);
    if (out) await page.screenshot({path:resolve(out,'relay-'+(i+1)+'.png')});
    if (i===1) await page.keyboard.press('h');
    else await tapControl(player,'喇叭 Horn');
    await waitFor(player, expected => window.teaHorseRoad.dispatch.calls===expected,(1<<(i+1))-1,'accepted call',5000);
  }
  await page.waitForTimeout(480);
  if (out) await page.screenshot({path:resolve(out,'relay-perfect.png')});
  assert.deepEqual(page.problems,[]);
  console.log('All three calls accepted, no browser errors.');
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}

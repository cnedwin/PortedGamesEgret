// A real touch path on the production bundle. Exercises dialog transitions,
// one-finger framing, clean view, the held clock, and checkpoint persistence.
import { strict as assert } from 'node:assert';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { point, tapControl, waitFor } from './play.mjs';

const out = resolve(process.argv[2] ?? 'qa-caravan');
await mkdir(out);
const server = await serve();
let browser;
try {
  browser = process.env.TEA_METAL === '1' ? await chromium.launch({ channel: 'msedge',
    args: ['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist'] }) : await launch();
  const page = await openPage(browser, server.url+'TeaHorseRoad/?quiet', { width: 932, height: 320, touch: true });
  const read = (f,p) => page.evaluate(f,p);
  const player = { page, read };
  const snapshots = [];
  const click = name => tapControl(player,name);
  const capture = async name => {
    await page.waitForTimeout(380);
    const snapshot = await read(() => {
      const g = window.teaHorseRoad;
      return { state: g.state, dispatch: g.dispatch, shot: g.photo, view: g.view, s: g.convoy.lead.s,
        camera: Array.from(g.camera.position), controls: g.ui.semantics.snapshot.nodes.filter(n => !n.inert && !n.hidden && !n.disabled && n.role === 'button').map(n=>n.name) };
    });
    console.log(name,snapshot.state,snapshot.controls.join(' '));
    snapshots.push({ name, ...snapshot });
    await page.screenshot({ path: join(out,name+'.png') });
    return snapshot;
  };
  await click('出发 新的旅程');
  await click('货单 Manifest');
  await capture('manifest');
  await click('加急药材');
  await click('货单 Manifest');
  await click('泥地胎');
  await click('视角 View');
  const cab = await capture('cab');
  assert.equal(cab.view,1);
  assert.equal(cab.dispatch.contract,'rush');
  assert.equal(cab.dispatch.tyres,'mud');
  await click('暂停 Pause');
  await click('摄影');
  await waitFor(player,()=>!!window.teaHorseRoad.photo,null,'active photo camera');
  const before = await capture('photo');
  const cdp = await page.context().newCDPSession(page);
  const send = (type,...touchPoints) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await send('touchStart',{x:310,y:109,id:1});
  for (let i=1;i<=8;i++) await send('touchMove',{x:310+32*i,y:109+5*i,id:1});
  await send('touchEnd');
  await send('touchStart',{x:320,y:122,id:1},{x:480,y:122,id:2});
  await send('touchMove',{x:280,y:122,id:1},{x:530,y:122,id:2});
  await send('touchEnd');
  const light = await point(player,{name:'光影',share:0.93});
  await page.touchscreen.tap(light.x, light.y);
  await page.waitForTimeout(850);
  await click('净屏 Hide');
  const after = await capture('framed');
  assert.ok(Math.abs(after.shot.yaw-before.shot.yaw)>0.5);
  assert.ok(after.shot.distance < before.shot.distance - 1);
  assert.ok(after.shot.dusk>0.65);
  assert.equal(after.dispatch.seconds,before.dispatch.seconds);
  assert.equal(before.s,after.s);
  assert.ok(Math.hypot(...before.camera.map((x,i)=>x-after.camera[i]))>3);
  assert.deepEqual(after.controls,['恢复界面 Show controls']);
  await page.touchscreen.tap(416,154);
  await click('返回 Back');
  const resumed = await capture('resume');
  assert.equal(resumed.view,1);
  assert.equal(resumed.state,'drive');
  assert.ok(resumed.dispatch.seconds>before.dispatch.seconds);
  await page.reload();
  await waitFor(player,()=>!!window.teaHorseRoad,null,'saved title');
  const title = await capture('saved');
  await click(title.controls.find(name=>name.startsWith('继续')));
  await waitFor(player,()=>window.teaHorseRoad?.state==='drive',null,'continue journey');
  const restored = await capture('restored');
  assert.equal(restored.dispatch.contract,'rush');
  assert.equal(restored.dispatch.tyres,'mud');
  assert.equal(restored.dispatch.seals.length,0);
  assert.deepEqual(page.problems,[]);
  await writeFile(join(out,'report.json'),JSON.stringify(snapshots,null,2));
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}

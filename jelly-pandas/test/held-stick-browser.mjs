// A level-up is allowed to open during a physical pointer session. Hold
// the same browser contact through the choice boundary, as on iOS Safari.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { openPage, serve } from '../../tools/lib/browser.mjs';
import { point, ready, tap, waitFrames } from './screen-route.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const server = await serve({root});
let browser;
try {
  browser = await chromium.launch(process.platform === 'darwin'
    ? {channel:'msedge', args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']}
    : {args:['--enable-unsafe-swiftshader']});
  const page = await openPage(browser, server.url + '?lang=zh&seed=7',
    {width:932, height:320, touch:true});
  const p = {page, read:(f,x) => page.evaluate(f,x)};
  await ready(p);
  await tap(p, {id:'menu-title-rush'});
  const cdp = await page.context().newCDPSession(page);
  const {x, y} = await point(p, {id:'touch-move'});
  const gesture = (type, dy) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: dy == null ? [] : [{id:7,x,y:y+dy}]
  });
  await gesture('touchStart', 0);
  try {
    await gesture('touchMove', -36);
    await page.waitForFunction(() => window.__jellyPandas.game.pandas[0].z < -1);
    assert.ok(await p.read(()=>window.__jellyPandas.ui.game.pointer.contacts.length > 0));
    // Advance only normal simulation steps. Never write HP, XP or an offer.
    await p.read(() => {
      const g = window.__jellyPandas.game;
      for (let i=0; i<1800 && g.state==='play' && !g.waitingForChoice(); i++) {
        g.update(1/60, {moveX:0,moveZ:i<100 ? -1 : 0,roll:false,jump:false,slam:false});
        g.events.length = 0;
      }
    });
    await page.waitForFunction(()=> {
      const a=window.__jellyPandas;
      return a.error || a.ui.semantics.snapshot.nodes.some(n =>
        n.id==='menu-cards-offer-1' && !n.hidden && !n.inert && !n.disabled);
    });
    assert.equal(await p.read(()=>window.__jellyPandas.error),'');
    assert.equal(await p.read(()=>window.__jellyPandas.ui.game.pointer.contacts.length),0);
  } finally {
    await gesture('touchEnd');
  }
  await tap(p, {id:'menu-cards-offer-1'});
  await page.waitForFunction(()=>window.__jellyPandas.input.enabled);
  await waitFrames(p, 3);
  assert.equal(await p.read(()=>window.__jellyPandas.input.forward),0);
  await gesture('touchStart', 0);
  try {
    await gesture('touchMove', -35);
    await waitFrames(p, 3);
    assert.ok(await p.read(()=>window.__jellyPandas.input.forward > .5));
  } finally { await gesture('touchEnd'); }
  assert.deepEqual(page.problems, []);
  console.log('Held stick → native choice → release → fresh movement OK');
} finally {
  await browser?.close();
  await server.close();
}

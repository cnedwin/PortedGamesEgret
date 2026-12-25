// Run against a disposable, hydrated Pages export or the local checkout.
// Never route fault injections to a public server.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {serve, ROOT} from './lib/browser.mjs';

const root = process.argv[2] ? resolve(process.argv[2]) : ROOT;
const games = ['IroncladBlitz', 'SkyboundPress', 'FPS'];
const bundle = /\/bundle\/game(?:-[0-9A-Z]+)?\.mjs(?:\?|$)/;
const server = await serve({root});
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
const wait = ms => new Promise(done => setTimeout(done, ms));
const requested = process.argv.slice(3);
async function run(game, test, inject, inspect = () => {}) {
  const label = game + '-' + test;
  if (requested.length && !requested.includes(test)) return;
  const page = await browser.newPage({viewport:{width:1280,height:720},locale:'zh-CN'});
  const requests = [], errors = [];
  const entry = server.url + game + '/?bundle=1&lang=zh#start';
  page.on('pageerror', error => errors.push(String(error)));
  page.on('request', r => requests.push(r.url()));
  const start = Date.now();
  try {
    const beforeReady = await inject(page);
    await page.goto(entry, {waitUntil:'commit'});
    await beforeReady?.();
    await page.waitForFunction(() => !document.getElementById('egret-launch') &&
      (window.__cutoff?.mode === 'title' || window.egretGame?.ready), null, {timeout:65000});
    const url = new URL(page.url());
    assert.equal(url.searchParams.get('bootRetry'), null);
    assert.equal(url.searchParams.get('lang'), 'zh');
    assert.equal(url.hash, '#start');
    await inspect(page, requests);
    assert.deepEqual(errors, []);
    console.log('PASS', label, Date.now()-start, 'ms,', requests.length, 'requests');
  } catch(error) {
    console.error(label, await page.evaluate(() => ({
      status:document.querySelector('#egret-launch')?.shadowRoot?.querySelector('section')?.innerText,
      mode:window.__cutoff?.mode ?? window.egretGame?.mode,error:window.__cutoff?.error || window.egretGame?.status?.error,
      frames:window.egretGame?.status?.frames,standing:window.egretGame?.game?.standing,z:window.egretGame?.game?.z
    })).catch(()=>null), errors);
    throw error;
  } finally { await page.close(); }
}

async function playFirstSheet(page) {
  assert.equal(await page.evaluate(() => egretGame.mode), 'title');
  // Keep the full-size launch check, then limit the cost of the 3D run
  // on software-rendered browsers. All actions use the real game clock.
  await page.setViewportSize({width:640,height:360});
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => egretGame.mode === 'play');
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => egretGame.game.standing === 1, null, {timeout:60000});
    await page.keyboard.press('Space');
    await page.waitForFunction(() => egretGame.game.jumps === 1);
  } finally {
    await page.keyboard.up('w');
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => egretGame.mode === 'pause');
  assert.equal(await page.evaluate(() => egretGame.status.error), null);
}

try {
  for (const game of games) {
    await run(game, 'reset', async page => {
      let attempts=0;
      await page.route(bundle, r => ++attempts === 1 ? r.abort('connectionreset') : r.continue());
    }, (_, requests) => {
      const loading = requests.filter(u => bundle.test(u));
      assert.equal(loading.length,2);
      assert.equal(new URL(loading[1]).searchParams.get('bootRetry'),'1');
    });
  }
  if (!requested.length || requested.includes('no-webgl')) {
    for (const game of games) {
      const page = await browser.newPage({locale:'zh-CN'});
      try {
        await page.addInitScript(() => {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(kind,...args) {
            return kind === 'webgl2' ? null : get.call(this,kind,...args);
          };
        });
        await page.goto(server.url + game + '/?bundle=1', {waitUntil:'commit'});
        await page.getByText(/无法启动 WebGL2/).waitFor({timeout:15000});
        assert.equal(await page.getByText('备用入口',{exact:true}).count(),0);
        assert.equal(await page.getByText('兼容启动',{exact:true}).count(),0);
        assert.equal(new URL(page.url()).searchParams.has('bootRetry'),false);
        console.log('PASS', game+'-no-webgl');
      } finally { await page.close(); }
    }
  }
  await run('IroncladBlitz','hang', async page => {
    let count=0;
    await page.route(bundle,r=>{ if (++count > 1) return r.continue(); });
    return async () => {
      await page.getByText('正在启动',{exact:true}).waitFor();
      await page.getByText('重新加载',{exact:true}).waitFor({timeout:18000});
      assert.equal(count,1);
    };
  }, (_, requests) => assert.equal(requests.filter(u=>bundle.test(u)).length,2));
  await run('SkyboundPress','slow',async page=>{
    const held=page.waitForRequest(bundle);
    let release;
    const pending=new Promise(resolve=>{release=resolve;});
    await page.route(bundle,async r=>{await pending;await r.continue();});
    return async ()=>{
      await held;
      await page.getByText('继续等待',{exact:true}).click({timeout:18000});
      await wait(23000);
      assert.equal(new URL(page.url()).searchParams.has('bootRetry'),false);
      release();
    };
  },(_,requests)=>assert.equal(requests.filter(u=>bundle.test(u)).length,1));
  await run('SkyboundPress','delayed',async page=>{
    // Leave the first bundle pending beyond the automatic reload threshold.
    // Do not click "Keep waiting": that path is covered separately.
    await page.route(bundle, async r => {
      await wait(34000);
      await r.continue();
    }, {times:1});
  },async (page,requests)=>{
    assert.equal(requests.filter(u=>bundle.test(u)).length,1);
    await playFirstSheet(page);
  });
  await run('SkyboundPress','policy',async page=>{
    await page.route(/\/SkyboundPress\/\?/, async route => {
      const response = await route.fetch();
      await route.fulfill({response, headers:{...response.headers(), 'permissions-policy':'gamepad=()'}});
    });
  },async page=>{
    assert.equal(await page.evaluate(() => {
      try { navigator.getGamepads(); } catch (error) { return error.name; }
    }), 'SecurityError');
    await playFirstSheet(page);
  });
  await run('SkyboundPress','large-pad',async page=>{
    await page.addInitScript(() => Object.defineProperty(navigator,'getGamepads',{value:() => [{
      id:'Flight stick', index:1, mapping:'', connected:true, axes:Array(18).fill(0),
      buttons:Array(84).fill({value:0,pressed:false})
    }]}));
  },playFirstSheet);
  await run('SkyboundPress','overlay-limit',async page=>{
    // The overlay reports a lower texture limit than the 3D canvas. Keep
    // this limit through navigation to exercise the smaller recovery surface.
    await page.route(/\/assets\/press\/title\.png/, async r => {
      await wait(900);
      await r.continue();
    }, {times:1});
    await page.addInitScript(() => {
      const read = WebGL2RenderingContext.prototype.getParameter;
      WebGL2RenderingContext.prototype.getParameter = function (key) {
        return key === this.MAX_TEXTURE_SIZE && this.canvas.id !== 'stage' ? 2048 : read.call(this,key);
      };
    });
    return async () => {
      await page.waitForFunction(() => window.egretGame?.status?.error?.includes('WEBGL2_CONTEXT_LIMIT'));
      // A late title load may publish a newer stage after the fatal callback.
      // The player must still be able to act on the original error.
      await wait(1900);
      await page.getByText(/画面初始化失败.*WEBGL2_CONTEXT_LIMIT/).waitFor({timeout:5000});
      await page.getByText('兼容启动',{exact:true}).click({timeout:5000});
    };
  },async page=>{
    assert.equal(new URL(page.url()).searchParams.get('compat'),'1');
    await playFirstSheet(page);
  });
  await run('IroncladBlitz','persistent',async page => {
    let count=0;
    await page.route(bundle, r=>{ count++; return r.fulfill({status:503}); });
    return async () => {
      await page.getByText(/可以重试或使用备用入口/).waitFor();
      await wait(1800);
      assert.equal(count,2);
      const again=page.waitForNavigation({waitUntil:'commit'});
      await page.getByText('重新加载',{exact:true}).click();
      await again;
      await page.getByText(/可以重试或使用备用入口/).waitFor();
      assert.equal(count,3);
      await page.getByText('备用入口',{exact:true}).click();
    };
  },page=>assert.equal(new URL(page.url()).searchParams.get('source'),'1'));
  await run('SkyboundPress','offline',async page=>{
    let count=0;
    await page.route(bundle,async r=>{
      if (++count !== 1) return r.continue();
      await page.context().setOffline(true);
      await r.abort('internetdisconnected');
    });
    return async () => {
      await page.getByText(/网络已断开/).waitFor();
      await wait(1800);
      assert.equal(count,1);
      await page.context().setOffline(false);
    };
  });
  await run('SkyboundPress','signs',async page=>{
    await page.route(/\/assets\/press\/(title|seal)\.png/,r=>r.abort());
  },async (page,requests)=>{
    assert.equal(requests.filter(u=>u.includes('title.png')).length,2);
    assert.equal(await page.evaluate(()=>egretGame.status.warnings.filter(s=>s.includes('fallback')).length),2);
  });
  await run('FPS','backend',async page=>{
    // Fail the first late module after the entry has started executing.
    // Select by initialization phase so a new bundle hash remains testable.
    let failed;
    await page.route(/\/FPS\/bundle\/chunk-[A-Z0-9]+\.mjs/,async r=>{
      if(!failed && await page.evaluate(()=>Boolean(window.__cutoff)&&!window.__cutoff.boot.backend)){
        failed=r.request().url();
        return r.abort('connectionreset');
      }
      return r.continue();
    });
    return async () => {
      await page.waitForURL(u=>u.searchParams.has('bootRetry'),{waitUntil:'commit',timeout:12500});
      assert.ok(failed);
    };
  });
  await run('FPS','art',async page=>{
    let index=0,model=0;
    await page.route(/\/assets\/models\/index\.json/, r=>++index===1 ? r.fulfill({status:503}) : r.continue());
    await page.route(/\/office\.glb/,r=>++model===1 ? r.abort('connectionreset') : r.continue());
  },async (page,requests)=>{
    assert.equal(requests.filter(u=>u.includes('/models/index.json')).length,2);
    assert.equal(requests.filter(u=>u.includes('/office.glb')).length,2);
    assert.equal(await page.evaluate(()=>__cutoff.transport.retries),1);
  });
  await run('IroncladBlitz','graphics',async page=>{
    await page.addInitScript(()=>{
      // Only hold up the optional World3D warmup, never the overlay.
      const get=WebGL2RenderingContext.prototype.getProgramParameter;
      WebGL2RenderingContext.prototype.getProgramParameter=function(program,parameter) {
        if (this.canvas.id==='world' && parameter===0x91b1) return false;
        return get.call(this,program,parameter);
      };
    });
    return async () => {
      await page.getByText('兼容启动',{exact:true}).click({timeout:20000});
    };
  },async page=>{
    assert.equal(new URL(page.url()).searchParams.get('compat'),'1');
    assert.equal(await page.evaluate(()=>egretGame.app.save.data.settings.quality),'auto');
  });
} finally {
  await browser.close();
  await server.close();
}

// node test/gpu-fallback.mjs. Set CHROMIUM_PATH to a WebGPU-capable Chrome or Edge executable.
// Only alter capabilities and device acquisition in isolated browser contexts. Use the real game and hosts.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openPage, serve } from '../../tools/lib/browser.mjs';

// The Pages import map resolves modules under ../shared/egret/.
const server = await serve();
const base = server.url + 'PeachCreek/';
const url = base + '?seed=48&lang=zh&hour=10';
let browser;

async function unavailableReason() {
  const page = await browser.newPage();
  try {
    await page.goto(base + 'style.css');
    return await page.evaluate(async () => {
      try {
        const adapter = await navigator.gpu?.requestAdapter();
        if (!adapter) return 'no WebGPU adapter';
        const device = await adapter.requestDevice();
        device.destroy();
        return '';
      } catch (error) {
        return 'WebGPU probe failed: ' + error.message;
      }
    });
  } finally {
    await page.close();
  }
}

function fault(mode) {
  if (mode === 'unavailable') {
    Object.defineProperty(navigator, 'gpu', { value: undefined });
    return;
  }
  if (mode === 'limit') {
    // Let Egret's probe pass and its real WebGPU Host acquire the canvas before the failing read.
    Object.defineProperty(GPUSupportedLimits.prototype, 'maxColorAttachmentBytesPerSample', {
      get() { window.limitRead = true; return undefined; }
    });
    return;
  }
  const request = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...args) {
    if (window.rejectRecovery) throw new Error('Simulated device replacement failure');
    const device = await request.apply(this, args);
    window.lastDevice = device;
    return device;
  };
}

async function press(page, id) {
  await page.waitForFunction(id => window.peach.ui.rect(id)?.width > 0, id);
  const { x, y } = await page.evaluate(id => {
    const { ui, game } = window.peach;
    const r = ui.rect(id), canvas = game.canvas.getBoundingClientRect();
    return {
      x: canvas.left + (r.x + r.width / 2) * canvas.width * .75 / game.screen.width,
      y: canvas.top + (r.y + r.height / 2) * canvas.height * .75 / game.screen.height
    };
  }, id);
  await page.mouse.click(x, y);
}

async function checkGame(page, backend) {
  await page.waitForFunction(() => window.peach?.screen === 'play' && window.peach.ready);
  assert.deepEqual(await page.evaluate(() => ({
    backend: window.peach.game.browser.backend, loop: window.peach.game.browser.loop.state,
    slot: window.peach.app.slot, canvases: document.querySelectorAll('#stage canvas').length,
    covered: !document.querySelector('#loading').hidden
  })), { backend, loop: 'running', slot: 1, canvases: 1, covered: false });
  await press(page, 'settingsButton');
  await page.waitForFunction(() => window.peach.app.screens.modal === 'settings');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.peach.app.screens.modal);
}

async function failReplacement(page, refuseSave = false) {
  await page.evaluate(refuse => {
    if (refuse) {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'peach-creek-slot-2') throw new DOMException('Full', 'QuotaExceededError');
        return original.call(this, key, value);
      };
      window.restoreWrites = () => { Storage.prototype.setItem = original; };
    }
    window.rejectRecovery = true;
    window.lastDevice.destroy();
  }, refuseSave);
  if (refuseSave) {
    const retry = page.locator('#loading button');
    await retry.waitFor({ state: 'visible', timeout: 10000 });
    assert.match(await retry.textContent(), /重试保存|Retry saving/);
    assert.equal(await page.evaluate(() => window.peach.app.state.stats.taxTaps), 37);
    assert.ok(!new URL(page.url()).searchParams.has('peachRenderer'), 'no navigation on refused write');
    await page.evaluate(() => window.restoreWrites());
    await retry.click();
  }
  await page.waitForURL(u => u.searchParams.get('peachRenderer') === 'webgl2', { timeout: 10000 });
}

async function check(mode) {
  let loads = 0;
  const inCounty = mode === 'native' || mode === 'refused';
  const page = await openPage(browser, url, {
    width: 1280, height: 720,
    async before(page) {
      page.on('request', request => {
        if (request.isNavigationRequest() && request.frame() === page.mainFrame()) loads++;
      });
      await page.addInitScript(fault, mode);
    }
  });
  try {
    await page.waitForFunction(() => window.peach?.ready || document.querySelector('#loading button') || document.querySelector('#loading').textContent.includes('FAILED'));
    assert.ok(await page.evaluate(() => window.peach?.ready), await page.locator('#loading').textContent());
    if (mode === 'limit') assert.ok(await page.evaluate(() => window.limitRead), 'missing limit was exercised');
    assert.equal(loads, 1, 'startup stays on one page');
    if (mode === 'title') {
      // The idle title sends no frames. Failure must still be detected without a click or resize.
      assert.equal(await page.evaluate(() => window.peach.game.browser.backend), 'webgpu');
      await page.waitForFunction(() => {
        const frames = window.peach.game.browser.loop.snapshot().frames;
        if (window.titleFrames !== frames) {
          window.titleFrames = frames;
          window.lastDraw = performance.now();
        }
        return frames > 0 && performance.now() - window.lastDraw > 300;
      });
      await failReplacement(page);
      await page.waitForFunction(() => window.peach?.ready && window.peach.screen === 'title');
      assert.equal(new URL(page.url()).searchParams.has('peachResume'), false);
    }
    await press(page, 'startButton');
    await press(page, 'saveSlot2');
    await checkGame(page, inCounty ? 'webgpu' : 'webgl2');
    assert.equal(loads, mode === 'title' ? 2 : 1);
    if (mode === 'native') {
      const generation = await page.evaluate(() => {
        const generation = window.peach.game.browser.host.getSessionStatus().generation;
        window.lastDevice.destroy();
        return generation;
      });
      await page.waitForFunction(before => {
        const status = window.peach.game.browser.host.getSessionStatus();
        return status.state === 'ready' && status.generation > before;
      }, generation);
      await checkGame(page, 'webgpu');
      assert.equal(loads, 1, 'Egret recovered without reloading');
    }
    if (inCounty) {
      // Change an unsaved, stable progress counter. Restarting a new county with the same seed must fail.
      await page.evaluate(() => { window.peach.app.state.stats.taxTaps = 37; });
      await failReplacement(page, mode === 'refused');
      await checkGame(page, 'webgl2');
      assert.equal(loads, 2, 'only one reload after terminal loss');
      assert.equal(await page.evaluate(() => window.peach.app.state.stats.taxTaps), 37);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('peach-creek-slot-2')).data.county.stats.taxTaps), 37);
      assert.equal(new URL(page.url()).searchParams.has('peachResume'), false);
      await page.reload();
      await page.waitForFunction(() => window.peach?.ready && window.peach.screen === 'title');
      assert.equal(loads, 3, 'one-shot resume consumed');
    }
    assert.deepEqual(page.problems, []);
    console.log('PASS', mode, mode === 'native' ? 'WebGPU → WebGPU → WebGL2 with slot 2' : 'WebGL2 with slot 2');
  } finally {
    await page.context().close();
  }
}

try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])]
  });
  console.log('Chromium', browser.version());
  await check('unavailable');
  const reason = await unavailableReason();
  if (reason) {
    console.log('SKIP missing WebGPU limit and device-loss checks (' + reason + ')');
  } else {
    await check('limit');
    await check('native');
    await check('title');
    await check('refused');
  }
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}

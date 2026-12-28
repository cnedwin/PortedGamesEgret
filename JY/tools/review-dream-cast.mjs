// Desktop acceptance for cast.html. Use an isolated browser, a loopback-only
// static server and a new output directory per run. No save data is required.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const directory = process.argv[2];
if (!directory) throw Error('Usage: node tools/review-dream-cast.mjs <output-dir> [--all] [--offline] [--fail] [--quick]');
await mkdir(directory, { recursive: true });
const types = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html',
  '.json':'application/json', '.webp': 'image/webp', '.png':'image/png' };
const requests = [], errors = [], warnings = [], captures = [], inventory = [];
const all = process.argv.includes('--all'), quick = process.argv.includes('--quick');
const offline = process.argv.includes('--offline'), fail = process.argv.includes('--fail');
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = resolve(root, '.' + url.pathname);
  requests.push(url.pathname);
  try {
    if (!path.startsWith(root) || !types[extname(path)]) throw Error('Unknown asset');
    if (fail && /\/dream-(?:cast|beasts)\.mjs$/.test(path)) throw Error('Intentional missing chunk');
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done));
const port = server.address().port;
let browser, context;
const result = { port, requests, errors, warnings, captures, inventory, offline, fail };
try {
  browser = await chromium.launch({ channel: process.env.CAST_BROWSER ?? 'msedge', args: ['--use-angle=metal'] });
  context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', event => {
    if (event.type() === 'warning') warnings.push(event.text());
    if (event.type() === 'error' && !((fail || offline) && event.text().includes('Failed to load resource'))) errors.push(event.text());
  });
  await page.goto('http://127.0.0.1:' + port + '/cast.html');
  const model = page.locator('#actor'), clip = page.locator('#clip');
  const tick = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  const ready = key => page.waitForFunction(id => document.querySelector('canvas').dataset.actor === id, key);
  await ready('inn3d-actors/0');
  Object.assign(result, await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    return { adapter: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      browser: navigator.userAgent, viewport: [innerWidth, innerHeight] };
  }));
  const keys = await model.evaluate(s => Array.from(s.options, o => o.value));
  assert.equal(new Set(keys).size, 100);
  const select = async key => { await model.selectOption(key); await ready(key); await tick(); };
  const capture = async filename => {
    await tick();
    captures.push({ filename, ...await page.locator('canvas').evaluate(c => ({ ...c.dataset })) });
    await page.screenshot({ path: resolve(directory, filename + '.png') });
  };
  const slider = (selector, value) => page.locator(selector).evaluate((el, n) => {
    el.value = n;
    el.dispatchEvent(new Event('input'));
  }, value);
  const turn = async angle => {
    const { x, y, width, height } = await page.locator('canvas').boundingBox();
    await page.mouse.move(x + width * .6, y + height * .55);
    await page.mouse.down();
    await page.mouse.move(x + width * (.6 - angle / 6), y + height * .55, { steps: 4 });
    await page.mouse.up();
  };
  if (offline) await context.setOffline(true);
  for (const key of ['inn3d-actors/0', 'actors/story-2', 'actors/story-5', 'actors/story-36', 'actors/troop-96', 'actors/troop-98']) {
    const label = key.split('/')[1];
    await select(key);
    await clip.selectOption('idle');
    await capture(label + '-full');
    await page.click('#portrait');
    await capture(label + '-portrait');
    if (!quick || label === '0') {
      await turn(1.86);
      await capture(label + '-side');
      await turn(1.57);
      await capture(label + '-back');
      await page.click('#reset');
      for (const [name, time] of [['attack', 460], ['hit', 205], ['defeat', 997]]) {
        await clip.selectOption(name);
        await slider('#seek', time);
        await capture(label + '-' + name);
      }
    }
    if (quick && label === 'story-2') break;
  }
  if (all) {
    for (const key of keys) {
      await select(key);
      const clips = await clip.evaluate(s => Array.from(s.options, o => o.value));
      for (const name of clips) {
        await clip.selectOption(name);
        await slider('#seek', 460);
        await page.waitForFunction(n => document.querySelector('canvas').dataset.action === n, name);
      }
      const stats = await page.locator('canvas').evaluate(c => ({ ...c.dataset }));
      assert.ok(Number(stats.triangles) > 0, key);
      assert.equal(stats.skin,fail || offline && /troop-(98|99|100|101|102)$/.test(key) ? 'reserve' : 'sculpt',key);
      inventory.push({ key, clips, ...stats });
    }
    assert.equal(inventory.reduce((sum, entry) => sum + entry.clips.length, 0), 804);
  }
  assert.deepEqual(errors, []);
  assert.ok(!requests.some(request => /\.glb$/.test(request)));
  result.ok = true;
} finally {
  try {
    await context?.close();
  } finally {
    try { await browser?.close(); }
    finally {
      await new Promise(done => server.close(done));
      result.closed = !server.listening && !browser?.isConnected();
      await writeFile(resolve(directory, 'review.json'), JSON.stringify(result, null, 2));
      console.log({ ok: result.ok, browser: result.browser, adapter: result.adapter, captures: captures.length,
        actors: inventory.length, errors, warnings: warnings.slice(-2), closed: result.closed });
    }
  }
}

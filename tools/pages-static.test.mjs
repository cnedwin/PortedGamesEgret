import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { enableRecovery, protectStatic, stageRecovery } from './pages-static.mjs';

const origin = 'https://egret.com';
const name = 'FiveRegiments/assets/five-regiments.mjs';
const url = origin + '/Demo/' + name;
const data = 'export default 9';
const hash = 'sha256-' + createHash('sha256').update(data).digest('base64');

function fixture(fetch, saveData = false) {
  const events = {};
  protectStatic({
    navigator:{connection:{saveData}}, location:{origin}, fetch,
    addEventListener(type, fn) { events[type] = fn; },
  }, { [name]:[data.length, hash, 'text/javascript'] });
  return request => {
    let job;
    events.fetch({ request, respondWith(value) { job = value; } });
    return job;
  };
}

test('runtime delivery code has no GitHub fetch endpoint, including the game data importer', () => {
  for (const name of ['pages-transport.mjs', 'pages-snow-route.mjs', 'pages-static.mjs',
    '../JY/browser/hosted-pack.mjs']) {
    const text = readFileSync(new URL(name, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /(?:github\.io|github\.com|githubusercontent\.com)\b/i, name);
  }
});

test('a broken worker download gets one retry while a denied registration does not', async () => {
  for (const [reason, tries] of [['TypeError', 2], ['SecurityError', 1]]) {
    const calls = [];
    const serviceWorker = {
      async getRegistration() {},
      async register(path) {
        calls.push(path);
        if (calls.length === 1) throw Object.assign(new Error(), { name: reason });
        return { active: { state: 'activated' } };
      },
    };
    await runInNewContext('(' + enableRecovery + ')("SnowTemple", "abcd")', {
      location: new URL(origin + '/Demo/SnowTemple/'), navigator: { serviceWorker }, Request,
    });
    assert.deepEqual(calls, Array(tries).fill(origin + '/Demo/SnowTemple/demo-static.js?v=abcd'));
  }
});

test('conditional module lists wait for the same startup barrier as static preloads', t => {
  const root = mkdtempSync(join(tmpdir(), 'pages-hints-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  mkdirSync(join(root, 'showcase'));
  writeFileSync(join(root, 'showcase/games.js'), '');
  for (const game of ['NineProvinces', 'StarBanner']) {
    mkdirSync(join(root, game));
    writeFileSync(join(root, game, 'index.html'), readFileSync(new URL('../' + game + '/index.html', import.meta.url)));
    writeFileSync(join(root, game, 'part.mjs'), 'export default 2');
  }
  assert.deepEqual(stageRecovery(root).sort(), ['NineProvinces', 'StarBanner']);
  for (const game of ['NineProvinces', 'StarBanner']) {
    const html = readFileSync(join(root, game, 'index.html'), 'utf8');
    assert.doesNotMatch(html, /link\.rel\s*=\s*'modulepreload'/);
    assert.match(html, /link\.dataset\.demoHint = 'modulepreload'/);
    assert.ok(html.indexOf('link.dataset.demoHint =') < html.indexOf('globalThis.demoStaticReady='));
  }
});

test('manifest font bodies keep the request URL through the worker, including extensionless blobs', t => {
  const root = mkdtempSync(join(tmpdir(), 'pages-font-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  const folder = 'InquestScrolls';
  const blobs = join(root, folder, 'assets/fonts/build/blobs/sha256');
  mkdirSync(blobs, { recursive:true });
  mkdirSync(join(root, 'showcase'));
  writeFileSync(join(root, 'showcase/games.js'), '');
  writeFileSync(join(root, folder, 'index.html'), '<head></head><script type="module"></script>');
  const bytes = Buffer.alloc(9000);
  const key = createHash('sha256').update(bytes).digest('hex');
  writeFileSync(join(blobs, key), bytes);
  writeFileSync(join(blobs, 'other'), bytes);
  writeFileSync(join(root, folder, 'assets/fonts/song-chars.txt'), bytes);
  assert.deepEqual(stageRecovery(root), [folder]);
  const worker = readFileSync(join(root, folder, 'demo-static.js'), 'utf8');
  assert.ok(worker.includes('/sha256/' + key));
  assert.ok(worker.includes('application/octet-stream'));
  assert.ok(worker.includes('song-chars.txt'));
  assert.ok(worker.includes('text/plain;charset=utf-8'));
  assert.ok(!worker.includes('/sha256/other'));
});

test('staging uses per-game workers and never changes the saved-data worker', t => {
  const root = mkdtempSync(join(tmpdir(), 'pages-static-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  mkdirSync(join(root, 'showcase'));
  writeFileSync(join(root, 'showcase/games.js'), '');
  const text = '<head><link rel="preload" as="fetch" href="art.webp"></head>' +
    '<script type="module" src="bundle/game.mjs"></script>';
  for (const folder of ['FiveRegiments', 'SkyforgeBlitz', 'JY']) {
    const dir = join(root, folder);
    mkdirSync(join(dir, 'bundle'), {recursive:true});
    writeFileSync(join(dir, 'bundle/game.mjs'), ' '.repeat(9000));
    writeFileSync(join(dir, 'bundle/part.js'), 'export const value = 7;');
    writeFileSync(join(dir, 'index.html'), folder === 'SkyforgeBlitz' ?
      '<head></head><script type="module">await import("./bundle/game.mjs");</script>' : text);
  }
  assert.deepEqual(stageRecovery(root).sort(), ['FiveRegiments','SkyforgeBlitz']);
  for (const folder of ['FiveRegiments', 'SkyforgeBlitz']) {
    const source = readFileSync(join(root, folder, 'index.html'), 'utf8');
    assert.match(source, /demoStaticReady/);
    if (folder === 'FiveRegiments') {
      assert.match(source, /<link data-demo-hint="preload"/);
      assert.ok(source.indexOf('await globalThis.demoStaticReady') < source.indexOf('await import('));
    }
    assert.equal(source.match(/await import\("\.\/bundle\/game.mjs"\)/g)?.length, 1);
    const worker = readFileSync(join(root, folder, 'demo-static.js'), 'utf8');
    assert.ok(worker.includes(folder + '/bundle/game.mjs'));
    assert.ok(worker.includes(folder + '/bundle/part.js'));
    assert.ok(!worker.includes('JY/bundle/game.mjs'));
  }
  assert.equal(readFileSync(join(root, 'JY/index.html'), 'utf8'), text);
  assert.equal(existsSync(join(root, 'JY/demo-static.js')),false);
  assert.throws(() => stageRecovery(join(root, '..', 'missing-static-test')));
});

test('other origins, range, data-saving, writes and already protected reads stay outside', () => {
  const route = fixture(() => assert.fail('unexpected read'));
  for (const request of [new Request(url+'x'), new Request(url.replace(origin,'https://example.org')),
    new Request(url,{method:'POST'}),new Request(url,{headers:{range:'bytes=0-'}}),
    new Request(url,{integrity:hash}), new Request(url,{headers:{authorization:'example'}}),
    new Request(origin+'/Demo/FiveRegiments/save.json')]) {
    assert.equal(route(request),undefined);
  }
  assert.equal(fixture(()=>assert.fail(),true)(new Request(url)),undefined);
});

test('module bursts wait through EOF and a queued cancellation never starts a transfer',async () => {
  const slots=[];
  const route=fixture(async()=>new Response(new ReadableStream({start(c){slots.push(c);}})));
  const cancelled=new AbortController();
  const jobs=Array.from({length:24},(_,i)=>route(new Request(url+'?module='+i,i===6?{signal:cancelled.signal}:{})));
  const result=Promise.allSettled(jobs);
  cancelled.abort();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(slots.length,6);
  for(let i=0;i<23;i++){
    assert.ok(slots[i]);
    slots[i].enqueue(new TextEncoder().encode(data));
    slots[i].close();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(slots.length,Math.min(23,7+i));
  }
  const rows=await result;
  assert.equal(rows.filter(r=>r.status==='fulfilled').length,23);
  assert.equal(rows[6].reason.name,'AbortError');
});

test('healthy module response is read once and decoded metadata stays consistent',async () => {
  let hits=0;
  const result=await fixture(async () => {
    hits++;
    return new Response(data,{headers:{'content-type':'text/javascript','content-encoding':'gzip'}});
  })(new Request(url));
  assert.equal(await result.text(),data);
  assert.equal(hits,1);
  assert.equal(result.headers.get('content-encoding'),null);
  assert.equal(result.headers.get('content-length'),String(data.length));
});

test('an interrupted body uses a pinned anonymous copy without changing the module base',async () => {
  let hits=0;
  const route=fixture(async (source,opts)=>{
    if(++hits===1)return new Response(new ReadableStream({pull(c){c.error(Error('cut'));}}));
    assert.equal(source.origin,origin);
    assert.equal(source.pathname,'/Demo/'+name);
    assert.equal(opts.mode,'same-origin');
    assert.equal(opts.cache,'reload');
    assert.deepEqual([...source.searchParams.keys()],['v']);
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.referrerPolicy,'no-referrer');
    assert.equal(opts.integrity,hash);
    assert.equal(opts.headers,undefined);
    return new Response(data);
  });
  const got=await route(new Request(url+'?save=private'));
  assert.equal(hits,2);
  assert.equal(got.url,'');
  assert.equal(got.headers.get('content-type'),'text/javascript');
  assert.equal(await got.text(),data);
});

test('a short 200 with a plausible length and temporary server failures use the reviewed copy',async()=>{
  for (const status of [200,408,503]) {
    let count = 0;
    const result = await fixture(async (input, options) => {
      count++;
      if (input instanceof Request) return new Response('short',{status,headers:{'Content-Length':'5'}});
      assert.equal(options.integrity,hash);
      return new Response(data);
    })(new Request(url));
    assert.equal(await result.text(),data);
    assert.equal(count,2);
  }
  const missing = await fixture(async input => {
    assert.ok(input instanceof Request);
    return new Response(null,{status:404});
  })(new Request(url));
  assert.equal(missing.status,404);
});

test('cancellation never initiates a backup and a bad backup cannot replace a broken original',async()=>{
  const controller=new AbortController();
  controller.abort();
  await assert.rejects(fixture(()=>assert.fail())(new Request(url,{signal:controller.signal})), {name:'AbortError'});
  await assert.rejects(fixture(async input=>{
    if(input instanceof Request)throw Error('network');
    return new Response('short');
  })(new Request(url)),/network/);
});

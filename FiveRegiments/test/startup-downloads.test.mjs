import test from 'node:test';
import assert from 'node:assert/strict';
import { createAssetDownloads, titleAssetUrls } from '../src/view/asset-downloads.mjs';
test('the title asset queue holds a slot until the body finishes, including an interrupted read', async () => {
  const waiting = [], attempts = new Map();
  let active = 0, peak = 0;
  const downloads = createAssetDownloads(async url => {
    peak = Math.max(peak, ++active);
    attempts.set(url, (attempts.get(url) ?? 0) + 1);
    return new Response(new ReadableStream({ start(controller) {
      waiting.push(() => {
        --active;
        if (url.endsWith('/3') && attempts.get(url) === 1) controller.error(new TypeError('connection reset'));
        else { controller.enqueue(Uint8Array.of(76)); controller.close(); }
      });
    }}));
  });
  const urls = Array.from({ length: 34 }, (_, i) => 'https://example.test/' + i);
  downloads.warm(urls);
  const ready = Promise.all(urls.map(url => downloads.read(url)));
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(peak > 1 && peak <= 6);
  for (let i = 0; i < 35; ++i) {
    const send = waiting.shift();
    assert.ok(send, 'a queued transfer should start when a slot opens');
    send();
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.ok((await ready).every(asset => asset.bytes.byteLength === 1));
  assert.equal(peak, 6);
  assert.equal(active, 0);
  assert.equal(attempts.get(urls[3]), 2);
  assert.equal(attempts.size, 34);
});

test('no retry on cancellation or missing files and no loop during a persistent failure', async () => {
  let calls = 0;
  const downloads = createAssetDownloads(async url => {
    ++calls;
    if (url === 'cancel') throw new DOMException('cancelled', 'AbortError');
    if (url === 'missing') return new Response(null, { status: 404 });
    throw new TypeError('transport unavailable');
  });
  await assert.rejects(downloads.read('cancel'), { name: 'AbortError' });
  assert.equal((await downloads.read('missing')).status, 404);
  await assert.rejects(downloads.read('interrupted'), /transport unavailable/);
  assert.equal(calls, 4);
});
import '../vendor/node-register.mjs';
const {describePlace}=await import('../src/view/stage.mjs');
const {REGIMENTS,ORDER}=await import('../src/sim/regiments.mjs');
test('title downloads use the actual county dependencies and selected quality without speculative variants',()=>{
 const root=new URL('https://example.test/game/assets/');
 const plan=titleAssetUrls(root,describePlace('county'),ORDER,REGIMENTS,'high').map(x=>x.pathname);
 assert.equal(new Set(plan).size,34);assert.equal(plan.filter(x=>x.includes('/props/')&&x.endsWith('-high.glb')).length,14);
 assert.equal(plan.filter(x=>x.includes('/characters/')&&x.endsWith('-mid.glb')).length,6);
 assert.equal(plan.filter(x=>x.includes('/motion/')).length,10);
 assert.equal(plan.filter(x=>x.includes('/materials/')||x.includes('/skies/')).length,4);
 const shared=titleAssetUrls(root,describePlace('county'),ORDER,REGIMENTS,'auto').map(x=>x.pathname);
 assert.equal(shared.length,14);assert.ok(shared.every(x=>!x.endsWith('.glb')));
 for(const q of ['low','medium']){const list=titleAssetUrls(root,describePlace('county'),ORDER,REGIMENTS,q);assert.equal(new Set(list.map(String)).size,34)}
});
test('warming downloads shares the in-flight body once, then releases its staging reference',async()=>{
 let calls=0,release;const downloads=createAssetDownloads(async()=>{calls++;await new Promise(r=>{release=r});return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'application/octet-stream'}})});
 const url=new URL('https://example.test/a.glb');downloads.warm([url,url]);const first=downloads.read(url);assert.equal(calls,1);release();const result=await first;
 assert.equal(result.ok,true);assert.deepEqual([...new Uint8Array(result.bytes)],[1,2,3]);assert.equal(result.type,'application/octet-stream');assert.equal(downloads.pending,0);
});
test('failed speculative downloads are evicted and actual requests can retry',async()=>{
 let calls=0;const downloads=createAssetDownloads(async()=>{if(++calls===1)throw Error('offline');return new Response(new Uint8Array([7]));});
 downloads.warm(['https://example.test/retry']);await new Promise(r=>setTimeout(r,0));assert.equal(downloads.pending,0);
 assert.equal((await downloads.read('https://example.test/retry')).ok,true);assert.equal(calls,2);
});

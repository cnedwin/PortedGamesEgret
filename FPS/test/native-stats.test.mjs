import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../vendor/node-register.mjs';
const {createNativeStats}=await import('../src/native-stats.mjs');

test('native numeric timings preserve legacy status shape without DOM',async()=>{
 const renderer={info:{drawCalls:5,triangles:70}};
 const stats=createNativeStats(renderer);
 assert.deepEqual(stats.average,{frame:0,rules:0,view:0,draw:0});
 stats.begin();stats.lap('rules');stats.lap('view');stats.end(3);
 await Promise.resolve();
 assert.equal(stats.renderer,renderer); assert.equal(stats.enemies,3);
 assert.equal(stats.drawCalls,5);assert.equal(stats.triangles,70);
 assert(stats.average.rules>=0&&stats.average.view>=0&&stats.average.draw>=0);
 await new Promise(resolve=>setTimeout(resolve,4));
 renderer.info={drawCalls:7,triangles:99};
 stats.begin();stats.lap('rules');stats.lap('view');stats.end(2);await Promise.resolve();
 assert(stats.average.frame>0&&stats.slowest>0&&stats.fps>0);
 assert.equal(stats.enemies,2);assert.equal(stats.drawCalls,7);assert.equal(stats.triangles,99);
 stats.dispose();
});
test('disposal cancels an outstanding post-draw sample',async()=>{
 const renderer={info:{drawCalls:1,triangles:10}};
 const stats=createNativeStats(renderer);
 stats.begin();stats.lap('rules');stats.lap('view');stats.end(1);stats.dispose();
 renderer.info=null;
 await Promise.resolve();
 assert.equal(stats.drawCalls,0);
});

test('optional traces use sparse geometry samples and stop collecting on request',async()=>{
  let reads=0;
  const renderer={info:{drawCalls:5,triangles:70},get geometryMemory(){
    reads++;return {totalBytes:9000,sharedVertexBytes:4000};
  }};
  const stats=createNativeStats(renderer);
  async function update(){
    stats.begin();stats.end(0);await Promise.resolve();
  }
  await update();
  assert.equal(reads,0);
  stats.startTrace({capacity:60});
  await update();
  stats.observeFrame({updateMs:5,prepareMs:2,renderMs:1,preparation:{cacheHits:7}});
  for(let i=0;i<34;i++)await update();
  const report=stats.stopTrace();
  assert.equal(report.frames.length,34);
  assert.equal(report.peakGeometryBytes,9000);
  assert.equal(report.frames[0].updateMs,5);
  assert.equal(report.frames[0].overlayMs,3);
  assert.equal(report.frames[0].cacheHits,7);
  assert.equal(report.frames[1].overlayMs,undefined);
  assert.equal(report.frames[0].sharedVertexBytes,4000);
  assert.equal(report.frames[1].geometryBytes,undefined);
  assert.equal(report.frames[0].gpuMs,null);
  await update();
  assert.equal(reads,2);
  stats.dispose();
  assert.equal(stats.stopTrace(),undefined);
});

test('WebGPU traces take only geometry from the renderer memory breakdown',async()=>{
  const renderer={info:{drawCalls:2,triangles:60},memory:{bytes:99999,byCategory:{geometry:{bytes:12345}}}};
  const stats=createNativeStats(renderer);
  stats.startTrace();
  for(let i=0;i<2;i++){stats.begin();stats.end(0);await Promise.resolve();}
  const report=stats.stopTrace();
  assert.equal(report.peakGeometryBytes,12345);
  assert.equal(report.frames[0].sharedVertexBytes,undefined);
  stats.dispose();
});

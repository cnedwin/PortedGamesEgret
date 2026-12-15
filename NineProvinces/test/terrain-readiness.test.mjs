import test from 'node:test';
import assert from 'node:assert/strict';
import { completeTerrainFootprint, waitForCompleteTerrain } from './terrain-readiness.mjs';

test('zero pending calls between stream admission updates is not a settled screenshot',()=>{
  const loaded=new Set(['0,0','1,0']);
  const stream={tileSize:64,viewDistance:70,pendingCount:0,tileAt(x,z){return loaded.has(`${Math.floor(x/64)},${Math.floor(z/64)}`);}};
  assert.equal(completeTerrainFootprint(stream,{x:32,z:32}),false);
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)loaded.add(`${x},${z}`);
  assert.equal(completeTerrainFootprint(stream,{x:32,z:32}),true);
  stream.pendingCount=1;
  assert.equal(completeTerrainFootprint(stream,{x:32,z:32}),false);
});

test('screenshot readiness awaits each false promise instead of accepting its truthy object',async()=>{
  let calls=0,waits=0;
  const page={async evaluate(){return ++calls===3;},async waitForTimeout(){waits++;}};
  await waitForCompleteTerrain(page);
  assert.equal(calls,3);assert.equal(waits,2);
});

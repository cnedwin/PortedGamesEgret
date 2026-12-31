import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../vendor/node-register.mjs';
const {Batch}=await import('../src/land/batch.mjs');
const {gate,lamp,tower}=await import('../src/land/pavilions.mjs');

function check(batch){
  assert.ok(batch.indices.length && batch.indices.every(i=>i<batch.vertices));
  for(const stream of [batch.positions,batch.normals,batch.colors,batch.uvs])
    assert.ok(stream.every(Number.isFinite));
  const normal=batch.normals;
  for(let i=0;i<normal.length;i+=3)
    assert.ok(Math.abs(Math.hypot(normal[i],normal[i+1],normal[i+2])-1)<1e-5);
}

test('the gate keeps its overhead ornament on the removable canopy',()=>{
  const posts=new Batch(),canopy=new Batch();
  gate(posts,0,0,1,canopy);
  check(posts);
  check(canopy);
  // The middle of the passage stays clear when the roof is hidden.
  assert.ok(posts.positions.every((n,i)=>i%3!==0||Math.abs(n)>2));
  assert.ok(canopy.positions.every((n,i)=>i%3!==1||n>3.7));
  assert.ok((posts.count+canopy.count)/3<=4146);
});

test('silk shades and tower roofs fit their previous indexed triangle budgets',()=>{
  for(const [budget,build] of [
    [133,b=>lamp(b,0,0,0,.8)],
    [213,b=>lamp(b,0,0,0,1.4)],
    [2880,b=>tower(b,0,0,0,1,2,false)],
    [15268,b=>tower(b,0,0,0,1,5,true,true)],
  ]){
    const b=new Batch();
    build(b);
    check(b);
    assert.ok(b.count/3<=budget);
  }
});

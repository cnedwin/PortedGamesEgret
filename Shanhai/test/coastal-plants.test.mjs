import {test} from 'node:test';
import assert from 'node:assert/strict';

await import(new URL('../vendor/node-register.mjs',import.meta.url));
const {Batch,random}=await import('../src/land/batch.mjs');
const {pine,reeds}=await import('../src/land/coastal-plants.mjs');

function plant(draw,rolls,triangles){
  const b=new Batch(),rng=random(7722);
  let calls=0;
  draw(b,()=>{calls++;return rng()});
  assert.equal(calls,rolls,'keep downstream island placements unchanged');
  assert.equal(b.count,triangles*3);
  assert.ok(b.positions.every(Number.isFinite));
  const n=b.normals;
  for(let i=0;i<n.length;i+=3)assert.ok(Math.hypot(n[i],n[i+1],n[i+2])>.999);
  return b;
}

test('eight reproducible wetland patches retain one triangle per blade and lighter tips',()=>{
  const roots=new Set(),patterns=new Set();
  for(let i=0;i<8;i++){
    const draw=(b,rng)=>reeds(b,(i+.25)/17,0,1,rng);
    const b=plant(draw,41,8),repeat=plant(draw,41,8);
    assert.deepEqual(b.positions,repeat.positions);
    const heights=[];
    for(let j=0;j<b.vertices*3;j+=9){
      roots.add(b.colors[j]);
      heights.push(b.positions[j+7]);
      assert.ok(b.positions[j+1]<0 && b.positions[j+7]>0);
      assert.ok(b.colors[j+7]>b.colors[j+1]);
    }
    patterns.add(heights.join(','));
  }
  assert.equal(roots.size,2);
  assert.equal(patterns.size,8);
});

test('swept pines keep their original branch budget and relief shader cutout flags',()=>{
  for(const red of [false,true]){
    const b=plant((b,rng)=>pine(b,4,2,7,3,rng,red),196,288);
    let needles=0;
    for(let i=0;i<b.colors.length;i+=3)if(b.colors[i+1]>1){
      assert.equal(b.colors[i]>.15,red);
      needles++;
    }
    assert.equal(needles,240);
  }
});

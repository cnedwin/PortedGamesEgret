import {test} from 'node:test';
import assert from 'node:assert/strict';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const {Batch,random}=await import('../src/land/batch.mjs');
const {volcanicRock}=await import('../src/land/volcanic-rock.mjs');
const {shelf}=await import('../src/land/shelves.mjs');

test('mineral seams only tint the original three ledge bands in chapters 2 to 10',()=>{
  const at=(angle,r,y)=>[r*Math.cos(angle),y,r*Math.sin(angle)];
  for(let chapter=2;chapter<=10;chapter++)for(const n of [40,56]){
    const original=new Batch(), b=new Batch();
    const band=b.band.bind(b);
    b.band=(...args)=>{original.band(...args);band(...args)};
    shelf(b,chapter,3,n,9,at,(x,z)=>x+z>1);
    assert.equal(b.count,18*n);
    assert.deepEqual(b.positions,original.positions);
    assert.deepEqual(b.indices,original.indices);
    assert.deepEqual(b.normals,original.normals);
    assert.deepEqual(b.uvs,original.uvs);
    assert.ok(b.colors.every(v=>Number.isFinite(v)&&v>=0&&v<1));
    assert.ok(new Set(b.colors.subarray(0,12*n)).size>6);
  }
});

for(const far of [false,true])test('volcanic relief keeps the original terrain stream and facet budget '+(far?'far':'near'),()=>{
  const rng=random(37), original=random(37), b=new Batch();
  const n=far?8:10;
  for(let j=0;j<9;j++){
    const yaw=j*.67, tilt=.44*Math.sin(j), start=b.vertices;
    volcanicRock(b,3,-1.5,-2,2,5,rng,far,0x435352,yaw,tilt);
    for(let i=0;i<5*n*2;i++)original();
    assert.equal(rng(),original());
    const ys=[];
    for(let i=start*3;i<b.positions.length;i+=3){
      const y=b.positions[i+1];
      ys.push(y);
      const centre=3+2*tilt*(y+1.5)/5;
      assert.ok(Math.hypot(b.positions[i]-centre,b.positions[i+2]+2)<=2.001);
    }
    assert.equal(Math.min(...ys),-1.5);
    assert.equal(Math.max(...ys),3.5);
  }
  assert.ok(b.count/3<=9*(8*n+n-2));
  for(const v of [b.positions,b.normals,b.colors,b.uvs])assert.ok(v.every(Number.isFinite));
  assert.ok(b.indices.every(i=>i<b.vertices));
});

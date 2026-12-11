import {test} from 'node:test';
import assert from 'node:assert/strict';
import {earPoint, earOutline, faceWidth, jawRise, portraitRings} from '../src/portrait-surface.mjs';

test('a short rounded chin flows into a rising jaw below the ear',()=>{
  const [[bottom,tip], [low,chin], [middle,width]] = portraitRings;
  assert.ok(bottom>1.315 && tip<.016);
  assert.ok((chin-tip)/(low-bottom) > (width-chin)/(middle-low));
  assert.ok(width < .085 && faceWidth(1.397) < .153);
  for(const y of [1.337,1.357,1.375]){
    assert.equal(jawRise(0,y),0);
    assert.ok(jawRise(.96,y)>.009 && jawRise(.96,y)<.024);
  }
  assert.equal(jawRise(1,1.46),0);
});

test('each ear has an inset root, a short attached lobe and a swept-back rim',()=>{
  for(const s of [-1,1]){
    const rim=earOutline.map(([u,v])=>earPoint(s,u,v,.012));
    const top=rim.reduce((a,p)=>a[1]>p[1]?a:p), lobe=rim.reduce((a,p)=>a[1]<p[1]?a:p);
    assert.ok(lobe[1]>=1.425 && top[1]<1.527 && top[1]-lobe[1]>.07);
    assert.ok(top[2]<lobe[2] && Math.abs(lobe[0])-faceWidth(lobe[1])<.009);
    const root=rim.filter(([,y,z])=>y<1.495 && y>1.445 && z>.032);
    assert.ok(root.length && root.every(([x,y])=>Math.abs(x)<faceWidth(y)));
    const width=Math.max(...rim.map(([x,y])=>Math.abs(x)-faceWidth(y)));
    assert.ok(width>.012 && width<.032);
  }
});

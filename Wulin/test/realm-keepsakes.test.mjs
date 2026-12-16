import '../vendor/node-register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECTS } from '../src/data/sects.mjs';
import { PLACES } from '../src/data/places.mjs';
import { createWorld } from '../src/core/world.mjs';

const { addSeatLandmark, createVisitingCard, placeVisitingCard } = await import('../src/view/realm-keepsakes.mjs');
const { build } = await import('../src/view/shapes.mjs');
const { kindOf } = await import('../src/view/realm-relief.mjs');
const { createRealm } = await import('../src/view/realm.mjs');

test('only the twelve historical seats add static miniatures, all distinct and bounded', () => {
  const identities = new Set();
  let total = 0;
  for (const { id } of PLACES) {
    const parts = [];
    addSeatLandmark(parts, id, { x:0, y:3, z:0, kind:kindOf(id) }, () => 3, () => 0);
    assert.equal(parts.length>0, SECTS.some(({seat}) => seat===id), id);
    if (!parts.length) continue;
    identities.add(JSON.stringify(parts.map(([,position,scale,tint]) => [position,scale,tint])));
    const mesh = build(parts);
    const p = mesh.getAttribute('position').data;
    total += mesh.index.data.length/3;
    for (let i=0; i<p.length; i+=3) {
      assert.ok(Math.abs(p[i])>=3.8 && Math.abs(p[i])<8, id);
      assert.ok(p[i+1]>2 && p[i+1]<8.5 && Math.abs(p[i+2])<5, id);
    }
  }
  assert.equal(identities.size,12);
  assert.ok(total<6500, total);
});

test('the visitor card is a single pointer-free billboard on the opposite side of the travel pennant', () => {
  const card = createVisitingCard();
  assert.equal(card.visible,false);
  assert.equal(card.pickable,false);
  assert.equal(card.castShadow,false);
  assert.equal(card.children.length,0);
  for (const yaw of [0,Math.PI/2,Math.PI,4.52]) {
    for (const distance of [26,150,330]) {
      const s=Math.sin(yaw), c=Math.cos(yaw), pitch=.82;
      const position=[s*Math.cos(pitch)*distance, Math.sin(pitch)*distance, c*Math.cos(pitch)*distance];
      const unit=2*Math.tan(19*Math.PI/180)*distance/640;
      placeVisitingCard(card,[0,0,0],{yaw,pitch,distance,position},{clientWidth:960,clientHeight:640},true);
      assert.equal(card.visible,true);
      const across=(card.position[0]*c-card.position[2]*s)/unit;
      assert.ok((4.45*c-s)*across<0);
      assert.ok(Math.abs(across)>(distance>210?42:70));
      card.updateWorldMatrix();
      for(let j=0;j<3;j++) assert.ok(Math.abs(card.matrixWorld[8+j]/card.scale[0]-position[j]/distance)<.001);
    }
  }
});

test('clearing the visitor leaves journey flags, selection and the scene graph untouched', () => {
  const world=createWorld({seed:7,playerSect:'shaolin'});
  const orbit={set(frame){Object.assign(this,frame);},apply(){},project:()=>null,position:[0,90,160]};
  const realm=createRealm({quality:'low',orbit},()=>world);
  realm.select('wudang',false);
  realm.enter();
  realm.setJourney('songshan','wudang');
  realm.update(0);
  const snapshot=()=>realm.scene.children.map(mesh=>mesh.visible);
  const before=snapshot();
  realm.setVisitor('wudang');
  realm.update(0);
  assert.equal(snapshot().filter(Boolean).length,before.filter(Boolean).length+1);
  realm.setVisitor();
  assert.deepEqual(snapshot(),before);
  realm.setVisitor('not-a-place');
  realm.update(0);
  assert.deepEqual(snapshot(),before);
  realm.leave();
});

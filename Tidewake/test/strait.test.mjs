import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, stepVoyage, manualAim, aim } from '../src/sim/naval.mjs';
import { muster } from '../src/sim/strait.mjs';
import { obscured, clearChannel, rake } from '../src/sim/seamanship.mjs';

const voyage=()=>createVoyage([{kind:'sloop'}],7,'escort');
test('the strait has two escorts and one line ship even with extra crew; an untouched rear guard holds',()=>{
 const v=voyage();
 muster(v);
 assert.deepEqual(v.ships.slice(1).map(s=>s.role),['hunter','line','guard']);
 assert.equal(v.requireClear,true);
 for(let i=0;i<120;i++)stepVoyage(v);
 assert.equal(v.ships[3].alert,undefined);
 assert.equal(v.ships[3].sail,0);
});
test('shoals and rectangular harbour walls block sight and live rounds, even for a grazing segment',()=>{
 const v=voyage();
 const q=v.ships[0],e=v.ships[1];
 e.x=20;e.z=0;e.speed=q.speed=e.sail=q.sail=0;
 v.reefs=[{x:10,z:0,r:2}];
 assert.equal(aim(v,1).target,null);
 assert.equal(manualAim(v,'solid',e).blocked,true);
 assert.equal(obscured(v,0,2,20,2),true);
 assert.equal(obscured(v,0,2.01,20,2.01),false);
 const dock={roam:{blocks:[{x:0,z:6,halfWidth:7,halfDepth:2}]}};
 assert.ok(obscured(dock,0,0,0,10));
 assert.ok(!obscured(dock,10,0,10,10));
 stepVoyage(v,{manualShot:{shipIndex:0,ammo:'solid',x:20,z:0}});
 let rock=false;
 for(let i=0;i<85;i++){
   stepVoyage(v);
   if(v.events.some(e=>e.rock))rock=true;
 }
 assert.ok(rock); assert.equal(e.hp,e.maxHp);
});
test('a ship cannot cross basalt and auto helm sees the shoulder before collision',()=>{
 const v=voyage();muster(v);
 const q=v.ships[0];q.x=-8;q.z=-19;
 assert.ok(clearChannel(v,q,{steer:0}).steer>0);
 for(let i=0;i<180;i++){
   stepVoyage(v);
   assert.ok(Math.hypot(q.x+8,q.z+31)>=5+q.length/2-1e-7);
 }
});
test('a longitudinal shot must enter the stern, never the bow, beam or canvas',()=>{
 const s=voyage().ships[0];
 const shot={ammo:'solid',x:0,z:3.3,yaw:0};
 assert.ok(rake(shot,s));
 for(const change of [{yaw:1},{z:-3},{ammo:'chain'},{ammo:'grape'}])assert.ok(!rake({...shot,...change},s));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCourse, createRun, tick, resetAtSeal, checkpoint, resume} from '../src/sim/world.mjs';
import {TYPE} from '../src/i18n.mjs';

test('every book has three complete, legible lines over nine different inkstones',()=>{
 const lines=new Set();
 for(let i=0;i<12;i++){
  const c=buildCourse(i),words=c.wells.filter(w=>w.glyph);
  assert.equal(words.length,9);
  assert.deepEqual(words.map(w=>w.slot),[0,1,2,3,4,5,6,7,8]);
  assert.ok(words.every(w=>TYPE.includes(w.glyph)&&c.tiles[w.tile].seam));
  lines.add(words.map(w=>w.glyph).join(''));
 }
 assert.equal(lines.size,12);
});
function fly(s,i,feet=1.5,x=0){
 const w=s.course.wells[i],t=s.tiles[w.tile];
 Object.assign(s,{row:t.row,x:t.x+w.x+x,z:t.z+w.z,y:t.y+feet,safeY:t.y,standing:-1,grounded:false,vy:0,started:true});
 s.events.length=0;tick(s,{});
}
test('jump through gold type, complete a line once, spend it once, resume without reprinting',()=>{
 const s=createRun();
 fly(s,0,.45);fly(s,0,1.55,1.6);assert.equal(s.glyphs,0);
 fly(s,0);assert.ok(s.events.includes('glyph'));
 fly(s,0);assert.equal(s.events.includes('glyph'),false);
 fly(s,2);assert.equal(s.wings,0);
 fly(s,1);assert.ok(s.events.includes('verse'));
 assert.equal(s.verses,1);assert.equal(s.wings,1);
 tick(s,{jump:true,held:true});assert.equal(s.wings,0);
 assert.ok(s.soaring&&s.vy>7&&s.events.includes('soar'));
 s.lastSeal=s.tiles.find(t=>t.kind==='checkpoint').id;resetAtSeal(s);
 const q=checkpoint(s),r=resume(s.course,q);
 assert.equal(r.glyphs,7);assert.equal(r.wings,0);assert.equal(r.verses,1);
 fly(r,1);assert.equal(r.wings,0);
 assert.equal(resume(s.course,{...q,wings:2}),null);
 assert.equal(resume(s.course,{...q,glyphs:512}),null);
 delete q.wings;delete q.glyphs;
 assert.equal(resume(s.course,q).glyphs,0);
});
test('ground jump, coyote time and a buffered landing take priority over wings',()=>{
 const s=createRun();s.wings=2;
 tick(s,{jump:true,held:true});assert.equal(s.wings,2);
 s.vy=-7;s.y=.32;
 tick(s,{jump:true,held:true});assert.equal(s.wings,2);
 for(let n=0;n<5;n++)tick(s,{held:true});
 assert.ok(s.vy>7);assert.equal(s.wings,2);
 tick(s,{jump:true,held:true});tick(s,{jump:true,held:true});assert.equal(s.wings,1);
 resetAtSeal(s);s.standing=-1;s.grounded=false;s.coyote=.04;
 tick(s,{jump:true,held:true});assert.equal(s.wings,1);
});
test('releasing lateral input arrests a mid-air drift within 0.34 m',()=>{
 const s=createRun();s.vx=5.25;
 tick(s,{jump:true,held:true});
 for(let n=0;n<14;n++)tick(s,{held:true});
 assert.ok(s.x<.34&&s.vx===0);
});

test('all books and both forks permit nine gold letters in one run using normal controls',()=>{
 for(let i=0;i<12;i++)for(const lane of [-1,1]){
  const s=createRun(buildCourse(i));
  for(let n=0;n<90*60&&s.mode==='play';n++){
   const t=s.tiles[s.standing],row=s.course.rows[s.row+1];
   const to=s.tiles[lane<0?row[0]:row.at(-1)];
   const edge=t?s.z-t.z+t.d*.5:Infinity;
   const dz=t?.well?s.z-t.z-t.well.z:Infinity;
   const aim=t?.well&&dz>-.5||t?.stamp&&!t.taken&&edge>1.6?t:to;
   const dx=aim.x+(aim.well?.glyph?aim.well.x:aim.well?aim.drops[0].x:0)-s.x-.08*s.vx;
   const leap=t?.well?.glyph&&dz>=1.45&&dz<=s.speed*.32;
   tick(s,{forward:1,side:Math.abs(dx)>.12?Math.sign(dx):0,
    jump:s.grounded&&(leap||!to.seam&&edge<=1.18),held:true});
  }
  assert.deepEqual([s.mode,s.glyphs,s.verses,s.wings,s.spent.size,s.stamps.length],['result',511,3,3,0,3],'book '+i+' lane '+lane+' row '+s.row);
 }
});

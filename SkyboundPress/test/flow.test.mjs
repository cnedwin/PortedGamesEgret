import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRun,buildCourse,tick,checkpoint,resume,resetAtSeal,DT} from '../src/sim/world.mjs';
import {guide} from './pilot.mjs';
test('the causeways break up repeated leaps, every inkstone has a reachable dry side',()=>{
 for(let level=0;level<12;level++){
  const c=buildCourse(level), flats=c.tiles.filter(t=>t.seam);
  assert.ok(flats.length>=16);
  assert.ok(c.wells.length>=5&&c.beads.length>40);
  assert.ok(c.tiles.every(t=>Math.abs(t.x)+t.w/2<8.6));
  for(const t of flats){
   const a=c.tiles[t.id-1];
   assert.equal(a.y,t.y);assert.equal(t.motion,'fixed');assert.equal(a.motion,'fixed');
   assert.ok(Math.abs((a.z-a.d/2)-(t.z+t.d/2))<.1);
  }
  for(const well of c.wells){
   const t=c.tiles[well.tile];
   assert.ok(t.seam&&t.w/2+Math.abs(well.x)-well.w/2>2);
   assert.ok(t.kind!=='checkpoint'&&!t.stamp);
   assert.ok(c.beads.some(p=>p.tile===well.tile&&Math.abs(p.x-well.x)>well.w/2+.7));
  }
 }
});
test('loose ink is optional, upgrades a run and cannot be collected twice after retry or continue',()=>{
 const s=createRun(buildCourse());
 let heard=false;
 for(let i=0;i<1800&&s.lastSeal===0;i++){
  s.events.length=0;tick(s,guide(s,-1));
  if(s.events.includes('draft'))heard=true;
 }
 assert.ok(s.beads>=6&&heard&&s.lastSeal);
 const got=s.beads,q=checkpoint(s);
 const v=resume(buildCourse(),JSON.parse(JSON.stringify(q)));
 assert.equal(v.beads,got);assert.deepEqual([...v.collected],[...s.collected]);
 resetAtSeal(s);assert.equal(s.beads,got);
 assert.equal(resume(s.course,{...q,collected:[1,1]}),null);
});
test('clipping an inkstone is a single recoverable penalty and jumping over it is clean',()=>{
 for(const height of [0,1.48]){
  const s=createRun(buildCourse()),well=s.course.wells[0],t=s.tiles[well.tile];
  Object.assign(s,{x:t.x+well.x,y:t.y+height,z:t.z+well.z,started:true,combo:5,standing:height?-1:t.id,row:t.row,grounded:height===0,safeY:t.y});
  for(let k=0;k<5;k++)tick(s,{forward:1});
  assert.equal(s.events.filter(e=>e==='snag').length,height?0:1);
  assert.equal(s.mode,'play');
  if(!height){assert.equal(s.combo,0);assert.ok(s.sticky>0);}
  for(let k=0;k<50;k++)tick(s,{brake:true});
  assert.equal(s.sticky,0);assert.equal(s.falls,0);
 }
});
test('deliberate jumps are only needed at real gaps',()=>{
 for(let i=0;i<12;i++)for(const lane of [-1,1]){
  const s=createRun(buildCourse(i));
  for(let k=0;k<115/DT&&s.mode==='play';k++){
   const ctrl=guide(s,lane),next=s.tiles[s.course.rows[s.row+1]?.[0]];
   if(next?.seam)ctrl.jump=false;
   tick(s,ctrl);
  }
  assert.equal(s.mode,'result',JSON.stringify([s.row,s.falls]));assert.equal(s.stamps.length,3);assert.equal(s.jumps,s.course.rows.length-1-s.tiles.filter(t=>t.seam).length);
 }
});
test('paired trails guide into either fork and award each position once',()=>{
 for(let i=0;i<12;i++){
  const c=buildCourse(i);
  for(const t of c.tiles.filter(t=>t.fork)){
   const [a,b]=c.rows[t.row+1].map(id=>c.tiles[id]);
   assert.equal(t.drops.length,2);
   assert.equal(t.drops[0].id,t.drops[1].id);
   assert.ok(t.drops[0].x<-1&&t.drops[1].x>1);
   assert.ok(a.drops.length&&b.drops.length);
   assert.equal(a.drops[0].id,b.drops[0].id);
  }
 }
});
test('after touching an inkstone the same penalty cannot recur on reload',()=>{
 const s=createRun(buildCourse());
 while(s.lastSeal===0&&s.time<20)tick(s,guide(s,1));
 s.spent.add(0);
 const q=checkpoint(s);
 assert.deepEqual([...resume(s.course,q).spent],[...s.spent]);
 assert.equal(resume(s.course,{...q,spent:[0,0]}),null);
 assert.equal(resume(s.course,{...q,spent:[999]}),null);
});
test('both first-page paths permit every bead in a single uninterrupted keyboard run',()=>{
 for(const lane of [-1,1]){
  const s=createRun(buildCourse());
  for(let i=0;i<90/DT&&s.mode==='play';i++){
   const here=s.tiles[s.standing],row=s.course.rows[s.row+1];
   const to=s.tiles[lane<0?row[0]:row.at(-1)],control=guide(s,lane);
   const edge=here?s.z-(here.z-here.d/2):Infinity;
   if(to.seam)control.jump=false;
   // Follow the three low droplets around an inkstone, then steer for the
   // outgoing arc. Only discrete left, right and forward buttons are used.
   const aim=edge>1.7&&(here?.well||here?.stamp&&!here.taken)?here:to;
   let goal=aim.x+(aim.well?aim.drops[0].x:0);
   if(here?.seam&&!here.fork&&here.drops.every(p=>p.y<1)){
    const next=here.drops.find(p=>!s.collected.has(p.id)&&s.z-here.z-p.z>-.36);
    if(next)goal=here.x+next.x;
   }
   const dx=goal-s.x-s.vx*.08;
   control.side=dx<-.12?-1:dx>.12?1:0;
   tick(s,control);
  }
  assert.equal(s.mode,'result');assert.deepEqual(s.choices,[lane,lane]);
  assert.equal(s.spent.size,0);assert.equal(s.falls,0);assert.equal(s.jumps,29);
  assert.equal(s.beads,s.course.beads.length);assert.equal(s.stamps.length,3);
 }
});
test('all former checkpoint IDs resolve to a safe pad even at a fork',()=>{
 let checked=0,moved=0;
 for(let index=0;index<12;index++){
  const c=buildCourse(index);
  // The previous format saved both lanes wherever row 48 cut through a fork.
  for(const t of c.tiles){
   if(t.row===0||t.row%12!==0||t.row>=c.rows.length-4)continue;
   const s=resume(c,{index,id:t.id,clock:50.25,falls:1,peak:10,choices:[-1],stamps:[0]});
   assert.ok(s);checked++;
   assert.equal(s.tiles[s.standing].kind,'checkpoint');
   assert.equal(s.tiles[s.standing].lane,0);
   assert.equal(s.clock,50.25);assert.deepEqual(s.stamps,[0]);
   if(t.lane){assert.ok(s.row>t.row&&s.row<=t.row+5);moved++;}
   else assert.equal(s.standing,t.id);
  }
 }
 assert.deepEqual([checked,moved],[69,10]);
});

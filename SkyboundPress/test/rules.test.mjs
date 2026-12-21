import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildCourse, createRun, tick, advance, DT, checkpoint, resume, resetAtSeal} from '../src/sim/world.mjs';
import {guide, ride} from './pilot.mjs';
test('all twelve courses contain two legal paths, three optional seals and fixed safe checkpoints',()=>{
 for(let i=0;i<12;i++){
  const c=buildCourse(i);
  assert.deepEqual(buildCourse(i),c);assert.equal(c.chapter,Math.floor(i/4));
  assert.equal(c.tiles.filter(t=>t.stamp).length,3);
  assert.ok(c.tiles.some(t=>t.kind==='wind')&&c.tiles.some(t=>t.kind==='mountain'));
  assert.ok(c.tiles.every((t,k)=>k===t.id&&t.d>0&&t.w>0&&Number.isFinite(t.y)));
  for(const lane of [-1,1]){
   const r=ride(i,lane);
   assert.equal(r.mode,'result',JSON.stringify([i,lane,r.row,r.falls,r.z]));
   assert.equal(r.falls,0,'route '+i+' lane '+lane);
   assert.equal(r.stamps.length,3);assert.equal(r.choice,lane);
   if(!i)assert.ok(r.clock>53&&r.clock<95);
  }
 }
});
test('replaying the same timing across 30/60/120 frames produces identical outcomes',()=>{
 const results=[30,60,120].map(hz=>{
  const s=createRun(buildCourse(0));
  for(let i=0;i<8*hz;i++)advance(s,1/hz,{forward:1,held:true,jump:i===hz/2});
  return [s.row,s.standing,s.jumps,s.falls,s.x,s.z,s.time];
 });
 assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2]);
});
test('short tap, full jump, coyote grace, no double takeoff, pre-landing buffer',()=>{
 const high=createRun(buildCourse()),low=createRun(buildCourse());
 for(let i=0;i<15;i++)for(const s of [high,low])tick(s,{jump:i===0||i===6,held:s===high});
 assert.ok(high.y>low.y&&low.y>0);assert.equal(high.jumps,1);
 for(let i=0;i<30;i++)tick(high,{jump:i===22,held:true});
 assert.equal(high.jumps,2);
 const s=createRun(buildCourse());s.x=s.tiles[0].w/2+.3;
 for(let i=0;i<4;i++)tick(s,{});
 tick(s,{jump:true});assert.ok(s.vy>0);
});
test('checkpoint restores earned stamps, position, penalties and route, without granting another stamp',()=>{
 const s=createRun(buildCourse());
 for(let i=0;i<3000&&s.lastSeal===0;i++)tick(s,guide(s,-1));
 assert.ok(s.lastSeal>0);const q=checkpoint(s),v=resume(buildCourse(),JSON.parse(JSON.stringify(q)));
 assert.equal(v.standing,q.id);assert.deepEqual(v.stamps,s.stamps);
 const before=s.clock;resetAtSeal(s);assert.equal(s.standing,v.standing);assert.ok(s.clock>=before);
 assert.equal(resume(buildCourse(1),q),null);assert.equal(resume(buildCourse(),{...q,id:999}),null);
});
test('a real failed jump returns control in less than 0.8 s and does not require an asset reload',()=>{
 const s=createRun(buildCourse());for(let i=0;i<290&&s.mode!=='fall';i++)tick(s,{forward:1});
 assert.equal(s.mode,'fall');const tiles=s.tiles;for(let i=0;i<45;i++)tick(s,{});
 assert.equal(s.mode,'play');assert.equal(s.falls,1);assert.equal(s.tiles,tiles);
});

test('the entire first page has the same jumps, landings, seals and route on 30, 60 and 120 Hz displays',()=>{
 for(const lane of [-1,1]){
  // Freeze the command tape at 30 Hz, so neither refresh rate nor the pilot can
  // adapt a different decision to hide a timing error in a replay.
  const tape=[],run=createRun(buildCourse(0));
  while(run.mode!=='result'&&tape.length<3000){
   const control=guide(run,lane);tape.push(control);advance(run,1/30,control);
  }
  assert.equal(run.mode,'result');
  const results=[30,60,120].map(hz=>{
   const s=createRun(buildCourse(0)),log=[];
   // Compare the entire event stream and the simulation at the same instant.
   // A 30 Hz render may include both an airborne pickup and the next landing.
   for(const command of tape){
    const events=[];
    for(let j=0;j<hz/30;j++){
     events.push(...advance(s,1/hz,{...command,jump:command.jump&&j===0}));
    }
    log.push([events,s.row,s.standing,s.lastSeal,s.lastDrop,s.beads,s.x,s.y,s.z,s.combo,s.draft,s.sticky]);
   }
   assert.equal(s.mode,'result');assert.equal(s.jumps,63);assert.equal(s.falls,0);
   assert.deepEqual(s.stamps,[0,1,2]);assert.deepEqual(s.choices,[lane,lane]);
   return {log,clock:s.clock,jumps:s.jumps,peak:s.peak,stamps:s.stamps};
  });
  assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2]);
 }
});
test('a real miss beyond a checkpoint respawns once and permits completion without double collecting',()=>{
 const s=createRun(buildCourse());
 let missed=false;
 for(let k=0;k<6000&&s.mode!=='result';k++){
  const before=s.falls,cmd=guide(s,-1);
  if(s.lastSeal&&!missed&&s.row===13)cmd.jump=false;
  tick(s,cmd);
  if(s.falls!==before)missed=true;
 }
 assert.equal(s.mode,'result');assert.equal(s.falls,1);assert.deepEqual(s.stamps,[0,1,2]);
});
test('soaring over the first row of a fork still records the route, so the next checkpoint resumes',()=>{
 const s=createRun(buildCourse());
 // Arrive on the second row of the first fork from the air, as a runner who soared over its first row.
 const t=s.tiles.find(t=>t.row===18&&t.lane===1);
 Object.assign(s,{x:t.x,z:t.z,y:t.y+.5,vx:0,vz:0,vy:0,grounded:false,standing:-1,coyote:0,started:true});
 for(let i=0;i<60&&!s.grounded;i++)tick(s,{});
 assert.equal(s.standing,t.id);assert.deepEqual(s.choices,[1]);
 let q=null;
 // Stay on the right of the first fork, then take the left of the second.
 for(let i=0;i<9000&&!q&&s.mode==='play';i++)
  if(advance(s,DT,guide(s,s.row<22?1:-1)).includes('checkpoint')&&s.choices.length===2)q=checkpoint(s);
 assert.ok(q,'reached a checkpoint after the second fork');assert.deepEqual(q.choices,[1,-1]);
 const v=resume(buildCourse(),JSON.parse(JSON.stringify(q)));
 assert.ok(v);assert.deepEqual(v.choices,[1,-1]);
});

test('wind follows first landing, decays with skipped plates and never refreshes on a crossing',()=>{
 for(let index=0;index<12;index++)for(const step of [0,1,4]){
   const s=createRun(buildCourse(index));
   function arrive(offset,lane){
     const t=s.tiles.find(t=>t.lane===lane&&t.forkIndex===0&&t.laneStep===offset);
     Object.assign(s,{x:t.x,z:t.z,y:t.y+.24,vx:0,vz:0,vy:-1,grounded:false,standing:-1,started:true});
     for(let i=0;i<20&&!s.grounded;i++)tick(s);
     assert.equal(s.standing,t.id);
   }
   arrive(step,1);assert.equal(s.wind,3.1*(5-step)/5);
   const first=s.wind;
   arrive(0,-1);arrive(0,1);
   assert.deepEqual(s.choices,[1]);assert.ok(s.wind<first);
 }
});

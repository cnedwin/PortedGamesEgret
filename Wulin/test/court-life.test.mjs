import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {assignment, station, courtRoute, watchOf, walk} from '../src/view/court-life.mjs';
import {HALL_AT, PLOT, SEAT_PLOTS, seatLayout} from '../src/core/seat-layout.mjs';
import {createWorld} from '../src/core/world.mjs';
import {SECT_BY_ID} from '../src/data/sects.mjs';

register('../tools/egret-resolve.mjs', import.meta.url);
const {createSeat}=await import('../src/view/seat.mjs');
const {ACTION_NAMES}=await import('../src/view/figure.mjs');

const door=at=>({...at,fx:at.column===1?-Math.sign(at.x):0});
const point=plan=>station(plan,0,()=>.5);
function check({x,z}){
  assert.ok(Math.abs(x)<=33.6 && z>=-15.2 && z<=29.5,'outside yard '+[x,z]);
  assert.ok(Math.hypot(x,z-HALL_AT.z-11.5)>1.67,'altar '+[x,z]);
  if(Math.abs(x)>3.28){
    const row=Math.round((z+11.5)/PLOT);
    assert.ok(Math.abs(z+11.5-PLOT*row)<.16,'crossed plot '+[x,z]);
  }
}

test('watch boundaries, patrol, retreat and evening activities respect assigned roles',()=>{
  assert.deepEqual([0,5.3,7.6,11.5,13.35,17,19.5,23.999].map(watchOf),
    ['night','bells','work','meal','work','dusk','night','night']);
  const rest={job:{kind:'rest'}}, job={at:{x:2,z:3},spread:0,actions:['work']};
  const guard={job:{kind:'patrol'}};
  assert.equal(assignment(guard,0,'work',job,{}).patrol,true);
  assert.equal(assignment(guard,1,'meal',job,{}).patrol,true);
  assert.equal(assignment(rest,1,'dusk',job,{}).carry,true);
  assert.equal(assignment(rest,1,'bells',job,{}).actions[0],'sweeping');
  assert.equal(assignment({job:{kind:'seclude'}},3,'meal',job,{}),job);
  assert.equal(assignment({job:{kind:'gather'}},2,'work',job,{}),job);
});

test('all editable plots support separate stations, including a full mess and crowded dorm',()=>{
  for(const plot of SEAT_PLOTS){
    const at=door(plot), spots=[];
    for(let slot=1;slot<=21;slot++){
      const plan=assignment({},slot,slot<=8?'meal':'night',{}, {mess:at,dorm:at});
      const goal=point(plan);
      check(goal);
      if(!plan.front)continue;
      for(const other of spots)assert.ok(Math.hypot(goal.x-other.x,goal.z-other.z)>1,'overlap '+[goal.x,goal.z]);
      spots.push(goal);
    }
  }
});

function traveller(start,end,routine={actions:['work']}){
  const figure={play(action){assert.ok(ACTION_NAMES.includes(action));this.action=action}};
  return {...start,figure,routine,path:courtRoute(start,end),leg:0,heading:0};
}

test('reassignment mid-alley stays on paving and bypasses the altar from either side',()=>{
  const points=SEAT_PLOTS.map(p=>point({at:door(p),front:true,queue:1,spread:3}));
  points.push({x:2,z:27},{x:-2.16,z:-14.3});
  for(const a of points)for(const b of points){
    const actor=traveller(a,b);
    const actors=[actor];
    for(let i=0;walk(actor,actors,.1);i++){
      assert.ok(i<700,'stuck '+JSON.stringify({a,b}));
      check(actor);
    }
    assert.ok(Math.hypot(actor.x-b.x,actor.z-b.z)<.001);
  }
  assert.equal(courtRoute({x:14,z:10.5},{x:29,z:10.5}).length,1);
});

test('motion uses the right clip, avoids a bystander and reaches the mark at different frame rates',()=>{
  for(const action of ['walk','run','carry'])for(const hz of [15,30,60]){
    const actor=traveller({x:0,z:1},{x:0,z:8},{actions:[action],carry:action==='carry'});
    const fixed=Object.freeze({x:0,z:3});
    const actors=new Map([[1,actor],[2,fixed]]);
    let clearance=Infinity;
    for(let i=0;walk(actor,actors,1/hz);i++){
      assert.ok(i<6*hz);
      assert.equal(actor.figure.action,action);
      clearance=Math.min(clearance,Math.hypot(actor.x,actor.z-fixed.z));
    }
    assert.ok(clearance>.31,'clearance '+clearance);
  }
});

test('real work orders reach the correct frontage and a watch change leaves simulation state intact',()=>{
  const world=createWorld({seed:12,playerSect:'shaolin'});
  const id=SECT_BY_ID.shaolin.seat;
  const layout=seatLayout(world.places[id].buildings);
  const stage={quality:'high',orbit:{yaw:0,distance:48,target:[0,0,0],set(){},apply(){}}};
  const before=JSON.stringify(world);
  const seat=createSeat(stage,()=>world,id);
  seat.setHour(8);
  for(let i=0;i<330;i++)seat.update(.1);
  assert.equal(seat.watch,'work');
  let workers=0;
  for(const resident of seat.residents()){
    const job=world.persons[resident.id].job;
    const site=job.kind==='craft'?'forge':job.kind==='gather'?(job.res==='stone'?'quarry':'garden'):null;
    if(!site)continue;
    const {at}=layout.placements.find(v=>v.building.kind===site);
    assert.equal(resident.action,'work');
    if(at.column===1)assert.ok(Math.abs(resident.z-at.z)<4);
    else assert.ok(Math.abs(resident.x-at.x)<4);
    workers++;
  }
  assert.ok(workers>=3);
  seat.setHour(12);
  seat.update(.05);
  assert.equal(seat.watch,'meal');
  assert.ok(seat.residents().some(a=>a.action==='walk'));
  assert.equal(JSON.stringify(world),before);
});

test('reassignment before reaching the old post never cuts through a plot or altar',()=>{
  const destination=(x,z)=>point({at:door(SEAT_PLOTS.find(p=>p.x===x&&p.z===z)),front:true,queue:3,spread:1});
  const actor=traveller({x:-2.16,z:-14.3},destination(-29,-17));
  const peers=[actor];
  for(const goal of [destination(19,16),destination(-29,5),destination(-19,-6)]){
    for(let frame=0;Math.abs(actor.x)<13 || frame===0;frame++){
      assert.ok(frame<600);
      assert.ok(walk(actor,peers,.05));
      check(actor);
    }
    actor.path=courtRoute(actor,goal);
    actor.leg=0;
    for(let frame=0;Math.abs(actor.x)>3;frame++){
      assert.ok(frame<600);
      assert.ok(walk(actor,peers,.05));
      check(actor);
    }
  }
});

test('head-on travellers pass shoulder to shoulder without pushing each other through the wall',()=>{
  const endA={x:0,z:9},endB={x:0,z:2};
  for(const hz of [15,30,60]){
    const a=traveller(endB,endA,{actions:['run']}),b=traveller(endA,endB,{actions:['run']});
    const actors=[a,b];
    for(let t=0;t<hz*3;t++){
      for(const actor of actors){walk(actor,actors,1/hz);check(actor)}
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.9);
    }
    assert.equal(a.z,endA.z);
    assert.equal(b.z,endB.z);
  }
});

test('a crew from a distant mine reaches its lunch break before the next watch',()=>{
  const job={at:door({x:-29,z:-6,column:3}),front:true,queue:1,spread:3,actions:['work']};
  const sites={mess:door({x:19,z:5,column:2})};
  const routine=assignment({job:{kind:'gather'}},7,'meal',job,sites);
  const actor=traveller(point(job),point(routine),routine);
  assert.equal(routine.actions[0],'talk');
  const actors=[actor];
  for(let t=0;walk(actor,actors,1/30);t++){
    check(actor);
    assert.ok(t<30*22);
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {iceOpen,terrain,route,nextHop,canEnter,walkable,roomsFor,roomAt,ROOMS} from '../src/sim/level.mjs';
import {PASSAGE,OLD_LANE} from '../src/sim/city-map.mjs';
import {ICE_SPAN} from '../src/sim/night-map.mjs';
import {CHAIN} from '../src/sim/prison-map.mjs';

function point(s,[from,to],t=.5){
  const rooms=roomsFor(s),a=rooms[from],b=rooms[to];
  return [a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t];
}

for(let chapter=4;chapter<=10;chapter++){
  test('realm '+chapter+' has a complete walkable graph on both sides of the switch',()=>{
    for(const drained of [false,true]){
      const s={chapter,drained,power:-1,phase:0};
      const {rooms,links,neighbors}=terrain(s);
      assert.deepEqual(rooms.map(r=>r.id),ROOMS.map(r=>r.id));
      for(const [i,r] of rooms.entries()){
        assert.equal(roomAt(r.x,r.z,s),i);
        assert.equal(canEnter(s,r.x,r.z),![4,5].includes(i));
        if(i<6)assert.deepEqual([r.x,r.z,r.r],[ROOMS[i].x,ROOMS[i].z,ROOMS[i].r]);
        const path=route(0,i,s);
        assert.ok(path.length);
        if(i>5)assert.ok(!path.includes(4)&&!path.includes(5));
        for(const goal of [3,5,8,13,18])assert.equal(nextHop(i,goal,s),route(i,goal,s)[1]??goal);
      }
      for(const pair of links){
        const [a,b]=pair;
        assert.ok(neighbors[b].includes(a)&&neighbors[a].includes(b));
        const state=pair.includes(4)?{...s,power:1}:s;
        for(let k=0;k<=60;k++)assert.ok(canEnter(state,...point(s,pair,k/60)),pair.join('-'));
      }
      assert.equal(canEnter(s,0,-12),false);
      s.power=1;
      assert.equal(canEnter(s,0,-12),true);
      assert.equal(canEnter(s,10,-2),false);
      assert.equal(canEnter(s,0,7),false);
      s.phase=1;
      assert.equal(canEnter(s,0,-22),false);
      assert.equal(canEnter(s,0,-38),true);
    }
  });
}

test('the fire moves to the old lane without cutting off the beacon or leaving a stale compass',()=>{
  const s={chapter:5,power:-1},enemy={chapter:5,kind:'brute'};
  const {x,z}=roomsFor(s)[8];
  for(const drained of [false,true,false,true]){
    s.drained=drained;
    const shut=drained?OLD_LANE:PASSAGE,open=drained?PASSAGE:OLD_LANE;
    assert.deepEqual(terrain(s).blocked,shut);
    assert.equal(canEnter(s,...point(s,shut)),false);
    assert.equal(canEnter(s,...point(s,open)),true);
    assert.equal(canEnter(s,x+4,z-1),true);
    assert.deepEqual(route(...open,s),open);
    assert.notEqual(nextHop(...shut,s),shut[1]);
    assert.equal(nextHop(...open,s),open[1]);
    assert.deepEqual(route(8,18,JSON.parse(JSON.stringify(s))),route(8,18,s));
    for(const pair of [PASSAGE,OLD_LANE])assert.equal(walkable(...point(s,pair),0,enemy),false);
    for(const i of [8,13,18])assert.ok(route(0,i,enemy).length);
  }
});

test('the bone gate opens a shorter path without removing any existing lane',()=>{
  const s={chapter:7,drained:false,power:-1};
  const old=terrain(s);
  assert.deepEqual(old.blocked,CHAIN);
  assert.equal(canEnter(s,...point(s,CHAIN)),false);
  const before=route(8,18,s);
  s.drained=true;
  assert.equal(terrain(s).blocked,undefined);
  assert.equal(canEnter(s,...point(s,CHAIN)),true);
  assert.ok(route(8,18,s).length<before.length);
  assert.ok(old.links.every(([a,b])=>terrain(s).neighbors[a].includes(b)));
});

test('the solstice bridge stays solid underfoot at sunrise and permanently after aligning the dial',()=>{
  for(const reverse of [false,true]){
    const [a,b]=reverse?[...ICE_SPAN].reverse():ICE_SPAN;
    const s={chapter:10,drained:false,tick:719,power:-1,player:{...roomsFor({chapter:10})[a]}};
    const middle=point(s,ICE_SPAN);
    assert.equal(iceOpen(s),false);
    assert.equal(canEnter(s,...middle),false);
    assert.ok(route(a,b,s).length>2);
    s.tick++;
    assert.equal(iceOpen(s),true);
    assert.equal(nextHop(a,b,s),b);
    for(let k=0;k<=100;k++){
      s.tick=k<50?1439:1440;
      const [x,z]=point(s,[a,b],k/100);
      assert.ok(canEnter(s,x,z),[a,b,k].join('/'));
      s.player={x,z};
      if(k===50)assert.ok(iceOpen(JSON.parse(JSON.stringify(s))));
    }
    assert.equal(iceOpen(s),false);
    assert.notEqual(nextHop(a,b,s),b);
    s.drained=true;
    for(const tick of [0,720,1440,2238]){
      s.tick=tick;
      assert.ok(iceOpen(s)&&canEnter(s,...middle));
      assert.equal(nextHop(a,b,s),b);
    }
  }
});

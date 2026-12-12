import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as turn} from 'node:timers/promises';
import {huntBoard,recordHunt} from '../src/hunt-records.mjs';
import {createHunt,routes} from '../src/sim/hunt.mjs';
import {collectibles} from '../src/actors/collection.mjs';
import {creatureLibrary} from '../src/creature-library.mjs';
import {framing} from '../src/camera.mjs';

test('records prefer skill then time and never cross job, origin or campaign',()=>{
  const slots=new Map(),store={getItem:k=>slots.get(k),setItem:(k,v)=>slots.set(k,v)};
  const s=createHunt(4,2,7,0);
  assert.equal(recordHunt(store,s),'none');
  Object.assign(s,{mode:'huntWin',victory:true,rank:2});
  Object.assign(s.hunt,{leg:2,ticks:4400});
  assert.equal(recordHunt(store,s),'earned');
  s.rank=1;s.hunt.ticks=3000;
  assert.equal(recordHunt(store,s),'kept');
  s.rank=2;
  assert.equal(recordHunt(store,s),'earned');
  assert.deepEqual(huntBoard(store,4,2)[7],{rank:2,ticks:3000,seed:0});
  for(let h=0;h<4;h++)for(let j=3;j<=6;j++){
    assert.equal(huntBoard(store,j,h).filter(Boolean).length,+(h===2&&j===4));
  }
  assert.equal(slots.size,1);
  assert.equal(recordHunt({},s),'temporary');
  for(const data of ['{',null,'[{"ticks":10,"rank":4}]','{}']){
    assert.equal(huntBoard({getItem:()=>data},3).filter(Boolean).length,0);
  }
});

test('each hunt admits only its matching boss after asynchronous decoding',async()=>{
  const live=new Set();
  const lib=creatureLibrary(async k=>({k,dispose(){}}),(id,a)=>a?live.add(id):live.delete(id));
  try{
    for(let route=0;route<routes.length;route++){
      const s=createHunt(3,0,route),n=routes[route][0];
      const id=collectibles({chapter:n})?.kui??'kui';
      lib.request(s,true);
      assert.ok(lib.blocking(s));
      await turn();
      assert.equal(lib.blocking(s),false);
      assert.deepEqual([...live],[id]);
    }
  }finally{lib.dispose()}
});

test('the hunt reveal returns to combat before the first strike and honours reduced motion',()=>{
  function pose(time,reduced,warning){
    const eye=framing({aspect:932/320,setPosition(){},lookAt(){}});
    const s=createHunt(3,0,2);
    s.time=time;
    if(warning)s.hazards.push({source:'kui',t:.8,r:1,x:0,z:-38});
    eye.move(s,0,false,true);eye.move(s,1/60,false,reduced);
    const feet=eye.project(0,s.player.z),boss=eye.project(0,-38,5);
    assert.ok(feet&&feet.v<.88&&boss&&boss.v>.10);
    return eye.position;
  }
  const normal=pose(2,false,false);
  assert.notDeepEqual(pose(0,false,false),normal);
  assert.deepEqual(pose(0,true,false),normal);
  assert.deepEqual(pose(0,false,true),normal);
})

test('a new arena discards lateral tracking even across overlapping portrait arenas',()=>{
  for(const aspect of [9/19.5,20/9]){
    const eye=framing({aspect,setPosition(){},lookAt(){}});
    const old=createHunt(3,0,9);
    old.player.x=10;
    old.enemies[0].x=8;
    eye.magnify(1.25);
    for(let i=0;i<120;i++)eye.move(old,1/60,false,false);
    const zoom=eye.zoom;
    const fresh=createHunt(3,0,3);
    eye.move(fresh,0,false,true);
    const feet=eye.project(fresh.player.x,fresh.player.z);
    assert.ok(feet&&Math.abs(feet.u-.5)<.001);
    assert.equal(eye.zoom,zoom);
  }
});

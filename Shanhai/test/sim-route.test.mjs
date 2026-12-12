import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {botInput} from './sim-bot.mjs';

for(const [route,choice] of [['turtle',0],['fish',1],['wing',2],['all',1]]){
  test('walk and fight to the end through '+route+' with choice '+choice,()=>{
    const s=createGame(19);
    const phases=new Set();
    for(let t=0;s.mode!=='won'&&t<60*180;t++){
      step(s,botInput(s,choice,route));
      phases.add(s.phase);
    }
    const status=JSON.stringify({mode:s.mode,room:s.room,x:s.player.x,z:s.player.z,keys:s.keys,
      tick:s.tick,phase:s.phase,deaths:s.deaths,target:s.prompt,claimed:s.objects.filter(o=>o.used).map(o=>o.id)});
    assert.equal(s.mode,'won',status);
    assert.equal(s.profile.clears,1);
    assert.ok(s.profile.items.includes(3));
    assert.equal(s.lastReward.item,3);
    assert.equal(s.lastReward.final,true);
    assert.equal(s.lastReward.duplicate,false);
    assert.ok(s.lastReward.amount>=(choice===2?480:240));
    assert.equal(s.power,choice);
    assert.equal(s.drained,route==='turtle'||route==='all');
    assert.equal(s.foresight,route==='wing'||route==='all');
    assert.equal(s.keys,route==='all'?3:1);
    assert.equal(phases.size,choice===2?5:4);
    const replay=createGame(24,s.profile);
    assert.equal(replay.profile.gold,s.profile.gold);
    assert.equal(replay.blessing,-1);
    assert.equal(replay.keys,0);
    assert.equal(replay.lastReward,null);
    assert.ok(replay.objects.every(o=>!o.used));
  });
}

for(const [choice,route] of ['turtle','fish','wing'].entries()){
  test('defeat in the temple keeps '+route+' rewards and the altar choice through a rematch',()=>{
    const s=createGame(722);
    let arrived=false,previousLoot;
    for(let i=0;i<60*240&&s.mode!=='won';i++){
      if(s.phase&&!arrived){
        arrived=true;
        previousLoot=structuredClone(s.profile);
      }
      // Stand still during the first encounter. Retry via the same Interact
      // intent and then complete the second attempt with ordinary controls.
      const retry=s.mode==='dead';
      step(s,arrived&&!s.deaths?{}:botInput(s,choice,route));
      if(retry){
        assert.equal(s.checkpoint,3);
        assert.equal(s.power,choice);
        assert.equal(s.phase,0);
        assert.deepEqual(s.profile,previousLoot);
        assert.equal(s.enemies.find(e=>e.kind==='kui').hp,s.enemies.find(e=>e.kind==='kui').maxHp);
      }
    }
    assert.equal(s.deaths,1);
    assert.equal(s.mode,'won');
    assert.equal(s.profile.clears,1);
  });
}

test('only a cleared chapter commits independent chain and riposte records; replay resets the run',()=>{
  const s=createGame(19,{items:[],bestChain:0,bestRipostes:100,clears:2});
  let hits=0,peak=0;
  for(let t=0;s.mode!=='won'&&t<60*170;t++){
    assert.equal(s.profile.bestChain,0);
    assert.equal(s.profile.bestRipostes,100);
    step(s,botInput(s,1,'all'));
    for(const e of s.events)if(e.type==='impact'&&e.riposte){hits++;peak=Math.max(peak,e.chain)}
  }
  assert.equal(s.mode,'won');
  assert.ok(peak>1&&hits>=peak&&hits<100);
  assert.equal(s.maxChain,peak);
  assert.equal(s.ripostes,hits);
  assert.ok(s.newBest);
  assert.equal(s.profile.bestChain,peak);
  assert.equal(s.profile.bestRipostes,100);
  const replay=createGame(19,s.profile);
  assert.equal(replay.maxChain,0);
  assert.equal(replay.ripostes,0);
  assert.equal(replay.player.chain,0);
  assert.equal(replay.newBest,false);
  assert.deepEqual(replay.profile,s.profile);
  // The previous record survives a shorter replay.
  replay.profile.bestChain=100;
  for(let t=0;replay.mode!=='won'&&t<60*170;t++)step(replay,botInput(replay,1,'turtle'));
  assert.equal(replay.mode,'won');
  assert.equal(replay.newBest,false);
  assert.equal(replay.profile.bestChain,100);
  assert.equal(s.profile.bestChain,peak);
});

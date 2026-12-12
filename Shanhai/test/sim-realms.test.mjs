import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,equip,step} from '../src/sim/game.mjs';
import {unlocked} from '../src/sim/realms.mjs';
import {botInput} from './sim-bot.mjs';

test('one profile plays all three realms and visits every inland cache via normal controls',()=>{
  let profile=null;
  for(const chapter of [1,2,3]){
    assert.equal(unlocked(profile),chapter);
    const s=createGame(722,profile,chapter);
    for(let i=0;i<60*220&&s.mode!=='won';i++)step(s,botInput(s,1,'all'));
    assert.equal(s.mode,'won',JSON.stringify({chapter,room:s.room,keys:s.keys,prompt:s.prompt}));
    assert.equal(s.deaths,0);
    assert.equal(s.keys,3);
    assert.ok(s.drained&&s.foresight);
    if(chapter>=2){
      for(const id of ['well','vault','nest','turtleChest','fishChest','wingChest','sluice']){
        assert.ok(s.objects.find(o=>o.id===id)?.used,id);
      }
    }
    profile=s.profile;
    assert.equal(profile.clears,chapter);
    assert.ok(profile.items.includes([0,3,5,6][chapter]));
    if(chapter>=2)assert.equal(profile.pearls,7);
  }
  assert.equal(profile.caveClears,1);
  assert.equal(profile.mirrorClears,1);
  assert.equal(profile.dust,12);
});

// A controlled contact fixture isolates the cooldown from ordinary ticking.
// An identical, unequipped twin performs the same swing on the same frame.
function reduction(id,hit,riposte){
  const base=createGame(722,{clears:3,caveClears:1,mirrorClears:1,items:[5,6]});
  const p=base.player;
  base.enemies=base.enemies.slice(-2);
  base.enemies.forEach((e,i)=>Object.assign(e,{room:0,x:p.x+i-.5,z:p.z-(hit?2:11),cooldown:1}));
  Object.assign(p,{dodgeCd:.75,skillCd:3,counter:riposte?.6:0,counterSource:riposte?base.enemies[0].id:null});
  const worn=structuredClone(base);
  assert.ok(equip(worn,id));
  for(const s of [base,worn]){
    step(s,{attack:true});
    for(let i=0;i<10&&s.player.contact;i++)step(s);
    assert.equal(s.player.riposte,riposte);
    assert.equal(s.events.find(e=>e.type==='impact')?.hits??0,hit?2:0);
  }
  const key=id===5?'skillCd':'dodgeCd';
  return Math.round((p[key]-worn.player[key])*1000);
}

test('Echo Jade refunds 1200 ms per connecting riposte, independent of target count',()=>{
  assert.equal(reduction(5,true,true),1200);
  assert.equal(reduction(5,true,false),0);
  assert.equal(reduction(5,false,true),0);
});

test('Mirrorheart refunds 120 ms per connecting opener, never on a counter or whiff',()=>{
  assert.equal(reduction(6,true,false),120);
  assert.equal(reduction(6,true,true),0);
  assert.equal(reduction(6,false,false),0);
});

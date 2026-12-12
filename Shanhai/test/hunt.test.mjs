import assert from 'node:assert/strict';
import test from 'node:test';
import {createHunt,advanceHunt,stepHunt,gifts,routes,gold,silver,recovery} from '../src/sim/hunt.mjs';
import {createGame,step} from '../src/sim/game.mjs';
import {levelOf} from '../src/sim/progression.mjs';
import {realms} from '../src/sim/realms.mjs';
import {save} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

function duel(s,limit=Infinity){
  const {ticks,perfect,hits,ripostes}=s.hunt,phases=new Set();
  let dodges=0,hurt=0;
  for(let i=0;i<5400&&s.mode==='play';i++){
    phases.add(s.phase);
    const input=botInput(s);
    if(s.hunt.ripostes>=limit)input.dodge=false;
    stepHunt(s,{...input,interact:true});
    for(const e of s.events){
      if(e.type==='perfect')dodges++;
      if(e.type==='hurt')hurt++;
    }
  }
  assert.equal(s.hunt.perfect,perfect+dodges);
  assert.equal(s.hunt.hits,hits+hurt);
  assert.equal(s.hunt.ticks,ticks+s.tick);
  assert.equal(s.hunt.ripostes,ripostes+s.ripostes);
  assert.deepEqual([...phases],s.hunt.leg===2?[1,2,3,4]:[1,2,3]);
  assert.equal(s.mode,s.hunt.leg===2?'huntWin':'huntPick');
  assert.equal(s.victory,true);
  assert.equal(s.prompt,null);
  assert.equal(s.lastReward,null);
  assert.ok(!s.events.some(e=>['kill','notice','levelup','loot'].includes(e.type)));
  return s;
}

test('each position visits every realm once, with no repeated bosses in a run',()=>{
  assert.deepEqual(routes.slice(0,3),[[2,3,5],[4,6,7],[8,9,10]]);
  for(let i=0;i<3;i++){
    assert.deepEqual(routes.map(r=>r[i]).sort((a,b)=>a-b),realms.map((_,i)=>i+1));
  }
  for(const row of routes)assert.equal(new Set(row).size,3);
  for(const bad of [-1,0,1,2,7,3.3,null,'5'])assert.throws(()=>createHunt(bad),RangeError);
  for(const bad of [-1,4,.5,null,'3'])assert.throws(()=>createHunt(3,bad),RangeError);
  for(const bad of [-1,10,1.5,null,'4'])assert.throws(()=>createHunt(3,0,bad),RangeError);
  for(const bad of [-1,2**32,1.5,null,'1'])assert.throws(()=>createHunt(3,0,0,bad),RangeError);
  for(const seed of [0,0xffffffff])assert.equal(createHunt(3,0,0,seed).hunt.seed,seed);
});

test('all paths earn gold against real bosses without a campaign reward or save',()=>{
  const slot={getItem(){return this.raw??null},setItem(k,v){this.raw=v}};
  assert.ok(save(slot,createGame(72),{}));
  const before=slot.raw;
  for(let origin=0;origin<4;origin++)for(let job=3;job<=6;job++){
    const route=(origin*4+job-3)%routes.length;
    let s=createHunt(job,origin,route);
    const profile=structuredClone(s.profile),deck=[];
    assert.equal(profile.origin??0,origin);
    assert.equal(profile.job,job);
    assert.equal(profile.clears,0);
    assert.equal(levelOf(profile),45);
    assert.equal(s.player.potions,2);
    for(const [leg,chapter] of routes[route].entries()){
      assert.equal(s.chapter,chapter);
      assert.equal(s.enemies.length,1);
      assert.equal(s.enemies[0].name,realms[chapter-1].boss);
      assert.equal(s.hunt.leg,leg);
      assert.equal(s.hunt.gifts.length,leg);
      assert.deepEqual(s.hunt.offers,[]);
      assert.equal(s.trial,true);
      assert.equal(s.challenge,undefined);
      assert.equal(s.rank,undefined);
      assert.equal(save(slot,s,{}),false);
      assert.equal(advanceHunt(s,0),s);
      duel(s);
      assert.deepEqual(s.profile,profile);
      assert.equal(save(slot,s,{}),false);
      const end=structuredClone(s);
      stepHunt(s,{interact:true,potion:true,attack:true});
      assert.deepEqual(s,end);
      if(leg===2)break;
      const {offers,gifts:chosen}=s.hunt;
      assert.equal(offers.length,3);
      deck.push(...offers);
      for(const bad of [undefined,null,-1,3,.5,'1'])assert.equal(advanceHunt(s,bad),s);
      const choice=(route+job+leg+722)%3;
      const next=advanceHunt(s,choice);
      assert.deepEqual(s,end);
      assert.deepEqual(next.hunt.gifts,[...chosen,offers[choice]]);
      assert.equal(next.player.hp,Math.min(next.player.maxHp,s.player.hp+recovery));
      assert.equal(next.player.potions,s.player.potions);
      assert.equal(next.player.energy,Math.max(50,s.player.energy));
      assert.equal(next.player.valor,Math.min(100,s.player.valor+25));
      assert.equal(next.hunt.ticks,s.hunt.ticks);
      assert.equal(next.tick,0);
      assert.equal(next.hazards.length,0);
      s=next;
    }
    assert.equal(new Set(deck).size,6);
    assert.equal(s.rank,3);
    assert.equal(advanceHunt(s,0),s);
    assert.deepEqual(s.hunt.offers,[]);
  }
  assert.equal(slot.raw,before);
});

test('defeat is terminal, even with unused medicine',()=>{
  const s=createHunt(3);
  for(let i=0;i<5400&&s.mode==='play';i++)stepHunt(s);
  assert.equal(s.mode,'huntLoss');
  assert.equal(s.player.hp,0);
  assert.equal(s.player.potions,2);
  assert.equal(s.rank,undefined);
  const end=structuredClone(s);
  assert.equal(advanceHunt(s,0),s);
  stepHunt(s,{interact:true,potion:true,choice:0});
  assert.deepEqual(s,end);
});

test('rank counts landed replies across all legs, regardless of time or build',()=>{
  for(const [limit,rank] of [[silver-1,1],[silver,2],[gold-1,2],[gold,3]]){
    let s=createHunt(5,3);
    for(let leg=0;leg<3;leg++){
      duel(s,limit);
      if(leg<2)s=advanceHunt(s,0);
    }
    assert.equal(s.hunt.ripostes,limit);
    assert.equal(s.rank,rank);
  }
});

test('the run seed reproduces both draws and choices never reroll the next hand',()=>{
  const pick=duel(createHunt(4));
  assert.deepEqual(duel(createHunt(4)),pick);
  assert.notDeepEqual(duel(createHunt(4,0,0,22)).hunt.offers,pick.hunt.offers);
  const a=duel(advanceHunt(pick,0));
  const b=duel(advanceHunt(pick,1));
  assert.deepEqual(a.hunt.offers,b.hunt.offers);
  assert.notDeepEqual(a.hunt.gifts,b.hunt.gifts);
  assert.deepEqual(a,duel(advanceHunt(JSON.parse(JSON.stringify(pick)),0)));
});

test('unavoided damage and spent potions carry into the next fight',()=>{
  const pick=duel(createHunt(3,1),0),next=advanceHunt(pick,0);
  assert.ok(pick.player.potions<2);
  assert.equal(next.player.potions,pick.player.potions);
  assert.equal(next.player.hp,pick.player.hp+recovery);
  assert.ok(next.player.hp<next.player.maxHp);
});

test('every gift reacts to its move exactly once, including across impact freeze',()=>{
  const first=duel(createHunt(3)),second=duel(advanceHunt(first,0));
  const third=e=>e.type==='impact'&&e.combo===3&&!e.riposte;
  const match=[e=>e.type==='impact'&&e.riposte,third,e=>e.type==='skill',e=>e.type==='perfect',
    e=>e.type==='ultimate',third];
  for(const id of gifts.keys()){
    const pick=first.hunt.offers.includes(id)?first:second;
    const s=advanceHunt(pick,pick.hunt.offers.indexOf(id)),p=s.player;
    // Leave room for a heal, a charge and a cooldown reset. Compare against
    // the same real combat input on a clone without the hunt's event effects.
    p.hp=80;
    p.valor=id===4?100:0;
    if(id===4){p.skillCd=2;p.energy=25}
    const plain=structuredClone(s),q=plain.player;
    if(id===5)plain.blessing=-1;
    for(let i=0;i<480&&!s.events.some(match[id]);i++){
      const input=botInput(s);
      input.skill=id===2;
      step(plain,input);
      stepHunt(s,input);
    }
    assert.ok(s.events.some(match[id]),gifts[id].en);
    if(id===0)assert.equal(p.hp-q.hp,8);
    if(id===1)assert.equal(p.valor-q.valor,18);
    if(id===2)assert.equal(p.hp-q.hp,7);
    if(id===3)assert.equal(p.dodgeCd,Math.max(0,q.dodgeCd-.35));
    if(id===4){
      assert.ok(q.skillCd>0);
      assert.equal(p.skillCd,0);
      assert.equal(p.energy-q.energy,50);
    }
    if(id===5)assert.ok(s.enemies[0].hp<plain.enemies[0].hp);
    const after={hp:p.hp,valor:p.valor,roll:s.hunt.ripostes};
    assert.ok(s.hitStop>0);
    stepHunt(s);
    assert.deepEqual({hp:p.hp,valor:p.valor,roll:s.hunt.ripostes},after);
  }
});

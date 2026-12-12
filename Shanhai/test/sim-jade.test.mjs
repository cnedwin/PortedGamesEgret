import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,equip,jadeInfo,refine,dodgeCooldown} from '../src/sim/game.mjs';
import {load,save,refineSaved} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

const full={items:[0,1,2,3,4],gold:1140,equipped:0,clears:1,bestChain:3,bestRipostes:8};
const settings={muted:true,en:true};
function slot(raw=null){
  return {raw,writes:0,getItem(){return this.raw},setItem(_,v){this.writes++;this.raw=v}};
}

test('old v1 saves retain their exact shape and show both current and next effects in both languages',()=>{
  const s=createGame(7,full),storage=slot();
  assert.ok(save(storage,s,settings));
  const {state}=load(storage);
  assert.deepEqual(state.profile,full);
  const amounts=[[30,40,50],[5,6,7],['0.60','0.55','0.50']];
  for(const [id,values] of amounts.entries()){
    for(const [level,value] of values.entries()){
      const info=jadeInfo(state.profile,id);
      assert.ok(info.owned&&info.refinable);
      assert.equal(info.level,level);
      assert.equal(info.cost,[120,260,0][level]);
      for(const line of [info.desc,info.detail])assert.ok(line.includes(String(value)),line);
      if(level===2){
        assert.ok(info.capped&&!info.affordable);
        assert.ok(!info.nextDesc&&!info.nextDetail);
      }else{
        assert.ok(!info.capped&&info.affordable);
        for(const line of [info.nextDesc,info.nextDetail])assert.ok(line.includes(String(values[level+1])),line);
        assert.ok(refineSaved(storage,state,settings,id,level));
        assert.deepEqual(load(storage).state,state);
      }
    }
  }
  assert.equal(state.profile.gold,0);
  assert.deepEqual(state.profile.jade,[2,2,2]);
  assert.deepEqual(load(storage).settings,settings);
  assert.equal(storage.writes,7);
  const copy=createGame(8,load(storage).profile);
  assert.deepEqual(copy.profile,state.profile);
  assert.notEqual(copy.profile.jade,state.profile.jade);
  assert.equal(copy.player.maxHp,190);
  assert.equal(copy.player.hp,190);
});

test('a command quotes its source level and is replay-safe after a round trip or conflicting tab write',()=>{
  const source=createGame(3,full),a=slot();
  assert.ok(save(a,source,settings));
  const staleTab={getItem:()=>a.raw,setItem:(_,v)=>{a.raw=v}};
  const stale=load(staleTab).state;
  const request=JSON.parse(JSON.stringify({id:0,expectedLevel:0}));
  const apply=(storage,s)=>refineSaved(storage,s,settings,request.id,request.expectedLevel);
  assert.ok(apply(a,source));
  const one=structuredClone(source);
  assert.ok(!apply(a,source));
  assert.deepEqual(source,one);
  const recovered=load(a).state;
  assert.ok(!apply(a,recovered));
  assert.ok(!apply(a,structuredClone(stale)));
  assert.ok(!apply(staleTab,stale));
  assert.deepEqual(stale.profile,full);
  assert.equal(a.writes,2);
  assert.deepEqual(load(a).state,one);
  const peer=createGame(3,full);
  assert.ok(refine(peer,request.id,request.expectedLevel));
  assert.equal(refine(peer,request.id,request.expectedLevel),false);
  assert.deepEqual(peer,one);
});

test('invalid quotes, unaffordable upgrades, unowned jade and failed writes never modify a live run',()=>{
  const s=createGame(4,{...full,items:[0,3,4],gold:119});
  assert.equal(jadeInfo(s.profile,0).affordable,false);
  assert.equal(jadeInfo(s.profile,1).owned,false);
  for(const gold of [119,1000]){
    s.profile.gold=gold;
    const before=structuredClone(s);
    for(const [id,level] of [[1,0],[2,0],[3,0],[4,0],[-1,0],[5,0],['0',0],[.5,0],[NaN,0],[0,1],[0,2],[0],[0,'0'],[0,-1],[0,NaN]]){
      assert.equal(refine(s,id,level),false);
    }
    if(gold===119)assert.equal(refine(s,0,0),false);
    assert.deepEqual(s,before);
  }
  for(const id of [3,4])assert.equal(jadeInfo(s.profile,id).refinable,false);
  const before=structuredClone(s);
  for(const storage of [slot('{"version":8}'),{getItem:()=>null,setItem(){throw Error('quota')}}]){
    assert.equal(refineSaved(storage,s,settings,0,0),false);
    assert.deepEqual(s,before);
  }
  assert.ok(refine(s,0,0));assert.ok(refine(s,0,1));
  const max=structuredClone(s);
  assert.equal(refine(s,0,2),false);
  assert.deepEqual(s,max);
});

test('polishing and swapping cannot heal the player or reset an active dash cooldown',()=>{
  const s=createGame(3,full);
  s.player.hp=22;
  for(const id of [0,1,2]){
    assert.ok(refine(s,id,0));
    assert.equal(s.player.maxHp,180);
    assert.equal(s.player.hp,22);
  }
  equip(s,2);
  assert.equal(dodgeCooldown(s.profile),.55);
  step(s,{dodge:true,x:1});
  assert.equal(s.player.dodgeCd,.55);
  assert.ok(refine(s,2,1));
  assert.equal(s.player.dodgeCd,.55);
  assert.equal(dodgeCooldown(s.profile),.50);
  assert.ok(refine(s,0,1));
  assert.equal(s.player.maxHp,140);
  for(const id of [0,1,2,0,-1,0]){
    equip(s,id);assert.equal(s.player.hp,22);
    assert.equal(s.player.maxHp,id===0?190:140);
  }
  assert.equal(dodgeCooldown(s.profile),.8);
  s.player.hp=0;step(s);
  assert.equal(s.mode,'dead');
  assert.ok(!refine(s,1,1));
  step(s,{interact:true});
  assert.equal(s.player.hp,190);
  assert.deepEqual(s.profile.jade,[2,1,2]);
});

test('a ranked Tide Band heals once on a connecting third swing, regardless of enemy count',()=>{
  for(const id of [1,4])for(const rank of [0,1,2]){
    const s=createGame(5,{...full,equipped:id,jade:[0,rank,0]});
    Object.assign(s.player,{hp:40,combo:2,comboWindow:.2});
    const pack=s.enemies.filter(e=>e.room===0);
    pack.forEach((e,i)=>Object.assign(e,{x:i-1,z:54}));
    step(s,{attack:true});
    for(let i=0;i<9;i++)step(s);
    assert.equal(s.events.filter(e=>e.type==='hit').length,3);
    assert.equal(s.player.hp,id===1?45+rank:40);
  }
});

test('rank fields must be dense, bounded, owned and consistent with equipped health',()=>{
  const s=createGame(7,{...full,items:[0]});
  for(const jade of [null,{},[],[1,0],[0,0,0,0],[3,0,0],[-1,0,0],[.5,0,0],['1',0,0],[,0,0],[0,1,0],[0,0,2]]){
    const profile={...s.profile,jade};
    assert.equal(save(slot(),null,settings,profile),false);
    assert.equal(save(slot(),{...s,profile},settings),false);
    const damaged=slot(JSON.stringify({version:1,state:{...s,profile},profile:s.profile,settings}));
    assert.deepEqual(load(damaged),{state:null,profile:s.profile,settings});
  }
  const badCap={...s,profile:{...s.profile,jade:[1,0,0]}};
  assert.equal(save(slot(),badCap,settings),false);
  const storage=slot(JSON.stringify({version:1,state:badCap,profile:badCap.profile,settings}));
  assert.equal(load(storage).state,null);
  assert.deepEqual(load(storage).profile,badCap.profile);
});

for(const [id,route] of ['turtle','fish','wing'].entries()){
  test(route+' chest funds the first refinement and the reward pays for the second on replay',()=>{
    const storage=slot();
    let profile=null;
    for(let round=0;round<3;round++){
      const s=createGame(722+round,profile),path=round===2?'all':route;
      if(round===1){
        assert.equal(jadeInfo(s.profile,id).level,1);
        assert.ok(refineSaved(storage,s,settings,id,1));
      }
      if(round>0)assert.equal(jadeInfo(s.profile,id).level,2);
      let opened=0;
      for(let i=0;i<60*180&&s.mode!=='won';i++){
        step(s,botInput(s,(id+round)%3,path));
        if(!s.events.some(e=>e.type==='chest'&&e.item===id))continue;
        opened++;
        assert.equal(s.lastReward.duplicate,round>0);
        if(!round){
          const before=s.profile.gold,hp=s.player.hp;
          assert.ok(refineSaved(storage,s,settings,id,0));
          assert.equal(s.profile.gold,before-120);
          assert.equal(s.player.hp,hp);
        }
        assert.equal(jadeInfo(s.profile,id).level,round?2:1);
      }
      assert.equal(opened,1);
      assert.equal(s.mode,'won');
      assert.equal(s.keys,round===2?3:1);
      assert.equal(s.profile.clears,round+1);
      assert.equal(s.profile.equipped,id);
      assert.ok(save(storage,null,settings,s.profile));
      profile=load(storage).profile;
      assert.deepEqual(profile,s.profile);
    }
  });
}

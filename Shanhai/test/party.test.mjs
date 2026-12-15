import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {createParty,stepParty,difficulty} from '../src/sim/party.mjs';
import {laterKeys} from '../src/sim/realms.mjs';
import {save,load} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

const veteran={clears:10,...Object.fromEntries(laterKeys.map(key=>[key,1]))};
const roster=n=>['rain','sun','snow','wind'].slice(0,n).map(id=>({id,profile:veteran}));
const expedition=(n,chapter=1)=>createParty({matchId:'test-722',seed:722,chapter,members:roster(n)});

test('a solo party is the unmodified chapter down to the last reward and RNG stream',()=>{
  const party=expedition(1),solo=createGame(722,veteran);
  assert.deepEqual(party.world,solo);
  for(let i=0;i<15000&&solo.mode!=='won';i++){
    const input=botInput(solo);
    step(solo,input);
    stepParty(party,input);
  }
  assert.equal(solo.mode,'won');
  assert.deepEqual(party.world,solo);
  assert.deepEqual(party.members[0].profile,solo.profile);
});

test('each additional seat raises HP and shortens rest without changing damage or cast windows',()=>{
  const crews=[1,2,3,4].map(n=>expedition(n));
  for(const n of [-1,0,1.5,5])assert.throws(()=>difficulty(n));
  const mob=crews[0].world.enemies.find(e=>!e.major).id;
  for(const id of [mob,'turtle','kui']){
    const hp=crews.map(c=>c.world.enemies.find(e=>e.id===id).maxHp);
    for(let i=1;i<4;i++)assert.ok(hp[i]>hp[i-1]&&hp[i]<(i+1)*hp[0]);
  }
  for(let i=0;i<150;i++){
    for(const party of crews)stepParty(party,{});
    if(crews[0].world.hazards.length)break;
  }
  const {source}=crews[0].world.hazards[0];
  let rest=Infinity;
  for(const {world} of crews){
    assert.deepEqual(world.hazards,crews[0].world.hazards);
    const cast=world.enemies.find(e=>e.id===source);
    assert.ok(cast.cooldown<rest&&cast.cooldown>cast.windup);
    rest=cast.cooldown;
  }
});

function drive(party,roles){
  const s=party.world,phases=new Set();
  for(let i=0;i<30000&&s.mode!=='won';i++){
    const input=s.mode==='altar'?{choice:2,depth:3}:botInput(s,2);
    const effects=[];
    if(!(s.tick%40))for(const fight of Object.values(party.encounters)){
      if(fight.closed)continue;
      for(const [seat,kind] of Object.entries(roles)){
        effects.push({seat,source:fight.source,kind,amount:1});
      }
    }
    stepParty(party,input,effects);
    if(s.phase)phases.add(s.phase);
  }
  assert.equal(s.mode,'won');
  assert.deepEqual([...phases],[1,2,3,4]);
}

test('real scaled bosses keep all phases and each contributor earns an independent mainline profile',()=>{
  const party=expedition(4);
  drive(party,{p2:'heal',p3:'block',p4:'rescue'});
  for(const member of party.members){
    assert.equal(member.profile.clears,11);
    assert.ok(member.profile.items.includes(3));
    assert.ok(member.profile.gold>0);
    for(const id of ['turtleChest','kuiChest']){
      const {gear,amount}=member.receipts[id];
      assert.ok(gear&&amount>0);
      assert.deepEqual(member.profile.forge.items.find(g=>g.id===gear.id),gear);
    }
    const slot={getItem(){return this.raw??null},setItem(_,raw){this.raw=raw}};
    assert.ok(save(slot,null,{},member.profile));
    assert.deepEqual(load(slot).profile,member.profile);
  }
  assert.deepEqual(veteran,{clears:10,...Object.fromEntries(laterKeys.map(key=>[key,1]))});
});

test('personal rolls follow account identity across seat order, low damage and objectives count, idle seats do not',()=>{
  const a=expedition(4),members=roster(4);
  [members[1],members[2]]=[members[2],members[1]];
  const b=createParty({matchId:'test-722',seed:722,chapter:1,members});
  for(const party of [a,b]){
    drive(party,{p2:'damage',p3:'objective'});
    assert.deepEqual(party.members[3].receipts,{});
    assert.equal(party.members[3].profile.clears,10);
  }
  assert.deepEqual(a.members[1].receipts,b.members[2].receipts);
  assert.deepEqual(a.members[2].receipts,b.members[1].receipts);
  assert.notDeepEqual(a.members[1].receipts.kuiChest.gear,a.members[2].receipts.kuiChest.gear);
});

test('a fixed veteran faces progressively more casts at both ends of the campaign',()=>{
  const rows=[];
  for(const chapter of [1,10]){
    let previous=0;
    for(let size=1;size<=4;size++){
      const profile={...veteran,xp:5900,job:3,items:[0,1,2,3,5,6],equipped:0,jade:[2,2,2],pearls:7};
      const members=roster(size).map(m=>({...m,profile}));
      const party=createParty({matchId:'test-722',seed:722,chapter,members}),s=party.world;
      const hp=s.enemies.find(e=>e.kind==='kui').maxHp;
      let start=0,casts=0,seconds=0;
      for(let i=0;i<36000&&s.mode!=='won';i++){
        stepParty(party,s.mode==='altar'?{choice:2,depth:3}:botInput(s,2));
        if(s.phase&&!start)start=s.tick;
        if(!seconds&&s.victory)seconds=(s.tick-start)/60;
        for(const e of s.events)if(e.type==='windup'&&e.id==='kui')casts++;
      }
      assert.equal(s.mode,'won');
      assert.equal(s.deaths,0);
      assert.ok(casts>previous);
      previous=casts;
      rows.push({chapter,size,hp,seconds:+seconds.toFixed(2),casts});
    }
  }
  if(process.env.PARTY_REPORT)console.table(rows);
});

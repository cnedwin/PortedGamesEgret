import assert from 'node:assert/strict';
import test from 'node:test';
import { SECTS, SECT_BY_ID } from '../src/data/sects.mjs';
import { createWorld, advanceDay, setJob } from '../src/core/world.mjs';
import { riteView, beginRite, playRite, answerRite } from '../src/core/rites.mjs';
import { serialize, deserialize } from '../src/core/save.mjs';
const game=(playerSect='shaolin',seed=7)=>createWorld({playerSect,seed});
function start(w){
  const {list,season}=riteView(w);
  assert.ok(beginRite(w,{season,lead:list[0].id,mate:list[1].id}));
  return riteView(w);
}
function play(w,k){
  const v=riteView(w),[lead,mate]=v.pair;
  const action={season:v.season,lead,mate,step:v.steps.length,move:k};
  assert.ok(playRite(w,action));
  assert.ok(!playRite(w,action));
}
function solve(w){
  const view=start(w);
  for(const k of view.code)play(w,k);
  return riteView(w);
}
test('all twelve lessons are solvable, preview preserves old saves, draws no campaign dice',()=>{
  const styles=new Set(),titles=new Set();
  for(const {id} of SECTS){
    const w=game(id),old=serialize(w),rng=w.rng;
    assert.equal(riteView(w).phase,'offer');
    assert.ok(!w.rites);
    assert.equal(old,serialize(w));
    assert.ok(deserialize(old).ok);
    const v=start(w);styles.add(v.mode);titles.add(v.rite[0]);
    const before=w.sects[id].res[v.rite[10]];
    play(w,v.code[0]);
    const live=deserialize(serialize(w)).state;
    for(const k of v.code.slice(1))play(live,k);
    const result=riteView(live).receipt;
    assert.ok(result.won&&result.pact);
    assert.equal(live.rites.record,1);
    assert.equal(live.rites.bonds[0].style,'friends');
    assert.equal(live.sects[id].res[v.rite[10]],before+result.amount);
    for(const key of v.pair)assert.ok(live.persons[key].life.at(-1).text.includes('知己'));
    assert.equal(live.rng,rng);
    assert.equal(live.day,0);
  }
  assert.equal(styles.size,4);assert.equal(titles.size,12);
});
test('a mistake still gives experience, cannot be replayed, and a new season brings another visitor',()=>{
  const w=game(),v=start(w);
  play(w,1-v.code[0]);for(const k of v.code.slice(1))play(w,k);
  const f=w.rites.receipt;
  assert.ok(!f.won&&f.xp>0&&f.amount===1);
  assert.equal(w.rites.bonds[0].style,'rivals');
  const [lead,mate]=v.pair;
  assert.ok(!beginRite(w,{lead,mate,season:0}));
  w.day=90;assert.notEqual(v.guest,riteView(w).guest);
  for(let i=1;i<=3;i++){w.day=i*90;solve(w)}
  assert.equal(w.rites.bonds[0].depth,3);
  assert.equal(w.rites.bonds.length,1);assert.ok(w.rites.receipt.bonus);
  w.day=450;solve(w);assert.equal(w.rites.streak,1);
});
test('stale, duplicated and absent pupils and a damaged file are rejected',()=>{
  const w=game(),[a,b]=riteView(w).list;
  assert.ok(!beginRite(w,{season:0,lead:a.id,mate:a.id}));
  assert.ok(!beginRite(w,{season:-1,lead:a.id,mate:b.id}));
  const v=start(w);w.persons[v.pair[0]].wounds=2;
  assert.equal(riteView(w).phase,'offer');
  const u=start(w);
  assert.ok(!playRite(w,{season:0,lead:a.id,mate:b.id,step:0,move:0}));
  assert.ok(!playRite(w,{season:0,lead:u.pair[0],mate:u.pair[1],step:0,move:3}));
  for(const patch of [{pair:[1,1]},{guest:'unknown'},{guest:'shaolin'},{receipt:{}},{steps:[0,-1]},{season:999}]){
    assert.ok(!deserialize(serialize({...w,rites:{...w.rites,...patch}})).ok);
  }
});
test('aid and expedition cost real stocks, are mutually exclusive and never shorten a truce',()=>{
  for(const choice of ['aid','explore']){
    const w=game(),{request,guest,season}=solve(w);
    const a=w.sects[w.playerSect],b=w.sects[guest];
    a.truce={[guest]:240};
    const pay=choice==='aid'?a.res:a,key=choice==='aid'?request.need:'grain';
    pay[key]=0;assert.ok(!answerRite(w,{choice,guest,season}));
    pay[key]=5;
    const sum=b.res[request.need],gain=a.res[request.reward];
    assert.ok(answerRite(w,{choice,guest,season}));
    assert.equal(pay[key],0);
    assert.equal(a.truce[guest],240);
    if(choice==='aid'){assert.equal(b.res[request.need],sum+5);assert.equal(b.truce[w.playerSect],90)}
    else assert.equal(a.res[request.reward],gain+4);
    const live=deserialize(serialize(w)).state;
    for(const c of ['aid','explore'])assert.ok(!answerRite(live,{choice:c,guest,season}));
  }
});
test('an abandoned capital cannot grant a favor, and autonomous pacts are opt-in',()=>{
  const w=game(),{guest,season}=solve(w);
  w.places[SECT_BY_ID[guest].seat].owner=null;
  assert.ok(!riteView(w).guest);
  assert.ok(!answerRite(w,{guest,season,choice:'aid'}));
  for(const g of [w,game()]){
    g.day=89;advanceDay(g);
    assert.equal(g.log.some(x=>/相约守望一季|争夺山中物产/.test(x.text)),g===w);
  }
});
test('fractional patrol renown survives the cap, and forged bond keys fail closed',()=>{
  const w=game(),me=w.sects.shaolin;
  me.renown=998.75;
  const {guest,season,receipt}=solve(w);
  assert.equal(receipt.fame,1.25);
  assert.ok(answerRite(w,{choice:'explore',guest,season}));
  assert.equal(receipt.gain,0);
  assert.ok(deserialize(serialize(w)).ok);
  const bond=w.rites.bonds[0],key=bond.key;
  for(const alt of [[key],'01/2','3/2','4/4','1/2/3']){
    bond.key=alt;
    assert.ok(!deserialize(serialize(w)).ok);
  }
});
test('abandoning a lesson interrupts consecutive wins and blank inputs never count',()=>{
  const w=game();
  solve(w);w.day=90;
  const [lead,mate]=start(w).pair;
  for(const patch of [{season:''},{step:null},{move:' '},{step:false},{move:[0]}]){
    assert.ok(!playRite(w,{season:1,step:0,move:0,lead,mate,...patch}));
  }
  w.day=180;solve(w);w.day=270;solve(w);
  assert.equal(w.rites.streak,2);
  assert.ok(!w.rites.receipt.bonus);
});
test('a settled letter remains legible after the guest loses their home, and forged early wins are rejected',()=>{
  const w=game();
  start(w);
  w.rites.record=1;
  assert.ok(!deserialize(serialize(w)).ok);
  const live=game();
  const {season,guest}=solve(live);
  assert.ok(answerRite(live,{season,guest,choice:'aid'}));
  live.places[SECT_BY_ID[guest].seat].owner=null;
  const after=riteView(live);
  assert.equal(after.guest,undefined);
  assert.equal(after.author,guest);
  assert.equal(after.receipt.reply,'aid');
});

test('an expedition can conclude once on the correct map location and survives save/reload',async()=>{
  const {visitRetreat,retreatView}=await import('../src/core/rites.mjs');
  for(const {id} of SECTS)for(const choice of ['study','share']){
    const w=game(id),{guest,season}=solve(w);
    const place=SECT_BY_ID[guest].seat;
    assert.ok(answerRite(w,{guest,season,choice:'explore'}));
    assert.ok(!retreatView(w,SECT_BY_ID[id].seat));
    const live=deserialize(serialize(w)).state;
    const cmd={choice,guest,season,place};
    assert.ok(!visitRetreat(live,{...cmd,season:1}));
    assert.ok(!visitRetreat(live,{...cmd,place:SECT_BY_ID[id].seat}));
    assert.ok(visitRetreat(live,cmd));
    const next=deserialize(serialize(live)).state;
    assert.equal(retreatView(next,place).history.choice,choice);
    assert.ok(!visitRetreat(next,{...cmd,choice:choice==='study'?'share':'study'}));
    next.day+=90;
    assert.ok(!retreatView(next,place));
  }
});

test('a patrol reward crossing 128 renown never invalidates an expedition save',()=>{
  const w=game('shaolin',1);
  for(const p of Object.values(w.persons).filter(p=>p.school===w.playerSect).slice(0,9)){
    assert.ok(setJob(w,p.id,{kind:'patrol'}).ok);
  }
  for(let i=0;i<45;i++)advanceDay(w);
  const {guest,season,receipt}=solve(w),before=w.sects.shaolin.renown;
  assert.ok(before<128&&before+3>128);
  assert.ok(answerRite(w,{guest,season,choice:'explore'}));
  assert.equal(receipt.gain,3);
  assert.ok(deserialize(serialize(w)).ok);
  receipt.gain=w.sects.shaolin.renown-before;
  assert.ok(deserialize(serialize(w)).ok);
  receipt.gain=3.001;
  assert.ok(!deserialize(serialize(w)).ok);
});
test('invalid bond depth or a mismatched retreat receipt cannot survive a reload',()=>{
  const w=game(),{guest,season,receipt}=solve(w);
  assert.ok(answerRite(w,{guest,season,choice:'explore'}));
  for(const depth of [0,4]){
    receipt.depth=depth;
    assert.ok(!deserialize(serialize(w)).ok);
  }
  receipt.depth=1;
  receipt.discovery={choice:'study',value:14};
  assert.ok(!deserialize(serialize(w)).ok);
  receipt.discovery.value=10;
  assert.ok(deserialize(serialize(w)).ok);
});

import {conferRite} from '../src/core/rites.mjs';
test('a bond is per pair, advice or pledge survives save, and XP is paid once',()=>{
  for(const friends of [true,false]){
    let w=game();
    const first=start(w),[lead,mate]=first.pair;
    for(const [i,k] of first.code.entries())play(w,!friends&&!i?1-k:k);
    w.day=90;
    const other=riteView(w).list[2].id;
    const fresh=deserialize(serialize(w)).state;
    assert.ok(beginRite(fresh,{season:1,lead,mate:other}));
    assert.equal(riteView(fresh).tie,undefined);
    assert.ok(!conferRite(fresh,{season:1,lead,mate:other,choice:'pledge'}));
    assert.ok(beginRite(w,{season:1,lead:mate,mate:lead}));
    const data={season:1,lead:mate,mate:lead,choice:friends?'revise':'pledge'};
    const {code,junior}=riteView(w);
    assert.ok(!conferRite(w,{...data,season:0}));
    if(friends){
      assert.ok(!conferRite(w,data));
      play(w,code[0]);play(w,1-code[1]);
    }
    assert.ok(conferRite(w,data));
    w=deserialize(serialize(w)).state;
    assert.ok(!conferRite(w,data));
    const before=w.rites.pair.map(id=>w.persons[id].xp);
    for(const move of code.slice(w.rites.steps.length))play(w,move);
    const {won,xp,awards}=w.rites.receipt;
    assert.ok(won);
    if(!friends){
      assert.ok(awards[junior]>xp&&awards[0]+awards[1]===xp*2);
      assert.deepEqual(w.rites.pair.map((id,i)=>w.persons[id].xp-before[i]),awards);
    }else assert.equal(awards,undefined);
    w=deserialize(serialize(w)).state;
    const saved=serialize(w);
    assert.ok(!playRite(w,{...data,step:2,move:code[2]}));
    assert.equal(serialize(w),saved);
  }
});

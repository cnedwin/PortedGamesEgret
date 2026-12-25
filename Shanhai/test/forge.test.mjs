import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {createTrial} from '../src/sim/trial.mjs';
import {botInput} from './sim-bot.mjs';
import {dropGear,gearRoll,forgeOffer,validForge,capacity,stats,choices,runeValue} from '../src/sim/forge.mjs';
import {save,load,forgeSaved} from '../src/saves.mjs';

function storage(){return {raw:null,getItem(){return this.raw},setItem(k,v){this.raw=v}}}
function setup(){
  const s=createGame(722,{gold:700}),slot=storage();
  dropGear(s,0);dropGear(s,1);
  assert.ok(save(slot,s,{}));
  return {s,slot};
}
test('a pact applies before an old profile receives its first forged item',()=>{
  const s=createGame(722,{clears:4,caveClears:1,mirrorClears:1,gorgeClears:1,pact:4,fragments:7});
  const slot=storage();
  assert.equal(s.profile.forge,undefined);
  assert.ok(save(slot,s,{}));
  const loaded=load(slot).state;
  assert.equal(stats(loaded).counter,8+3*3);
  assert.equal(stats({...loaded,trial:true}).counter,0);
  assert.equal(loaded.profile.forge,undefined);
});

test('forge rolls are source-stable, independent of combat, with all six tiers obtainable',()=>{
  const tiers=new Set(),traits=new Set();
  for(let seed=0;seed<500;seed++)for(const id of [0,1,8,13,18,5,15]){
    const item=gearRoll(seed,id);
    assert.deepEqual(item,gearRoll(seed,id));
    tiers.add(item.tier);traits.add(item.trait);
    assert.ok(item.trait!==item.extra);
  }
  assert.deepEqual([...tiers].sort(),[0,1,2,3,4,5]);
  assert.equal(traits.size,6);
  const a=createGame(913),b=createGame(913);
  b.rng=101;
  dropGear(a,8);dropGear(b,8);
  assert.deepEqual(a.profile.forge,b.profile.forge);
  assert.equal(b.rng,101);
  const trial=createTrial(5,true);
  assert.equal(dropGear(trial,5),undefined);
  assert.equal(trial.profile.forge,undefined);
});
test('a fusion consumes only the quoted spare, preserves primary and level, then roll unlocks a second trait',()=>{
  const {s,slot}=setup(),f=()=>s.profile.forge;
  const [a,b]=f().items;
  assert.equal(f().wear[0],a.id);
  assert.ok(!forgeOffer(s,'fuse',b.id,a.id).allowed);
  const enhance=forgeOffer(s,'raise',a.id);
  assert.ok(forgeSaved(slot,s,{},enhance));
  assert.equal(s.profile.gold,700-enhance.cost);
  assert.ok(!forgeSaved(slot,s,{},enhance));
  const fusion=forgeOffer(s,'fuse',a.id,b.id);
  assert.ok(fusion.allowed);
  assert.ok(forgeSaved(slot,s,{},fusion));
  assert.equal(f().items.length,1);
  assert.equal(f().items[0].plus,1);
  assert.equal(f().items[0].trait,a.trait);
  assert.equal(f().items[0].tier,1);
  assert.ok(!forgeSaved(slot,s,{},fusion));
  for(let n=2;n<=5;n++){
    const id=f().next++;
    f().items.push({...f().items[0],id,plus:0});
    f().rev++;
    assert.ok(save(slot,s,{}));
    const q=forgeOffer(s,'fuse',a.id,id);
    assert.ok(forgeSaved(slot,s,{},q));
    assert.equal(f().items[0].tier,n);
    assert.notEqual(f().items[0].extra,a.trait);
    assert.ok(f().items[0].extra>=0);
  }
  assert.deepEqual(load(slot).profile,s.profile);
  const replay=createGame(10,s.profile);
  assert.deepEqual(replay.profile,s.profile);
  assert.notEqual(replay.profile.forge.items[0],f().items[0]);
  assert.ok(stats(s).third>=8);
});
test('unknown IDs, stale tabs, altered costs, equipped salvage and failed writes never spend',()=>{
  const {s,slot}=setup(),raw=slot.raw;
  const a=forgeOffer(s,'raise',1);
  for(const bad of [{...a,cost:0},{...a,id:23},{...a,op:'no'},forgeOffer(s,'scrap',1),forgeOffer(s,'fuse',1,1)]){
    assert.equal(forgeSaved(slot,s,{},bad),false);
  }
  const old=structuredClone(s);
  const before=structuredClone(s.profile);
  slot.setItem=()=>{throw Error('quota')};
  assert.equal(forgeSaved(slot,s,{},a),false);
  assert.deepEqual(s.profile,before);
  assert.equal(slot.raw,raw);
  slot.setItem=function(k,v){this.raw=v};
  assert.ok(forgeSaved(slot,s,{},forgeOffer(s,'wear',2)));
  assert.equal(forgeSaved(slot,old,{},a),false);
  assert.ok(forgeSaved(slot,s,{},forgeOffer(s,'scrap',1)));
  assert.equal(s.profile.forge.items.length,1);
  assert.ok(s.profile.gold>before.gold);
});
test('inventory is bounded and a full rack never displaces existing gear',()=>{
  const s=createGame(81);
  for(let i=0;i<capacity;i++)dropGear(s,8);
  const gear=structuredClone(s.profile.forge.items);
  dropGear(s,5);
  assert.deepEqual(s.profile.forge.items,gear);
  assert.ok(s.profile.gold>0);
  const f=s.profile.forge;
  assert.ok(validForge(f));
  for(const invalid of [{wear:[1,0,0]},{next:1},{items:[...gear,gear[0]]},{items:[{...gear[0],tier:6}]},{rev:-1}]){
    assert.ok(!validForge({...f,...invalid}));
  }
});
test('each guardian offers three repeatable choices, keeps picks on resume and clears them next expedition',()=>{
  const slot=storage(),s=createGame(722);
  let count=0;
  for(let i=0;s.mode!=='won'&&i<11500;i++){
    if(s.mode==='inscribe'){
      const opts=choices(s);
      assert.equal(new Set(opts).size,3);
      assert.ok(opts.every(id=>!s.runes.picks.includes(id)));
      assert.ok(save(slot,s,{}));
      const copy=load(slot).state;
      assert.deepEqual(choices(copy),opts);
      step(copy,{cancel:true});step(copy,{interact:true});
      assert.deepEqual(choices(copy),opts);
      step(s,{choice:1});count++;
      assert.equal(s.runes.picks.at(-1),opts[1]);
      assert.ok(runeValue(s,opts[1])>0);
    }else step(s,botInput(s,1,'all'));
  }
  assert.equal(count,3);
  assert.equal(s.mode,'won');
  assert.equal(new Set(s.runes.picks).size,3);
  assert.equal(createGame(40,s.profile).runes,undefined);
});

test('bulk salvage protects worn pieces, tempering and rare traits, and pays once for the exact preview',()=>{
  const {s,slot}=setup(),p=s.profile;
  const base=p.forge.items[0];
  const green=dropGear(s,8),extra=dropGear(s,18),spare=dropGear(s,0),rare=dropGear(s,5);
  for(const g of [green,extra,spare])Object.assign(g,{tier:1,extra:-1});
  extra.plus=1;
  p.forge.wear[2]=0;
  assert.ok(save(slot,s,{}));
  const q=forgeOffer(s,'recycle',base.id);
  assert.equal(q.white,1);
  assert.deepEqual(q.ids,[2,spare.id]);
  assert.equal(q.cost,-36);
  for(const invalid of [{ids:[2,rare.id]},{cost:-100},{white:3},{ids:null}]){
    assert.equal(forgeSaved(slot,s,{}, {...q,...invalid}),false);
  }
  assert.ok(forgeSaved(slot,s,{},q));
  assert.equal(forgeSaved(slot,s,{},q),false);
  assert.equal(p.gold,736);
  assert.deepEqual(load(slot).profile.forge.items,[base,green,extra,rare]);
  assert.equal(forgeOffer(s,'recycle',base.id).allowed,false);
});

test('rune cards and spoken labels explain the play style and exact gear bonus in both languages',async()=>{
  const {runeInfo}=await import('../src/ui/forge.mjs');
  const {powers}=await import('../src/sim/forge.mjs');
  for(const en of [false,true])for(const [id,[base,boost]] of powers.entries()){
    const normal=runeInfo(id,0,en),active=runeInfo(id,1<<id,en);
    assert.equal(normal.linked,false);
    assert.equal(active.linked,true);
    assert.ok(normal.effect.includes(String(base))&&normal.comparison.includes(String(boost)));
    assert.ok(active.effect.includes(String(boost))&&active.comparison.includes(String(base)));
    for(const text of [normal,active]){
      assert.ok(text.style&&text.summary.includes(text.style)&&text.summary.includes(text.comparison));
      assert.equal(/[\u3400-\u9fff]/.test(text.summary),!en);
    }
  }
});

// node JY/tools/verify-story-route.mjs <private evidence directory> [--original]
// Drive a fresh character through real movement, event and classic battle rules.
// The input policy can choose a party, gear and rest. It cannot set progression.
import '../vendor/node-register.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {openStory,freshState,runEvent,sceneFor,restore,snapshot,seedRandom,fingerprint,revision} from './verify-story-runtime.mjs';
import {createTravelRules,findTilePath,facingOffsets} from '../src/kys-navigation.mjs';
const {showWorldMenu}=await import('../web/world-menu.mjs');

const out=process.argv[2];

assert(out,'Supply an evidence directory');
mkdirSync(out,{recursive:true});
const ctx=await openStory(process.argv.includes('--original'));
const {catalog,data}=ctx;
const available=new Set(await (await ctx.read('art/mmap')).json());
const seeds={origins:380,story:1337,battle:760};
const random=seedRandom(seeds.battle);
const savedRandom=Math.random;
const log=[];
let game=freshState(ctx);
const current=()=>game.location;
const role=id=>({...catalog.roles[id],...game.roleState.find(r=>r.id===id)});
const hero=()=>role(0);
const count=id=>game.inventory.get(id)??0;
const progress=()=>fingerprint(snapshot(ctx,game));
const record=(action,params={})=>log.push({action,...params});
const draft=ctx.createOrigins(catalog.roles[0],seedRandom(seeds.origins));
draft.name='長風';
draft.roll();
game.roleState=[draft.finish()];
record('new',{seeds,rolls:2,hero:hero(),state:progress()});

const map=id=>id==='world'?data.world:sceneFor(ctx,game,id);
function travel() {
  const id=current().id;
  return createTravelRules({scene:map(id),scenes:data.scenes,game,config:data.config,catalog,available,isWorld:id==='world'});
}

function saveAndReload() {
  const before=progress();
  game=restore(JSON.parse(JSON.stringify(snapshot(ctx,game))));
  assert.equal(progress(),before);
  record('reload',{state:before});
}

async function use(item,recipient=0) {
  assert(count(item)>0);
  assert(game.party.includes(recipient));
  const choices=[item,recipient];
  await showWorldMenu({game,catalog,bagOnly:true,canUseGear:ctx.canUseGear,
    menu:{choose(title,rows){
      const selected=choices.shift();
      assert(rows.some(row=>row.value===selected),title+' '+selected);
      return selected;
    }},
    actions:{update(patches,inventory){
      const roles=new Map(game.roleState.map(r=>[r.id,r]));
      for(const patch of patches)roles.set(patch.id,{...roles.get(patch.id),...patch});
      game.roleState=[...roles.values()];
      game.inventory=inventory;
    }}});
  assert(!choices.length);
  record('use',{item,recipient,state:progress()});
}

async function battle(id,getExp,inventory,party=game.party,roles=game.roleState) {
  const spec=await data.loadBattle(id,party);
  for(const member of [...spec.roster,...spec.enemy]) Object.assign(member,roles.find(r=>r.id===member.id));
  spec.team=ctx.resolveClassicTeam(spec);
  const events=[];
  const model=ctx.createClassicBattle(spec,{rng:random,getExp,inventory,onEvent:e=>events.push(e)});
  const state=model.state;
  model.setAuto(true);
  for(let i=0;state.result===null;i++) {
    if(i>4000) {
      if(current().id===70){model.surrender();break;}
      throw Error('combat stalled '+id);
    }
    model.step(250);
  }
  const result={id,won:state.result,inventoryDelta:state.inventoryDelta,settlement:state.settlement};
  record('battle',{id,team:spec.team.map(r=>r.id),rounds:state.round,won:state.result,events:fingerprint(events),
    outcome:fingerprint(result),levels:state.settlement.map(r=>r.level)});
  return result;
}

const trainer=ctx.parseTrainerScript(ctx.sources.get(692));
async function train() {
  await ctx.playTrainer({program:trainer,inventory:game.inventory,view:{talk(){},battle,showItem(){},
    save(inventory,result){
      const patches=new Map(game.roleState.map(r=>[r.id,r]));
      for(const {expGot,levelsGained,...role} of result.settlement) patches.set(role.id,{...patches.get(role.id),...role});
      game.roleState=[...patches.values()];
      game.inventory=inventory;
      game.save.lastBattle={id:result.id,won:result.won};
    }}});
}

async function event({id,slot},item,answer=true) {
  const scene=current().id;
  const inputs={id,scene,slot,item,answer,position:{...current()}};
  const before=new Map(game.inventory);
  const previousFame=hero().fame;
  const lines=[];
  if(id===692) await train();
  else {
    const result=await runEvent(ctx,game,{scene,slot,id,usedItem:item,view:{ask:()=>answer,battle,talk(...args){lines.push(args);}}});
    if(result.ended==='defeat') throw Error('defeat '+id);
    inputs.ended=result.ended;
  }
  const delta=[...new Set([...before.keys(),...game.inventory.keys()])]
    .map(key=>[key,count(key)-(before.get(key)??0)]).filter(([,n])=>n);
  if(previousFame<=200&&hero().fame>200) {
    assert.equal(map(70).events[11].event1,932);
    saveAndReload();
    assert.equal(map(70).events[11].event1,932);
  }
  record('event',{...inputs,delta,lines:fingerprint(lines),fame:hero().fame,morality:hero().morality,state:progress(),party:game.party});
}

async function walk(goals) {
  const origin={...current()};
  const t=travel();
  const world=origin.id==='world';
  const entries=new Set();
  if(world)for(const s of data.scenes) if(t.canEnter(s))for(const [x,y] of s.worldEntrances) entries.add(x+y*480);
  const blockedPorts=world?[]:[...data.scenes[origin.id].exits,data.scenes[origin.id].jump]
    .filter(([x,y])=>!goals.some(goal=>goal.x===x&&goal.y===y));
  const canWalk=(x,y)=>t.canWalk(x,y)&&(world?!entries.has(x+y*480):!blockedPorts.some(([px,py])=>x===px&&y===py));
  const path=findTilePath(origin,goals,canWalk,{maxVisited:world?480*480:4096});
  assert(path,'unreachable from '+JSON.stringify(origin)+' to '+JSON.stringify(goals));
  let run='';
  let water=0;
  for(const next of path) {
    const step=t.step(current().x,current().y,next.facing);
    assert(!step.blocked&&step.x===next.x&&step.y===next.y);
    Object.assign(current(),next);
    run+=next.facing;
    if(t.sailingAt(next.x,next.y))water++;
    const trigger=t.triggerAt(next.x,next.y);
    const exit=t.portal(next.x,next.y,next.facing);
    if(trigger||exit) {
      record('walk',{origin,run,water});
      if(trigger) await event(trigger);
      const portal=travel().portal(current().x,current().y,current().facing);
      if(portal){game.location=portal;record('portal',{to:portal.id});}
      return false;
    }
  }
  if(run)record('walk',{origin,run,water});
  return true;
}

const beside=({x,y})=>facingOffsets.map(([dx,dy])=>({x:x-dx,y:y-dy}));
async function approach(target) {
  for(let i=0;i<20;i++) if(await walk(beside(target))) {
    const facing=travel().turn(current().x,current().y,target);
    assert(facing>=0);
    current().facing=facing;
    return;
  }
  throw Error('approach exhausted');
}
async function interact(id,item,answer=true) {
  const kind=item===undefined?'event1':'event2';
  if(item!==undefined) assert(count(item)>0&&catalog.items[item].type===0,'missing quest item '+item);
  const scene=map(current().id);
  const target=scene.events.find((e,slot)=>e[kind]===id&&scene.layers.eventIndex[e.x+e.y*64]===slot);
  assert(target,'missing '+id+' at '+current().id);
  await approach(target);
  const {x,y,facing}=current();
  const interaction=travel().face(x,y,facing,kind);
  assert.equal(interaction?.id,id);
  await event(interaction,item,answer);
}

async function visit(id) {
  const from=current().id;
  if(from!=='world') {
    const goals=map(from).exits.map(([x,y])=>({x,y}));
    for(let i=0;i<20&&current().id===from;i++) await walk(goals);
  }
  assert.equal(current().id,'world');
  const s=data.scenes[id];
  assert(travel().canEnter(s),'denied '+s.name);
  const [x,y]=s.worldEntrances[0];
  await approach({x,y});
  const t=travel();
  assert.equal(t.entranceAt(x,y)?.id,id);
  const p=current();
  game.location=t.enter(s,p.x,p.y,p.facing);
  record('enter',{id,source:p});
}

async function stepEvent(id) {
  const s=map(current().id);
  const e=s.events.find((entry,slot)=>entry.event3===id&&s.layers.eventIndex[entry.x+64*entry.y]===slot);
  assert(e,'missing step '+id);
  const start=log.length;
  if(e.x===current().x&&e.y===current().y) await walk(beside(e).filter(g=>!s.exits.some(([x,y])=>x===g.x&&y===g.y)));
  for(let i=0;i<20;i++) {
    if(log.slice(start).some(row=>row.action==='event'&&row.id===id)) return;
    assert.equal(current().id,s.id);
    await walk([e]);
  }
  throw Error('step '+id+' failed');
}

async function jump() {
  const from=map(current().id);
  const [x,y]=from.jump;
  for(let i=0;i<20&&current().id===from.id;i++) await walk([{x,y}]);
  assert.equal(current().id,from.jumpTo);
}

async function chapter(scene,...actions) {
  await visit(scene);
  console.log('chapter',scene,hero().fame,hero().morality,game.party);
  for(const action of actions) {
    if(Array.isArray(action)) await interact(...action);
    else if(action==='jump') await jump();
    else if(action<0) await stepEvent(-action);
    else await interact(action);
  }
}

async function quests() {
  await chapter(43,154,155);
  await chapter(20,405,[407,124],-408);
  await chapter(20,409);
  await chapter(80,436);
  await chapter(18,443);
  await chapter(19,455,457);
  await chapter(48,448,450,453);
  await chapter(6,[603,160]);
  await chapter(63,-606,644);
  await chapter(46,640);
  await chapter(78,635,636);
  await chapter(17,620);
  await chapter(16,631);
  await chapter(17,[622,159]);
  await chapter(15,654,'jump',655,656,'jump');
  await chapter(71,607,609);
  await chapter(37,613,[616,undefined,false]);
  await chapter(71,611);
  await chapter(52,487,[493,130],[573,131,false]);
  await chapter(51,523,527,528);
  await chapter(12,77,76,79,'jump',90,'jump');
  await chapter(11,-81,-82);
  await chapter(70,931);
  await chapter(21,417);
  await chapter(47,[426,184,false]);
  await chapter(21,419);
  await chapter(20,411);
  await chapter(21,423);
  await chapter(75,466);
  await chapter(50,22);
  await chapter(0,[10,133]);
  await chapter(70,931);
  if(count(84)&&ctx.canUseGear(role(1),catalog.items[84]))await use(84,1);
  for(let i=0;i<300&&role(1).level<30;i++) {
    if(role(1).practiceItemId!==95&&ctx.canUseGear(role(1),catalog.items[95])) await use(95,1);
    if(game.party.some(id=>role(id).hp<role(id).maxHp*.8||role(id).physicalPower<40||role(id).mp<120)) await interact(931);
    await interact(692);
  }
  await interact(931);
  await chapter(24,[32,137],33);
  await chapter(70,931);
  await chapter(26,[317,125],-320,321,-327,-322);
  await chapter(70,931);
  await chapter(38,333,[335,136]);
  await chapter(74,[350,132],353,360,361,362,383,-359,363);
  await chapter(44,92);
  await chapter(73,98,103);
  await chapter(44,95);
  await chapter(72,[61,190]);
  await chapter(9,-91);
  await chapter(72,[65,191]);
  await chapter(11,109);
  await chapter(73,-108,105);
  await chapter(11,115);
  await chapter(33,148);
  await chapter(28,508,509);
  await chapter(31,168,329);
  await chapter(29,174,330);
  await chapter(70,931,932);
  assert.deepEqual(game.party,[0]);
  const start=log.length;
  await chapter(25,[935,189],-936);
  const rounds=log.slice(start).filter(e=>e.action==='battle');
  assert.equal(rounds.length,15);
  rounds.forEach((e,i)=>{
    assert(e.won&&[102+2*i,103+2*i].includes(e.id));
    assert.deepEqual(e.team,[0]);
  });
  await chapter(70,931);
}

async function route() {
  const initial=travel().triggerAt(current().x,current().y);
  assert.equal(initial.id,691);
  await event(initial);
  await interact(692);
  assert.equal(game.save.lastBattle.id,48);
  await interact(931);
  await visit(1);
  if(map(1).events[15].event3===672)await stepEvent(672);
  await visit(61);
  await interact(476,undefined,false);
  await interact(477);
  assert(game.party.includes(53));
  saveAndReload();
  await visit(64);
  await interact(821);
  await visit(59);
  await interact(304);
  await visit(70);
  const books=Array.from({length:14},(_,i)=>144+i);
  for(let i=0;i<1300;i++) {
    const r=hero();
    // Keep a reproducible training schedule. Count quest awards separately from random drops.
    if(game.party.some(id=>role(id).hp<role(id).maxHp*.7||role(id).physicalPower<40||role(id).mp<20)) await interact(931);
    if(count(91)&&!r.attackTwice&&r.practiceItemId!==91&&ctx.canUseGear(r,catalog.items[91]))await use(91);
    if(count(95)&&r.attackTwice&&r.practiceItemId!==95&&ctx.canUseGear(r,catalog.items[95]))await use(95);
    if(count(119)&&r.weaponId!==119&&ctx.canUseGear(r,catalog.items[119]))await use(119);
    if(count(120)&&r.armorId!==120&&ctx.canUseGear(r,catalog.items[120]))await use(120);
    if(count(198)>=544) break;
    await interact(692);
  }
  assert.equal(count(198),544);
  await interact(931);
  saveAndReload();
  await visit(42);
  await interact(484);
  saveAndReload();
  await interact(485);
  await visit(79);
  await interact(647,187);
  saveAndReload();
  await visit(7);
  await stepEvent(390);
  await visit(62);
  await stepEvent(557);
  await visit(39);
  await interact(339);
  await stepEvent(343);
  await visit(24);
  await walk([{x:40,y:31}]);
  await stepEvent(30);
  assert(hero().morality>50);
  await visit(79);
  await interact(650,188);
  await interact(651);
  await visit(5);
  await interact(53,135);
  await interact(54);
  await visit(23);
  await interact(460);
  await visit(32);
  await interact(675);
  await interact(676);
  await visit(70);
  await interact(931);
  await quests();
  await visit(76);
  await interact(678);
  await interact(686,143);
  await interact(685,164);
  await interact(688);
  await walk([{x:41,y:24}]);
  assert.equal(current().id,83);
  for(const [i,id] of books.entries()) {
    const award=log.find(row=>row.action==='event'&&row.id!==692&&row.delta.some(([key,d])=>key===id&&d>0));
    assert(award,'Missing story award '+id);
    const before=count(id);
    await interact(1001+i,id);
    assert.equal(count(id),before-1);
    assert.equal(map(83).events[11+i].currentPic,4664);
  }
  for(const [source,item] of [[932,189],[936,143],[686,164]]) {
    assert(log.some(row=>row.action==='event'&&row.id===source&&row.delta.some(([key,d])=>key===item&&d===1)));
  }
  await stepEvent(1015);
  await stepEvent(1016);
  await interact(1017);
  saveAndReload();
  assert.equal(game.save.flags.finished,true);
}
try {
  Math.random=seedRandom(seeds.story);
  await route();
} finally {
  Math.random=savedRandom;
  const state=snapshot(ctx,game);
  const events=log.filter(e=>e.action==='event');
  const awards=events.filter(e=>e.id!==692).flatMap(e=>e.delta.filter(([key,d])=>key>=144&&key<=157&&d>0)
    .map(([book])=>({book,script:e.id,scene:e.scene,slot:e.slot}))).sort((a,b)=>a.book-b.book);
  const result={revision,original:ctx.original,seeds,awards,events:events.length,
    uniqueScripts:new Set(events.map(e=>e.id)).size,
    trainer:events.filter(e=>e.id===692).length,
    uniqueBattles:new Set(log.filter(e=>e.action==='battle').map(e=>e.id)).size,
    battles:log.filter(e=>e.action==='battle').length,steps:log.reduce((n,e)=>n+(e.run?.length??0),0),
    waterSteps:log.reduce((n,e)=>n+(e.water??0),0),finished:!!game.save.flags.finished,traceSHA256:fingerprint(log),state,log};
  writeFileSync(join(out,ctx.original?'route-old.json':'route.json'),JSON.stringify(result,null,2));
  console.log('state',current(),game.party,hero().fame,hero().morality,game.save.lastBattle,log.slice(-3).map(r=>r.id));
}

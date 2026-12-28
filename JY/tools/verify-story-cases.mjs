// Focused fixtures for original Cifa scripts. Only battle responses are scripted.
// A fixture deliberately starts at a gate and cannot establish route reachability.
import assert from 'node:assert/strict';
import {freshState,runEvent,sceneFor,restore,snapshot,seedRandom,fingerprint} from './verify-story-runtime.mjs';

export async function verifyCases(ctx) {
  const trace=[];
  let game;
  let label;
  function begin(name,hero={},party=[0]) {
    label=name;
    game=freshState(ctx);
    game.roleState=[{id:0,...hero}];
    game.party=party;
  }
  const map=id=>sceneFor(ctx,game,id);
  const field=(id,slot,kind=1)=>map(id).events[slot]['event'+kind];
  const refresh=()=>{game=restore(JSON.parse(JSON.stringify(snapshot(ctx,game))));};
  const count=id=>game.inventory.get(id)??0;
  const hero=()=>({...ctx.data.roles[0],...game.roleState.find(r=>r.id===0)});
  async function fire(scene,slot,id,{answer=true,won=true,item,kind=1,battle,extra}={}) {
    if (slot>=0) {
      const ev=map(scene).events[slot];
      assert.equal(ev['event'+kind],id,label+' entry '+scene+'/'+slot);
      assert.equal(map(scene).layers.eventIndex[ev.x+ev.y*64],slot,label+' grid');
    } else {
      assert([...ctx.catalog.leaveEvents.values()].includes(id));
    }
    if (item!==undefined) assert(count(item)>0);
    const before=fingerprint(snapshot(ctx,game));
    const calls=[];
    const fights=[];
    const lines=[];
    const result=await runEvent(ctx,game,{scene,slot,id,usedItem:item,
      onCall:(op,args,value)=>calls.push([op,args,value]),
      view:{ask:()=>answer,talk:(text,head,style,voice)=>lines.push(voice),battle:(war,exp,bag,party,roles)=>{
        fights.push(war);
        return battle?.(war,exp,bag,party,roles)??{won,inventoryDelta:[],settlement:[]};
      },...extra}});
    refresh();
    trace.push({label,scene,slot,kind,id,item,answer,lines,fights,party:game.party,before,after:fingerprint(snapshot(ctx,game)),
      calls:fingerprint(calls),save:result.shouldSave,ended:result.ended,flags:game.save.flags});
    return {lines,fights,...result};
  }
  for(const id of [476,477]) for(const [answer,morality,full,voice] of [
    [false,40,false,1663],[true,39,false,1662],[true,40,true,175],[true,40,false,1661],
  ]) {
    begin('invite-'+id+'-'+voice,{morality},full?[0,1,2,9,16,17]:[0]);
    if(id===477) await fire(61,8,476,{answer:false});
    const {lines}=await fire(61,0,id,{answer});
    assert.equal(lines.at(-1),voice);
    const joined=voice===1661;
    assert.equal(game.party.includes(53),joined);
    assert.deepEqual([field(61,0),field(61,8)],joined?[-1,-1]:[477,477]);
    if (joined) {
      const bag=[...game.inventory];
      await fire(61,-1,986);
      assert(!game.party.includes(53));
      await fire(61,0,987,{answer:false});
      assert(!game.party.includes(53));
      await fire(61,0,987);
      assert.deepEqual(game.party,[0,53]);
      assert.deepEqual([...game.inventory],bag);
    }
  }
  begin('inn-step');
  assert.deepEqual((await fire(1,15,672,{kind:3})).lines,[2432]);
  assert.equal(field(1,15,3),-1);
  for(const present of [false,true]) {
    begin('cave-companion-'+present,{},present?[0,53]:[0]);
    await fire(42,1,484);
    assert.equal(field(42,1),present?485:484);
    assert.equal(count(47),Number(present));
    assert.equal(count(63),Number(present));
    if(present) {
      const companion=game.roleState.find(r=>r.id===53);
      assert(companion.learnedMagics.some(m=>m.id===29));
      assert.equal(companion.mpType,2);
      assert.equal(map(52).layers.building[27+29*64],0);
      await fire(42,1,485);
      assert.equal(count(63),1);
    }
  }
  for(const reverse of [false,true]) {
    begin('cave-pair-'+reverse);
    for(const item of [187,188]) game.inventory.set(item,1);
    const first=reverse?1:0, second=1-first;
    const wrong=await fire(79,first,647+2*first,{kind:2,item:187+second});
    assert.equal(wrong.shouldSave,false);
    await fire(79,first,647+2*first,{kind:2,item:187+first});
    assert.equal(count(187+first),0);
    assert.notEqual(map(79).layers.building[23+39*64],0);
    await fire(79,second,648+2*second,{kind:2,item:187+second});
    assert.deepEqual([field(79,0,2),field(79,1,2),count(187),count(188)],[-1,-1,0,0]);
    for(const x of [23,24]) assert.equal(map(79).layers.building[x+39*64],0);
  }
  for(const morality of [49,50]) {
    begin('rematch-'+morality,{morality});
    await fire(19,0,457,{won:false});
    assert.equal(field(19,0),458);
    const loss=await fire(19,0,458,{won:false});
    assert.equal(field(19,0),458);
    assert.deepEqual(loss.fights,morality<50?[75]:[]);
    const next=await fire(19,0,458);
    assert.equal(field(19,0),morality<50?459:458);
    assert.deepEqual(next.fights,morality<50?[75]:[]);
    assert.deepEqual(next.lines,[morality<50?1644:1645]);
    assert.equal(count(70),Number(morality>=50));
  }
  for(const missing of [138,139,140,141,142,null]) {
    begin('recipe-'+missing);
    await fire(23,0,460);
    await fire(32,0,675);
    for(let i=138;i<=142;i++) if(i!==missing) game.inventory.set(i,1);
    const before=[...game.inventory];
    if(missing===null) {
      const saved=fingerprint(snapshot(ctx,game));
      await assert.rejects(fire(32,0,676,{extra:{reward(){throw Error('interruption');}}}),/interruption/);
      assert.equal(fingerprint(snapshot(ctx,game)),saved);
    }
    const {lines}=await fire(32,0,676);
    if(missing!==null) {
      assert.deepEqual(lines,[2481]);
      assert.deepEqual([...game.inventory],before);
      assert.equal(field(32,0),676);
    } else {
      for(let i=138;i<=142;i++) assert.equal(count(i),0);
      assert.equal(count(176),1);
      assert.equal(field(32,0),-1);
      await fire(32,4,677,{kind:3});
      assert.equal(field(32,0),674);
      assert.equal(count(176),1);
    }
  }
  for(const fame of [199,200,201]) {
    begin('fame-'+fame,{fame},[0,53]);
    await fire(31,4,168);
    assert.equal(hero().fame,fame+1);
    assert.equal(field(70,11),fame===200?932:-1);
    if(fame===200) {
      const file=await ctx.read('native-save/export',{method:'POST',body:JSON.stringify(snapshot(ctx,game))});
      const loaded=await ctx.read('native-save/import',{method:'POST',body:new Uint8Array(await file.arrayBuffer())});
      game=restore(await loaded.json());
      assert.equal(field(70,11),932);
      assert.equal(hero().fame,201);
      await fire(70,11,932);
      assert.deepEqual(game.party,[0]);
      assert.equal(field(61,0),987);
      assert.equal(count(189),1);
      assert.equal(field(70,11),-1);
      await fire(25,24,935,{kind:2,item:189});
      assert.equal(field(25,24,2),-1);
    }
  }
  for(const failAt of [1,15,0]) {
    begin('tournament-fail-at-'+failAt);
    let round=0;
    const initial=fingerprint(snapshot(ctx,game));
    const oldRandom=Math.random;
    Math.random=seedRandom(760);
    try {
      const {ended}=await fire(25,72,936,{kind:3,battle:(war,exp,bag,party,roles)=>{
        assert.deepEqual(party,[0]);
        assert.equal(exp,0);
        assert([102+round*2,103+round*2].includes(war));
        const role={...ctx.data.roles[0],...roles.find(r=>r.id===0)};
        assert.equal(role.hp,round%3===0?role.maxHp:1);
        assert.equal(role.mp,round%3===0?role.maxMp:1);
        round++;
        return {won:round!==failAt,inventoryDelta:[],settlement:[{id:0,hp:1,mp:1,poison:1,physicalPower:1}]};
      }});
      assert.equal(round,failAt||15);
      assert.equal(ended,failAt?'defeat':undefined);
      assert.equal(count(143),failAt?0:1);
      assert.equal(field(25,72,3),failAt?936:-1);
      if(failAt) assert.equal(fingerprint(snapshot(ctx,game)),initial);
      else assert.equal(hero().hp,hero().maxHp);
    } finally { Math.random=oldRandom; }
  }
  for(const morality of [50,51]) {
    begin('books-'+morality,{morality});
    for(let i=144;i<=157;i++) game.inventory.set(i,1);
    const gate=()=>[25,26].map(y=>map(83).layers.building[18+y*64]);
    await fire(83,11,1001,{kind:2,item:145});
    assert.deepEqual(gate(),[4062,4062]);
    const sequence=Array.from({length:14},(_,i)=>i);
    if(morality===51)sequence.reverse();
    for(const [index,i] of sequence.entries()) {
      await fire(83,11+i,1001+i,{kind:2,item:144+i});
      assert.equal(count(144+i),0);
      assert.equal(map(83).events[11+i].currentPic,4664);
      assert.equal(field(83,11+i,2),-1);
      assert.deepEqual(gate(),index===13?[0,0]:[4062,4062]);
    }
    const loss=await fire(83,4,1015,{kind:3,won:false});
    assert.equal(loss.ended,'defeat');
    assert.equal(field(83,4,3),1015);
    const win=await fire(83,4,1015,{kind:3});
    assert.deepEqual(win.fights,[morality===50?134:133]);
    assert.deepEqual(gate(),[4062,4062]);
    await fire(83,6,1016,{kind:3});
    assert.equal(count(143),1);
    const end=await fire(83,1,1017);
    assert.equal(end.ended,'complete');
    assert.equal(game.save.flags.finished,true);
  }
  return trace;
}

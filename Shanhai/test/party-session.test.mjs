import {test} from 'node:test';
import assert from 'node:assert/strict';
import {partyRules} from '../src/party-session.mjs';
import {stepParty} from '../src/sim/party.mjs';
import {botInput} from './sim-bot.mjs';

function room(){
  const config={matchId:'river',members:['sky','land','fog','wave'].map(id=>({id}))};
  let seq=0;
  const apply=(state,type,payload,seat='system')=>
    partyRules.step(state,{type,seat,payload},{seq:String(++seq),seed:722,config});
  const state=apply(null,'init').state;
  return {config,apply,state};
}
test('only a trusted host can advance or change presence, without replacing the roster',()=>{
  const {config,state,apply}=room();
  assert.equal(apply(state,'init').error,'ALREADY_STARTED');
  assert.equal(apply(state,'tick',{effects:[]},'p1').error,'FORBIDDEN');
  assert.equal(apply(state,'presence',{seat:'p1',online:false},'p2').error,'FORBIDDEN');
  assert.equal(apply(state,'presence',{seat:'p5',online:true}).error,'INVALID_INPUT');
  assert.equal(apply(state,'claim',{source:'kuiChest'},'p1').error,'FORBIDDEN');
  config.members[1].id='sky';
  assert.equal(apply(null,'init').error,'INVALID_CONFIG');
  const absent=apply(state,'presence',{seat:'p2',online:false}).state;
  assert.ok(state.members[1].online);
  const changed=apply(absent,'tick',{intent:{attack:true}}).state;
  assert.equal(changed.world.tick,1);
  assert.equal(changed.members[1].id,'land');
  const back=apply(changed,'presence',{seat:'p2',online:true}).state;
  assert.deepEqual(changed.world,back.world);
  assert.equal(partyRules.step(back,{seat:'system',type:'tick'},{seq:back.seq}).error,'INVALID_CONTEXT');
  const paused=apply(back,'presence',{seat:'p1',online:false}).state;
  assert.equal(apply(paused,'tick').error,'IDLE');
  assert.deepEqual(apply(paused,'presence',{seat:'p1',online:true}).state.world,back.world);
});

test('a late disconnect keeps its receipt across handover, stale participation and a lone tag earn nothing',()=>{
  const {state,apply}=room();
  // Drive the initial route directly. EGS transitions near the defeat must
  // operate even after a JSON round trip with no transient controller state.
  const s=state.world;
  for(let i=0;i<12000&&!s.phase;i++)stepParty(state,botInput(s));
  assert.equal(s.phase,1);
  let current=state;
  const fight=()=>current.world;
  const boss=()=>fight().enemies.find(e=>e.id==='kui');
  const begin=s.tick;
  for(let i=0;i<13000&&!fight().victory;i++){
    const effects=[];
    if(i%40===0){
      const cast=seat=>({seat,source:'kui',kind:'heal',amount:1});
      effects.push(cast('p2'));
      if(fight().tick-begin<420)effects.push(cast('p3'));
    }
    if(boss().hp<250&&current.members[1].online){
      current=apply(current,'presence',{seat:'p2',online:false}).state;
      effects.push({seat:'p4',source:'kui',kind:'damage',amount:9000});
    }
    stepParty(current,botInput(fight()),effects);
  }
  assert.ok(fight().victory&&!current.members[1].online);
  const target=fight().objects.find(o=>o.id==='kuiChest');
  for(let i=0;i<480&&fight().mode!=='won';i++){
    const x=target.x-fight().player.x,z=target.z-fight().player.z;
    const intent=Math.hypot(x,z)<2.2?{interact:true}:{x,z};
    current=apply(current,'tick',{intent}).state;
  }
  assert.equal(fight().mode,'won');
  assert.ok(current.members[1].receipts.kuiChest);
  assert.deepEqual(current.members[2].receipts,{});
  assert.deepEqual(current.members[3].receipts,{});
  const claim=(state,seat='p2')=>apply(state,'claim',{source:'kuiChest'},seat);
  assert.equal(claim(current).error,'FORBIDDEN');
  const resumed=apply(JSON.parse(JSON.stringify(current)),'presence',{seat:'p2',online:true}).state;
  const one=claim(resumed),retry=claim(one.state);
  assert.equal(one.events.length,1);
  assert.deepEqual(retry.events,[]);
  assert.deepEqual(retry.state.members,one.state.members);
  assert.deepEqual(one.state.members[1].profile,resumed.members[1].profile);
  assert.equal(claim(resumed,'p4').error,'FORBIDDEN');
  assert.equal(claim(resumed,'spectator').error,'FORBIDDEN');
  assert.equal(partyRules.view(resumed,'spectator').receipts,undefined);
  const view=partyRules.view(resumed,'p2');
  view.receipts.kuiChest.amount=0;
  assert.ok(resumed.members[1].receipts.kuiChest.amount>0);
});

// node test/hunt-balance.mjs > /tmp/shanhai-hunts.json
// Same route, build and choices across policies. Only player input changes.
// In "late", skip two of every three danger windows, not just one input tick.
import assert from 'node:assert/strict';
import {createHunt,stepHunt,advanceHunt,routes} from '../src/sim/hunt.mjs';
import {contains,DT} from '../src/sim/combat.mjs';
import {botInput} from './sim-bot.mjs';

function run(origin,job,route,seed,policy){
  let s=createHunt(job,origin,route,seed),damage=0;
  const phases=[];
  while(true){
    let window=seed;
    const skip=new Map();
    const seen=new Set();
    for(let n=0;n<60*100&&s.mode==='play';n++){
      const input=botInput(s);
      if(input.dodge&&policy!=='timed'){
        const hazard=s.hazards.find(h=>!h.decoy&&h.t<.11&&contains(h,s.player));
        if(!skip.has(hazard))skip.set(hazard,policy==='tank'||++window%3!==0);
        if(skip.get(hazard))input.dodge=false;
      }
      seen.add(s.phase);
      stepHunt(s,input);
      for(const e of s.events)if(e.type==='hurt')damage+=e.amount;
    }
    phases.push(seen.size);
    if(s.mode!=='huntPick')break;
    s=advanceHunt(s,(route+s.hunt.leg+job+seed)%3);
  }
  const {ticks,gifts,hits,ripostes,perfect}=s.hunt;
  const row={origin,job,route,seed,policy,phases,gifts,hits,damage,ripostes,perfect,
    seconds:+(ticks*DT).toFixed(2),hp:s.player.hp,potions:s.player.potions,rank:s.rank??0};
  assert.ok(['huntWin','huntLoss'].includes(s.mode),JSON.stringify(row));
  if(policy==='timed'){
    assert.equal(s.mode,'huntWin',JSON.stringify(row));
    assert.deepEqual(phases,[3,3,4],JSON.stringify(row));
  }
  return row;
}

const rows=[],summary=[];
for(const policy of ['timed','late','tank']){
  const trials=[];
  for(const seed of [722,2026,31])for(const route of routes.keys()){
    for(let origin=0;origin<4;origin++)for(let job=3;job<=6;job++)trials.push(run(origin,job,route,seed,policy));
  }
  const won=trials.filter(r=>r.rank);
  function stats(key){
    const values=won.map(r=>r[key]).sort((a,b)=>a-b);
    return values.length?[values[0],values[values.length>>1],values.at(-1)]:[];
  }
  summary.push({policy,total:trials.length,clears:won.length,gold:won.filter(r=>r.rank===3).length,
    silver:won.filter(r=>r.rank===2).length,seconds:stats('seconds'),ripostes:stats('ripostes'),hits:stats('hits'),
    potionsLeft:stats('potions')});
  rows.push(...trials);
}
console.log(JSON.stringify({summary,rows},null,2));

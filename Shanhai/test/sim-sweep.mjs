// Run manually with node test/sim-sweep.mjs. Durations are simulated seconds,
// using ordinary input, not browser frame times or a human playtest.
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {load,save} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

const seeds=[...Array.from({length:100},(_,i)=>i),1212,2026,722,20261212,7221212,721,1234567,999999];
const buttons=new Set(['attack','skill','ultimate','dodge','potion','interact']);
function check(input){
  assert.ok(Math.hypot(input.x??0,input.z??0)<=1+1e-8);
  for(const k of Object.keys(input)){
    if(k==='x'||k==='z')assert.ok(Number.isFinite(input[k]));
    else if(k==='choice')assert.ok([0,1,2].includes(input.choice));
    else assert.ok(buttons.has(k)&&typeof input[k]==='boolean',k);
  }
}
let runs=0,checkpoints=0;
for(const route of ['turtle','fish','wing','all']){
  let deaths=0;
  const times=[];
  for(const seed of seeds){
    const choice=seed%3,s=createGame(seed);
    const slot={value:null,getItem(){return this.value},setItem(_,value){this.value=value}};
    const scenario=route+' / '+seed+' / power '+choice;
    for(let t=0;t<60*170&&s.mode!=='won';t++){
      const input=botInput(s,choice,route);
      check(input);
      step(s,input);
      if(t%108===0||s.mode!=='play'||s.events.some(e=>['chest','notice','heal','win'].includes(e.type))){
        assert.ok(save(slot,s,{}),scenario+' save at '+s.tick);
        const restored=load(slot).state;
        assert.equal(restored?.tick,s.tick,scenario+' resume at '+s.tick);
        assert.equal(restored.profile.gold,s.profile.gold);
        checkpoints++;
      }
    }
    assert.equal(s.mode,'won',scenario);
    assert.equal(s.keys,route==='all'?3:1,scenario);
    assert.equal(s.power,choice,scenario);
    assert.equal(s.profile.clears,1,scenario);
    assert.ok(s.lastReward.final,scenario);
    runs++;
    deaths+=s.deaths;
    times.push(s.time);
  }
  times.sort((a,b)=>a-b);
  const percentile=p=>Number(times[Math.ceil(times.length*p)-1].toFixed(2));
  console.log({route,runs:times.length,deaths,min:percentile(1/times.length),median:percentile(.5),
    p95:percentile(.95),max:percentile(1)});
}
console.log({runs,checkpoints});

import assert from 'node:assert/strict';
import test from 'node:test';
import {createTrial,stepTrial} from '../src/sim/trial.mjs';
import {levelOf,ultimateReady} from '../src/sim/progression.mjs';
import {createGame} from '../src/sim/game.mjs';
import {localSession} from '../src/session.mjs';
import {save} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

test('trial opens only for a final path, accepts a short ultimate press once and never saves',()=>{
  for(const id of [null,0,1,2,3.1,7,'4'])assert.throws(()=>createTrial(id),RangeError);
  for(const id of [null,-1,1.5,4,'2'])assert.throws(()=>createTrial(3,false,id),RangeError);
  const slot={getItem(){return this.raw??null},setItem(k,v){this.raw=v}};
  assert.ok(save(slot,createGame(857),{}));
  const before=slot.raw;
  const s=createTrial(4),sim=localSession(s,stepTrial);
  const events=[];
  sim.advance(.004,{ultimate:true});
  sim.advance(.1,{},row=>events.push(...row));
  assert.equal(events.filter(e=>e.type==='ultimate').length,1);
  assert.equal(s.player.valor,0);
  assert.equal(save(slot,s,{}),false);
  for(let n=0;n<5400&&s.mode==='play';n++)stepTrial(s);
  assert.equal(s.mode,'trialLoss');
  stepTrial(s,{interact:true});
  assert.equal(s.mode,'trialLoss');
  assert.equal(save(slot,s,{}),false);
  assert.equal(slot.raw,before);
});

for(const origin of [0,1,2,3])for(const job of [3,4,5,6])test(`trial ${origin}/${job} uses actual Kui phases with no reward or repeat`,()=>{
  const s=createTrial(job,false,origin),phases=new Set();
  assert.equal(s.profile.origin??0,origin);
  assert.equal(s.profile.job,job);
  assert.ok(ultimateReady(s));
  assert.equal(levelOf(s.profile),45);
  const profile=structuredClone(s.profile);
  let casts=0;
  for(let n=0;n<5400&&s.mode==='play';n++){
    phases.add(s.phase);
    stepTrial(s,{...botInput(s),interact:true});
    casts+=s.events.filter(e=>e.type==='ultimate').length;
  }
  assert.ok(casts>0);
  assert.equal(s.mode,'trialWin');
  assert.deepEqual([...phases],[1,2,3]);
  assert.deepEqual(s.profile,profile);
  assert.equal(s.prompt,null);
  const final=structuredClone(s);
  stepTrial(s,{interact:true,attack:true});
  assert.deepEqual(s,final);
});

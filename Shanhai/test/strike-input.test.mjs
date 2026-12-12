import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {norm} from '../src/sim/combat.mjs';
import {localSession} from '../src/session.mjs';
import {save,load} from '../src/saves.mjs';

function swings(hold,empty=false){
  const s=createGame(722),attacks=[],hits=[];
  if(empty)s.enemies=[];
  for(let tick=1;tick<=hold+38;tick++){
    step(s,{attack:tick<=hold});
    for(const e of s.events){
      if(e.type==='attack')attacks.push(tick);
      if(e.type==='impact')hits.push(tick);
    }
  }
  return {attacks,hits};
}

test('releasing a held strike never queues an extra swing on any of 80 steps, in air or on hit',()=>{
  for(const empty of [true,false])for(let n=1;n<=80;n++){
    const {attacks}=swings(n,empty);
    assert.ok(attacks.length&&attacks.at(-1)<=n,'held '+n+' / '+attacks);
  }
  assert.deepEqual(swings(80),{attacks:[1,22,47],hits:[6,28,56]});
});

test('a deliberate second tap near recovery survives release and frozen steps',()=>{
  for(const frozen of [false,true]){
    const s=createGame(722),attacks=[];
    for(let t=1;t<=35;t++){
      if(frozen&&t===16)s.hitStop=3/60;
      step(s,{attack:t===1||t===16});
      if(s.events.some(e=>e.type==='attack'))attacks.push(t);
    }
    assert.deepEqual(attacks,[1,frozen?25:22]);
  }
});

test('session keeps true edges, never resamples a held strike after release',()=>{
  for(const fps of [30,45,60,90,120]){
    const s=createGame(722),a=localSession(s,step),bursts=[];
    for(let n=0;n<fps;n++)a.advance(1/fps,{attack:n<fps*.27},events=>{
      if(events.some(e=>e.type==='attack'))bursts.push(s.tick);
    });
    assert.deepEqual(bursts,[1],'fps '+fps);
  }
  const s=createGame(722),a=localSession(s,step);
  for(let i=0;i<21;i++)a.advance(1/60,{attack:true});
  a.advance(.004,{attack:true});
  a.advance(.013,{attack:false});
  assert.equal(s.player.combo,1);
  a.advance(.004,{attack:true,attackPressed:true});
  a.advance(.013,{attack:false});
  assert.equal(s.player.combo,2);
});

test('pressing again between consecutive steps can buffer the follow-up despite uninterrupted holds',()=>{
  const s=createGame(722);
  for(let n=1;n<=22;n++)step(s,{attack:n<=16,attackPressed:n===1||n===16});
  assert.equal(s.player.combo,2);
});

test('early aim correction respects direction, limits rotation and locks the contact',()=>{
  const s=createGame(722);s.enemies=[];
  step(s,{attack:true,aimX:0,aimZ:-1});
  const initial=s.player.angle;
  step(s,{attack:true,aimX:1,aimZ:0});
  const next=s.player.angle;
  assert.ok(norm(next-initial)<-.25&&norm(next-initial)>=-Math.PI/5-.0001);
  for(let i=0;i<7;i++){
    step(s,{attack:true,aimX:-1,aimZ:0});
    assert.equal(s.player.angle,next);
  }
  const late=createGame(722);late.enemies=[];
  for(let i=0;i<4;i++)step(late,{attack:true,aimX:0,aimZ:-1});
  step(late,{attack:true,aimX:1,aimZ:0});
  assert.equal(late.player.angle,Math.PI);
});

test('saving a held wind-up preserves the aim lock and cannot invent a second tap',()=>{
  const s=createGame(722),slot={getItem(){return this.v??null},setItem(k,v){this.v=v}};
  for(let i=0;i<16;i++)step(s,{attack:true});
  assert.ok(save(slot,s,{}));
  const loaded=load(slot).state;
  for(let i=0;i<14;i++){step(s);step(loaded)}
  assert.equal(loaded.player.combo,1);
  assert.deepEqual(loaded.player,s.player);
});

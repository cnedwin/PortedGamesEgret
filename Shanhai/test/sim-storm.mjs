// From Shanhai, run node test/sim-storm.mjs. Each pair uses identical timing
// and movement rules, differing only in whether the player dodges a tell.
import {createTrial,stepTrial} from '../src/sim/trial.mjs';
import {contains} from '../src/sim/combat.mjs';
import {ORIGINS,jobsFor} from '../src/sim/progression.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('../src/sim/',import.meta.url);
const hash=createHash('sha256');
for(const file of readdirSync(root).filter(f=>f.endsWith('.mjs')).sort())
  hash.update(file).update(readFileSync(new URL(file,root)));
const hashID=hash.digest('hex');

const variants=[];
for(const wait of [0,15,30,45,60,90])for(const bearing of [-1,0,1])
  for(const ult of [0,60,120])for(const skill of [0,45])
    variants.push({wait,bearing,ult,skill});
const maxFrames=90*60;
function play(job,{wait,bearing,ult,skill},evade,origin){
  const s=createTrial(job,true,origin),p=s.player,boss=s.enemies[0];
  assert.ok(s.challenge&&p.potions===0);
  let frame=0,lastSkill=-90,lastUlt=-90,lastDodge=-90;
  let perfect=0,casts=0,relays=0;
  for(;frame<maxFrames&&s.mode==='play';frame++){
    const age=frame-wait;
    let input={};
    if(age>=0){
      const dx=boss.x-p.x,dz=boss.z-p.z,d=Math.hypot(dx,dz)||1;
      const gap=d-boss.radius;
      const side=age<24?bearing*.74:0;
      const scale=gap>1.5||side?1/(d*Math.hypot(1,side)):0;
      const dodge=evade&&!p.dodgeCd&&!p.invuln&&frame-lastDodge>=12&&
        s.hazards.some(h=>h.t<=.101&&contains(h,p));
      input={
        x:(dx-dz*side)*scale,z:(dz+dx*side)*scale,
        attack:gap<2.65||p.counter>0,
        ultimate:age>=ult&&p.valor===100&&gap<2.4&&frame-lastUlt>=12,
        skill:age>=skill&&p.energy>=50&&!p.skillCd&&gap<4.7&&frame-lastSkill>=12
      };
      if(dodge){
        lastDodge=frame;
        const sign=bearing||1;
        input.dodge=true;input.dodgeX=-sign*dz/d;input.dodgeZ=sign*dx/d;
      }
      if(input.ultimate)lastUlt=frame;
      if(input.skill)lastSkill=frame;
    }
    stepTrial(s,input);
    for(const e of s.events){
      if(e.type==='perfect')perfect++;
      if(e.type==='ultimate')casts++;
      if(e.type==='thunder'&&e.relay)relays++;
    }
  }
  assert.equal(p.potions,0);
  assert.equal(relays,s.returns);
  const win=s.mode==='trialWin',gold=s.rank===3;
  assert.equal(gold,win&&s.returns>=1&&s.ripostes>=4);
  return {win,gold,perfect,casts,ripostes:s.ripostes,returns:s.returns,relay:relays>0,hp:p.hp,
    timeout:s.mode==='play',frames:frame};
}
function summarize(rows){
  const total=key=>rows.reduce((a,row)=>a+Number(row[key]),0);
  const seconds=rows.filter(r=>r.win).map(r=>r.frames/60).sort((a,b)=>a-b);
  const mid=Math.floor(seconds.length/2);
  return {runs:rows.length,wins:total('win'),gold:total('gold'),withRelay:total('relay'),
    returns:total('returns'),ripostes:total('ripostes'),perfect:total('perfect'),ults:total('casts'),
    timeouts:total('timeout'),meanHP:+(total('hp')/rows.length).toFixed(1),
    winMedianSec:seconds.length?+((seconds[mid]+seconds[(seconds.length-1)>>1])*.5).toFixed(2):null};
}
function compare(label,rows){
  const tank=rows.map(r=>r[0]),evade=rows.map(r=>r[1]);
  return {label,tank:summarize(tank),evade:summarize(evade),
    evadeOnlyWin:rows.filter(([a,b])=>!a.win&&b.win).length,
    tankOnlyWin:rows.filter(([a,b])=>a.win&&!b.win).length};
}
const all=[],byJob=[];
for(const [origin,hero] of ORIGINS.entries()){
  for(const job of [3,4,5,6]){
    const rows=variants.map(v=>[play(job,v,false,origin),play(job,v,true,origin)]);
    const row=compare(jobsFor(origin)[job].name,rows);
    byJob.push({...row,origin:hero.name});all.push(...rows);
    // Life Envoy can sustain a close-range fight using rite heals alone.
    // Gold still requires the player's counter timing on every path.
    if(origin===3&&job===5)assert.ok(row.evade.wins>=row.tank.wins);
    else assert.ok(row.evade.wins>row.tank.wins,row.label);
    assert.ok(row.evade.gold>0,row.label);
  }
}
assert.ok(all.every(([a,b])=>!a.timeout&&!b.timeout&&!a.gold));
console.log(JSON.stringify({simSHA256:hashID,pairs:all.length,
  setup:'createTrial(job,true,origin), 60 Hz, 90 s max. Same 6 entry waits × 3 initial bearings × 3 ultimate delays × 2 skill delays per job. Dodge at ≤6 warning frames. Deterministic input matrix, not player probabilities.',
  total:compare('合计',all),byJob},null,2));

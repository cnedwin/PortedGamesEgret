import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, equip } from '../src/sim/game.mjs';

function frame(s,n=1,input={}){for(let i=0;i<n;i++)step(s,input);}
test('seeded controls give the same result through a mid-attack save',()=>{
  const s=createGame(42);
  frame(s,7,{z:-1,attack:true});
  const clone=JSON.parse(JSON.stringify(s));
  for (const game of [s,clone]) frame(game,115,{z:-1,attack:true});
  assert.deepEqual(clone,s);
  assert.equal(s.tick,122);
});
test('a tap just before recovery queues the next hit but a stale tap expires',()=>{
  for (const [after,expected] of [[14,2],[4,1]]) {
    const s=createGame();
    step(s,{attack:true});
    frame(s,after);
    step(s,{attack:true});
    frame(s,20-after);
    assert.equal(s.player.combo,expected);
  }
});
test('last moment dodge avoids a strike and unlocks immediate counter',()=>{
  const s=createGame();
  const p=s.player;
  s.hazards.push({kind:'circle',x:p.x,z:p.z,t:.10,duration:.7,r:5,damage:45,id:999});
  step(s,{dodge:true,x:1});
  frame(s,7);
  assert.equal(p.hp,p.maxHp);
  assert.ok(p.counter>0);
  step(s,{attack:true});
  assert.ok(p.attack>0);
  assert.equal(p.counter,0);
  assert.equal(p.dodge,0);
});
test('equipping cannot heal by swapping and cannot equip unearned jade',()=>{
  const s=createGame(3,{items:[0,1],equipped:-1,gold:40});
  s.player.hp=17;
  for(const i of [0,1,0,1])equip(s,i);
  assert.equal(s.player.hp,17);
  equip(s,2);
  assert.equal(s.profile.equipped,1);
});
test('revival leaves loot intact and a used chest cannot be farmed twice',()=>{
  const s=createGame(2);
  const c=s.objects.find(o=>o.kind==='chest');
  const boss=s.enemies.find(e=>e.id===c.boss);
  boss.hp=1;
  Object.assign(s.player,{x:boss.x,z:boss.z+1});
  frame(s,14,{attack:true});
  assert.ok(c.active);
  Object.assign(s.player,{x:c.x,z:c.z});
  step(s,{interact:true});
  const profile=structuredClone(s.profile);
  assert.ok(profile.gold>0);
  s.player.hp=0;
  step(s,{});
  assert.equal(s.mode,'dead');
  step(s,{interact:true});
  assert.equal(s.mode,'play');
  assert.deepEqual(s.profile,profile);
  assert.ok(c.used);
  assert.ok(s.seal);
  assert.equal(s.keys,1);
});
test('dashing out of an incoming narrow area still grants a precise evasion',()=>{
  const s=createGame();
  const p=s.player;
  s.hazards.push({kind:'line',x:p.x,z:p.z-3,t:.13,duration:.65,r:.6,angle:0,length:6,damage:30,id:900});
  step(s,{dodge:true,x:1});
  frame(s,7);
  assert.ok(p.x>2);
  assert.ok(p.counter>0);
  assert.equal(p.hp,p.maxHp);
});
test('pushing toward a guardian stops outside its body, retreat always works',()=>{
  const s=createGame();
  const boss=s.enemies.find(e=>e.id==='turtle');
  const p=s.player;
  p.x=boss.x;
  p.z=boss.z+4;
  frame(s,32,{z:-1,attack:true});
  assert.ok(p.z-boss.z>=boss.radius);
  const before=p.z;
  frame(s,7,{z:1});
  assert.ok(p.z>before);
});
test('the post-altar barrier never allows crossing back into a locked side branch',()=>{
  const s=createGame();
  Object.assign(s.player,{x:0,z:-2});
  s.power=1;
  frame(s,300,{x:1});
  assert.ok(s.player.x<10);
});
test('opening the sluice removes the two high tide danger zones',()=>{
  function cycle(drained){
    const s=createGame(31);
    Object.assign(s,{power:1,drained,phase:2,room:5});
    Object.assign(s.player,{x:0,z:-34});
    const kui=s.enemies.find(e=>e.kind==='kui');
    Object.assign(kui,{hp:kui.maxHp*.48,phase:2,moveNo:1,cooldown:0});
    step(s,{});
    return s.hazards.filter(h=>h.tide);
  }
  assert.equal(cycle(true).length,0);
  assert.equal(cycle(false).length,2);
});
test('eruption warning length increases only if the Wingfin blessing was earned',()=>{
  function observe(foresight){
    const s=createGame(15);
    Object.assign(s,{foresight,storm:.01});
    step(s,{});
    return s.hazards.find(h=>h.source==='storm').duration;
  }
  assert.ok(Math.abs(observe(true)-observe(false)-.30)<1e-6);
});
test('retreating before the altar choice and repeating confirmation neither spends nor duplicates a mark',()=>{
  const s=createGame();
  const altar=s.objects.find(o=>o.id==='altar');
  s.seal=altar.active=true;
  Object.assign(s.player,{x:altar.x,z:altar.z});
  step(s,{interact:true});
  assert.equal(s.mode,'altar');
  step(s,{cancel:true});
  assert.ok(s.seal&&!altar.used&&s.power===-1);
  step(s,{interact:true});
  step(s,{choice:2});
  step(s,{choice:0});
  assert.ok(altar.used&&!s.seal&&s.power===2);
  assert.equal(s.checkpoint,3);
});
test('seed streams for combat and treasure are independent',()=>{
  const loot=[];
  for(const spends of [0,53]){
    const s=createGame(117);
    const o=s.objects.find(o=>o.id==='well');
    Object.assign(s.player,{x:o.x,z:o.z});
    for(let j=0;j<spends;j++) s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;
    step(s,{interact:true});
    assert.ok(o.used);
    loot.push(s.profile.gold);
  }
  assert.equal(loot[0],loot[1]);
});
test('aim and dodge survive impact freeze and recovery, without replay or late steering',()=>{
  const s=createGame();
  s.hitStop=.03;
  s.player.dodgeCd=.05;
  step(s,{dodge:true,x:1,z:0});
  frame(s,4);
  assert.ok(s.player.x>.3&&s.player.dodge);
  step(s,{dodgeX:0,dodgeZ:-1});
  assert.ok(s.player.z<56);
  frame(s,8);
  step(s,{dodgeX:-1,dodgeZ:0});
  assert.ok(Math.cos(s.player.angle)<-.99);
  frame(s,50);
  assert.equal(s.player.dodge,0);
  s.enemies=[]; // isolate the captured angle from close-range aim assist
  s.hitStop=.03;
  step(s,{attack:true,aimX:1,aimZ:0});
  frame(s,2);
  assert.equal(s.player.angle,Math.PI*.5);
});
test('forward attacks close a small gap but never yank a retreating hero back into a pack',()=>{
  const s=createGame();
  const front=s.enemies.find(e=>e.room===0);
  const back=s.enemies.find(e=>e.room===0&&e!==front);
  Object.assign(front,{x:0,z:52,speed:0});
  Object.assign(back,{x:0,z:58,speed:0});
  s.enemies=[front,back];
  step(s,{attack:true,z:-1});
  assert.equal(s.events.find(e=>e.type==='attack').target,front.id);
  frame(s,5);
  assert.ok(front.hp<front.maxHp);
  assert.equal(back.hp,back.maxHp);
  const other=createGame();
  step(other,{attack:true,z:1});
  frame(other,4,{z:1});
  assert.ok(other.player.z>56.4);
});
test('a perfect dodge queues one counter aimed at the culprit, with one impact event for a sweep',()=>{
  const s=createGame(),p=s.player;
  const foes=s.enemies.filter(e=>e.room===0);
  foes.forEach((e,i)=>Object.assign(e,{x:i-1,z:54}));
  s.hazards.push({kind:'circle',x:0,z:56,t:.05,duration:.75,r:1.8,damage:15,source:foes[0].id});
  let perfect=0,impact=0,hits=0;
  for(let i=0;i<30;i++){
    step(s,{dodge:i===0,x:i===0?1:0,attack:i===2});
    for(const e of s.events){
      if(e.type==='perfect'){perfect++;assert.equal(e.source,foes[0].id)}
      if(e.type==='attack'){assert.equal(e.target,foes[0].id);assert.ok(e.riposte)}
      if(e.type==='impact'){assert.ok(e.riposte&&e.stop>=.08);impact++;hits=e.hits}
    }
  }
  assert.deepEqual([perfect,impact,hits,p.hp],[1,1,3,140]);
});
test('the first damaging frame of Kui’s multi-hit attack coincides with the release pose',()=>{
  const s=createGame(13);
  Object.assign(s,{room:5,phase:3,power:1});
  Object.assign(s.player,{x:0,z:-34});
  const kui=s.enemies.find(e=>e.kind==='kui');
  Object.assign(kui,{hp:710,cooldown:0,phase:3});
  step(s);
  const start=s.events.find(e=>e.type==='windup');
  assert.equal(start?.kind,'kui');
  assert.ok(s.hazards.length>1);
  const first=s.hazards[0].id;
  for(let n=0;n<100&&s.hazards.some(h=>h.id===first);n++)step(s);
  assert.ok(kui.attack>0&&!kui.windup);
  assert.ok(s.events.some(e=>e.type==='release'&&e.kind==='kui'));
  assert.ok(s.events.some(e=>e.type==='surge'&&e.source==='kui'));
});
test('a fallen caster cannot resolve a second warning in the same frame',()=>{
  const s=createGame(),p=s.player;
  const grunt=s.enemies.find(e=>e.room===0);
  grunt.x=p.x;grunt.z=p.z;
  const circle={kind:'circle',x:p.x,z:p.z,r:2,t:.001,duration:1,angle:0,damage:7};
  s.hazards.push({...circle,id:'storm1',source:'storm',lightning:true},{...circle,id:'jab',source:grunt.id});
  step(s);
  assert.equal(grunt.hp,0);
  assert.ok(!s.events.some(e=>e.type==='surge'&&e.source===grunt.id));
});
test('the wielded mark counters a ring and does not refund energy against ordinary attacks',()=>{
  for(const moveNo of [0,1]){
    const s=createGame(722);
    Object.assign(s,{power:1,phase:1,seal:true});
    Object.assign(s.player,{x:0,z:-34,energy:50});
    const kui=s.enemies.find(e=>e.kind==='kui');
    Object.assign(kui,{cooldown:0,moveNo});
    step(s);
    assert.equal(s.hazards[0].kind,moveNo?'ring':'line');
    step(s,{skill:true});
    assert.equal(s.player.energy,moveNo?12:0);
    if(moveNo){
      assert.equal(s.hazards.length,0);
      assert.equal(kui.windup,0);
    }
  }
});
test('a mob pack staggers tells and leaves a readable opening for the next attacker',()=>{
  const s=createGame();
  const pack=s.enemies.filter(e=>e.room===0);
  pack.forEach((e,i)=>Object.assign(e,{x:i-1,z:54.6,cooldown:0}));
  const ticks=[];
  for(let i=0;i<40;i++){
    step(s);
    for(const e of s.events)if(e.type==='windup'&&!e.major)ticks.push(i);
  }
  assert.equal(ticks.length,3);
  assert.ok(ticks[1]-ticks[0]>=10&&ticks[2]-ticks[1]>=10);
});

test('action time excludes exactly the requested stop ticks and ignores menu time',()=>{
  for(const n of [1,2,4,5]){
    const s=createGame();
    s.hitStop=n/60;
    frame(s,n);
    assert.equal(s.actionTick,0);
    assert.equal(s.tick,n);
    assert.equal(s.hitStop,0);
    frame(s,2);
    assert.equal(s.actionTick,2);
    s.mode='blessing';frame(s,3);
    assert.equal(s.actionTick,2);
    assert.equal(s.tick,n+2);
  }
});

test('finishers and counters interrupt the winding caster alone, even on its final tell tick',()=>{
  for(const riposte of [false,true]){
    for(const [kind,surface,breakable] of [
      ['grunt','bronze',true],['archer','spirit',true],['brute','stone',false],
      ['turtle','bronze',false],['fish','scale',false],['wing','feather',false],['kui','hide',false]
    ]){
      const s=createGame(),p=s.player;
      const foe=s.enemies.find(e=>e.kind===kind);
      s.enemies=[foe];
      if(kind==='kui')Object.assign(s,{power:1,phase:1});
      Object.assign(p,{x:foe.x,z:foe.z+foe.radius+1,combo:riposte?0:2,counter:riposte?.6:0,comboWindow:.6});
      Object.assign(foe,{hp:300,maxHp:300,cooldown:1.5});
      const delay=((riposte?4:9)+1)/60;
      foe.windup=foe.windupMax=delay;
      const target={kind:'circle',x:p.x,z:p.z,r:2,t:delay,duration:delay,damage:9,angle:0};
      s.hazards.push({...target,id:'hazard',source:foe.id},{...target,z:p.z+6,t:.6,duration:.8,id:'foreign',source:'storm'});
      step(s,{attack:true});
      frame(s,riposte?4:9);
      assert.equal(s.events.find(e=>e.type==='hit')?.surface,surface,kind);
      assert.equal(s.events.some(e=>e.type==='interrupt'&&e.id===foe.id&&e.riposte===riposte),breakable,kind);
      assert.equal(s.events.some(e=>e.type==='release'&&e.id===foe.id),!breakable,kind);
      assert.equal(s.events.some(e=>e.type==='surge'&&e.source===foe.id),!breakable,kind);
      assert.equal(p.hp,breakable?140:131,kind);
      assert.deepEqual(s.hazards.map(h=>h.id),['foreign']);
    }
  }
});

test('light blows leave a windup intact and a fatal blow cancels it just once',()=>{
  const s=createGame(),e=s.enemies.find(e=>e.room===0);
  s.enemies=[e];
  Object.assign(e,{x:0,z:54,windup:.65,windupMax:.65,cooldown:2});
  s.hazards.push({id:'pending',source:e.id,kind:'circle',x:0,z:56,r:2,t:.65,duration:.65,damage:10});
  step(s,{attack:true});
  frame(s,5);
  assert.ok(e.hit&&e.stun&&e.windup&&s.hazards.length===1);
  assert.ok(!s.events.some(e=>e.type==='interrupt'));
  frame(s,16);
  Object.assign(s.player,{combo:2,comboWindow:.4});
  step(s,{attack:true});
  frame(s,9);
  assert.equal(e.hp,0);
  assert.equal(s.hazards.length,0);
  assert.equal(s.events.filter(e=>e.type==='interrupt').length,1);
  assert.equal(s.events.filter(e=>e.type==='kill').length,1);
});

test('a counter chain pays once per successful sweep, caps bonus energy at six and expires in five playable seconds',()=>{
  const s=createGame(),p=s.player;
  s.storm=60;
  const pair=s.enemies.filter(e=>e.room===0).slice(0,2);
  s.enemies=pair;
  for(const e of pair)Object.assign(e,{hp:700,maxHp:700,cooldown:60});
  for(const [i,expected] of [1,2,3,4].entries()){
    p.energy=0;
    pair.forEach((e,k)=>Object.assign(e,{x:k*2-1,z:54}));
    s.hazards.push({id:'test'+i,kind:'circle',source:pair[0].id,x:0,z:56,r:2,t:1/60,duration:.8,damage:7});
    step(s,{x:i%2?-1:1,dodge:true});
    assert.equal(s.events.filter(e=>e.type==='perfect').length,1);
    step(s,{attack:true});
    frame(s,6);
    const impact=s.events.find(e=>e.type==='impact');
    const extra=Math.min(6,(expected-1)*3);
    assert.deepEqual([impact?.chain,impact?.bonus,impact?.hits],[expected,extra,2]);
    assert.equal(p.chain,expected);
    assert.equal(p.chainWindow,5);
    assert.equal(p.energy,24+27+2+extra);
    assert.equal(pair[0].hp,700-(i+1)*72);
    frame(s,5);
    assert.equal(p.chainWindow,5);
    if(i<3)frame(s,62);
  }
  frame(s,299);
  assert.equal(p.chain,4);
  step(s);
  assert.equal(p.chain,0);
  assert.equal(p.chainWindow,0);
});

test('a missed counter or damage breaks the chain; directional hurt follows the attack',()=>{
  for(const miss of [true,false]){
    const s=createGame(),p=s.player;
    s.enemies=[];
    Object.assign(p,{chain:2,chainWindow:3,counter:miss?.5:0,angle:Math.PI});
    if(miss){
      step(s,{attack:true});frame(s,4);
      assert.equal(p.energy,50);
    }else{
      s.hazards.push({id:'test',kind:'line',source:'mob7',x:-2,z:56,r:1,angle:Math.PI/2,length:4,t:1/60,duration:.8,damage:20});
      step(s);
      const hurt=s.events.find(e=>e.type==='hurt');
      assert.equal(hurt.source,'mob7');
      assert.equal(hurt.angle,Math.PI/2);
    }
    assert.equal(p.chain,0);
    assert.equal(p.chainWindow,0);
  }
});

test('only unspent chain energy reduces an active Surge cooldown, including a fractional final tick',()=>{
  for(const [energy,cd,bonus,refund] of [[0,1,6,0],[71,1,2,.08],[100,1,0,.12],[100,.12,0,.12],[100,.014,0,.014],[100,0,0,0]]){
    const s=createGame(),p=s.player,foe=s.enemies.find(e=>e.room===0);
    Object.assign(foe,{x:0,z:54});
    s.enemies=[foe];
    Object.assign(s,{maxChain:2,ripostes:2});
    Object.assign(p,{chain:2,chainWindow:4,counter:.45,energy,skillCd:cd+5/60});
    step(s,{attack:true});frame(s,4);
    const impact=s.events.find(e=>e.type==='impact');
    assert.equal(impact?.bonus,bonus);
    assert.ok(Math.abs(impact.refund-refund)<1e-8);
    assert.equal(p.energy,Math.min(100,energy+27+bonus));
    if(cd===refund)assert.equal(p.skillCd,0);
    else assert.ok(Math.abs(p.skillCd-(cd-refund))<1e-8);
  }
});

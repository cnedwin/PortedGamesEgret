// Real motor, first route, no teleport. Throw a deliberate slam over the
// first red lantern, after passive pickup has already retired the mesh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('../tools/egret-resolve.mjs', import.meta.url);
const {createGame}=await import('../src/sim.mjs');
const {lesson}=await import('../src/ui/first-run.mjs');
const idle={moveX:0,moveZ:0,jump:false,roll:false,slam:false};
const move={...idle,moveZ:-1};
function drop({rate=60,mode='lantern',slamAt=.635}={}){
  const game=createGame({mode,seed:7}),p=game.pandas[0],dt=1/rate;
  const dive=Math.round(rate*slamAt);
  for(let i=0;i<rate*2;i++){
    game.update(dt,{...move,jump:i>=Math.round(.2*rate)&&i<Math.round(.3*rate),slam:i===dive});
    if(i>=dive&&p.grounded)break;
  }
  assert.ok(p.grounded&&p.rebound>0,'landed and compressed');
  return {game,p,dt};
}
function tap({game,dt},input=move){
  game.update(dt,{...input,jump:true});
  game.update(dt,input);
}
const events=(game,type)=>game.events.filter(e=>e.type===type);

test('slam the ember then jump on impact to cross the next light at 20, 30 and 60 Hz',()=>{
  for(const rate of [20,30,60]){
    const flight=drop({rate}),{game,p,dt}=flight,r=game.lantern;
    const caught=game.events.findIndex(e=>e.type==='lantern');
    assert.ok(caught>=0&&caught<game.events.findIndex(e=>e.type==='slam'));
    assert.equal(p.lampReady,true);
    const {bonus}=r;
    tap(flight);
    assert.equal(r.leaps,1);
    assert.equal(r.bonus-bonus,60);
    assert.ok(!p.grounded&&p.motor.velocity[2]<-14&&p.motor.velocity[1]>9);
    assert.equal(events(game,'rebound').length,1);
    for(let i=0;i<rate*.62;i++)game.update(dt,move);
    assert.equal(r.links,1);
    assert.deepEqual(events(game,'lampLink').map(e=>e.points),[120]);
    assert.equal(r.score,r.bonus+game.kills*10);
    assert.ok(events(game,'lantern').length>=3);
  }
});

test('a second precision slam can relay to the end of the first string',()=>{
  for(const rate of [20,30,60]){
    const flight=drop({rate}),{game,p,dt}=flight,r=game.lantern;
    tap(flight);
    for(let i=0;i<rate&&!p.grounded;i++)game.update(dt,{...move,slam:p.z < -8.6 && !p.slamming});
    assert.ok(p.lampReady);
    assert.equal(r.links,1);
    assert.equal(r.count,4);
    tap(flight);
    for(let i=0;i<rate*.5;i++)game.update(dt,move);
    assert.equal(p.combo,2);
    assert.equal(r.leaps,2);
    assert.equal(r.links,2);
    assert.equal(r.chains,1);
    assert.equal(r.perfect,1);
  }
});

test('turning on compression sends the leap sideways, without target attraction or a free link',()=>{
  const flight=drop(),{game,p,dt}=flight;
  const side={...idle,moveX:1};
  tap(flight,side);
  assert.ok(p.motor.velocity[0]>16&&Math.abs(p.motor.velocity[2])<.01);
  for(let i=0;i<48;i++)game.update(dt,side);
  assert.ok(p.x>6&&Math.abs(p.z+3.7)<.4);
  assert.equal(game.lantern.leaps,1);assert.equal(game.lantern.links,0);
});

test('no steering, late jump, ordinary splash radius and classic mode never launch the directional leap',()=>{
  for(const kind of ['no jump','neutral','drift','late','miss','classic']){
    const flight=drop({mode:kind==='classic'?'classic':'lantern',slamAt:kind==='miss'?.4:.635});
    const {game,p,dt}=flight;
    if(kind==='late'||kind==='no jump')for(let i=0;i<20;i++)game.update(dt,idle);
    if(kind!=='no jump')tap(flight,kind==='neutral'?idle:kind==='drift'?{...idle,moveX:.19}:move);
    if(kind==='miss')assert.ok(events(game,'lantern').length,'ordinary slam still earned lights');
    assert.ok(p.speedNow<10);
    assert.equal(events(game,'lampLeap').length,0);
    assert.equal(events(game,'lampLink').length,0);
    if(kind==='neutral'||kind==='drift'||kind==='classic')assert.equal(p.combo,1);
  }
});

test('contextual leap hint retires after success, preserving early tutorials, drum hints and boss warnings',()=>{
  const p={tricks:{},grounded:true},run={chains:0,trail:[{gold:false}],count:0,leaps:0};
  const g={state:'play',t:1,lantern:run};
  assert.match(lesson(g,p,false,false,true),/WASD/);
  run.chains=2;
  assert.match(lesson(g,p,false,false,true),/空格/);
  assert.match(lesson(g,p,false,true,false),/B.*A/);
  assert.match(lesson(g,p,true,false,true),/下砸/);
  p.coach=true;assert.equal(lesson(g,p,true,false,true),'');
  p.coach=false;g.boss={};assert.equal(lesson(g,p,true,false,true),'');
  g.boss=null;run.leaps=1;assert.equal(lesson(g,p,true,false,true),'');
});

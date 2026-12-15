import test from 'node:test';
import assert from 'node:assert/strict';
import {localSession,bindEgs} from '../src/session.mjs';
test('button edges survive zero-step frames, are not replayed during catch-up',()=>{
  const inputs=[];
  const a=localSession({},(_,i)=>inputs.push(i));
  a.advance(.005,{dodge:true});
  assert.equal(inputs.length,0);
  a.advance(.045,{x:1});
  assert.equal(inputs.length,3);
  assert.deepEqual(inputs.map(i=>!!i.dodge),[true,false,false]);
});
test('30 60 and 120 fps produce the same 60 Hz gameplay',()=>{
 for (const fps of [30,60,120]){
   const s={ticks:0};
   const a=localSession(s,(st,i)=>{ if(i.attack)st.ticks++ });
   for(let f=0;f<fps;f++)a.advance(1/fps,{attack:true});
   assert.equal(s.ticks,60);
 }
});
test('room handover, stale frame rejection, explicit receipt retry, scope teardown',async()=>{
 const handlers=new Map(),seen=[],retry=[];
 const room={snapshot:{epoch:'1',seq:'5',matchId:'q',view:{n:1}},
   on(k,cb){handlers.set(k,cb);return ()=>handlers.delete(k)},
   retryCommand(id){retry.push(id)},dispose(){this.gone=true}};
 const session=bindEgs(room,{CHANGE:'change',STATE_CHANGE:'state'},v=>seen.push(v.n));
 for(const [epoch,seq,n] of [['1','4',2],['2','1',3],['1','9',4],['2','1',5]])handlers.get('change')({payload:{epoch,seq,matchId:'q',view:{n}}});
 assert.deepEqual(seen,[1,3]);
 await session.retryClaim('loot-1');assert.deepEqual(retry,['loot-1']);
 session.dispose();assert.equal(handlers.size,0);assert.ok(room.gone);
});
test('EGS reconnect forwards state changes without replaying combat or accepting another match',async()=>{
 const handlers=new Map(),sent=[],views=[],statuses=[];
 const events={CHANGE:'change',STATE_CHANGE:'status'};
 const room={
   snapshot:{matchId:'abc',epoch:'7',seq:'100',view:'local'},
   on(type,fn){handlers.set(type,fn);return ()=>handlers.delete(type)},
   sendCommand(...args){sent.push(args);return Promise.resolve({ok:true})},
   async reconnect(){
     handlers.get('status')({payload:'recovering'});
     for(const [matchId,epoch,seq,view] of [
       ['other','9','850','wrong room'],['abc','8','1','after'],['abc','8','1','duplicate'],
       ['abc','7','999','old'],['abc','8','2','current']
     ])handlers.get('change')({payload:{matchId,epoch,seq,view}});
   },
   dispose(){}
 };
 const session=bindEgs(room,events,view=>views.push(view),status=>statuses.push(status));
 await session.send('action',{dodge:true},'one');
 await session.reconnect();
 assert.deepEqual(sent,[['action',{dodge:true},{commandId:'one'}]]);
 assert.deepEqual(views,['local','after','current']);
 assert.deepEqual(statuses,['recovering']);
 session.dispose();session.dispose();
 assert.equal(handlers.size,0);
});
test('sub-tick movement, dodge flicks and aim do not lose their original direction on release',()=>{
  const inputs=[];
  const sim=localSession({},(_,i)=>inputs.push(i));
  sim.advance(.004,{x:1,z:0,dodge:true,attack:true,aimX:0,aimZ:-1});
  sim.advance(.036,{x:0,z:0});
  assert.equal(inputs.length,2);
  assert.equal(inputs[0].dodgeX,1);
  assert.equal(inputs[0].aimZ,-1);
  assert.equal(inputs[0].x,0);
  assert.equal(inputs[1].dodgeX,undefined);
  assert.equal(inputs[1].aimZ,undefined);
  sim.advance(.002,{dodgeX:0,dodgeZ:1});
  sim.advance(.015,{});
  assert.equal(inputs[2].dodgeZ,1);
  assert.ok(!inputs[2].dodge);
});

test('an old frozen v1 run resumes without replaying a counter or counting paused frames',async()=>{
  const {step,createGame}=await import('../src/sim/game.mjs');
  const {load,save}=await import('../src/saves.mjs');
  const storage={getItem(){return this.v},setItem(_,v){this.v=v}};
  const old=createGame(17);
  old.tick=33;old.time=.55;old.hitStop=2/60;
  for(const key of ['actionTick','maxChain','ripostes','newBest'])delete old[key];
  delete old.player.chain;delete old.player.chainWindow;
  assert.ok(save(storage,old,{}));
  const s=load(storage).state,player=s.player;
  const sim=localSession(s,step);
  sim.advance(1/60,{});
  assert.deepEqual([s.tick,s.actionTick,s.maxChain,s.ripostes,player.chain,player.chainWindow],[34,33,0,0,0,0]);
  sim.advance(1/60,{});
  Object.assign(s.enemies.find(e=>e.room===0),{x:0,z:54});
  s.hazards.push({source:'storm',id:'storm',kind:'circle',r:1.25,x:0,z:56,t:.01,duration:.8,angle:0,length:0,damage:9});
  sim.advance(1/60,{x:1,dodge:true});
  sim.advance(1/60,{attack:true});
  assert.ok(save(storage,s,{}));
  const restored=load(storage).state;
  const next=localSession(restored,step);
  const cues=[];
  for(let i=0;i<60;i++){
    sim.advance(1/60,{});
    next.advance(1/60,{},events=>cues.push(...events));
  }
  assert.deepEqual(restored,s);
  assert.equal(cues.filter(e=>e.type==='impact'&&e.chain===1).length,1);
  assert.equal(restored.maxChain,1);
  assert.equal(restored.ripostes,1);
  assert.equal(restored.player.chain,1);
  assert.ok(save(storage,restored,{}));
  assert.deepEqual(load(storage).state,{...restored,events:[]});
});

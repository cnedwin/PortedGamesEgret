import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';
import { createGame } from '../src/sim/game.mjs';
import { createTrial,stepTrial } from '../src/sim/trial.mjs';

test('World3D warning transforms follow the simulation, with bounded combat bursts and full scene teardown', async () => {
  const { Scene3D }=await import('@egret/engine/world3d');
  const { createEffects }=await import('../src/effects.mjs');
  for(const low of [true,false]){
    const s=createGame(32);
    const scene=new Scene3D();
    const effects=createEffects(scene,{low});
    const root=scene.children.at(-1);
    s.hazards=[
      {kind:'line',x:1,z:54,length:8,r:1.2,t:.4,duration:.8,angle:Math.PI*.5},
      {kind:'ring',x:1,z:54,r:4,t:.32,duration:1},
      {kind:'circle',x:4,z:55,r:2,t:.5,duration:1},
    ];
    const before=structuredClone(s);
    effects.update(s,.016,{title:true});
    assert.equal(root.visible,false);
    for(const type of ['chest','skill','kill','thunder','heal','hurt','perfect']){
      effects.emit({x:0,z:56,type,r:6});
    }
    effects.update(s,.016);
    const draws=root.children.filter(n=>n.isInstanced);
    const warning=draws.find(x=>x.name==='danger');
    assert.equal(warning.count,3);
    const m=warning.instanceMatrices;
    // The line includes the same foot margin at the sides, front and back
    // as contains(). A stationary player just beyond the rim is safe.
    assert.ok(Math.abs(m[12]-4.95)<1e-5);
    assert.ok(Math.abs(Math.hypot(m[0],m[2])-1.45)<1e-5);
    assert.ok(Math.abs(Math.hypot(m[8],m[10])-4.4)<1e-5);
    assert.ok(Math.abs(m[32]-2.18)<1e-5);
    assert.equal(warning.instanceMatrices[14],54);
    for(const mesh of draws){
      if(mesh.name==='jade-facets')assert.equal(mesh.count,0);
      else assert.ok(mesh.count>0&&mesh.count<=mesh.capacity);
      assert.ok(mesh.instanceMatrices.every(Number.isFinite));
    }
    for(let i=0;i<130;i++)effects.update(s,.016);
    assert.deepEqual(s,before);
    // Only the three pairs of footing strokes persist under an active tell.
    assert.equal(draws.find(x=>x.name==='filaments').count,6);
    effects.update({...s,hazards:[]},.016);
    assert.equal(draws.find(x=>x.name==='filaments').count,0);
    const water=draws.find(x=>x.name==='ripples');
    assert.equal(water.count,0);
    s.player.moving=true;
    s.player.x+=1.6;
    effects.update(s,.016);
    assert.ok(water.count>0);
    for(let i=0;i<500;i++)effects.emit({type:'surge',kind:'ring',x:1,z:54,r:5});
    effects.update(s,.016);
    assert.ok(water.count<=water.capacity);
    effects.update(s,.016,{title:true});
    assert.equal(water.count,0);
    effects.dispose();
    effects.dispose();
    assert.ok(!scene.children.includes(root));
  }
});

test('imminent tell renders over later threats and disappears with the interrupted cast',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  const scene=new Scene3D(),s=createGame(32),effects=createEffects(scene,{low:true});
  const warnings=scene.children.at(-1).children.find(n=>n.name==='danger');
  s.hazards=[
    {kind:'circle',source:'mob4',x:1,z:56,r:1.2,t:.09,duration:.6},
    {kind:'circle',source:'storm',x:2,z:56,r:2,t:.8,duration:.95,lightning:true},
  ];
  effects.update(s,.016);
  assert.equal(warnings.count,2);
  assert.equal(warnings.instanceMatrices[12],2);
  assert.equal(warnings.instanceMatrices[28],1);
  assert.equal(s.hazards[0].source,'mob4');
  effects.emit({type:'interrupt',x:1,z:56,kind:'archer',id:'mob4',angle:0});
  s.hazards.shift();
  effects.update(s,.016);
  assert.equal(warnings.count,1);
  assert.equal(warnings.instanceMatrices[12],2);
  effects.dispose();
});

test('surface responses, charged counters and player feedback share bounded batches on both tiers',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  for(const low of [true,false]){
    const scene=new Scene3D(),s=createGame(23),effects=createEffects(scene,{low});
    const draws=scene.children.at(-1).children.filter(n=>n.isInstanced);
    const stream=draws.find(n=>n.name==='filaments');
    assert.equal(draws.length,5);
    assert.equal(draws.find(n=>n.name==='jade-facets').count,0);
    const responses=new Set();
    for(const surface of ['bronze','stone','spirit','feather','scale','hide']){
      effects.emit({type:'hit',surface,x:0,z:55,radius:1.6,angle:Math.PI,combo:2});
      effects.update(s,.016);
      assert.ok(stream.count>0);
      responses.add([...stream.instanceColors.slice(0,3)].join('/'));
      effects.update(s,1);
    }
    assert.equal(responses.size,6);
    let previous=0;
    for(const chain of [1,2,3]){
      effects.emit({type:'impact',x:0,z:56,combo:3,riposte:true,chain,angle:0});
      effects.update(s,.016);
      if(chain>1)assert.ok(stream.count>previous);
      previous=stream.count;
      effects.update(s,1);
    }
    s.player.attack=.2;
    effects.update(s,.016);
    assert.ok(stream.count>0);
    for(let j=0;j<150;j++)effects.emit({type:'skill',x:0,z:56,r:7});
    effects.update(s,.016);
    for(const mesh of draws){
      assert.ok(mesh.count<=mesh.capacity);
      assert.ok(mesh.instanceMatrices.every(Number.isFinite));
      assert.ok(mesh.instanceColors.every(Number.isFinite));
    }
    s.player.attack=0;
    effects.update(s,1);
    assert.equal(stream.count,0);
    effects.dispose();
  }
});

test('the world tints beneath the HUD once per impact and respects reduced motion',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  const scene=new Scene3D(),s=createGame(22),fx=createEffects(scene,{low:true});
  const pulse=scene.getObjectByName('Thunder light');
  const hit={flash:.13,flashColor:0xa1e7ff};
  fx.update(s,.016,hit);
  assert.ok(pulse.visible&&pulse.material.screenSpace);
  assert.equal(pulse.material.opacity,.13);
  assert.equal(pulse.autoUpdate,false);
  fx.update(s,.016);
  assert.equal(pulse.visible,false);
  s.player.hp=12;
  fx.update(s,.016);
  assert.ok(pulse.visible&&pulse.material.opacity<.1);
  for(const extra of [{quiet:true},{title:true}]){
    fx.update(s,.016,{...hit,...extra});assert.equal(pulse.visible,false);
  }
  fx.dispose();
  assert.ok(pulse.material.isDisposed&&pulse.texture.isDisposed);
});

test('milestone light follows the player, stays under warnings and clears on the title',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  const scene=new Scene3D(),s=createGame(722),fx=createEffects(scene,{low:true});
  const facets=scene.getObjectByName('jade-facets'),warnings=scene.getObjectByName('danger');
  const {x,z}=s.player;
  s.hazards=[{kind:'circle',t:.05,duration:.86,r:3,x,z}];
  assert.ok(facets.renderOrder<warnings.renderOrder);
  for(const [level,n] of [[2,2],[10,3],[15,4],[35,6],[45,8],[60,8]]){
    fx.emit({type:'levelup',x,z,level});
    fx.update(s,.1);
    assert.equal(facets.count,n);
    assert.equal(warnings.count,1);
  }
  fx.emit({type:'levelup',x,z,fromLevel:33,level:38});
  fx.update(s,.15);
  assert.equal(facets.count,6);
  const colors=new Set();
  for(let job=1;job<=6;job++){
    fx.emit({type:'promotion',x,z,job});
    fx.update(s,.16);
    assert.equal(facets.count,job<3?4:6);
    colors.add(facets.instanceColors.slice(4,7).join());
  }
  assert.equal(colors.size,6);
  const previousX=facets.instanceMatrices[12];
  s.player.x+=2;
  fx.update(s,0);
  assert.ok(Math.abs(facets.instanceMatrices[12]-previousX-2)<.0001);
  fx.update(s,0,{title:true});
  fx.update(s,.16);
  assert.equal(facets.count,0);
  fx.dispose();
  assert.ok(facets.geometry.isDisposed);
});

test('all four trial techniques respect hit stop, casting windows and the instance budgets',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  for(const low of [true,false]){
    const scene=new Scene3D(),fx=createEffects(scene,{low});
    const facets=scene.getObjectByName('jade-facets'),filaments=scene.getObjectByName('filaments');
    const signatures=new Set();
    for(const job of [3,4,5,6]){
      const s=createTrial(job);
      let frozen,impacts=0;
      for(let i=0;i<140;i++){
        stepTrial(s,{ultimate:i===0});
        for(const e of s.events){
          fx.emit(e);
          if(e.type==='hit'&&e.ultimate===job)impacts++;
        }
        fx.update(s,1/60);
        assert.ok(facets.count<=32&&filaments.count<=filaments.capacity);
        if(i===0){
          assert.ok(facets.count>0);
          frozen=facets.instanceMatrices.slice();
          signatures.add(facets.instanceColors.slice(0,3).join());
        }else if(i===1){
          assert.deepEqual(facets.instanceMatrices,frozen);
        }
        if(i===72)assert.equal(facets.count,job===4?8:0);
      }
      assert.equal(impacts,job===6?4:1);
      assert.equal(facets.count,0);
      for(const mesh of [facets,filaments]){
        assert.ok(mesh.instanceMatrices.every(Number.isFinite));
        assert.ok(mesh.instanceColors.every(Number.isFinite));
      }
      fx.update(s,0,{title:true});
    }
    assert.equal(signatures.size,4);
    fx.dispose();
  }
});

test('a resumed ultimate restores the remaining pose with little motion and no extra flashes',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  const scene=new Scene3D(),fx=createEffects(scene,{low:true,reduced:true});
  const s=createTrial(6),facets=scene.getObjectByName('jade-facets');
  s.player.ultimate=.53;
  const before=structuredClone(s);
  fx.update(s,.02,{flash:.14});
  assert.deepEqual(s,before);
  assert.ok(facets.count>0);
  assert.equal(scene.getObjectByName('Thunder light').visible,false);
  const poses=facets.instanceMatrices.slice();
  s.player.ultimate=.25;
  fx.update(s,.28);
  assert.deepEqual(facets.instanceMatrices,poses);
  s.player.ultimate=0;
  fx.update(s,1);
  assert.equal(facets.count,0);
  fx.dispose();
});

test('ultimate lighting retasks one existing lamp and stays calm in reduced motion',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEnvironment}=await import('../src/environment.mjs');
  for(const reduced of [true,false]){
    const scene=new Scene3D(),env=createEnvironment(scene,{low:true,reduced});
    const root=scene.getObjectByName('Liubo');
    const lamps=()=>root.children.filter(n=>n.lightType==='point');
    const lamp=lamps()[0],colors=new Set(),s=createGame(41),{x,z}=s.player;
    for(const job of [3,4,5,6]){
      env.emit({type:'ultimate',x,z,job});
      env.update(s,0,{x,z});
      colors.add(lamp.color.join());
      env.update(s,1,{x,z});
    }
    assert.equal(colors.size,reduced?1:4);
    assert.equal(lamps().length,1);
    env.dispose();
  }
});

test('contact glints sit on the near side and reverse with the incoming swing',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  for(const low of [true,false]){
    const scene=new Scene3D(),s=createGame(722),fx=createEffects(scene,{low});
    const lines=scene.getObjectByName('filaments');
    const hit={type:'hit',surface:'bronze',x:1,z:56,radius:1,combo:1};
    for(const side of [-1,1]){
      fx.emit({...hit,angle:side*Math.PI*.5});
      fx.update(s,.016);
      const m=lines.instanceMatrices;
      assert.ok((1-m[12])*side>.8&&m[6]*side<0);
      const lightCount=lines.count;
      fx.update(s,1);
      fx.emit({...hit,angle:side*Math.PI*.5,combo:3,riposte:true});
      fx.update(s,.071);
      assert.ok(lines.count>lightCount);
      fx.update(s,1);
      assert.equal(lines.count,0);
    }
    fx.dispose();
  }
});

test('linked bolts travel in order and player seals recede under active warnings',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  for(const low of [true,false]){
    const scene=new Scene3D(),s=createGame(722),fx=createEffects(scene,{low});
    const lines=scene.getObjectByName('filaments'),water=scene.getObjectByName('ripples');
    for(const x of [4,-4]){
      fx.emit({type:'thunder',fromX:0,fromZ:56,x,z:56,id:x});
      fx.emit({type:'hit',lightning:true,x,z:56,id:x});
    }
    fx.update(s,.015);
    assert.equal(lines.count,0);
    fx.update(s,.014);
    assert.ok(lines.count>0);
    for(let i=0;i<lines.count;i++)assert.ok(lines.instanceMatrices[i*16+12]>0);
    assert.equal(water.count,0);
    fx.update(s,.081);
    assert.equal(water.count,1);
    fx.update(s,0);
    assert.equal(water.count,1);
    fx.update(s,.026);
    assert.equal(water.count,2);
    fx.update(s,1);
    fx.emit({type:'skill',x:0,z:56,r:6});
    fx.update(s,.1);
    const seals=scene.getObjectByName('seals'),alpha=()=>seals.instanceColors[seals.count*4-1];
    const normal=alpha();
    s.hazards=[{kind:'circle',x:0,z:56,r:3,t:.2,duration:.6}];
    fx.update(s,0);
    assert.ok(alpha()>0&&alpha()<normal*.7);
    assert.equal(scene.getObjectByName('danger').count,1);
    fx.dispose();
  }
});

test('a grounded pool uses the dash clock, shows actual range and never covers the last tell',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  for(const low of [true,false]){
    const scene=new Scene3D(),fx=createEffects(scene,{low}),s=createTrial(6,true);
    const warnings=scene.getObjectByName('danger'),water=scene.getObjectByName('ripples');
    const lines=scene.getObjectByName('filaments'),p=s.player;
    s.hazards=[{kind:'circle',x:p.x,z:p.z,r:2.7,t:.16,duration:.84,source:'kui',lightning:true}];
    fx.update(s,.01);
    assert.equal(warnings.instanceColors[2],1);
    assert.ok(warnings.renderOrder>water.renderOrder);
    assert.equal(lines.count,6);
    fx.update(s,0,{cover:.02});
    assert.equal(lines.count,0);
    const k=s.enemies[0];
    k.windup=.16;k.windupMax=.84;
    fx.update(s,0,{cover:.02});
    assert.ok(lines.count>0);
    k.windup=0;
    p.counter=.52;p.relay={x:p.x,z:p.z,r:4.8};
    fx.update(s,.016);
    assert.ok(Math.abs(water.instanceMatrices[0]-p.relay.r)<1e-5);
    const color=water.instanceColors.slice(0,4);
    fx.update(s,.12);
    assert.deepEqual(water.instanceColors.slice(0,4),color);
    p.x+=5;
    fx.update(s,0);
    assert.ok(water.instanceColors[1]<color[1]);
    p.counter=0;
    fx.update(s,0);
    assert.equal(water.count,0);
    assert.equal(warnings.count,1);
    fx.dispose();
  }
});

test('a dense set of warnings quiets player techniques but keeps the nearest deadline fully legible',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  const scene=new Scene3D(),fx=createEffects(scene,{low:true}),s=createTrial(4);
  const warnings=scene.getObjectByName('danger'),facets=scene.getObjectByName('jade-facets');
  s.player.ultimate=.53;
  fx.update(s,0);
  const normal=facets.instanceColors[3];
  assert.ok(normal>0);
  s.hazards=[.05,.86,.61].map((t,i)=>({kind:'circle',x:i,z:-38,r:2,t,duration:1}));
  fx.update(s,0);
  assert.ok(facets.instanceColors[3]<normal*.5);
  assert.equal(warnings.count,3);
  assert.equal(warnings.instanceMatrices[44],0);
  assert.ok(warnings.instanceColors[11]>.4);
  fx.dispose();
});

test('retrying a failed hunt or a completed trial clears frozen particle and water instances',async()=>{
  const { Scene3D }=await import('@egret/engine/world3d');
  const { createEffects }=await import('../src/effects.mjs');
  const { createHunt }=await import('../src/sim/hunt.mjs');
  for(const low of [true,false])for(const mode of ['huntLoss','trialLoss','trialWin']){
    const game=()=>mode==='huntLoss'?createHunt(3):createTrial(3);
    const scene=new Scene3D(),fx=createEffects(scene,{low}),s=game();
    const draws=scene.children.at(-1).children.filter(n=>['filaments','ripples'].includes(n.name));
    const counts=()=>draws.map(m=>m.count);
    fx.update(s,1/60);
    const normal=counts();
    fx.emit({type:'hurt',x:s.player.x,z:s.player.z});
    fx.update(s,1/60);
    assert.notDeepEqual(counts(),normal);
    s.mode=mode;fx.update(s,0,{quiet:true});
    fx.update(game(),1/60);
    assert.deepEqual(counts(),normal,mode);
    fx.dispose();
  }
});

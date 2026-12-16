import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

register('../vendor/node-resolve.mjs', import.meta.url);
const { Scene3D, disposeSubtree3D, createWater3D } = await import('@egret/engine/world3d');
const { createView, bowlingVisibility } = await import('../src/view.mjs');
const { createFestival } = await import('../src/festival.mjs');
const { createWind } = await import('../src/wind.mjs');
const { createIslandGeometry, groundHeight, ISLAND } = await import('../src/island.mjs');
const { createGame } = await import('../src/sim.mjs');
const { FESTIVAL } = await import('../src/lantern-run.mjs');

test('the garden keeps every collision triangle and repeated attachment does not repaint or allocate a second floor',()=>{
  const scene=new Scene3D(), view=createView(scene,{reflectionSize:0}), mesh=createIslandGeometry();
  const pos=mesh.getAttribute('position').data.slice(), faces=mesh.index.data.slice();
  view.attachIsland(mesh);
  const colors=mesh.getAttribute('color').data.slice();
  const ground=scene.children.find(n=>n.geometry===mesh);
  const map=ground.material.map;
  view.attachIsland(mesh);
  assert.equal(scene.children.filter(n=>n.geometry===mesh).length,1);
  assert.equal(ground.material.map,map);
  assert.deepEqual(mesh.getAttribute('position').data,pos);
  assert.deepEqual(mesh.index.data,faces);
  assert.deepEqual(mesh.getAttribute('color').data,colors);
  assert.ok(map.source.data.every(v=>v>40),'no bright paint wraps around a byte into a dark speck');
});

test('the architecture is static, barges follow native waves and the scenery releases its resources with the scene',()=>{
  const scene=new Scene3D(), sea=createWater3D({reflectionSize:0});
  sea.setPosition(0,ISLAND.sea,0);
  scene.addChild(sea);
  const world=createFestival(scene,createWind(),sea);
  const node=name=>scene.children.find(n=>n.name===name);
  const bridge=node('Moon bridge and waterside pavilions'), boats=node('Lantern barges');
  const blossoms=node('Falling peach petals'),grove=node('Peach and bamboo islets');
  const version=bridge.geometry.version, first=boats.instanceMatrices.slice();
  const groveVersion=grove.instanceVersion;
  sea.update(.25);world.update(.25,.25);
  assert.equal(bridge.geometry.version,version);
  assert.equal(grove.instanceVersion,groveVersion);
  assert.equal(blossoms.layers,2);
  assert.notDeepEqual(boats.instanceMatrices,first);
  const m=boats.instanceMatrices;
  for(let j=0;j<boats.count;j++){
    const i=j*16+12;
    assert.ok(Math.abs(m[i+1]+.075-sea.heightAt(m[i],m[i+2]))<1e-5);
  }
  const paused=blossoms.instanceVersion;
  world.update(.25,0);
  assert.equal(blossoms.instanceVersion,paused);
  disposeSubtree3D(scene);
  for(const n of [bridge,boats,blossoms,grove]){
    assert.ok(n.geometry.isDisposed && n.material.isDisposed);
  }
});

test('a low camera protects the panda from friendly bowling occlusion, preserving the physical ball',()=>{
  const shot=Object.freeze({x:0,y:1,z:4,r:.85}), player={x:0,y:0,z:0};
  assert.equal(bowlingVisibility(shot,player,[0,1,8]),0);
  assert.equal(bowlingVisibility(shot,player,[8,1,0]),1);
  assert.equal(bowlingVisibility(shot,player,[0,1,-8]),1);
  assert.equal(bowlingVisibility(shot,player,[0,8,8]),1);
});

test('five real pickups drive two bounded streams and broadcast the scoring burst, then both streams stop in campaign',()=>{
  const scene=new Scene3D(), view=createView(scene,{reflectionSize:0,jelly:false});
  const geometry=createIslandGeometry();
  view.attachIsland(geometry);
  const options={party:[{skin:0,human:true}],seed:7,islandGeometry:geometry};
  const rush=()=>scene.children.filter(n=>n.name?.startsWith('Rush '));
  assert.equal(rush().length,0);
  const game=createGame({...options,mode:'lantern'});
  view.attach(game);
  const input={moveX:0,moveZ:-1,jump:false,roll:false,slam:false};
  const events=[];
  for(let i=0;i<240&&game.lantern.chains===0;i++){
    game.update(1/60,input);
    events.push(...game.events);
    view.consume(game.events);game.events.length=0;
    view.update(1/60,game);
    const trail=game.lantern.trail;
    const lamps=rush();
    assert.equal(lamps.length,2);
    for(const n of lamps) {
      assert.equal(n.capacity,FESTIVAL.length);
      assert.equal(n.count,trail.length);
      assert.equal(n.castShadow,false);
      assert.equal(n.layers,2);
      trail.forEach((lamp,k)=>{
        const at=k*16+12;
        assert.ok(Math.abs(lamp.x-n.instanceMatrices[at])<1e-5);
        assert.ok(Math.abs(lamp.z-n.instanceMatrices[at+2])<1e-5);
        assert.ok(n.instanceMatrices[at+1]>lamp.y);
      });
    }
  }
  assert.equal(events.filter(e=>e.type==='lantern').length,FESTIVAL.length);
  assert.ok(events.some(e=>e.type==='festival'));
  const pulse=events.find(e=>e.type==='lanternPulse');
  assert.ok(pulse && view.rings.some(r=>r.mesh.visible && r.to===pulse.radius));
  for(let i=0;i<13;i++)view.update(1/60,game);
  const wave=view.rings.find(r=>r.mesh.visible&&r.to===pulse.radius);
  const vertices=wave.mesh.geometry.getAttribute('position').data;
  const center=wave.mesh.position, radius=wave.mesh.scale[0];
  for(let i=0;i<vertices.length;i+=3){
    const x=center[0]+vertices[i]*radius, z=center[2]-vertices[i+1]*radius;
    const y=center[1]+vertices[i+2]*radius;
    assert.ok(Math.abs(y-Math.max(ISLAND.sea,groundHeight(x,z))-.13)<1e-5);
  }
  view.attach(createGame(options));
  assert.ok(rush().every(n=>n.count===0));
  assert.ok(view.rings.every(r=>!r.mesh.visible));
});

test('real drum and triple rebound light the route, draw a bounded sash and retire on restart',()=>{
  const scene=new Scene3D(), view=createView(scene,{reflectionSize:0,jelly:true});
  const geometry=createIslandGeometry();
  view.attachIsland(geometry);
  const options={party:[{skin:0,human:true}],seed:7,islandGeometry:geometry};
  const game=createGame({...options,mode:'lantern'}), p=game.pandas[0];
  const node=name=>scene.children.find(n=>n.name===name);
  view.attach(game);
  let drumSeen=false, launched=false, tail;
  for(let frame=0;frame<520;frame++){
    while(game.waitingForChoice())assert.ok(game.choose(p.index,0));
    const a=game.lantern.trail[0];
    const dx=a?a.x-p.x:0, dz=a?a.z-p.z:0, d=Math.max(.01,Math.hypot(dx,dz));
    game.update(1/30,{moveX:dx/d,moveZ:dz/d,jump:p.rebound>.117,roll:false,slam:false});
    launched ||= game.events.some(e=>e.type==='rebound'&&e.drum);
    view.consume(game.events);
    game.events.length=0;
    view.update(1/30,game);
    const drum=node('Gold star spring drum'), target=game.lantern.drum;
    assert.equal(drum?.count??0,Number(!!target));
    if(target){
      drumSeen=true;
      assert.ok(target.gold && game.lantern.trail.includes(target));
      const m=drum.instanceMatrices;
      assert.ok(Math.abs(m[12]-target.x)<.0001&&Math.abs(m[14]-target.z)<.0001);
      assert.equal(drum.layers,2);
    }
    const candy=node('Sugar star relay');
    assert.ok(candy && candy.count<=112 && !candy.castShadow);
    tail=node('Rainbow rebound silk');
    if(tail?.visible)break;
  }
  assert.ok(drumSeen&&launched&&tail?.visible&&p.bestCombo>=3);
  const pos=tail.geometry.getAttribute('position');
  assert.equal(pos.count,32*7);
  assert.ok(pos.data.every(Number.isFinite));
  const held=pos.data.slice();
  view.update(0,game);
  assert.deepEqual(held,pos.data);
  view.attach(createGame(options));
  assert.equal(tail.visible,false);
  assert.equal(node('Sugar star relay').count,0);
  assert.equal(node('Gold star spring drum').count,0);
  disposeSubtree3D(scene);
  assert.ok(tail.geometry.isDisposed&&tail.material.isDisposed);
});

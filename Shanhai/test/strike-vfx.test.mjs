import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import {createGame} from '../src/sim/game.mjs';

const {Scene3D}=await import('@egret/engine/world3d');
const {createEffects}=await import('../src/effects.mjs');

function setup(t,options){
  const s=createGame(722),scene=new Scene3D(),fx=createEffects(scene,options);
  t.after(()=>fx.dispose());
  const lines=scene.getObjectByName('filaments');
  // Undo the soft end caps of the billboard to recover both world points.
  const end=(i,sign)=>[0,1,2].map(k=>{
    const m=lines.instanceMatrices,b=i*16+k;
    return m[b+12]+sign*m[b+4]/2.3;
  });
  return {s,lines,end,emit:fx.emit,tick:dt=>fx.update(s,dt)};
}

test('ranged trails touch their own entrance wound, including an orthogonal chain hop',t=>{
  for(const low of [false,true])for(const reduced of [false,true])for(const [index,kind] of ['shot','arc','spirit'].entries()){
    const {s,lines,end,emit,tick}=setup(t,{low,reduced});
    const target={x:5,z:51,id:'foe',origin:index+1};
    const orbit={...target,type:'orbit',kind,r:.87,fromX:0,fromZ:51,beat:2};
    const hit={...target,type:'hit',surface:'hide',radius:1.5,combo:2,angle:Math.PI};
    const before=structuredClone(s);
    emit(Object.freeze(orbit));emit(Object.freeze(hit));tick(.015);
    const point=[5-.89*1.5,1.69,51];
    const near=p=>p.every((v,k)=>Math.abs(v-point[k])<.0001);
    const paths=Array.from({length:lines.count},(_,i)=>near(end(i,kind==='spirit'?-1:1)));
    assert.ok(paths.includes(true),kind+' '+low+' '+reduced);
    // A path's material hit and spark fragments stay on that same face.
    assert.ok(Math.abs(lines.instanceMatrices[12]-point[0])<.16);
    assert.deepEqual(s,before);
    tick(1);assert.equal(lines.count,0);
  }
});

test('a missing or out-of-order contact leaves no ghost weapon trail',t=>{
  const {lines,emit,tick}=setup(t,{low:true});
  const orbit={type:'orbit',id:7,origin:1,kind:'shot',x:7,z:56,fromX:0,fromZ:56,r:1};
  emit(orbit);tick(.016);
  assert.equal(lines.count,0);
  emit(orbit);emit({...orbit,type:'hit',id:8,lightning:true});tick(.016);
  for(let i=0;i<lines.count;i++)assert.ok(lines.instanceMatrices[i*16+12]>6.5);
  tick(1);assert.equal(lines.count,0);
});

test('class pulses dim beneath warnings without losing their leaf profile or adding a batch',t=>{
  for(const low of [true,false]){
    const {s,lines,emit,tick}=setup(t,{low});
    emit({type:'orbit',kind:'pulse',origin:3,r:7,x:0,z:56});
    tick(.04);
    const count=lines.count,alpha=lines.instanceColors[3];
    assert.equal(count,low?4:6);
    assert.ok(alpha>4);
    s.hazards.push({kind:'circle',t:.1,duration:1,r:2,x:0,z:56});
    tick(0);
    const dim=lines.instanceColors[(lines.count-count)*4+3];
    assert.ok(dim>4&&dim<alpha);
    tick(1);
    assert.equal(lines.count,6);
  }
});

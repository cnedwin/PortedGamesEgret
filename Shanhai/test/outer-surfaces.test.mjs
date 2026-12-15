import {test} from 'node:test';
import assert from 'node:assert/strict';
await import('../vendor/node-register.mjs');
const {frontierLight}=await import('../src/land/frontier-light.mjs');
const {createEnvironment}=await import('../src/environment.mjs');
const {Scene3D}=await import('@egret/engine/world3d');
import {laterKeys} from '../src/sim/realms.mjs';
import {createGame} from '../src/sim/game.mjs';

test('relief and water stay in the shared passes; swapping a realm never reuses other uniforms',()=>{
  const base=frontierLight(4);
  for(let n=4;n<=10;n++){
    const set=frontierLight(n);
    assert.deepEqual(Object.keys(set),['stone','water','air']);
    for(const [k,m] of Object.entries(set)){
      const {key,glsl,uniforms}=m.shader;
      assert.equal(key,base[k].shader.key);
      assert.equal(glsl,base[k].shader.glsl);
      assert.notEqual(uniforms,base[k].shader.uniforms);
      assert.equal(uniforms[6],n);
      assert.ok(!m.map);
    }
  }
  const surface=base.stone.shader.glsl;
  // A world-space edge light also works in the native material translator,
  // which does not implement the WebGL derivative spellings.
  assert.match(surface,/vec3 splitRock/);
  assert.doesNotMatch(surface,/dFdx|dFdy|sampler2D|float net=ink/);
});

for(const low of [false,true])test('sluice, alarm and lighting reach all outer surfaces at '+(low?'touch':'desktop')+' detail',()=>{
  const scene=new Scene3D(),env=createEnvironment(scene,{low});
  try{
    for(const n of [6,9,8,10,4,5,7,6]){
      const s=createGame(722,{clears:10,...Object.fromEntries(laterKeys.map(k=>[k,1]))},n);
      s.drained=false;s.hazards=[];
      env.update(s,.1,s.player);
      const materials=new Map();
      scene.traverse(o=>{
        const shader=o.material?.shader;
        if(shader?.key.startsWith('realm-'))materials.set(shader.key,shader.uniforms);
      });
      assert.ok(materials.has('realm-stone')&&materials.has('realm-basin'));
      for(const u of materials.values()){
        assert.equal(u[6],n);
        assert.equal(u[5],0);
        assert.equal(u[1],0);
      }
      s.drained=true;s.hazards=[{source:'kui',palace:true,exit:4}];
      env.update(s,.25,s.player);
      for(const u of materials.values()){
        assert.equal(u[6],n);
        assert.equal(u[1],1);
        assert.ok(u[5]>0&&u[5]<1);
        assert.ok(u.every(Number.isFinite));
      }
      if(n===8)assert.equal(materials.get('realm-stone')[8],4);
    }
  }finally{env.dispose()}
});

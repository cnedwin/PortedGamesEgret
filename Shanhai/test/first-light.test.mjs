import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createGame} from '../src/sim/game.mjs';
import '../vendor/node-register.mjs';

const {Scene3D,loadGltf3D,createGradientCubeTexture3D}=await import('@egret/engine/world3d');
const {createEnvironment}=await import('../src/environment.mjs');
const {createEffects}=await import('../src/effects.mjs');
const {creatureTemplate,creatureSkin}=await import('../src/actors/creatures.mjs');
const {prepareVisible}=await import('../src/first-light.mjs');

for(const low of [false,true]){
  test('the opening links shore and first warning but skips hidden subtrees, low='+low,async()=>{
    const scene=new Scene3D(),s=createGame(722);
    scene.environment=createGradientCubeTexture3D([117,167,214],[196,157,121],[29,42,55],8);
    const first=s.objects[0];
    const coast=createEnvironment(scene,{low}),fx=createEffects(scene,{low,firstMonument:first});
    const renderer={shadowsEnabled:!low,preparePrograms:async requests=>requests};
    try{
      coast.update(s,0,{x:0,z:56,title:true});
      const requests=await prepareVisible(renderer,scene);
      const colors=requests.filter(r=>!r.pass),shadows=requests.filter(r=>r.pass==='shadow');
      const keys=colors.map(r=>r.material.shader?.key);
      for(const key of ['liubo-stone','liubo-sea','liubo-sky','liubo-danger'])
        assert.ok(keys.includes(key),key);
      assert.equal(shadows.length>0,!low);
      assert.ok(shadows.every(r=>r.mesh.castShadow));
      assert.ok(colors.every(r=>r.fog&&r.environment&&r.receiveShadows===(!low&&r.mesh.receiveShadow)));
      assert.equal(keys[0],'liubo-stone');
      const base=colors.find(r=>r.mesh.name===first.id+' · base');
      const seal=colors.find(r=>r.mesh.name===first.id+' · disc');
      assert.ok(base&&seal);
      assert.equal(base.receiveShadows,!low);
      fx.update(s,0,{title:true});
      const hidden=await prepareVisible(renderer,scene);
      assert.equal(hidden.some(r=>r.material.shader?.key==='liubo-danger'),false);
      assert.ok(hidden.every(r=>r.mesh!==base.mesh&&r.mesh!==seal.mesh));
      first.active=true;
      s.player.x=first.x;s.player.z=first.z;
      fx.update(s,0);
      const near=await prepareVisible(renderer,scene);
      for(const sample of [base,seal]){
        const parts=near.filter(r=>r.mesh.name===sample.mesh.name);
        assert.equal(parts.length,1);
        assert.equal(parts[0].mesh,sample.mesh);
        assert.equal(parts[0].material,sample.material);
      }
    }finally{fx.dispose();coast.dispose();scene.environment.dispose()}
  });
  test('the streamed guard links the same variant as its independent posing rigs, low='+low,async()=>{
    const scene=new Scene3D(),renderer={shadowsEnabled:!low,preparePrograms:async requests=>requests};
    const asset=await loadGltf3D(await readFile(new URL('../assets/creatures/grunt.glb',import.meta.url)),{
      decodeImage:async()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])})
    });
    const instances=[];
    try{
      const source=await prepareVisible(renderer,scene,creatureTemplate(asset,low));
      const guard=creatureSkin('grunt',asset,low);
      const flags=draws=>draws.map(({mesh,material,pass,receiveShadows})=>
        [mesh.geometry.id,!!mesh.skeleton,material.shader.key,!!material.normalMap,pass,receiveShadows]);
      assert.equal(source.length,low?1:2);
      for(let i=0;i<2;i++){
        const actor=guard.create();
        instances.push(actor);
        const next=await prepareVisible(renderer,scene,actor.root);
        assert.deepEqual(flags(next),flags(source));
        assert.notEqual(next[0].material.shader.uniforms,source[0].material.shader.uniforms);
      }
      assert.equal(scene.children.length,0);
    }finally{for(const actor of instances)actor.dispose();asset.dispose()}
  });
}

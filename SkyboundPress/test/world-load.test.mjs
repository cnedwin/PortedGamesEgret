import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const { Scene3D } = await import('@egret/engine/world3d');
const { createWorld } = await import('../src/world.mjs');

test('Cloud backdrops never enter the sun pass, distant gates recover their shadows on approach',()=>{
  for(let chapter=0;chapter<3;chapter++) {
    const scene=new Scene3D();
    const world=createWorld(scene,null,{chapter});
    try {
      for(const name of ['Cloud sea','Receding ridgelines','Drifting cloud bank']) {
        assert.equal(world.root.getObjectByName(name).castShadow,false,name);
      }
      const hall=world.root.getObjectByName('Drying room');
      const course={tiles:[{kind:'checkpoint',z:-108,y:1}]};
      for(const [z,casts] of [[0,false],[-98,true],[0,false],[-108,true]]) {
        world.update(.02,{z,course});
        assert.equal(hall.visible,true);
        assert.equal(hall.castShadow,casts,'chapter '+chapter+' at '+z);
      }
    } finally {world.dispose();}
  }
});

test('Dense-touch depth fill shares the opaque set, motion and lifetime without producing shadows',()=>{
  for(const touchAA of [false,true]) {
    const world=createWorld(new Scene3D(),null,{touchAA});
    const board=world.root.getObjectByName('Drying room');
    const mask=board.getObjectByName('Opaque depth');
    try {
      assert.equal(!!mask,touchAA);
      if(!touchAA)continue;
      assert.equal(mask.geometry,board.geometry);
      assert.equal(mask.parent,board);
      assert.ok(mask.renderOrder<board.renderOrder);
      assert.equal(mask.castShadow,false);
      assert.equal(mask.receiveShadow,false);
      assert.equal(mask.material.shader.glslVertex,board.material.shader.glslVertex);
      world.update(.04,{time:3.25});
      assert.equal(mask.material.shader.uniforms[3],3.25);
      assert.equal(world.root.getObjectByName('Drifting cloud bank').children.length,0);
      assert.equal(world.root.getObjectByName('Runoff').children.length,0);
    } finally {world.dispose();}
    if(mask)assert.ok(mask.material.isDisposed&&mask.geometry.isDisposed);
  }
});

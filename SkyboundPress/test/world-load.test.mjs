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

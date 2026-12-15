import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOMS as grotto} from '../src/sim/cavern-map.mjs';
import {ROOMS as garden} from '../src/sim/mirror-map.mjs';

await import('../vendor/node-register.mjs');
const {Scene3D}=await import('@egret/engine/world3d');
const {createCavern}=await import('../src/land/cavern.mjs');
const {createMirror}=await import('../src/land/mirror.mjs');

// Read the actual vertex streams. A shared batch also contains lamps with
// HDR colours, so colour alone must never choose a floor shader branch.
for(const [create,rooms,key] of [
  [createCavern,grotto,'luwu-stone'],
  [createMirror,garden,'qingqiu-palace']
])for(const low of [false,true]){
  test(key+' distinguishes every floor, real span and lamp at '+(low?'low':'full')+' detail',()=>{
    const scene=new Scene3D(),gallery=create(scene,{low});
    try{
      for(const player of rooms)gallery.update({player,power:0},1/60,player);
      const floors=new Set(),surfaces=new Set();
      let spans=0,lights=0;
      scene.traverse(node=>{
        if(node.material?.shader?.key!==key)return;
        const g=node.geometry;
        const uv=g.getAttribute('uv').data,rgb=g.getAttribute('color').data;
        const i=rooms.findIndex(room=>room.id===node.parent.name);
        assert.ok(i>=0);
        surfaces.add(node.material);
        for(let k=0;k<uv.length/2;k++){
          const u=uv[2*k],red=rgb[3*k];
          if(u<=1.5){
            if(red>1||rgb[3*k+1]>1)lights++;
          }else if(u>7){
            assert.ok(u===9||u===11);
            spans++;
          }else{
            assert.ok(u>=3&&u<=5);
            floors.add(i);
            if(rooms===garden){
              // Both tones must stay safely away from the shader's
              // threshold across linearisation and float32 conversion.
              assert.ok(i===3||i===5 ? red>.16 : red<.14);
            }
          }
        }
      });
      assert.equal(floors.size,rooms.length);
      assert.equal(surfaces.size,1);
      assert.ok(spans>0&&lights>0);
      const [{shader}]=surfaces;
      assert.ok(shader.glsl.includes('fwidth('));
      assert.ok(shader.glsl.includes('groundResponse(c,p.xz'));
      if(rooms===garden)assert.match(shader.glsl,/bool royal=vColor\.r>\.15;/);
      gallery.emit({type:'skill',x:4,z:8});
      const player=rooms.at(-1);
      gallery.update({player,power:0},1/60,player);
      assert.deepEqual([...shader.uniforms.slice(12,14)],[4,8]);
      assert.ok(shader.uniforms[15]>.8);
    }finally{gallery.dispose()}
  });
}

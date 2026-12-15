import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const { Scene3D }=await import('@egret/engine/world3d');
const { createWorld }=await import('../src/world.mjs');

test('Each sky follows the cover transition and freezes every decorative shader in reduced motion', () => {
  const scene=new Scene3D();
  const palettes=new Set();
  for(let chapter=0;chapter<3;chapter++) {
    const {root,update,dispose}=createWorld(scene,null,{chapter,reduced:true});
    try {
      const sky=root.getObjectByName('Cloud sea').material.shader.uniforms;
      palettes.add(sky.slice(4,7).join());
      const shaders=new Set();
      root.traverse(node=>{
        if(node.material?.shader) shaders.add(node.material.shader);
      });
      const frame=(time,cover)=>{
        update(1/60,{x:1.3,y:2.4,z:-129,time,cover});
        return [...shaders].map(shader=>Array.from(shader.uniforms));
      };
      const title=frame(1,1);
      const road=frame(2,0);
      assert.notDeepEqual(title,road);
      assert.deepEqual(road,frame(50,0));
      assert.deepEqual(title,frame(100,1));
    } finally {dispose();}
  }
  assert.equal(palettes.size,3);
});

test('Hanging silk has a fixed upper edge and its window neighbours occupy a separate material group', () => {
  const {root,dispose}=createWorld(new Scene3D(),null);
  try {
    const geometry=root.getObjectByName('Drying room').geometry;
    const uv=geometry.getAttribute('uv').data;
    const p=geometry.getAttribute('position').data;
    const material=i=>Math.floor(uv[i*2]*.01+.5);
    const groups=new Set();
    let pins=0,hems=0;
    for(let i=0;i<geometry.vertexCount;i++) {
      const group=material(i);
      groups.add(group);
      if(group!==6) continue;
      const u=uv[i*2]-600, v=uv[i*2+1];
      assert.ok(u>=0 && u<=1 && v>=0 && v<=1);
      if(v===0) {
        pins++;
        assert.ok(Math.abs(p[i*3+1]-7.87)<.001 || Math.abs(p[i*3+1]-7.9)<.001);
      }
      if(v===1) hems++;
    }
    assert.ok(groups.has(7));
    assert.ok(pins>0);
    assert.equal(pins,hems);
    const indices=geometry.index.data;
    for(let i=0;i<indices.length;i+=3) {
      const group=material(indices[i]);
      assert.equal(material(indices[i+1]),group);
      assert.equal(material(indices[i+2]),group);
    }
  } finally {dispose();}
});

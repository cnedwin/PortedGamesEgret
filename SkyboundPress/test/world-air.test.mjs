import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const { Scene3D, Object3D } = await import('@egret/engine/world3d');
const { createWorld } = await import('../src/world.mjs');

for (const [chapter, landmark] of ['Pearwood wheel', 'Sky lantern', 'Celestial dial'].entries()) {
  test('World3D scenery, volume '+(chapter+1)+' · finite geometry, landmarks, disposal', () => {
    const scene = new Scene3D();
    const unrelated = scene.addChild(new Object3D());
    const background = scene.background = [.1,.1,.2];
    const { root, update, dispose } = createWorld(scene,null,{chapter});
    const used = new Set([scene.environment]);
    try {
      root.traverse(node => {
        if (!node.geometry || used.has(node.geometry)) return;
        used.add(node.geometry);
        used.add(node.material);
        if(node.material.map) used.add(node.material.map);
        for (const field of ['position','normal','color','uv']) {
          const a = node.geometry.getAttribute(field);
          if (a) assert.ok(a.data.every(Number.isFinite),node.name+' '+field);
        }
      });
      const moving = root.getObjectByName(landmark);
      const before = moving.quaternion.slice();
      update(.016,{time:1.23});
      assert.notDeepEqual(moving.quaternion,before);
      assert.ok(root.getObjectByName('Paper swift'));
      assert.ok(root.getObjectByName('Runoff'));
      const meshes = root.children.length;
      for (let i=0;i<50;i++) {
        update(.01,{time:i,z:-i*11.47});
        update(.01,{time:0,z:0});
      }
      assert.equal(root.children.length,meshes);
    } finally {
      dispose();
      dispose();
    }
    assert.ok([...used].every(resource=>resource.isDisposed));
    assert.equal(scene.background,background);
    assert.deepEqual(scene.children,[unrelated]);
  });

  test('Volume '+(chapter+1)+' · no workshop vertex enters the jump corridor', () => {
    const { root, update, dispose } = createWorld(new Scene3D(), null, { chapter });
    try {
      // Walk every slot of the 192-metre ring in both detail tiers.
      let clearance=Infinity;
      for (let step=0;step<8;step++) {
        update(1/60,{time:step*1.37,z:-24*step});
        for (const group of root.children) {
          if (!group.visible || group.name!=='Suspended workshop') continue;
          for (const mesh of group.children) {
            if (!mesh.visible) continue;
            mesh.updateWorldMatrix();
            const p=mesh.geometry.getAttribute('position').data, m=mesh.matrixWorld;
            for (let i=0;i<p.length;i+=3) {
              const y=m[1]*p[i]+m[5]*p[i+1]+m[9]*p[i+2]+m[13];
              if (y < -6) continue;
              const x=m[0]*p[i]+m[4]*p[i+1]+m[8]*p[i+2]+m[12];
              clearance=Math.min(clearance,Math.abs(x));
            }
          }
        }
      }
      assert.ok(clearance>=10 && Number.isFinite(clearance),'closest x='+clearance);
    } finally {
      dispose();
    }
  });
}

test('Reduced motion freezes the wheel, clouds and paper streamer at a fixed camera location', () => {
  const { root, update, dispose }=createWorld(new Scene3D(),null,{reduced:true});
  try {
    const pose = () => root.children.map(node => [...node.position,...node.quaternion,node.material?.shader?.uniforms[0]]);
    const before=pose(), wheel=root.getObjectByName('Pearwood wheel');
    const rotation=wheel.quaternion.slice();
    update(1,{time:21});
    assert.deepEqual(pose(),before);
    assert.deepEqual(wheel.quaternion,rotation);
  } finally {
    dispose();
  }
});

test('The twelve routes align with their gates and keep the full-width corridor clear', async () => {
  const {buildCourse}=await import('../src/sim/world.mjs');
  const scene=new Scene3D();
  const renderer={postProcess:{enabled:false,dofFocus:19,ssao:true}};
  const arches=['Guild gate','Drying room','Academy'];
  for(let chapter=0;chapter<3;chapter++) {
    const {root,update,dispose}=createWorld(scene,renderer,{chapter});
    try {
      const pieces=root.children.filter(n=>[...arches,'White pear','Copper pear','Lamp & pennant'].includes(n.name));
      const checked=new Set();
      for(let index=chapter*4; index<(chapter+1)*4; index++) {
        const course=buildCourse(index);
        const stops=course.tiles.filter(tile=>tile.kind==='checkpoint');
        const mid=stops[Math.floor(stops.length/2)];
        const finish=course.tiles.find(t=>t.kind==='finish');
        for(const stop of [...stops,finish]) {
          const name=stop===mid?'Drying room':stop===finish?'Academy':'Guild gate';
          update(1/60,{time:5,z:stop.z,course});
          const onSeal=pieces.filter(node=>node.visible && node.name===name && Math.abs(node.position[2]-stop.z)<.001);
          assert.equal(onSeal.length,1,'missing or duplicate '+name+' on course '+index);
          assert.ok(Math.abs(onSeal[0].position[1]-stop.y)<.001);
          for(const node of pieces) {
            if(!node.visible) continue;
            if(node.name==='Lamp & pennant' && name==='Drying room') {
              assert.ok(Math.abs(node.position[2]-stop.z)>22,'stand intersects gallery');
            }
            if(checked.has(node)) continue;
            const garden=!arches.includes(node.name);
            if(garden && Math.abs(node.position[0])>15) continue; // Inspect the closest placements.
            node.updateWorldMatrix();
            const m=node.matrixWorld,p=node.geometry.getAttribute('position').data;
            for(let i=0;i<p.length;i+=3) {
              // The far wall of the school lies beyond the playable finish.
              if(node.name==='Academy' && p[i+2]<-11) continue;
              if(p[i+1]>=8 || p[i+1]<-6) continue;
              const x=m[0]*p[i]+m[4]*p[i+1]+m[8]*p[i+2]+m[12];
              assert.ok(Math.abs(x)>=8.6,node.name+' encroaches on the paper road');
            }
            checked.add(node);
          }
        }
      }
      assert.deepEqual(new Set([...checked].map(n=>n.name)),new Set([...arches,'White pear','Copper pear','Lamp & pennant']));
      update(0,{z:0});
      assert.ok(pieces.every(n=>!arches.includes(n.name)||!n.visible),'stale course geometry');
    } finally {
      dispose();
    }
    assert.equal(scene.children.length,0);
    assert.equal(renderer.postProcess.enabled,false);
    assert.equal(renderer.postProcess.dofFocus,19);
    assert.equal(renderer.postProcess.ssao,true);
  }
});

test('dense touch displays resolve the scene once and retain depth, glow and shadow detail',()=>{
 const scene=new Scene3D();
 const renderer={postProcess:{msaa:false,fxaa:false}};
 for(const touchAA of [true,false]){
  const world=createWorld(scene,renderer,{touchAA});
  try{
   const p=renderer.postProcess;
   assert.equal(p.msaa,!touchAA);
   assert.equal(p.fxaa,touchAA);
   assert.equal(p.dof,true);
   assert.equal(p.bloomLevels,4);
   assert.equal(p.dofRadius,2.65);
   assert.ok(world.root.children.some(n=>n.shadow?.mapSize===1536&&n.castShadow));
  }finally{world.dispose();}
  assert.equal(renderer.postProcess.fxaa,false);
 }
});

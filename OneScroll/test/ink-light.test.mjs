import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {createScrollWorld} = await import('../src/world.mjs');
const {positionCamera, positionPortrait} = await import('../src/framing.mjs');
const find = (scene, predicate) => {
  let result;
  scene.traverse(node => {if (!result && predicate(node)) result = node;});
  assert.ok(result);
  return result;
};
const settings = scene => {
  const light = find(scene, node => node.lightType === 'directional');
  return {sun: [...light.color], intensity:light.intensity, direction:[...light.position], fog:[...scene.fog.color]};
};

test('returning from the evening academy restores the dawn lighting, including the sky', () => {
  const world = createScrollWorld();
  const sky = find(world.scene, n => n.name === 'Xinan mountains at daybreak');
  const dawn = settings(world.scene);
  const initial = [...sky.material.shader.uniforms];
  world.showDistrict('huizhou');
  const day = settings(world.scene);
  assert.notDeepEqual(day.direction,dawn.direction);
  world.showDistrict('temple');
  const night = settings(world.scene);
  assert.ok(night.intensity < dawn.intensity * .65);
  assert.notDeepEqual(night.fog,day.fog);
  assert.notDeepEqual([...sky.material.shader.uniforms],initial);
  world.showDistrict('river');
  assert.deepEqual(settings(world.scene),dawn);
  assert.deepEqual([...sky.material.shader.uniforms],initial);
  world.dispose();
});

test('ground, river and haze share one reflection, even when the camera holds still', () => {
  const world=createScrollWorld();
  let count=0;
  const uniforms=new Float32Array(16);
  const renderer={postProcess:{enabled:true,custom:{uniforms}},renderReflectionPass(){count++}};
  const state={x:0,z:5,district:'river',bridgeProgress:0,printProgress:0,angle:0,moving:false};
  positionCamera(world.camera,state,1);
  world.reflect(renderer,state,0);
  const first=[...uniforms];
  assert.equal(count,1);
  assert.ok(first.every(Number.isFinite));
  assert.ok(first.some(value=>value!==0),'the initial camera reaches the depth wash');
  world.update(.05,state);
  world.reflect(renderer,state,.42);
  assert.equal(count,1,'the mirror can rest while the river and brush move');
  assert.notDeepEqual([...uniforms],first);
  const water=find(world.scene,n=>n.name==='Shimmering jade water');
  const floor=find(world.scene,n=>n.name==='Wet bluestone');
  assert.equal(water.material.reflectionMap,floor.material.reflectionMap);
  assert.ok(Math.abs(water.material.shader.uniforms[1]-.42)<.001);
  positionPortrait(world.camera,state);
  world.reflect(renderer,state,0);
  assert.equal(count,2);
  const portrait=[...uniforms];
  world.update(0,state);
  world.reflect(renderer,state,0);
  assert.deepEqual([...uniforms],portrait,'reduced motion holds the wash');
  assert.equal(count,2);
  state.angle=Math.PI;
  world.reflect(renderer,state,0);
  assert.equal(count,3,'turns also refresh the reflection when the animation clock is paused');
  world.dispose();
});

test('willow fronds and the night reading lamps animate only in their own district', () => {
  const world=createScrollWorld();
  const willow=find(world.scene,n=>n.name==='Willow over the landing');
  const lamps=find(world.scene,n=>n.name==='Oiled paper lamps and silk lattice windows');
  const time=mesh=>mesh.material.shader.uniforms[0];
  const state={x:0,z:5,angle:0,moving:false};
  const initial=time(willow);
  world.update(.04,state);
  assert.ok(time(willow)>initial);
  const day=time(willow), night=time(lamps);
  world.showDistrict('temple');
  world.update(.05,state);
  assert.equal(time(willow),day);
  assert.ok(time(lamps)>night);
  assert.ok(willow.geometry.index.data.length/3<=5200);
  const points=willow.geometry.getAttribute('position').data;
  assert.ok(points.every(Number.isFinite));
  for(let i=0;i<points.length;i+=3){
    assert.ok(points[i]>1.40, 'leave the bridge centerline open');
    assert.ok(points[i+1]>-.36, 'no stray branch below the water');
  }
  world.dispose();
});

test('the canopy does not intercept the traveler on the east quay at wide zoom', async () => {
  const {Raycaster3D} = await import('@egret/engine/world3d');
  const world=createScrollWorld({maple:{}});
  try{
    const foliage=find(world.scene,n=>n.name==='Sunlit sprays of leaves');
    const ray=new Raycaster3D();
    for(const zoom of [.72,.78,1,1.7]){
      for(const x of [2.39,2.68,3.03]) for(const z of [1.5,2.6,3,3.8]){
        positionCamera(world.camera,{x,z,district:'river'},zoom);
        for(const y of [.76,1.35,1.78]){
          const direction=[x,y,z].map((v,i)=>v-world.camera.position[i]);
          const hits=ray.set(world.camera.position,direction).intersect(foliage,{far:Math.hypot(...direction)});
          assert.equal(hits.length,0,JSON.stringify({zoom,x,z,y}));
        }
      }
    }
  }finally{world.dispose();}
});

test('the reading hall has lit ridgework and detailed rain tiles within the existing courtyard mesh', () => {
  const world=createScrollWorld();
  const roof=find(world.scene,n=>n.name==='ginkgo courtyard and academy axis');
  const {geometry}=roof;
  const p=geometry.getAttribute('position').data;
  const c=geometry.getAttribute('color').data;
  let details=0;
  for(let i=0;i<p.length;i+=3) {
    if(Math.abs(p[i])<1.82 && p[i+2]<-8.9 && p[i+2]>-10.65 && p[i+1]>4.07 && c[i]>c[i+2]*1.3 && c[i]>.14) details++;
  }
  assert.ok(details>62,'the eaves need separate warm tile lips');
  assert.ok(geometry.index.data.length/3 < 52000,'no separate draws per tile or beam');
  world.dispose();
});

test('the central stairs support the traveler all the way to the raised academy porch', () => {
  const world=createScrollWorld();
  world.showDistrict('temple');
  const player=find(world.scene,n=>n.skeleton && n.name.endsWith('costume') && n.castShadow).parent;
  let last=0;
  for(const z of [-6.95,-7.24,-7.48,-7.72,-7.98]){
    world.update(0,{x:0,z,angle:Math.PI,moving:false,district:'temple'});
    const elevation=player.position[1];
    assert.ok(elevation>=last && elevation-last<.17);
    last=elevation;
  }
  assert.ok(last>.39 && last<.65,'the lifted plinth needs a walkable approach');
  world.showDistrict('river');
  world.update(0,{x:0,z:5,angle:0,moving:false,district:'river'});
  assert.equal(player.position[1],0);
  world.dispose();
});

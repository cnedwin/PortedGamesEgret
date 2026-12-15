import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const {
  createGeometry3D, createPerspectiveCamera3D, createStandardMaterial3D,
  Mesh3D, Object3D, Scene3D, Texture3D
} = await import('@egret/engine/world3d');
const { fieldWeather, rainMask, rainPools, valleyMist, clothWind } = await import('../src/view/field-weather.mjs');
const { describePlace, PLACE_LOOK } = await import('../src/view/stage.mjs');

test('each field has a bounded, translucent bank outside the playable surface', () => {
  for (const [name, look] of Object.entries(PLACE_LOOK)) {
    const { layout, place } = describePlace(name);
    const before = structuredClone(place);
    const mist = valleyMist(name, look, layout);
    assert.deepEqual(mist, valleyMist(name, look, layout));
    assert.deepEqual(place, before);
    const { colors, positions, indices } = mist;
    assert.equal(colors.length / 4, positions.length / 3);
    assert.ok(indices.length / 3 <= 1500);
    assert.ok(indices.every(i => i >= 0 && 3*i < positions.length));
    assert.ok(colors.every(c => c >= 0 && c <= 1));
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = positions.slice(i, i+3);
      if (y < .1) continue; // Prop contact shade or the fully transparent lower edge.
      assert.ok(Math.hypot(x,z) > look.radius, name);
    }
  }
});

test('the wet layer shares metre UVs with the terrain and covers only patches of clay', () => {
  const { positions, uvs, indices } = rainPools();
  assert.ok(indices.length / 3 <= 512);
  for (let i=0; i<positions.length/3; i++) {
    const [x,y,z] = positions.slice(i*3,i*3+3);
    assert.ok(y > 0 && y < .016);
    assert.deepEqual(uvs.slice(i*2,i*2+2), [800+x,800-z]);
  }
  const pixels = rainMask();
  const wet = pixels.data.filter((v,i) => i%4===3 && v>127).length;
  const fraction = wet / (pixels.width * pixels.height);
  assert.ok(fraction > .04 && fraction < .28, 'pool area '+fraction);
});

test('only the fabric moves and all banner instances release their shared stream on leaving a bout', () => {
  const geo = createGeometry3D({ positions:[0,0,0, 0,5,0, .91,2,.54, 1.1,6.43,0], indices:[0,1,2,1,3,2] });
  const rest = geo.getAttribute('position').data.slice();
  const banners = [{geometry:geo}, {geometry:geo}], owned=[];
  const wind = clothWind(banners,owned);
  wind.enable(true);
  assert.equal(owned.length,1);
  assert.equal(banners[0].geometry,banners[1].geometry);
  wind.update(.57);
  const moved = banners[0].geometry.getAttribute('position').data;
  assert.deepEqual(moved.slice(0,6),rest.slice(0,6));
  assert.deepEqual(moved.slice(9),rest.slice(9));
  assert.notDeepEqual(moved.slice(6,9),rest.slice(6,9));
  wind.enable(false);
  assert.ok(banners.every(m=>m.geometry===geo));
  assert.deepEqual(geo.getAttribute('position').data, rest);
  owned[0].dispose();
  assert.ok(!geo.isDisposed);
  geo.dispose();
});

test('menu stays dry, one small shadowless reflection is shared at high quality and still motion stops wind', () => {
  for (const quality of ['low','medium','high']) {
    const scene = new Scene3D(), root = new Object3D(), owned = [];
    const { look, layout } = describePlace('county');
    const camera = createPerspectiveCamera3D({fov:52,near:.08,far:600});
    camera.setPosition(0,2,5);
    camera.lookAt(0,1,0);
    scene.addChild(root);
    const passes=[];
    const renderer={renderReflectionPass(scene,camera,pass){passes.push(pass);return true;}};
    const map = new Texture3D({width:1,height:1,data:new Uint8Array(4)});
    map.repeat.fill(.105);
    const ground=createStandardMaterial3D({map});
    const sun={intensity:3}, hemi={intensity:.6};
    const update=fieldWeather({scene,root,renderer,name:'county',look,layout,quality,
      ground,sun,hemi,banners:[],owned});
    const water=root.getObjectByName('rain-pools');
    const normals=water.geometry.getAttribute('normal');
    assert.ok(water instanceof Mesh3D);
    assert.deepEqual(water.material.map.repeat,map.repeat);
    update(.1,null,camera,false);
    assert.ok(!water.visible);
    assert.equal(passes.length,0);
    update(.1,{},camera,false);
    assert.ok(water.visible);
    const version=normals.version;
    update(.1,{},camera,true);
    assert.equal(normals.version,version);
    if(quality==='high'){
      assert.equal(passes.length,2);
      assert.equal(passes[0].shadows,false);
      assert.deepEqual(passes[0].hidden,[root]);
      assert.equal(passes[0].target,passes[1].target);
      assert.equal(passes[0].target.width,320);
      assert.equal(passes[0].target.height,180);
    } else assert.equal(passes.length,0);
    update(.1,null,camera,false);
    assert.ok(!water.visible);
    assert.equal(sun.intensity,3);
    assert.equal(hemi.intensity,.6);
    assert.equal(ground.roughness,1);
    assert.equal(new Set(owned).size,owned.length);
    for(const resource of owned)resource.dispose();
    if(passes.length)assert.ok(passes[0].target.isDisposed);
    assert.ok(!map.isDisposed);
    map.dispose();
    ground.dispose();
  }
});

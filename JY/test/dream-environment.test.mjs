import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, Texture3D, Object3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { makeHorizon } = await import('../web/jyx2/scene/dream-horizon.mjs');
const { arrangeInnTables } = await import('../web/jyx2/scene/dream-inn-seats.mjs');
const { createRoomDetails } = await import('../web/jyx2/scene/native-room-details.mjs');
const { createResidence } = await import('../web/jyx2/scene/dream-residence.mjs');
const { createDrift } = await import('../web/jyx2/scene/dream-drift.mjs');
const { releaseBatch } = await import('../web/jyx2/scene/dream-craft.mjs');
const { makePracticeCourt, makeRoofStrip } = await import('../web/jyx2/scene/dream-courtyard.mjs');
const { clearLandmarkY, softenTrails, fringeMeadows, seatPeaks } =
  await import('../web/jyx2/scene/dream-landscape.mjs');
const { battleGrid } = await import('../web/jyx2/scene/native-battle-terrain.mjs');

function checkBatch(mesh, limit) {
  const { geometry } = mesh;
  const vertices = geometry.getAttribute('position').count;
  assert.equal(mesh.pickable, false);
  assert.equal(mesh.castShadow, false);
  assert.ok(geometry.index.data.length > 0 && geometry.index.data.length <= limit*3, mesh.name);
  assert.ok(geometry.index.data.every(index => index < vertices));
  for (const attribute of ['position','normal','color','uv']) {
    const data = geometry.getAttribute(attribute);
    if (!data) continue;
    assert.equal(data.count, vertices);
    assert.ok(data.data.every(Number.isFinite), attribute);
  }
}

test('the three furnished scenes keep their own anchors, bounded draws and cleanup', () => {
  const scene = new Scene3D();
  assert.equal(createResidence(scene, 0), undefined);
  for (const [id, minX] of [[70,14.42],[61,16.585],[1,17.085]]) {
    const decor = createResidence(scene,id);
    const meshes = [...scene.children];
    try {
      assert.equal(meshes.length, id===70 ? 3 : 2);
      assert.ok(Math.abs(meshes[0].geometry.boundingBox[0]-minX)<.01);
      for (const [i,mesh] of meshes.entries()) checkBatch(mesh,[3900,160,850][i]);
      const [,light] = meshes;
      assert.equal(light.material.depthTest,true);
      assert.equal(light.material.depthWrite,false);
      const { uniforms } = light.material.shader;
      decor.update(1250,false);
      assert.equal(uniforms[0],1.25);
      decor.update(7000,true);
      assert.equal(uniforms[0],0);
    } finally { decor.dispose(); }
    assert.equal(scene.children.length,0);
    for (const mesh of meshes) assert.ok(mesh.geometry.isDisposed && mesh.material.isDisposed);
  }
});

test('a court stays beneath actor contacts and refuses a gap, occupied tile or cropped board', () => {
  const layers = { earth:new Int16Array(64*64).fill(70), building:new Int16Array(64*64) };
  const grid = battleGrid({width:64,height:64,layers});
  const paving = new Texture3D({width:1,height:1,data:Uint8Array.of(240,255,255,255)});
  const mesh = makePracticeCourt(grid,paving);
  try {
    checkBatch(mesh,1700);
    assert.equal(mesh.material.map,paving);
    const [x0,y0,z0,x1,y1,z1] = mesh.geometry.boundingBox;
    assert.ok(y0>0 && y1<.025);
    assert.ok(Math.abs((x0+x1)/2-26.5)<.001 && Math.abs((z0+z1)/2-28)<.001);
    assert.ok(layers.earth.every(i => i===70) && layers.building.every(i => !i));
    layers.building[28*64+26] = 1744;
    assert.equal(makePracticeCourt(grid,paving),undefined);
    layers.building.fill(0);
    layers.earth[28*64+33] = 0;
    assert.equal(makePracticeCourt(grid,paving),undefined);
    layers.earth.fill(70);
    const cropped = battleGrid({width:24,height:24,layers});
    assert.equal(makePracticeCourt(cropped,paving),undefined);
  } finally {
    releaseBatch(mesh);
    assert.equal(paving.isDisposed,false);
    paving.dispose();
  }
});

test('seasonal motion follows valid cells, reuses the same buffers and respects reduced motion', () => {
  const map = {width:64,height:64};
  assert.equal(createDrift(map,false,()=>false,()=>assert.fail()),undefined);
  for (const snow of [true,false]) {
    const drift = createDrift(map,snow,(x,y) => x<30 && y<30,(x,y) => {
      assert.ok(x>=0 && x<30 && y>=0 && y<30);
      return 2;
    });
    try {
      checkBatch(drift.mesh,snow?1760:730);
      const data = drift.mesh.geometry.getAttribute('position').data;
      const copy = data.slice();
      drift.update(30,false);
      assert.equal(drift.mesh.material.shader.uniforms[0],30);
      drift.update(35,true);
      assert.equal(drift.mesh.visible,false);
      assert.deepEqual(data,copy);
    } finally { drift.dispose(); }
    assert.ok(drift.mesh.geometry.isDisposed && drift.mesh.material.isDisposed);
  }
});

test('mountain bases follow the lowest slope and preserve the summit', () => {
  const peak = {x:10,y:10,size:[2,2,1],angle:Math.PI/2,floor:4};
  seatPeaks([peak],{x:2,y:3,z:2},(x,y) => 4+(y-10));
  assert.ok(peak.floor<2.2);
  assert.ok(Math.abs(peak.floor+peak.size[1]*3-10)<.00001);
});

test('meadow fringes avoid routes, rock, water and snow and leave the grid untouched', () => {
  const routes = new Uint8Array(16), biomes = new Uint8Array(64);
  const data = {width:4,height:4,routes,biomes,heightAt:()=>2};
  const seed = () => new Map([['brush',[{x:2,y:2,size:1}]]]);
  for (const channel of [0,1,3]) {
    biomes.fill(0);
    for (let i=channel;i<64;i+=4) biomes[i]=255;
    const plants = seed();
    fringeMeadows(plants,data);
    assert.equal(plants.get('brush').length,1);
  }
  biomes.fill(0);
  routes.fill(1);
  const plants = seed();
  fringeMeadows(plants,data);
  assert.equal(plants.get('brush').length,1);
  const path = {width:16,height:16,data:new Uint8ClampedArray(16*16*4)};
  softenTrails(path,routes);
  assert.ok(routes.every(i => i===1));
  assert.ok(path.data.some(i => i>0));
  assert.ok(path.data.every((i,k) => k%4===0 || i===0));
  routes.fill(0);
  fringeMeadows(plants,data);
  assert.equal(plants.get('brush').length,4);
});

test('both roof strips release their mesh and material', () => {
  for (const mesh of [makeRoofStrip(false),makeRoofStrip(true)]) {
    checkBatch(mesh,300);
    releaseBatch(mesh);
    assert.ok(mesh.geometry.isDisposed && mesh.material.isDisposed);
  }
});

test('both inns align seats with the original 2x2 blocked footprints and ignore relocated actors', () => {
  const scene = new Scene3D();
  assert.equal(arrangeInnTables(scene,70),undefined);
  for (const id of [61,1]) {
    const tables = [[19.514,.448,17.596],[19.975,.448,23.592],[26.028,.448,23.339]].map(([x,y,z]) => {
      const table = scene.addChild(new Object3D());
      table.name = 'Desk_03 (1)';
      if (id === 1) table.setPosition(x+.5,y-.12,z+.006);
      else table.setPosition(x,y,z);
      return table;
    });
    const unrelated = scene.addChild(new Object3D());
    unrelated.name = 'Desk_03';
    unrelated.setPosition(25,0,25);
    const seat = arrangeInnTables(scene,id);
    assert.deepEqual([...unrelated.position],[25,0,25]);
    assert.deepEqual(tables.map(m => [m.position[0],m.position[2]]),[[19.5,17.5],[19.5,22.5],[24.5,22.5]]);
    const guests = id===61 ? [['duan-yu',19,18],['patron-1',24,23],['patron-2',25,22],
      ['patron-3',24,22],['patron-4',25,23]] : [[3,19,18],[4,19,17],[5,20,17],[6,20,18],
      [11,19,23],[12,19,22],[13,20,22],[14,20,23]].map(([slot,x,y]) => ['heluo-patron-'+slot,x,y]);
    for (const [key,x,y] of guests) {
      const person = Object.freeze({key,x,y,pose:'sit'});
      const {position,yaw} = seat(person);
      assert.equal(Math.round(position[0]),x);
      assert.equal(Math.round(position[2]),y);
      const table = tables[x>=24 ? 2 : y>=22 ? 1 : 0];
      assert.ok(Math.hypot(position[0]+.86*Math.sin(yaw)-table.position[0],
        position[2]+.86*Math.cos(yaw)-table.position[2])<.26);
      for (const change of [{moving:true},{x:x+1},{y:y-1},{pose:'idle'},{key:'other'}]) {
        assert.equal(seat({...person,...change}),undefined);
      }
    }
    for (const m of [...tables,unrelated]) scene.removeChild(m);
  }
});

test('the seal follows the bench while picking and the six-tile limit follow the event', t => {
  const scene = new Scene3D();
  const details = createRoomDetails(scene,61);
  t.after(() => details.dispose());
  const camera = createPerspectiveCamera3D({aspect:16/9,fov:45});
  const guest = {x:19,y:18}, visual = [18.58,.084,17.71];
  const center = [visual[0],visual[1]+1.94,visual[2]];
  camera.setPosition(23,8,24).lookAt(...center);
  camera.updateViewMatrices();
  for (const [x,expected] of [[24,guest],[13,undefined]]) {
    details.begin(x,guest.y,true);
    details.offer(guest,visual,1.94);
    details.align(camera);
    assert.deepEqual(details.pick(camera,0,0),expected);
  }
});

test('world labels leave the projected hero clear in landscape and portrait', () => {
  for (const aspect of [16/9,9/16]) {
    const place = (x,y) => clearLandmarkY(x,y,.13/aspect,.09,.01,-.15,.14,.075/aspect);
    assert.equal(place(.01,-.02),.14+.09);
    assert.equal(place(.01,.4),.4);
    assert.equal(place(.01,-.35),-.35);
    assert.equal(place(.01+.3/aspect,0),0);
    const fringe = place(.01+.24/aspect,0);
    assert.ok(fringe>0 && fringe<.23);
  }
});

test('a tall camera retains one distant horizon outside actor and interaction depth', () => {
  const scene = new Scene3D();
  for (const room of [false,true]) {
    const horizon = makeHorizon(scene, room);
    const [panel] = scene.children;
    try {
      checkBatch(panel,2);
      assert.equal(panel.material.depthWrite,false);
      assert.equal(panel.material.depthTest,true);
      for (const aspect of [9/16,16/9,9/16]) {
        const camera = createPerspectiveCamera3D({aspect,fov:45});
        camera.setPosition(35,11,30);
        horizon.place(camera,24,19);
        assert.equal(panel.visible,aspect<1);
        if (panel.visible) assert.ok(panel.position[0]<24 && panel.position[2]<19);
      }
    } finally { horizon.dispose(); }
    assert.equal(scene.children.length,0);
    assert.ok(panel.geometry.isDisposed && panel.material.isDisposed);
  }
});

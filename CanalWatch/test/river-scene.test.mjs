import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { createLens } from '../src/river/lens.mjs';
import { planCanalLayout } from '../src/native-layout.mjs';
import { createWorld, step, callWave } from '../src/sim/world.mjs';
import { PLOTS } from '../src/sim/data.mjs';
import { MAPS } from '../src/sim/maps.mjs';

const { Scene3D, createOrthographicCamera3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { buildDistrict } = await import('../src/river/district.mjs');
const { createDaylight } = await import('../src/river/light.mjs');
const { createActors } = await import('../src/river/actors.mjs');

test('the four bridge curls keep their tips inside a fixed triangle budget', async () => {
  const { checkSdfGeometry3D } = await import('@egret/engine/world3d');
  const { bridgeScroll } = await import('../src/river/architecture.mjs');
  const scroll = bridgeScroll();
  try {
    assert.deepEqual(checkSdfGeometry3D(scroll).thin, []);
    assert.ok(scroll.index.data.length / 3 * 4 <= 2200);
    const p = scroll.getAttribute('position').data;
    assert.ok(p.every(Number.isFinite));
    assert.ok(p.some((z,i) => i%3 === 2 && z > 6));
  } finally {
    scroll.dispose();
  }
});

for (const [width,height] of [[1120,680],[1980,680],[540,1080]]) {
  test(`the river HUD follows the Egret camera at ${width} by ${height}`, () => {
    const camera = createOrthographicCamera3D({near:1, far:5300});
    const lens = createLens(camera);
    const {river:field} = planCanalLayout({width,height});
    lens.resize({width,height,field});
    const plots = [PLOTS,...MAPS.map(m => m.plots)].flat();
    for (const [x,z] of plots) {
      const p = lens.project(x,z);
      assert.ok(p.x >= field.x && p.x <= field.x + field.width);
      assert.ok(p.y >= field.y && p.y <= field.y + field.height);
    }
    const ndc = new Float32Array(3);
    for (const [factor,dx,dy] of [[1,0,0],[2.3,-54,90],[8,1400,-900],[.01,0,0]]) {
      lens.zoomAt(factor,width*.58,height*.37);
      lens.pan(dx,dy);
      assert.ok(lens.zoom >= 1 && lens.zoom <= 3.5);
      for (const [x,z] of plots) for (const y of [-6,0,35]) {
        camera.worldToScreenPoint(ndc,[x,y,z]);
        const p = lens.project(x,z,y);
        assert.ok(Math.abs(p.x - (1+ndc[0])*width/2) < .01);
        assert.ok(Math.abs(p.y - (1-ndc[1])*height/2) < .01);
        const back = lens.unproject(p.x,p.y,y);
        assert.ok(Math.hypot(back.x-x,back.y-z) < 1e-7);
      }
    }
    lens.reset();
    assert.equal(lens.zoom,1);
  });
}

for (const [mode,chapter,low] of [['standard',0,false],['intercept',0,true],
  ['campaign',0,true],['campaign',1,false],['campaign',2,true]]) {
  test(`${mode} ${chapter} builds finite meshes and reuses its stage during a patrol`, () => {
    const world = createWorld(13,'normal',{mode,chapter});
    const scene = new Scene3D();
    const lighting = createDaylight(scene,low ? 1024 : 2048);
    const district = buildDistrict(scene,lighting,world,low);
    const actors = createActors(scene,lighting,district,low);
    const surface = district.waterMesh.geometry;
    try {
      for (const [i,gate] of world.gates.entries()) {
        const p = world.ways.water.at(gate.at), [x,,z] = district.boards[i].position;
        assert.ok(Math.hypot(p.x-x,p.y-z) < .001);
      }
      if (world.campaign) {
        const count = scene.numChildren;
        for (const level of [1,2,3]) {
          district.setDock(level);
          assert.equal(scene.numChildren,count);
          assert.equal(district.waterMesh.geometry,surface);
          assert.equal(scene.children.filter(c => c.name.startsWith('Grain office') && c.visible).length,1);
        }
      }
      callWave(world);
      for (let i=0;i<65;i++) {
        const events = step(world,.1);
        actors(world,world.time,.14,-5,.1,events,false);
      }
      const count = scene.numChildren;
      const before = JSON.stringify(world);
      actors(world,world.time,.14,-5,0,[],true);
      assert.equal(scene.numChildren,count);
      assert.equal(JSON.stringify(world),before);
      const checked = new Set();
      for (const node of scene.children) {
        const g=node.geometry;
        if (!g || checked.has(g)) continue;
        checked.add(g);
        assert.ok(g.vertexCount > 0,node.name);
        for (const attr of g.attributes.values()) assert.ok(attr.data.every(Number.isFinite),node.name);
        assert.ok(g.index.data.every(i => i < g.vertexCount),node.name);
      }
    } finally {
      disposeSubtree3D(scene);
    }
    assert.ok(surface.isDisposed);
  });
}

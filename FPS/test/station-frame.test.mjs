import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { setImmediate as settle } from 'node:timers/promises';
const { Sprite } = await import('@egret/engine');
const { InstancedMesh3D, createBoxGeometry3D, createUnlitMaterial3D } = await import('@egret/engine/world3d');
const { RAIN_DROPS, updateRainStream } = await import('../src/station-weather.mjs');
const { createStationCaption, HUD_DENSITY } = await import('../src/ui/station-captions.mjs');

test('rain publishes one native revision with the exact transforms for every streak', () => {
  const geometry = createBoxGeometry3D(), material = createUnlitMaterial3D();
  const source = new InstancedMesh3D(geometry, material, 420);
  const actual = new InstancedMesh3D(geometry, material, RAIN_DROPS);
  const game = {isIndoors: (x,z) => x > -8 && x < 16 && z > -26 && z < -8};
  const wrap = (v, c) => c + ((((v - c) % 24) + 36) % 24) - 12;
  for (const pos of [[-30,1.6,-8],[0,0,28.5],[11,1.7,-13],[38,14,12]]) {
    for (const t of [0,.017,.32,482.229]) {
      const before = actual.instanceVersion;
      updateRainStream(actual, pos, t, game);
      for (let i = 0; i < 420; i++) {
        const x = wrap((i * 7919 % 1000) / 1000 * 24,pos[0]);
        const z = wrap((i * 104729 % 1000) / 1000 * 24,pos[2]);
        const y = pos[1] - 4 + 13 - ((t * (11 + i % 7) + (i * 31337 % 1000) / 1000 * 13) % 13);
        source.setTransformAt(i, [x,y,z], undefined, y < .2 || game.isIndoors(x,z) ? .0001 : [.005,.6,.005]);
      }
      assert.equal(actual.instanceVersion, before + 1);
      assert.equal(actual.count, 420);
      assert.deepEqual(actual.instanceMatrices, source.instanceMatrices);
    }
  }
  geometry.dispose(); material.dispose();
});

function captions(create) {
  const layer = new Sprite(), scope = [], fallback = [];
  const play = {
    sprite(_, parent) { const node = new Sprite(); parent.addChild(node); return node; },
    text(text) { const item={text}; fallback.push(item); return item; },
    scope:{use(item){scope.push(item);return item;}},
    browser:{frame:{width:1572.75,height:540},createAtlasLabel:create},
  };
  const caption = createStationCaption(play,layer,'暂停',13);
  return { layer, caption, fallback, close:()=>scope.forEach(o=>o.dispose()) };
}

test('touch caption snaps to device pixels after layout and only reveals the latest text', async () => {
  const display = new Sprite(), ink = new Sprite();
  ink.x = -1.5;ink.y = .5;display.addChild(ink);
  const queued = [];
  const atlas = {display, bounds:{width:25,height:16.25},dispose(){display.dispose();},
    set text(t) { this.ready=new Promise(resolve=>queued.push({t,resolve})); }};
  const {caption,close,fallback}=captions(async()=>atlas);
  caption.layout({x:893.4375,y:232.875,w:81,h:81});
  await settle();
  caption.text='Pause';
  assert.equal(display.visible,false);
  queued[0].resolve(); await settle();
  assert.equal(display.visible,false);
  assert.equal(queued[1].t,'Pause');
  queued[1].resolve(); await settle();
  assert.equal(display.visible,true);
  for(const box of [{x:489,y:15,w:48,h:48},{x:342.75,y:61.25,w:81,h:81}]){
    caption.layout(box);
    const pos = ink.localToGlobal(0,0);
    const snapX = pos.x * Math.ceil(1572.75 * HUD_DENSITY) / 1572.75;
    assert.ok(Math.abs(snapX - Math.round(snapX)) < 1e-7);
    assert.ok(Math.abs(pos.y * HUD_DENSITY - Math.round(pos.y * HUD_DENSITY)) < 1e-7);
  }
  assert.equal(fallback.length,0);
  close(); assert.ok(display.isDisposed);
});

test('caption fallback tracks language and a late atlas is released after shutdown',async()=>{
  const first=captions(async()=>{throw Error('atlas unavailable');});
  await settle();first.caption.text='Resume';
  assert.equal(first.fallback[0].text,'Resume');
  first.close();
  let released=false;
  const late=captions(async()=>({dispose(){released=true;}}));
  late.close();await settle();
  assert.equal(released,true);
  assert.equal(late.fallback.length,0);
});

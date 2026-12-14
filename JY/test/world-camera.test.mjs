import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import {
  bindWorldCameraInput, createWorldCameraMotion, placeWorldCamera, projectWorldTile, worldCameraStops
} from '../web/jyx2/scene/world-camera.mjs';

const { createGeometry3D, createPerspectiveCamera3D, createUnlitMaterial3D, Mesh3D, Raycaster3D } =
  await import('@egret/engine/world3d');

test('zoom steps use pending targets and damping depends on elapsed time', () => {
  const camera = createWorldCameraMotion();
  assert.equal(camera.target, 1);
  camera.setRange(.8);
  camera.step(true);
  assert.equal(camera.target, 1);
  camera.step(true);
  camera.step(true);
  assert.equal(camera.target, worldCameraStops.far);
  camera.step(false);
  camera.step(false);
  assert.equal(camera.target, worldCameraStops.near);
  for (const bad of [0, NaN, Infinity, -1]) camera.setRange(bad);
  assert.equal(camera.target, worldCameraStops.near);

  function advance(durations) {
    const motion = createWorldCameraMotion();
    motion.sample(357, 1, 235, 0, false);
    motion.step(true);
    let pose;
    for (const ms of durations) pose = motion.sample(358, 2, 235, ms, false);
    assert.ok(pose.x > 357 && pose.x < 358 && pose.height > 1 && pose.height < 2);
    assert.ok(pose.range > 1 && pose.range < worldCameraStops.far);
    return pose;
  }
  const once = advance([120]), several = advance([15, 40, 60, 90, 120]);
  for (const key of Object.keys(once)) assert.ok(Math.abs(once[key] - several[key]) < 1e-8);
});

test('cinematic follow snaps on transfers, long pauses and reduced motion', () => {
  const motion = createWorldCameraMotion();
  motion.sample(357, 1, 235, 0, false);
  motion.step(false);
  assert.deepEqual(motion.sample(358, 2, 235, 20, true), { x:358, height:2, z:235, range:.67 });
  assert.equal(motion.sample(42, 1, 17, 40, false).x, 42);
  assert.equal(motion.sample(43, 2, 17, 700, false).height, 2);
});

const aspects = [16/10, 844/390, 320/568, 390/844, 5/4, 3/4, 1, 873/325];
test('all three distances keep the bearing and leave touch controls clear of the hero', () => {
  const camera = createPerspectiveCamera3D({ near:.15, far:180 });
  const screen = new Float32Array(3);
  for (const aspect of aspects) for (const range of Object.values(worldCameraStops)) {
    placeWorldCamera(camera, { x:357, height:1, z:235, range }, aspect);
    const feet = projectWorldTile(camera, screen, 357, 1, 235);
    assert.ok(Math.abs(feet[0] - .5) < .0001);
    assert.ok(feet[1] > .45 && feet[1] < (aspect < .76 ? .55 : .71));
    const east = projectWorldTile(camera, screen, 358, 1, 235);
    const south = projectWorldTile(camera, screen, 357, 1, 236);
    assert.ok(east[0] > feet[0] && east[1] > feet[1] && south[0] < feet[0] && south[1] > feet[1]);
    assert.equal(projectWorldTile(camera, screen, 490, 2, 360), undefined);
  }
});

// A small bank with one low shoreline vertex between the water and the
// plateau. No saved scene or authored asset is needed for this geometry.
function bank(x, z, edge, height) {
  const vertices = [], indices = [];
  for (let j=-12; j<=12; j++) for (let i=-12; i<=12; i++) {
    const a = vertices.length / 3;
    vertices.push(x+i, i<edge ? -.25 : i===edge ? .21 : height, z+j);
    if (i<12 && j<12) indices.push(a,a+26,a+1, a,a+25,a+26);
  }
  return new Mesh3D(createGeometry3D({ positions:vertices, indices }), createUnlitMaterial3D());
}

test('a bank edge round trips through the rendered perspective and closest triangle', () => {
  const camera = createPerspectiveCamera3D({ near:.15, far:180 });
  const screen = new Float32Array(3), ray = new Raycaster3D();
  const mesh = bank(186, 119, -1, 1.86);
  try {
    for (const aspect of aspects) for (const range of Object.values(worldCameraStops)) {
      placeWorldCamera(camera, { x:187, height:1.86, z:117, range }, aspect);
      for (const [x, y, z] of [[186,1.86,119],[187,1.86,117],[190,1.86,113]]) {
        const [u,v] = projectWorldTile(camera, screen, x, y, z);
        const [hit] = ray.setFromCamera(u*2-1,1-v*2,camera).intersect(mesh, { firstHitOnly:true });
        assert.deepEqual([Math.round(hit.point[0]), Math.round(hit.point[2])], [x,z]);
      }
    }
  } finally { mesh.geometry.dispose(); mesh.material.dispose(); }
});

test('a low shore seen from the water projects to the bank without slipping to the rear tile', () => {
  const camera = createPerspectiveCamera3D({ near:.15, far:180 });
  const screen = new Float32Array(3), ray = new Raycaster3D();
  const mesh = bank(53, 276, 0, .23);
  try {
    for (const aspect of aspects) for (const range of Object.values(worldCameraStops)) {
      placeWorldCamera(camera, { x:50, height:-.25, z:280, range }, aspect);
      const [u,v] = projectWorldTile(camera, screen, 53, .21, 276);
      const [hit] = ray.setFromCamera(u*2-1,1-v*2,camera).intersect(mesh, { firstHitOnly:true });
      assert.deepEqual([Math.round(hit.point[0]), Math.round(hit.point[2])], [53,276]);
    }
  } finally { mesh.geometry.dispose(); mesh.material.dispose(); }
});

test('a foreground slope still hides the projected tile on the far side', () => {
  const camera = createPerspectiveCamera3D({ near:.15, far:180 });
  const screen = new Float32Array(3), ray = new Raycaster3D();
  const mesh = bank(89, 16, 1, 2.4);
  try {
    placeWorldCamera(camera, { x:92, height:2.4, z:17, range:1 }, 1.6);
    const [u,v] = projectWorldTile(camera, screen, 89, -.25, 16);
    const hits = ray.setFromCamera(u*2-1,1-v*2,camera).intersect(mesh);
    assert.equal(hits.length, 2);
    assert.ok(hits[0].point[0] >= 91 && hits[0].point[2] > 17);
    assert.deepEqual([Math.round(hits[1].point[0]), Math.round(hits[1].point[2])], [89,16]);
  } finally { mesh.geometry.dispose(); mesh.material.dispose(); }
});

function controls() {
  let tap, notify, active=true, target, changes=0;
  const listeners=new Map();
  const ui={}, screen={ x:-24, y:0, width:688, height:360 };
  const ground={ parent:ui, hitArea:screen };
  const button={ parent:ui, hitArea:{ ...screen, width:52 } };
  const pointer={ events:{tap:'tap'}, observe(fn){ notify=fn; return ()=>{notify=undefined;}; } };
  const stage={
    on(type, fn, options) {
      assert.equal(type, 'tap'); assert.equal(options.capture, true);
      tap=fn; return ()=>{tap=undefined;};
    },
    hitTest(){return target??ground;}
  };
  const surface={
    clientWidth:688, clientHeight:360,
    addEventListener(name,fn){assert.equal(listeners.has(name),false);listeners.set(name,fn);},
    removeEventListener(name,fn){assert.equal(listeners.get(name),fn);listeners.delete(name);}
  };
  surface.ownerDocument={activeElement:surface,visibilityState:'visible',hasFocus:()=>true};
  const game={ ui, screen, browser:{ pointer, stage, toStage:(x,y)=>({x,y}) } };
  const motion = createWorldCameraMotion();
  const input = bindWorldCameraInput(game,surface,motion,()=>active,()=>{changes++;});
  const send = (kind,session,x,at=ground) => notify({kind,target:at,contact:{session,globalX:x,globalY:100}});
  const blocked = session => {
    let prevented=false;
    tap({payload:{session},stopImmediatePropagation(){prevented=true;}});
    return prevented;
  };
  return {
    input, motion, send, blocked, button, surface, game, hide(){active=false;},
    get changes(){return changes;},
    key(key,options={},at=ground) {
      let prevented=false;
      target=at;
      listeners.get('keydown')({target:surface,key,preventDefault(){prevented=true;},...options});
      return prevented;
    },
    scroll(deltaY,deltaMode=0,at=ground){
      target=at;listeners.get('wheel')({deltaY,deltaMode,clientX:100,clientY:100,preventDefault(){}});
    },
    dispose(){input.dispose();assert.deepEqual([tap,notify,listeners.size],[undefined,undefined,0]);}
  };
}

test('pinching with one stationary finger consumes both taps, including a delayed release', () => {
  const c=controls(), first={pointerType:'touch'}, second={pointerType:'touch'};
  try {
    c.send('begin',first,200);
    c.send('begin',second,300);
    c.send('move',second,325);
    assert.equal(c.motion.target,.8);
    assert.equal(c.blocked(second),true);
    c.send('end',second,325);
    assert.equal(c.blocked(first),true);
    c.send('end',first,200);
    const tap={pointerType:'touch'};
    c.send('begin',tap,100);
    assert.equal(c.blocked(tap),false);
    c.send('end',tap,100);
  } finally { c.dispose(); }
});

test('a returning drag and a reset both cancel a pending walk', () => {
  const c=controls(), first={pointerType:'touch'};
  try {
    c.send('begin',first,200);
    c.send('move',first,400);
    c.send('move',first,200);
    assert.equal(c.motion.target,1);
    assert.equal(c.blocked(first),true);
    c.send('cancel',first,200);
    const next={pointerType:'touch'};
    c.send('begin',next,120);
    c.input.reset();
    c.send('move',next,360);
    assert.equal(c.blocked(next),true);
  } finally { c.dispose(); }
});

test('a touch shared with a control cannot walk or zoom in either order, even if the control finger slides onto the map', () => {
  for (const uiFirst of [false,true]) {
    const c=controls(), map={pointerType:'touch'}, ui={pointerType:'touch'};
    try {
      if(uiFirst)c.send('begin',ui,300,c.button);
      c.send('begin',map,200);
      if(!uiFirst)c.send('begin',ui,300,c.button);
      c.send('move',ui,450);
      assert.equal(c.motion.target,1);
      assert.equal(c.blocked(ui),false);
      c.send(uiFirst?'end':'cancel',ui,450);
      assert.equal(c.blocked(map),true);
      c.send('end',map,200);
      const next={pointerType:'touch'};
      c.send('begin',next,200);
      assert.equal(c.blocked(next),false);
      c.send('end',next,200);
    } finally { c.dispose(); }
  }
});

test('a held mouse click only loses its walk when a wheel gesture actually changes the camera', () => {
  const c=controls(), mouse={pointerType:'mouse'};
  try {
    c.send('begin',mouse,100);
    c.scroll(-100,0,c.button);
    assert.equal(c.blocked(mouse),false);
    c.scroll(-500);
    assert.equal(c.motion.target,worldCameraStops.near);
    assert.equal(c.blocked(mouse),true);
    c.send('end',mouse,100);
    const next={pointerType:'mouse'};
    c.send('begin',next,100);
    c.scroll(-500);
    assert.equal(c.blocked(next),false);
    c.send('end',next,100);
    assert.equal(c.changes,1);
  } finally { c.dispose(); }
});

test('focused map shortcuts step in and out and reset, without walking under a held pointer', () => {
  const c=controls(), mouse={pointerType:'mouse'};
  try {
    c.send('begin',mouse,100);
    assert.equal(c.key('+',{shiftKey:true}),true);
    assert.equal(c.motion.target,worldCameraStops.near);
    assert.equal(c.blocked(mouse),true);
    c.send('end',mouse,100);
    c.key('-');
    assert.equal(c.motion.target,1);
    c.key('-');
    assert.equal(c.motion.target,worldCameraStops.far);
    c.key('-');
    assert.equal(c.changes,3);
    c.key('0');
    assert.equal(c.motion.target,1);
    c.key('+',{code:'NumpadAdd'});
    assert.equal(c.motion.target,worldCameraStops.near);
    assert.equal(c.changes,5);
  } finally { c.dispose(); }
});

test('camera shortcuts yield to editing, system chords, modal views and inactive maps', () => {
  const c=controls(), page=c.surface.ownerDocument;
  try {
    for(const options of [{ctrlKey:true},{metaKey:true},{altKey:true},{isComposing:true},
      {defaultPrevented:true},{repeat:true},{target:{tagName:'INPUT'}}]){
      for(const key of ['+','-','0'])assert.equal(c.key(key,options),false);
    }
    assert.equal(c.key('Enter'),false);
    assert.equal(c.key('-',{shiftKey:true}),false);
    assert.equal(c.key('+',{},c.button),false);
    page.activeElement={tagName:'TEXTAREA'};
    assert.equal(c.key('+'),false);
    page.activeElement=c.surface;
    page.visibilityState='hidden';
    assert.equal(c.key('+'),false);
    page.visibilityState='visible';
    c.game.paused=true;
    assert.equal(c.key('+'),false);
    c.game.paused=false;
    c.hide();
    assert.equal(c.key('+'),false);
    assert.equal(c.changes,0);
  } finally { c.dispose(); }
});

test('wheel deltas are continuous in pixels, lines and pages and ignore covered ground', () => {
  const c=controls();
  try {
    c.scroll(10);
    assert.ok(c.motion.target>1 && c.motion.target<1.1);
    c.scroll(-1,1);
    assert.ok(c.motion.target<1);
    c.scroll(1,2);
    assert.equal(c.motion.target,worldCameraStops.far);
    c.scroll(-500,0,c.button);
    c.hide();
    c.scroll(-500);
    assert.equal(c.motion.target,worldCameraStops.far);
  } finally { c.dispose(); }
});

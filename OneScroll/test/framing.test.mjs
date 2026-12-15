import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';
const { createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { positionCamera, walkAxes } = await import('../src/framing.mjs');

for (const aspect of [400 / 860, 430 / 775]) {
  test('the river skyline and stone arch fit inside the vertical viewport at ' + aspect, () => {
    const camera = createPerspectiveCamera3D({ aspect });
    const visible = (pt, inset) => {
      const [x,y,z] = camera.worldToScreenPoint([],pt);
      assert.ok(Math.abs(x) < 1-inset && y < .81 && y > -.86 && z < 1 && z > -1, JSON.stringify({pt,x,y,z}));
    };
    for (const z of [6, 2.8, 1.4]) {
      positionCamera(camera,{ x:0, z, district:'river' },1);
      camera.updateViewMatrices();
      for (const p of [[-5.95,3.6,-5.8],[-3.75,5.4,-5.8],[-1.45,3.6,-5.8],[-.45,5.8,-14]]) visible(p, .03);
    }
    for (const z of [-2,-5,-8,-9.25]) {
      positionCamera(camera,{ x:0,z,district:'huizhou' },1);
      camera.updateViewMatrices();
      for (const x of [-3.6,3.6]) visible([x,3.2,-9.25], .02);
    }
    for(const zoom of [.72,1,1.7]) {
      positionCamera(camera,{ x:4, z:-4, district:'river' },zoom);
      camera.updateViewMatrices();
      visible([4,0,-4],.25);
      visible([4,1.8,-4],.25);
    }
  });
}
test('straight thumb movement follows the path and releasing it stops', () => {
  assert.deepEqual(walkAxes(0,0),[0,0]);
  assert.deepEqual(walkAxes(.12,-1),[0,-1]);
  assert.deepEqual(walkAxes(1,.03),[1,0]);
  const [x,z]=walkAxes(-.6,-.8);
  assert.ok(x < 0 && z < 0 && Math.hypot(x,z) <= 1.00001);
});

test('the optional left-bank study frames both landmarks at once', () => {
  const camera=createPerspectiveCamera3D({ aspect:400/860 });
  positionCamera(camera,{x:-3.8, z:2.6, district:'river'});
  camera.updateViewMatrices();
  for (const p of [[-3.8,0,2.6],[-3.75,5.4,-5.8],[-.45,6.1,-14]]) {
    const [x,y] = camera.worldToScreenPoint([],p);
    assert.ok(Math.abs(x)<.86 && y<.81 && y>-.8, JSON.stringify({x,y,p}));
  }
});

test('a brush stroke must start near the water and travel toward the opposite bank', async () => {
  const { inkStroke } = await import('../src/framing.mjs');
  const drag = (x,y,dx,dy) => inkStroke({x:x+dx,y:y+dy,totalX:dx,totalY:dy});
  assert.equal(drag(230,540,18,-150),1);
  assert.equal(drag(86,740,15,-200),0);
  assert.equal(drag(210,490,160,-108),0);
  assert.equal(drag(230,410,0,124),0);
  assert.ok(drag(200,500,12,-44)>0 && drag(200,500,12,-44)<1);
});

test('Safari lift at the press position preserves the last ink and colour-plate movement', async () => {
  const { createDragTrace, inkStroke } = await import('../src/framing.mjs');
  const track = createDragTrace();
  const send = (phase, x, y) => track({ phase, x, y, totalX:x-239, totalY:y-487 });
  send('start',264,338);
  send('move',265,333);
  const stroke = send('end',239,487);
  assert.equal(stroke.phase,'end');
  assert.equal(inkStroke(stroke),1);
  send('start',133,489);
  assert.equal(send('end',239,487).totalX,-106);
  send('start',133,489);
  assert.equal(send('end',272,489).totalX,33);
});

test('a cancelled, retraced or new gesture cannot reuse an earlier stroke', async () => {
  const { createDragTrace, inkStroke } = await import('../src/framing.mjs');
  const track = createDragTrace();
  const send = (phase, dy) => track({ phase, x:220, y:504+dy, totalX:0, totalY:dy });
  send('start',-149);
  assert.equal(send('cancel',-149).phase,'cancel');
  assert.equal(inkStroke(send('end',0)),0);
  send('start',-133);
  send('move',-3);
  assert.equal(inkStroke(send('end',0)),0);
  send('start',-155);
  send('start',-14);
  assert.ok(inkStroke(send('end',0)) < 1);
});

test('the portrait shows the shoes, hairpin and brush between the top and bottom controls', async () => {
  const { positionPortrait } = await import('../src/framing.mjs');
  for(const aspect of [400/860,430/775,375/812]){
    const camera=createPerspectiveCamera3D({aspect});
    positionPortrait(camera,{x:0,z:5});
    camera.updateViewMatrices();
    for(const y of [0,2.09]) for(const x of [-.63,.63]) {
      const [px,py] = camera.worldToScreenPoint([],[x,y,5.27]);
      assert.ok(Math.abs(px)<.97 && py<.77 && py>-.77,JSON.stringify({aspect,px,py}));
    }
  }
});

test('in the journal the pagoda finial is beside the traveler, clear of the hairpin', async () => {
  const {positionPortrait}=await import('../src/framing.mjs');
  for(const aspect of [400/860,430/775,375/812]){
    const camera=createPerspectiveCamera3D({aspect});
    positionPortrait(camera,{x:0,z:5});
    camera.updateViewMatrices();
    const [x]=camera.worldToScreenPoint([],[-.45,6.03,-14]);
    const [hair]=camera.worldToScreenPoint([],[0,2,5]);
    assert.ok(Math.abs(x-hair)>.38 && Math.abs(x)<.87,JSON.stringify({x,hair}));
  }
});

test('a close portrait frames the face and topknot below the nameplate during the whole dolly',async()=>{
  const {positionPortrait}=await import('../src/framing.mjs');
  for(const aspect of [375/812,400/860,430/775]){
    const camera=createPerspectiveCamera3D({aspect});
    let previous=0;
    for(let step=0;step<=8;step++){
      positionPortrait(camera,{x:0,z:5},step/8);
      camera.updateViewMatrices();
      const eye=camera.worldToScreenPoint([],[0,1.68,5.14]);
      const chin=camera.worldToScreenPoint([],[0,1.51,5.125]);
      const pin=camera.worldToScreenPoint([],[-.206,2.01,5.01]);
      assert.ok(pin[1]<.774 && Math.abs(pin[0])<.92 && chin[1]>-.65,JSON.stringify({pin,chin}));
      assert.ok(eye[1]-chin[1] > previous,'the face must grow steadily as the camera approaches');
      previous=eye[1]-chin[1];
    }
    assert.ok(previous>.27);
  }
});

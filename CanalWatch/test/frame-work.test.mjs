import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { bake } from '../src/art-cache.mjs';
import { createWorld, callWave, build, step, makePath } from '../src/sim/world.mjs';
import { toggleGate } from '../src/sim/campaign.mjs';
const { createFieldPublication } = await import('../src/native-ui.mjs');

test('unchanged field uses its last accessibility snapshot, updates in the same tick remain visible', () => {
  let reads = 0, field = { focused: 'plot-5' }, label = 'Gate', shown = true;
  const tree = {
    snapshot: { revision: 0 },
    publish(layoutRevision) {
      return this.snapshot = { revision: ++reads, layoutRevision, label, shown, focus: field?.focused };
    }
  };
  const publication = createFieldPublication(tree, () => field);
  const bind = { gate:{label:()=>label,visible:()=>shown} };
  publication.watch(bind);
  function tick() {
    bind.gate.label();
    bind.gate.visible();
    return publication.tree.publish();
  }
  const first = tick();
  for (let i=0;i<120;i++) assert.equal(tick(),first);
  assert.equal(reads,1);
  label='Open gate';
  assert.equal(tick().label,label);
  shown=false;
  assert.equal(tick().shown,false);
  field.focused='call';
  assert.equal(tick().focus,'call');
  publication.invalidate();
  assert.equal(tick().revision,5);
  field=undefined;
  assert.equal(tick().revision,6);
  assert.equal(tick().revision,7);
  field={ focused:'call' };
  assert.equal(tick().revision,8);
  assert.equal(publication.tree.publish(4).layoutRevision,4);
});

test('field and plot texture requests serialize and a refused request cannot block later bakes', async () => {
  let active=0;
  const game = { browser: { async textureFromStaticGraphics(root, options) {
    assert.equal(active++,0);
    try {
      await Promise.resolve();
      if (options.signal?.aborted) throw Error('cancelled');
      return root;
    } finally {active--;}
  } } };
  const cancelled = new AbortController();
  const a=bake(game,'buttons',{}), b=bake(game,'old plots',{signal:cancelled.signal}), c=bake(game,'new plots',{});
  cancelled.abort();
  assert.equal(await a,'buttons');
  await assert.rejects(b,/cancelled/);
  assert.equal(await c,'new plots');
  assert.equal(active,0);
});

test('in-place route samples preserve turning points, lane state and the fresh sample API', () => {
  const path=makePath([[0,0],[5,0],[5,7]]);
  const at={id:2};
  for (const s of [-1,0,4.95,5,5.01,8,12,15]) {
    const own=path.at(s);
    assert.equal(path.at(s,at),at);
    assert.deepEqual(at,{id:2,...own});
    assert.equal(at.angle,s<=5?0:Math.PI/2);
    assert.notEqual(own,path.at(s));
  }
});

test('multi-step frames retain every combat event in order and advance exactly the same world', () => {
  const create=()=>{
    const w=createWorld(13,'normal',{mode:'campaign'});
    w.wave=3;
    w.state='break';
    build(w,5,'crossbow');
    build(w,4,'trebuchet');
    build(w,7,'fire');
    callWave(w);
    return w;
  };
  const a=create(), b=create(), frame=[];
  const kinds=new Set();
  for (let i=0;i<220;i++) {
    if (i===80) {toggleGate(a,0);toggleGate(b,0);}
    frame.length=0;
    const expected=[];
    for (const dt of [.05,.05,.015]) {
      expected.push(...step(a,dt));
      assert.equal(step(b,dt,frame),frame);
    }
    assert.deepEqual(frame,expected);
    for (const {type} of frame) kinds.add(type);
    assert.equal(JSON.stringify(a),JSON.stringify(b));
  }
  for (const type of ['spawn','shot','hit','kill','dispatch','gate','held']) assert.ok(kinds.has(type),type);
});

test('upgrade sheet moves and changes owners without polling or activating a hidden tower', async () => {
  const { Sprite } = await import('@egret/engine');
  const { createCanalUi } = await import('../src/native-ui.mjs');
  let activations = [], reads = 0, creations = 0, closed = 0;
  const game = {
    browser: {},
    show(description,{bind}) {
      creations++;
      const root = new Sprite();
      const nodes = new Map(description.root.children.map(p=>[p.name,root.addChild(new Sprite())]));
      return {
        description, bind, visible:true, root,
        get: name=>nodes.get(name),
        rect: name=>description.root.children.find(p=>p.name===name),
        show(){ this.visible=true; }, hide(){ this.visible=false; },
        focus(name){ this.focused=name; }, refresh(){ bind.upgrade?.text(); },
        close(){ closed++;root.dispose(); }
      };
    }
  };
  const publication = createFieldPublication({},()=>ui.fixedField);
  const ui = createCanalUi(game, {}, {}, publication);
  const field = ui.show('field',{description:{root:{children:[]}},bind:{}});
  function open(title,y) {
    const children=[
      {name:'picker-paper',type:'panel',x:10,y,width:420,height:244},
      {name:'upgrade',type:'button',x:20,y:y+44,width:200,height:62}
    ];
    return ui.show('picker',{
      description:{label:title,root:{children}},
      bind:{
        'picker-paper':{pointerOnly:true,tap:()=>{}},
        upgrade:{tap:()=>activations.push(title),text:()=>{reads++;return title;},color:()=>0x884422}
      }
    },{focus:'upgrade'});
  }
  const sheet=open('Fire',350);
  assert.equal(ui.fixedField,sheet);
  sheet.bind.upgrade.tap();
  ui.close('picker');
  const previous=reads;
  for (let i=0;i<100;i++) sheet.refresh();
  sheet.bind.upgrade.tap();
  assert.equal(reads,previous);
  assert.equal(ui.view('picker'),undefined);
  assert.equal(ui.fixedField,field);
  assert.equal(ui.hit(30,90,'field'),null);
  assert.equal(open('Gong',150),sheet);
  assert.equal(sheet.description.label,'Gong');
  assert.equal(sheet.bind.upgrade.text(),'Gong');
  assert.equal(sheet.root.y,-200);
  sheet.bind.upgrade.tap();
  assert.deepEqual(activations,['Fire','Gong']);
  ui.close('picker');
  ui.clear();
  assert.equal(creations,2);
  assert.equal(closed,2);
});

test('read-only status counters retain their raster while publishing new values immediately', async () => {
  const { buildFieldUi } = await import('../src/native-field-ui.mjs');
  const { planCanalLayout } = await import('../src/native-layout.mjs');
  const { forecast } = await import('../src/sim/campaign.mjs');
  const world = createWorld(13,'normal',{mode:'campaign'});
  const uiState = {
    plots:world.plots.map(()=>({label:'plot'})), gates:[{},{}], forecast:forecast(world),
    silver:'银 300', lives:'命 18', grain:'粮船 0/3', water:'水位 38'
  };
  const { bind } = buildFieldUi({
    layout:planCanalLayout({width:540,height:973}), app:{world,three:true}, uiState, actions:{}
  });
  for (const [name,value] of Object.entries({silver:'银 230',lives:'命 17',grain:'粮船 1/3',water:'水位 39'})) {
    assert.equal(bind[name].retainLastText,true,name);
    uiState[name] = value;
    assert.equal(bind[name].text(),value);
  }
  for (const name of ['wave-time','guide','call-caption','dock-caption','speed-caption']) {
    assert.equal(bind[name].retainLastText,undefined,name);
  }
});

test('flat chart paints the nearer boat over the farther one as the river doubles back', async () => {
  const { Sprite } = await import('@egret/engine');
  const { getDrawOrder } = await import('@egret/engine/display');
  const { createView } = await import('../src/view.mjs');
  const parent = new Sprite();
  const game = {
    world: parent, reducedMotion: true,
    sprite(paint, layer) {
      const node = layer.addChild(new Sprite());
      paint?.(node.graphics);
      return node;
    },
    rect(x,y,w,h,color,layer) { return layer.addChild(new Sprite()); }
  };
  const view = createView(game, { sound() {} });
  const world = createWorld(13, 'normal');
  world.raiders = [200, 180].map((y, id) => ({ id, y, x: 180, kind: 'skiff', way: 'water', angle: 0, s: 10, hp: 92, max: 92 }));
  view.show(world, []);
  const boats = parent.getChildAt(5);
  const first = boats.getChildAt(0);
  assert.ok(getDrawOrder(boats).at(-1) === first);
  world.raiders[0].y = 176;
  view.show(world, []);
  assert.ok(getDrawOrder(boats)[0] === first);
  assert.ok(boats.getChildAt(0) === first);
});

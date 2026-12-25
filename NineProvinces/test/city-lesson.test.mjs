import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {createGame, startWork, advance}=await import('../src/sim/world.mjs');
const {cityLesson}=await import('../src/ui/city-lesson.mjs');
const {buildRealmSheet}=await import('../src/ui/native-realm-hud.mjs');
const {restoreCampaignView}=await import('../src/save-view.mjs');
const {createMapReadingScale}=await import('../src/view3d/canvas-policy.mjs');

function fixture() {
  const state=createGame({seed:184,faction:'liubei',branch:'free'});
  return {state,sel:{node:'pingyuan'},paused:true,firstMonth:{day:state.day,dismissed:false}};
}

test('selected-city tutorial follows real quotes, the work queue and completion notices',()=>{
  const app=fixture(),s=app.state,id=app.sel.node;
  const read=()=>cityLesson(app,id,'overview');
  const unchanged=JSON.stringify(s);
  assert.equal(read().step,1);
  assert.equal(read().action,'works');
  assert.equal(JSON.stringify(s),unchanged);
  const kind=read().kind;
  assert.ok(startWork(s,s.player,id,kind).ok);
  assert.equal(read().action,'clock');
  assert.equal(read().step,2);
  const days=s.nodes[id].work.left;
  for(let i=0;i<days;i++)assert.ok(advance(s));
  assert.equal(read().action,'orders');
  assert.equal(read().step,3);
  app.firstMonth=restoreCampaignView(s,app).firstMonth;
  assert.equal(read().step,3);
  assert.equal(cityLesson(app,id,'orders'),null);
  app.firstMonth.dismissed=true;
  assert.equal(read(),null);
  app.firstMonth=null;
  assert.equal(read(),null);
});

test('city guidance never purchases works or starts time without an explicit order',()=>{
  const app=fixture(),s=app.state,id=app.sel.node;
  const side=()=>buildRealmSheet(app,'overview',{portrait:false,width:335,height:500,top:110},tab=>app.tab=tab);
  app.hud={refresh(){}};
  const before=JSON.stringify(s);
  side().bind['lesson-next'].tap();
  assert.equal(app.tab,'works');
  assert.equal(app.paused,true);
  assert.equal(JSON.stringify(s),before);
  s.factions[s.player].coin=0;
  assert.equal(cityLesson(app,id,'overview').action,'orders');
  side().bind['lesson-skip'].tap();
  assert.equal(side().bind['lesson-next'],undefined);
});

test('map readability waits for a still camera, caps the pixel cost and never lowers the engine scale',()=>{
  const view={x:10,z:20,d:55},screen={clientWidth:1200,clientHeight:800};
  for(const software of [true,false]){
    const read=createMapReadingScale(software);
    const current=software ? .34 : .6;
    for(let i=0;i<7;i++)assert.equal(read(view,.1,current,1,screen),current);
    for(let i=0;i<2;i++) read(view,.1,current,1,screen);
    const sharpened=read(view,.1,current,1,screen);
    assert.ok(sharpened>current&&sharpened<=1);
    assert.ok(sharpened**2*1200*800<=(software?420001:1600001));
    assert.equal(read(view,.1,1,1,screen),1);
    assert.equal(read({...view,x:11},.1,current,1,screen),current);
    assert.equal(read(null,.1,current,1,screen),current);
  }
});

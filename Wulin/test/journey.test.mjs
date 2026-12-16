import assert from 'node:assert/strict';
import test from 'node:test';
import { SECTS } from '../src/data/sects.mjs';
import { PLACE_BY_ID } from '../src/data/places.mjs';
import { createWorld, deliverLetter } from '../src/core/world.mjs';
import { journeyView, takeLetter } from '../src/core/journey.mjs';
import { serialize, deserialize } from '../src/core/save.mjs';
import { journeyRows } from '../src/ui/journey-ui.mjs';
import '../vendor/node-register.mjs';
const {createLocale}=await import('../src/ui/locale.mjs');

function accept(world,index=0){
  const {season,home,routes}=journeyView(world),route=routes[index];
  const order={season,home,end:route[3],via:route.slice(1,3).join('/')};
  assert.equal(takeLetter(world,{...order,end:'invalid'}),false);
  assert.ok(takeLetter(world,order));
  assert.equal(takeLetter(world,order),false);
  return route;
}
function visit(state,choice){
  const {season,target,step}=journeyView(state);
  const action={season,target,step,choice};
  assert.equal(deliverLetter(state,{...action,step:step+1}),null);
  const result=deliverLetter(state,action);
  assert.equal(deliverLetter(state,action),null);
  assert.equal(result.done,step===2);
  return result;
}
test('all starting schools offer different walkable itineraries without changing an old save or its RNG',()=>{
  for(const {id} of SECTS){
    const w=createWorld({playerSect:id,seed:7}),file=serialize(w);
    const {routes}=journeyView(w);
    assert.equal(routes.length,2);
    assert.notDeepEqual(routes[0],routes[1]);
    for(const r of routes){
      assert.equal(new Set(r).size,4);
      r.slice(1).forEach((place,i)=>assert.ok(PLACE_BY_ID[r[i]].roads.includes(place)));
    }
    assert.equal(serialize(w),file);
    const rng=w.rng;
    accept(w,1);
    for(const c of ['trade','aid','trade'])visit(w,c);
    assert.equal(w.rng,rng);
  }
});
test('the third post pays once, including after a mid-trip browser save',()=>{
  for(const [orders,silver,grain,renown] of [[['aid','aid','aid'],0,0,8],[['trade','trade','trade'],140,0,0],[['trade','aid','trade'],60,6,2]]){
    let state=createWorld(),read=()=>state.sects[state.playerSect];
    const before=JSON.parse(JSON.stringify(read()));
    accept(state);
    visit(state,orders[0]);state=deserialize(serialize(state)).state;
    visit(state,orders[1]);assert.deepEqual(read(),before);
    const {receipt}=visit(state,orders[2]);
    assert.equal(read().silver-before.silver,silver);
    assert.equal(read().grain-before.grain,grain);
    assert.equal(read().renown-before.renown,renown);
    for(const k of Object.keys(before.res))assert.equal(read().res[k]-before.res[k],receipt.res[k]??0);
    assert.equal(journeyView(state).phase,'done');
    assert.equal(journeyView(deserialize(serialize(state)).state).phase,'done');
    assert.equal(state.log.filter(e=>e.text.includes('三驿已达')).length,1);
    assert.doesNotMatch(createLocale('en').translate(state.log.at(-1).text),/\p{Script=Han}/u);
  }
});
test('new seasons retire unfinished trips and keep distinct seals, milestones pay only once',()=>{
  const w=createWorld({seed:9});accept(w);
  const first=journeyView(w);w.day=90;
  assert.equal(deliverLetter(w,{...first,choice:'trade'}),null);
  let count=0;
  for(let i=1;i<=30;i++){
    w.day=i*90;
    const v=journeyView(w);
    assert.equal(v.phase,'offer');
    accept(w,i%2);visit(w,'aid');visit(w,'aid');
    const {receipt}=visit(w,'aid');
    const now=journeyView(w).stamps;
    assert.deepEqual(now,[...new Set(now)]);
    assert.equal(Math.floor(now.length/5)>Math.floor(count/5),receipt.milestone);
    count=now.length;
  }
  assert.ok(count>=10);
  w.outcome={result:'won'};assert.equal(journeyView(w),null);
});
test('the travel card localises each decision and deep links back to the right town',()=>{
  const world=createWorld({seed:131}),ui={language:'en',journeyOpen:true,mapPlace:'unknown'};
  const card=()=>journeyRows({world,ui})[0];
  assert.doesNotMatch(JSON.stringify(card()),/\p{Script=Han}|undefined/u);
  accept(world);
  for(let i=0;i<3;i++){
    assert.ok(card().children.some(c=>c._action==='journey-open'));
    ui.mapPlace=journeyView(world).target;
    assert.doesNotMatch(JSON.stringify(card()),/\p{Script=Han}|undefined/u);
    visit(world,'trade');
  }
  assert.doesNotMatch(JSON.stringify(card()),/\p{Script=Han}|undefined/u);
});

test('last stop and receipt both show only the renown that fits under the cap',()=>{
  const w=createWorld({playerSect:'shaolin',seed:7});
  accept(w);
  visit(w,'aid');visit(w,'aid');
  w.sects.shaolin.renown=999;
  assert.equal(journeyView(w).options[0].finish.renown,1);
  assert.equal(visit(w,'aid').receipt.renown,1);
  assert.equal(w.sects.shaolin.renown,1000);
});

test('a courier can collect all twenty seals from any starting sect and resumes at the last destination',()=>{
  for(const {id} of SECTS){
    let w=createWorld({playerSect:id,seed:7}),last,milestones=0;
    for(let turn=0;turn<30;turn++){
      w.day=turn*90;
      const v=journeyView(w);
      if(last)assert.equal(v.home,last,id);
      if(v.stamps.length===20)break;
      last=accept(w,1).at(-1);
      visit(w,'trade');visit(w,'aid');
      if(visit(w,'trade').receipt.milestone)milestones++;
      w=deserialize(serialize(w)).state;
    }
    assert.equal(journeyView(w).stamps.length,20,id);
    assert.equal(milestones,4,id);
  }
});

test('a malformed courier record cannot replace a world even with a matching checksum',()=>{
  const w=createWorld({seed:17});
  assert.ok(deserialize(serialize(w)).ok);
  accept(w);const initial=w.journey;
  for(const patch of [{road:null},{road:['songshan','songshan','songshan','songshan']},{marks:['x']},
    {marks:['aid','aid','aid']},{stamps:['x']},{season:1},{receipt:{}}]){
    const bad=serialize({...w,journey:{...initial,...patch}});
    assert.equal(deserialize(bad).ok,false);
  }
  for(let i=0;i<3;i++)visit(w,'trade');
  assert.equal(deserialize(serialize(w)).ok,true);
  delete w.journey.receipt.res;
  assert.equal(deserialize(serialize(w)).ok,false);
});

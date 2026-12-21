import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RAIDERS } from '../src/sim/data.mjs';
import { createWorld, build, callWave, landingPoint, starsOf, step } from '../src/sim/world.mjs';
import {
  CHAPTERS, OFFICERS, waitLimit, grainRisk, chooseEvent, dispatch, forecast, improveDock, openCanal, predictGate, toggleGate, useSkill
} from '../src/sim/campaign.mjs';
import { INCIDENTS } from '../src/sim/locale/words.mjs';
import { playCampaign, score } from '../tools/campaign-balance.mjs';
import '../vendor/node-register.mjs';

const { openSave, recordCampaign, SAVE_KEY, freshSave } = await import('../src/saves.mjs');
const { createMemorySaveStorage } = await import('@egret/engine/kit');

const start = (chapter = 0, officer = 'marshal', rank = 1) =>
  createWorld(997, 'normal', {mode:'campaign', chapter, officer, rank});

function run(w, seconds) {
  const events = [];
  for (let i = 0; i < Math.round(seconds*20); i++) events.push(...step(w,0.05));
  return events;
}

function unit(w, kind, s) {
  const {way,hp} = RAIDERS[kind];
  const r = { id:w.nextId++,kind,way,hp,max:hp,s,slow:0,burnLeft:0,lane:0,...w.ways[way].at(s) };
  w.raiders.push(r);
  return r;
}

test('each chapter has five patrols, its own chart, reachable plots and two gates', () => {
  const charts = [start(0),start(1),start(2)];
  for (const field of ['paths','plots','gates','waves']) {
    assert.equal(new Set(charts.map(w=>JSON.stringify(w[field]))).size,3);
  }
  for (const w of charts) {
    assert.equal(w.waves.length,5);
    assert.ok(w.waves[4].some(g => g.kind === 'flagship'));
    assert.equal(w.plots.length,w.towers.length);
    for (const [x,y] of w.plots) {
      const dw = w.ways.water.nearest(x,y).distance, dr = w.ways.road.nearest(x,y).distance;
      assert.ok(dw > 49 && dr > 27 && Math.min(dw,dr) < 150);
    }
    const [a,b] = w.gates;
    assert.ok(a.at > 0 && a.at < b.at && b.at < w.ways.water.length);
    assert.ok(build(w,5,'crossbow').ok);
    assert.deepEqual([w.towers[5].x,w.towers[5].y],w.plots[5]);
    const events = run(w,23);
    assert.equal(events.filter(e=>e.type==='dispatch').length,1);
    assert.equal(w.campaign.barges.length,1);
  }
});

test('one gate stops both lanes, early release protects grain and leaves the cooldown running', () => {
  const w = start(), c = w.campaign;
  dispatch(w);
  const gate = w.gates[0];
  const barge = c.barges[0];
  barge.s = gate.at-40;
  const enemy = unit(w,'junk',gate.at-40);
  const p = forecast(w).gates[0];
  assert.deepEqual([p.boats,p.grain,p.cost],[1,1,0]);
  const snapshot = JSON.stringify(w);
  const predicted = predictGate(w,0);
  assert.equal(JSON.stringify(w),snapshot);
  assert.equal(predicted.traces.length,2);
  assert.ok(predicted.traces.every(t=>t.blocked));
  assert.ok(predicted.traces.find(t=>!t.friendly).landing);
  assert.equal(toggleGate(w,0).open,false);
  const events = run(w,3);
  assert.equal(events.filter(e=>e.type==='held').length,1);
  assert.ok(enemy.pinned && barge.blocked);
  assert.equal(c.held,1);
  assert.equal(toggleGate(w,0).open,true);
  assert.equal(toggleGate(w,0).why,'cooling');
  run(w,2);
  assert.ok(barge.s>gate.at && enemy.s>gate.at && !barge.blocked && !enemy.pinned);
  assert.equal(c.lost,0);
});

test('manual dispatch, automatic convoy and a locked gate keep friendly hulls apart', () => {
  const w = start(), c = w.campaign;
  assert.equal(dispatch(w).ok,true);
  assert.equal(dispatch(w).why,'cooling');
  callWave(w);
  const [a,b] = c.barges;
  assert.ok(a.s-b.s > 50);
  run(w,4);
  assert.deepEqual([a.wait,b.wait],[0,0]);
  toggleGate(w,0);
  run(w,2);
  assert.ok(a.blocked && b.blocked && a.s-b.s > 50);
  assert.equal(run(w,6).filter(e=>e.type==='loss').length,2);
  assert.equal(c.lost,2);
});

test('dock upgrades cost silver and change delivery income and grain tolerance', () => {
  const w = start(), c = w.campaign;
  const initial = w.silver, price = forecast(w).dock.cost;
  assert.ok(improveDock(w).ok);
  assert.equal(w.silver,initial-price);
  assert.ok(improveDock(w).ok);
  assert.equal(improveDock(w).why,'top');
  assert.equal(forecast(w).dock.ok,false);
  dispatch(w);
  const payment = run(w,18).find(e=>e.type==='delivery');
  assert.equal(payment.silver,75);
  assert.equal(c.delivered,1);
  assert.equal(c.income,75);
  assert.equal(w.silver,initial-w.spent+75);
});

test('the spillway changes speed, the landing point and actual crew arrivals', () => {
  const w = start(), c = w.campaign;
  const s = w.ways.water.nearest(422,231).s;
  const junk = unit(w,'junk',s);
  const dry = landingPoint(junk,w);
  const porter = unit(w,'raider',c.flood[0]+8), before = porter.s;
  const water = c.water;
  assert.ok(openCanal(w).ok);
  assert.equal(openCanal(w).why,'cooling');
  assert.equal(c.water,water-35);
  const wet = landingPoint(junk,w);
  assert.ok(wet.s < c.flood[0] && wet.s < dry.s);
  junk.hp = 0.1; junk.burnLeft = 1; junk.burn = 10;
  const arrivals = run(w,1).filter(e=>e.type==='ashore');
  assert.equal(arrivals.length,2);
  assert.ok(arrivals.every(e=>w.ways.road.nearest(e.x,e.y).s < c.flood[0]));
  assert.ok(porter.s-before < 20);
  run(w,8);
  assert.equal(c.floodLeft,0);
});

test('rain, storm, night, water level and officers have mechanical effects', () => {
  const a = start(), b = start(1);
  callWave(a); callWave(b);
  const water = a.campaign.water, high = b.campaign.water;
  run(a,1); run(b,1);
  assert.ok(a.campaign.water < water && b.campaign.water > high);
  b.campaign.weather = 'storm';
  b.campaign.water = 99;
  assert.ok(run(b,1).some(e=>e.type==='flood'));
  assert.equal(b.lives,b.livesAtStart-3);
  assert.equal(b.campaign.overflows,1);
  for (const w of [a,b]) {
    build(w,9,'crossbow');
    w.towers[9].cooldown = 6;
  }
  b.campaign.light = 'night';
  run(a,1);run(b,1);
  assert.ok(a.towers[9].cooldown < b.towers[9].cooldown);
  useSkill(b);
  assert.equal(useSkill(b).why,'cooling');
  run(a,1);run(b,1);
  assert.ok(a.towers[9].cooldown > b.towers[9].cooldown);
  const junior = start(0,'steward'), senior = start(0,'steward',5);
  useSkill(junior); useSkill(senior);
  assert.ok(senior.silver > junior.silver);
  dispatch(senior);dispatch(a);
  run(senior,1);run(a,1);
  assert.ok(senior.campaign.barges[0].s > a.campaign.barges.at(-1).s);
});

test('wave choices freeze all clocks and actions, apply only once and do not repeat', () => {
  const w = start(), c = w.campaign;
  w.state = 'wave'; w.wave = 0;
  assert.ok(step(w,.05).some(e=>e.type==='event'));
  const first = c.event;
  assert.equal(first.options.length,3);
  const before = JSON.stringify(w);
  assert.deepEqual(run(w,2),[]);
  for (const action of [callWave,dispatch,useSkill,improveDock,openCanal,w=>toggleGate(w,0),w=>build(w,0,'crossbow')]) {
    assert.equal(action(w).why,'event');
  }
  assert.equal(JSON.stringify(w),before);
  assert.equal(chooseEvent(w,3).ok,false);
  assert.equal(chooseEvent(w,1).ok,true);
  assert.equal(chooseEvent(w,1).ok,false);
  assert.deepEqual(c.choices,[first.options[1].id]);
  w.state = 'wave'; w.wave = 2;
  step(w,.05);
  assert.notEqual(c.event.title,first.title);
});

test('quota, wall, breach and flagship defeat causes are distinct and final forecasts are safe', () => {
  for (const [chapter,reason] of [[0,'grain'],[0,'wall'],[1,'flood'],[2,'flagship']]) {
    const w = start(chapter);
    w.state='wave'; w.wave=4;
    if (reason==='wall') w.lives=0;
    if (reason==='flood') w.campaign.overflows=2;
    if (reason==='flagship') unit(w,'flagship',w.ways.water.length-0.1);
    const end = step(w,.05).find(e=>e.type==='lost');
    assert.equal(end.reason,reason);
    assert.equal(w.campaign.defeat,reason);
    assert.equal(forecast(w).dispatch.ok,false);
    assert.equal(starsOf(w),0);
    assert.deepEqual(step(w,.05),[]);
  }
  const w = start();
  dispatch(w); w.state='wave'; w.wave=4; w.campaign.delivered=2;
  assert.equal(step(w,.05).length,0);
  assert.equal(w.state,'wave');
  run(w,18);
  assert.equal(w.state,'won');
  assert.equal(starsOf(w),3);
  assert.equal(forecast(w).gates[0].ok,false);
  w.campaign.lost=1; assert.equal(starsOf(w),2);
  w.lives=1; assert.equal(starsOf(w),1);
});

test('Egret migrates classic records, remembers chapters, advances only the winning officer and caps rank', () => {
  const old = {best:{normal:2,hard:3},plays:7,wins:4,settings:{language:'en',sound:false,music:true,reducedMotion:true}};
  const memory = createMemorySaveStorage({[SAVE_KEY]:JSON.stringify({version:1,savedAt:'',data:old})});
  const save = openSave(memory);
  assert.equal(save.loadedVersion,1);
  assert.deepEqual(save.data,{...old,campaign:freshSave().campaign});
  assert.equal(openSave(memory).loadedVersion,2);
  const w = start(0,'steward');
  w.state='won'; w.campaign.delivered=3;
  assert.ok(save.update(d=>{assert.ok(recordCampaign(d,w));}));
  for (let i=0; i<6; i++) assert.ok(save.update(d=>{assert.equal(recordCampaign(d,w),false);}));
  w.state='lost';w.campaign.defeat='wall';
  assert.ok(save.update(d=>{recordCampaign(d,w);}));
  const loaded = openSave(memory).data;
  assert.deepEqual(loaded.best,old.best);
  assert.deepEqual(loaded.settings,old.settings);
  assert.deepEqual(loaded.campaign.stars,[3,0,0]);
  assert.deepEqual(loaded.campaign.ranks,{marshal:1,steward:5});
  assert.equal(loaded.campaign.unlocked,2);
  assert.equal(loaded.campaign.last.defeat,'wall');
  assert.equal(loaded.campaign.plays,8);
  assert.equal(loaded.campaign.wins,7);
});

test('all campaign choices, officers and action descriptions are bilingual', () => {
  const check = x => {
    assert.match(x.title,/[㐀-鿿]/); assert.ok(x.en && !/[㐀-鿿]/.test(x.en));
    if (x.desc !== undefined) {
      assert.match(x.desc,/[㐀-鿿]/); assert.ok(x.descEn && !/[㐀-鿿]/.test(x.descEn));
    }
  };
  for (const x of [...CHAPTERS,...Object.values(OFFICERS),...INCIDENTS,...INCIDENTS.flatMap(e=>e.options)]) check(x);
  for (const i of [0,1,2]) {
    const f = forecast(start(i));
    [...f.gates,f.canal,f.skill,f.dock,f.dispatch,f.weather,f.objective].forEach(check);
  }
});

test('fixed-seed replays, beginner clear, idle loss and paired gate control', () => {
  const run = () => playCampaign({chapter:0,seed:7,policy:'novice'});
  const w = run();
  assert.equal(w.state,'won');
  assert.equal(JSON.stringify(w),JSON.stringify(run()));
  assert.equal(score({chapter:0,policy:'idle'},4).wins,0);
  const open = score({chapter:2,policy:'open'},12);
  const managed = score({chapter:2,policy:'managed'},12);
  assert.ok(managed.wins>open.wins && managed.held>0 && open.held===0);
});

test('both gates consume one budget, even for wrapped cargo and expanded docks', () => {
  for(const wrap of [false,true]) for(const level of [1,2,3]){
    const w=start(), c=w.campaign;
    c.wrap=wrap;
    for(let i=1;i<level;i++) improveDock(w);
    const budget=(wrap?10:6)+level-1;
    assert.equal(waitLimit(c),budget);
    assert.equal(forecast(w).dispatch.limit,budget);
    dispatch(w);
    const b=c.barges[0];
    b.s=w.gates[0].at-28;
    toggleGate(w,0);
    run(w,budget/2);
    assert.equal(grainRisk(c).seconds,budget-Math.floor(budget/2));
    toggleGate(w,0);
    assert.equal(grainRisk(c),null);
    run(w,.1);
    assert.equal(grainRisk(c),null);
    b.s=w.gates[1].at-28;
    const before=JSON.stringify(w);
    assert.equal(grainRisk(c,predictGate(w,1)).id,b.id);
    assert.equal(JSON.stringify(w),before);
    toggleGate(w,1);
    run(w,budget/2-.05);
    assert.equal(grainRisk(c).gate,1);
    assert.equal(grainRisk(c).seconds,1);
    assert.equal(run(w,.05).filter(e=>e.type==='loss').length,1);
    assert.equal(grainRisk(c),null);
  }
});

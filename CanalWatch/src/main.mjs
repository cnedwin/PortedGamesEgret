// Rules and rendering share the original 960 × 540 canal. Native play views own every player control.
import { play } from '@egret/engine/play';
import { browserLanguages, browserSaveStorage, prefersReducedMotion } from '@egret/engine/web/kit';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { getLanguage, onLanguage, setLanguage, startLanguage, t } from './i18n.mjs';
import * as saves from './saves.mjs';
import * as canal from './sim/campaign.mjs';
import { connectChart } from './chart-input.mjs';
import { towerHit } from './tower-hit.mjs';
import { createChart } from './chart.mjs';
import { EARLY_BONUS, FIELD, PLOTS, RAIDERS, TOWERS, TOWER_KINDS, WAVES } from './sim/data.mjs';
import * as rules from './sim/world.mjs';
import { createLandingPreview } from './landing-preview.mjs';
import { createSound } from './sound.mjs';
import { planCanalLayout } from './native-layout.mjs';
import { createCanalUi, createFieldPublication } from './native-ui.mjs';
import { buildTitle, buildMenu, buildEnd, buildHelp, buildPanel, buildIncident } from './native-screens.mjs';
import { buildFieldUi, buildPicker } from './native-field-ui.mjs';
import { createHudTextGate } from './hud-text-gate.mjs';

const params = new URLSearchParams(location.search);
const frameElement = document.querySelector('#frame');
const ground = document.querySelector('#ground');
const firstPlot = 5;
let notice = null;
const save = saves.openSave(browserSaveStorage(), startLanguage(browserLanguages()), problem => {
  notice = problem.kind === 'write-failed' ? 'saveRefused' : 'saveReset';
});
const settings = () => save.data.settings;
setLanguage(params.get('lang') ?? settings().language);
const app = {
  save, screen: 'title', mode: 'campaign', chapter: save.data.campaign?.chapter ?? 0, officer: save.data.campaign?.officer ?? 'marshal', difficulty: params.get('difficulty') === 'hard' ? 'hard' : 'normal',
  world: null, selected: null, speed: 1, result: null, seed: Number(params.get('seed') ?? Date.now() % 100000),
  get notice() { return notice; }
};
const uiState = {
  silver: '', lives: '', wave: '', call: '', waveText: '', callText: '', speed: '', menu: '', guide: '', guideColor: 0xf2e7cc,
  gates: [{text:'',label:''}, {text:'',label:''}], callReady: false, landingVisible: false, landingPressed: false,
  plots: PLOTS.map(() => ({label:'',text:'+',recommended:false,selected:false,built:false}))
};
const hudTextGate = createHudTextGate();
let hudTextStage;
let game, mapRoot, view, sound, ui, layout, projection, layoutSignature, helpOpen = false, ready = false;
let pickerState = null, feedback = null, previewBoat = null, chartInput, held = null, panel = null, lastFocus = null, lastHover = null;
let pointerSource = 'keyboard', launching = false, warnUntil = 0;
const phrase = (pair, detail = false) => pair[getLanguage() === 'zh' ? (detail ? 'desc' : 'title') : (detail ? 'descEn' : 'en')];
const playing = () => app.screen === 'play' && !app.world?.campaign?.event;

const wavesOf = world => world.waves ?? WAVES;
const isIntercept = world => world?.mode === 'intercept';
const semantics = createUiSemantics({ maxNodes: 1024 });
const publication = createFieldPublication(semantics, () => ui?.fixedField);

function setSetting(key, value) {
  if (!save.update(data => { data.settings[key] = value; })) notice = 'saveRefused';
}
function screenLayout(made) {
  const screen = made.screen, safe = made.safe;
  const box = made.canvas.getBoundingClientRect();
  return planCanalLayout({ width: screen.width, height: screen.height, cssHeight: box.height, safe: {
    x: safe.x - screen.x, y: safe.y - screen.y, width: safe.width, height: safe.height
  } });
}
function placeMap(made) {
  const f = layout.field, box = made.canvas.getBoundingClientRect(), host = frameElement.getBoundingClientRect();
  mapRoot.x = f.x + made.screen.x;
  mapRoot.y = f.y + made.screen.y;
  mapRoot.scaleX = mapRoot.scaleY = f.scale;
  Object.assign(ground.style, {
    left: box.left - host.left + f.x * box.width / layout.width + 'px',
    top: box.top - host.top + f.y * box.height / layout.height + 'px',
    width: f.width * box.width / layout.width + 'px',
    height: f.height * box.height / layout.height + 'px'
  });
}
function arrange(made) {
  publication.invalidate();
  const next = screenLayout(made);
  const signature = JSON.stringify([next.width,next.height,next.safe,next.mode,next.field]);
  const changed = signature !== layoutSignature, focus = ui?.focused;
  layout = next;
  layoutSignature = signature;
  placeMap(made);
  if (changed) { chartInput?.cancel(); view?.resize(layout); }
  if (!ready) return;
  if (changed) {
    projection?.dispose();
    projection = createBrowserSemantics({ semantics, canvas: made.canvas,
      width: layout.width, height: layout.height, label: t('stage') });
    redrawAll(focus);
  } else projection?.sync();
}

globalThis.egretLaunch?.stage('assets');
const openUi = globalThis.egretLaunch?.withUiFallback?.(play) ?? play;
await openUi({
  fontFamily: 'Georgia, Songti SC, STSong, SimSun, serif',
  width: 1120, height: 680, portrait: { width: 540, height: 960 }, fit: 'expand',
  parent: frameElement, transparent: true, seed: app.seed, semantics: publication.tree,
  renderMode: 'on-demand',
  beforeRender() { ui?.decorate(); },
  // The richer score already opens its own host after a gesture. Avoid requiring
  // the optional native SFX host before the game can even display its title.
  audio: typeof globalThis.AudioContext === 'function',
  setup(made) {
    game = made;
    sound = createSound(game, { on: settings().sound, music: settings().music });
    mapRoot = game.sprite();
    view = createChart({ game, sound, app, ground, mapRoot, params, canvas: document.querySelector('#river'),
      onChange: () => { if (ready) redrawAll(ui.focused); } });
  },
  arrange: made => arrange(made),
  update: seconds => frame(seconds),
  onError: cause => { globalThis.egretLaunch?.fail(); console.error(cause); }
});

globalThis.egretLaunch?.stage('scene');
game.canvas.parentElement.style.zIndex = '1';
game.canvas.setAttribute('aria-label', t('stage'));
game.reducedMotion = settings().reducedMotion || prefersReducedMotion();
frameElement.dataset.motion=game.reducedMotion?'off':'on';
ui = createCanalUi(game, app, semantics, publication);
layout = screenLayout(game);
layoutSignature = JSON.stringify([layout.width,layout.height,layout.safe,layout.mode,layout.field]);
placeMap(game);
view.resize(layout);
projection = createBrowserSemantics({ semantics, canvas: game.canvas,
  width: layout.width, height: layout.height, label: t('stage') });

function positionPlots() {
  publication.invalidate();
  const field = ui.view('field');
  if (!field || !app.world) return;
  for (const [i, point] of (app.world.plots ?? PLOTS).entries()) {
    const name = 'plot-' + i, node = field.get(name), rect = field.rect(name);
    const {x,y} = view.project(...point);
    node.x = x - rect.width * .5;
    node.y = y - rect.height * .5;
  }
  view.drawMarks(app.world, uiState.plots);
}
function moveCamera() {
  app.zoom=view.scene?.zoom??1;
  closePicker();
  view.moved();
  positionPlots();
}
function previewHandle(name) {
  if (name === held) return;
  held = name;
  if (!app.world?.campaign) return;
  if (name) {
    closePicker();
    feedback = null;
    const action = name === 'bypass' ? 'canal' : Number(name.slice(-1));
    const forecast=canal.predictGate(app.world, action);
    uiState.prediction=forecast;
    view.trace(forecast);
  } else view.trace(null);
  view.drawMarks(app.world,uiState.plots);
  refreshBar();
}
chartInput = connectChart({
  canvas: game.canvas, layout: () => layout,
  hit: ({x,y}) => ui.hit(x,y) ?? towerHit(view.scene,app.world.towers,layout.mode,x,y),
  active: playing, scene: () => view.scene, preview: previewHandle, changed: moveCamera,
  source: kind => { pointerSource = kind; },
  release: name => name === 'bypass' ? campaignAction('canal') : fieldActions.gate(Number(name.slice(-1))),
  tap(name, p) {
    if (name) { ui.focus(name); fieldActions.plot(Number(name.slice(5))); return; }
    closePicker();
    const point = view.unproject(p.x,p.y);
    if (point && isIntercept(app.world)) landingPreview.selectAt(point.x, point.y);
  }
});

function showReachOf(plot, kind, level) {
  const tower = app.world?.towers[plot];
  if (kind) view.showReach(plot, kind, level ?? 0);
  else if (tower) view.showReach(plot, tower.kind, tower.level);
  else view.showReach(null);
}
function towerStats(kind, level) {
  const stats = TOWERS[kind].levels[level];
  if (kind === 'gong') return t('towerRange', stats) + ' · ' + t('gongStats', {
    slow: Math.round(stats.slow * 100), haste: Math.round(stats.haste * 100), aura: stats.aura });
  return stats.minRange
    ? t('rangeBand', {min:stats.minRange,max:stats.range}) + ' · ' + t('impact',stats)
    : t('towerStats',stats);
}
function buildPreview(kind) {
  if (!pickerState || pickerState.tower || pickerState.previewKind === kind) return;
  pickerState.previewKind = kind;
  pickerState.stats = towerStats(kind, 0);
  showReachOf(pickerState.plot, kind);
}
function showPicker(focus) {
  if (!pickerState) return;
  const built = buildPicker({ layout, app, uiState, position:view.project(...app.world.plots[pickerState.plot]), picker: pickerState, actions: fieldActions });
  ui.show('picker', built, {focus:focus ?? (pickerState.tower ? (TOWERS[pickerState.tower.kind].levels[pickerState.tower.level+1] ? 'upgrade' : 'sell') : 'kind-crossbow')});
}
function openPicker(plot) {
  if (app.screen !== 'play' || !app.world) return;
  app.selected = plot;
  const tower = app.world.towers[plot];
  const kind = tower?.kind ?? TOWER_KINDS[0];
  const level = tower && TOWERS[kind].levels[tower.level+1] ? tower.level+1 : tower?.level ?? 0;
  pickerState = { plot, tower, previewKind: kind, stats: towerStats(kind, level) };
  showReachOf(plot, kind, level);
  refreshPlots();
  showPicker();
}
function closePicker(refocus = false) {
  if (!pickerState) return;
  const plot = pickerState.plot;
  pickerState = null;
  ui.close('picker');
  view.showReach(null);
  refreshPlots();
  if (refocus) ui.focus('plot-' + plot);
}
function act(what, kind) {
  const world = app.world, plot = app.selected;
  if (app.screen !== 'play' || !world || plot === null) return;
  const result = what === 'build' ? rules.build(world,plot,kind) : what === 'upgrade' ? rules.upgrade(world,plot) : rules.sell(world,plot);
  if (!result.ok) {
    if (result.why === 'silver') showFeedback('needSilver',{n:rules.priceOf(world,plot,kind)-world.silver});
    return;
  }
  sound(what === 'sell' ? 'down' : 'build');
  // The river reads the new tower on this same display frame. The flat
  // adapter also maintains its own sprite registry between simulation steps.
  if (!view.scene) view.show(world, []);
  if (pickerState) closePicker(true);
  else refreshPlots();
  showReachOf(plot);
  const tower = world.towers[plot];
  if (what === 'sell') showFeedback('sold',{n:result.silver});
  else showFeedback(what === 'build' ? 'built' : 'upgraded',{tower:t(tower.kind),n:tower.level+1});
}
function previewWords(boat) {
  return t('landingSelected',{ship:t(boat.kind === 'flagship' ? 'shipFlagship' : 'shipJunk'),n:RAIDERS[boat.kind].crew});
}
const landingPreview = createLandingPreview({
  view, world: () => app.screen === 'play' && isIntercept(app.world) ? app.world : null,
  onSelect(boat) {
    const changed = previewBoat?.id !== boat?.id;
    previewBoat = boat;
    if (app.screen !== 'play' || !app.world) return;
    if (changed && boat) feedback = null;
    if (changed) say(boat ? previewWords(boat) : t('landingCleared'));
    refreshBar();
  }
});
function showFeedback(key, values) {
  feedback = { key, values, expires: performance.now() + 2400 };
  say(t(key, values));
  refreshBar();
}
function nextRoute(world, wave) {
  const raiders = wavesOf(world)[wave]?.map(({kind}) => RAIDERS[kind]) ?? [];
  const routes = new Set(raiders.map(({way}) => way));
  const route = t(routes.size > 1 ? 'routeBoth' : routes.has('water') ? 'routeWater' : 'routeRoad');
  return isIntercept(world) && raiders.some(({crew}) => crew) ? t('routeWithCrew',{route}) : route;
}
function gateReadiness(world) {
  const [upper,lower] = world.gates.map(({cooldownLeft}) => cooldownLeft <= 0);
  if (upper && lower) return t('gatesBothReady');
  if (upper || lower) return t('gateOneReady',{gate:t(upper?'gateUpper':'gateLower')});
  return t('gatesCooling');
}
function incomingBoats(world, gate) {
  if (!isIntercept(world) || gate.cooldownLeft > 0 || gate.shutLeft > 0) return 0;
  let count = 0;
  for (const boat of world.raiders) {
    if (boat.way !== 'water' || boat.hp <= 0 || boat.s > gate.at) continue;
    const speed = RAIDERS[boat.kind].speed * (1 - boat.slow);
    if (gate.at - 14 - boat.s <= speed * 2) count++;
  }
  return count;
}
function refreshGuide(world) {
  const preparing = world.state === 'ready', firstBuild = preparing && !world.towers.some(Boolean);
  if (uiState.plots[firstPlot].recommended !== firstBuild) {
    uiState.plots[firstPlot].recommended = firstBuild;
    if (ui?.view('field')) view.drawMarks(world, uiState.plots);
  }
  let message = '', color = 0xe4d6b7;
  const c = world.campaign;
  const risk = c && canal.grainRisk(c);
  if (c && held) {
    const info = held === 'bypass' ? uiState.forecast.canal : uiState.forecast.gates[Number(held.slice(-1))];
    const prediction=uiState.prediction;
    message = !info.ok ? t('gateCooling',{gate:phrase(info),s:Math.ceil(info.cooldown)}) :
      held==='bypass' ? phrase(info,true) : t('previewTraffic',{
        water:prediction.water,grain:prediction.traces.filter(r=>r.blocked&&r.friendly).length,
        foes:prediction.traces.filter(r=>r.blocked&&!r.friendly).length
      });
    color = 0xffdc95;
  }
  else if (risk) { message = t('guideRisk',{gate:t(risk.gate===1?'gateLower':'gateUpper'),s:risk.seconds}); color = 0xffb18b; }
  else if (feedback?.expires > performance.now()) { message=t(feedback.key,feedback.values); color=0xffd28b; }
  else if (c) {
    const info = uiState.forecast;
    message = firstBuild ? t('guideBuild') : preparing ? t('guideReady') : c.water >= 75 ? t('guideWater') :
      c.floodLeft > 0 ? t('guideFlood',{s:Math.ceil(c.floodLeft)}) :
      world.wave === 0 ? t('guideFirst') : phrase(info.weather,true)+'  ·  '+phrase(info.objective,true);
  }
  else if (isIntercept(world) && previewBoat) { message=previewWords(previewBoat);color=0x8fdfd1; }
  else if (isIntercept(world) && preparing) {
    const route = nextRoute(world,0);
    message = firstBuild ? t('interceptSetup',{route}) : t('interceptReady',{route,gates:gateReadiness(world)});
  } else if (isIntercept(world) && (world.state === 'break' || world.state === 'wave')) {
    const waiting = world.state === 'break', wave = world.wave + Number(waiting);
    message=t(waiting?'interceptBetween':'interceptActive',{n:wave+1,route:nextRoute(world,wave),gates:gateReadiness(world)});
  } else if (preparing) message=t(firstBuild?'prepareFirst':'prepareDefence');
  else if (world.state==='break' && world.wave+1<wavesOf(world).length) message=t('nextWaveRoute',{n:world.wave+2,route:nextRoute(world,world.wave+1)});
  else if (world.state==='wave') message=world.wave===0?t('firstWaveActive'):t('activeWaveRoute',{n:world.wave+1,route:nextRoute(world,world.wave)});
  uiState.guide=message; uiState.guideColor=color;
}
function refreshPlots() {
  const world=app.world;
  uiState.plots.forEach((item,plot)=>{
    const tower=world?.towers[plot];
    item.label=tower?t('plotTower',{n:plot+1,tower:t(tower.kind),level:tower.level+1}):t('plotEmpty',{n:plot+1});
    item.text=tower?String(tower.level+1):'+';
    item.built=Boolean(tower); item.selected=pickerState?.plot===plot;
    item.recommended=Boolean(world && plot===firstPlot && world.state==='ready' && !world.towers.some(Boolean));
  });
  if (world && ui?.view('field')) view.drawMarks(world, uiState.plots);
}
function refreshBar() {
  const world=app.world;
  if(!world)return;
  uiState.silver=t('silver',{n:world.silver});uiState.lives=t('lives',{n:world.lives});
  const seconds=Math.ceil(Math.max(0,world.breakLeft)), waiting=world.state==='ready'||world.state==='break';
  const bonus=Math.floor(Math.max(0,world.breakLeft)*EARLY_BONUS);
  uiState.wave=world.state==='ready'?t('waveReady',{s:seconds}):world.state==='break'?t('waveBreak',{n:world.wave+2,s:seconds}):t('wave',{n:Math.max(1,world.wave+1),total:wavesOf(world).length});
  uiState.call=waiting?t(world.state==='ready'?'callFirst':'callWaveBonus',{n:bonus}):t('waveUnderway');
  if (hudTextStage !== world.state) { hudTextGate.clear(); hudTextStage = world.state; }
  if (!hudTextGate.holding) { uiState.waveText = uiState.wave; uiState.callText = uiState.call; }
  uiState.callReady=waiting;uiState.speed=t('speed',{n:app.speed});uiState.menu=t('pause');
  world.gates.forEach((gate,index)=>{
    const name=t(index?'gateLower':'gateUpper'),near=incomingBoats(world,gate);
    const words=gate.shutLeft>0?t('gateShut',{gate:name,s:Math.ceil(gate.shutLeft)}):gate.cooldownLeft>0?t('gateCooling',{gate:name,s:Math.ceil(gate.cooldownLeft)}):near?t('gateNear',{gate:name,n:near}):t('gateReady',{gate:name});
    Object.assign(uiState.gates[index],{text:words,label:near?t('gateNearName',{gate:name,n:near}):words,near,shut:gate.shutLeft>0,cooling:gate.shutLeft===0&&gate.cooldownLeft>0});
  });
  uiState.landingVisible=app.screen==='play'&&isIntercept(world)&&world.raiders.some(boat=>boat.hp>0&&RAIDERS[boat.kind].crew);
  uiState.landingPressed=uiState.landingVisible&&Boolean(previewBoat);
  uiState.forecast = canal.forecast(world);
  uiState.held = held;
  uiState.water = world.campaign ? t('waterLabel',{n:Math.round(world.campaign.water)}) : '';
  uiState.grain = world.campaign ? t('cargoLabel',{n:world.campaign.delivered,total:world.campaign.quota}) : '';
  refreshGuide(world);
}
function callWave(){
  if(app.screen!=='play'||!app.world)return;
  if(app.world.campaign && app.world.state==='ready' && !app.world.towers.some(Boolean) && performance.now() > warnUntil){
    warnUntil=performance.now()+3000;
    return showFeedback('needBuild');
  }
  const result=rules.callWave(app.world);
  if(result.ok){announceWave(app.world.wave);refreshBar();}else showFeedback('waveUnderway');
}
function shutGate(index){
  const world=app.world;if(app.screen!=='play'||!world)return;
  if (world.campaign) {
    const result = canal.toggleGate(world,index), gate=t(index?'gateLower':'gateUpper');
    if (result.ok) {
      sound(result.open ? 'gate-open' : 'gate');
      showFeedback(result.open ? 'gateOpened' : 'gateClosed',{gate});
      if (!view.scene) view.show(world,[{type:'gate',gate:index,open:result.open}]);
    } else showFeedback('gateCooling',{gate,s:Math.ceil(world.gates[index].cooldownLeft)});
    return;
  }
  const result=rules.shutGate(world,index),gate=t(index?'gateLower':'gateUpper');
  if(result.ok){sound('gate');showFeedback('gateBoatHint',{gate});if (!view.scene) view.show(world,[{type:'gate',gate:index,open:false}]);}
  else if(result.why==='cooling'){const {shutLeft,cooldownLeft}=world.gates[index];showFeedback(shutLeft>0?'gateShut':'gateCooling',{gate,s:Math.ceil(shutLeft||cooldownLeft)});}
}
function setSpeed(speed){app.speed=speed;game.timeScale=speed;refreshBar();}
let lastSaid='';
function say(words){const live=document.querySelector('#say');live.textContent=words===lastSaid?words+' ':words;lastSaid=live.textContent;}
function announceWave(wave){
  feedback=null;const flagship=wavesOf(app.world)[wave].some(group=>group.kind==='flagship');
  sound(flagship?'flagship':'wave');const words=flagship?t('flagship'):t('waveStarts',{n:wave+1});say(words);if(!app.world.campaign)game.toast(words,{seconds:1.6,color:0xf1e7cf});
}

function campaignAction(name) {
  if (!playing() || !app.world.campaign) return;
  closePicker();
  const method = { canal:'openCanal', dispatch:'dispatch', dock:'improveDock', skill:'useSkill' }[name];
  const info = uiState.forecast[name], result = canal[method](app.world);
  if (result.ok) {
    sound(name === 'dock' ? 'build' : name);
    showFeedback(name + 'Done');
  } else if (result.why === 'silver') showFeedback('needSilver',{n:info.cost-app.world.silver});
  else if (result.why === 'top') showFeedback('topLevel');
  else showFeedback('gateCooling',{gate:phrase(info),s:Math.ceil(info.cooldown)});
}
const fieldActions = {
  campaignAction, reset: () => {
    if(!view.scene){openMenu();screenActions.help();return;}
    if(view.scene.zoom>1.001) view.scene.reset();
    else view.scene.zoomAt(1.8);
    moveCamera();
  },
  plot: i => pickerState?.plot===i?closePicker(true):openPicker(i),
  gate: i => { closePicker();shutGate(i); },
  call: () => {closePicker();callWave();}, speed:()=>{closePicker();setSpeed(app.speed===3?1:app.speed+1);},
  menu:()=>openMenu(), landing:()=>{closePicker();landingPreview.cycle();},
  choose: (kind, activation) => ['touch', 'pen'].includes(activation.source) ? buildPreview(kind) : act('build', kind),
  confirm:()=>{if(pickerState)act('build',pickerState.previewKind);},
  upgrade:()=>act('upgrade'),sell:()=>act('sell'),cancel:()=>closePicker(true)
};
const screenActions={
  open: name => { panel=name; renderPanel(); },
  back: () => { const key=panel; panel=null; ui.close('panel'); renderTitle(key); },
  select: (key, value) => {
    app[key]=value;
    if(!save.update(data=>{ data.campaign[key]=value; })) notice='saveRefused';
    renderPanel(key+'-'+value);
  },
  next: () => {app.chapter++; startGame(app.difficulty,'campaign');},
  choose: index => {
    if(!canal.chooseEvent(app.world,index).ok) return;
    sound('choice');ui.close('event');showFeedback('choiceDone');ui.focus('call');
  },
  start:(difficulty,mode='campaign')=>startGame(difficulty,mode),toggle:key=>toggleSetting(key),
  language:()=>{const next=getLanguage()==='zh'?'en':'zh';setSetting('language',next);setLanguage(next);},
  help:()=>{helpOpen=true;renderHelp();}, closeHelp:()=>{helpOpen=false;ui.close('help');ui.focus('help');},
  resume:()=>closeMenu(),restart:()=>startGame(app.difficulty,app.mode),quit:()=>showTitle(),again:()=>startGame(app.difficulty,app.mode)
};
const screenArgs=()=>({layout,app,settings,actions:screenActions});
function renderField(focus){
  hudTextGate.clear();
  uiState.waveText = uiState.wave; uiState.callText = uiState.call;
  const field = ui.show('field',buildFieldUi({layout,app,uiState,actions:fieldActions}),{...(focus?{focus}:{})});
  positionPlots();
  if (uiState.callReady) hudTextGate.hold(field);
}
function renderPanel(focus){ui.show('panel',buildPanel({...screenArgs(),panel}),{dismiss:screenActions.back,...(focus?{focus}:{})});}
function renderIncident(){ui.show('event',buildIncident(screenArgs()));}
function renderTitle(focus='campaign'){ui.show('title',buildTitle(screenArgs()),{focus});}
function renderHelp(){ui.show('help',buildHelp(screenArgs()),{dismiss:screenActions.closeHelp});}
function renderMenu(focus){ui.show('menu',buildMenu(screenArgs()),{dismiss:closeMenu,resume:closeMenu,...(focus?{focus}:{})});}
function renderEnd(focus){if(app.result)ui.show('end',buildEnd(screenArgs()),{...(focus?{focus}:{})});}
function redrawAll(focus){
  ui.clear();
  if(app.screen==='title'){renderTitle(helpOpen?'help':panel??focus??'campaign');if(helpOpen)renderHelp();else if(panel)renderPanel(focus);return;}
  refreshPlots();refreshBar();renderField(app.screen==='play'&&!pickerState?focus:undefined);
  if(app.screen==='play'&&pickerState)showPicker(focus);
  if(app.screen==='play'&&app.world?.campaign?.event)renderIncident();
  if(app.screen==='menu'){renderMenu(helpOpen?'help':focus);if(helpOpen)renderHelp();}
  if(app.screen==='end')renderEnd(focus);
}
function toggleSetting(key){
  const value=!settings()[key];setSetting(key,value);
  if(key==='sound')sound.setOn(value);
  if(key==='music')sound.setMusic(value);
  if(key==='reducedMotion')game.reducedMotion=value||prefersReducedMotion();
  frameElement.dataset.motion=game.reducedMotion?'off':'on';
  if(app.screen==='title'&&panel)renderPanel('setting-'+key);
  if(app.screen==='menu')renderMenu('setting-'+key);
}
function showTitle(){
  hudTextGate.clear(); hudTextStage = undefined;
  chartInput.cancel();panel=null;closePicker();ui.clear();app.screen='title';app.mode='campaign';app.world=null;app.selected=null;helpOpen=false;
  landingPreview.clear();previewBoat=null;view.clear();sound.stopMusic();game.timeScale=1;
  if(game.paused)game.resume();
  frameElement.dataset.screen='title';mapRoot.visible=false;ground.hidden=true;
  renderTitle();
}
async function startGame(difficulty=app.difficulty,mode='campaign'){
  if(launching)return;
  launching=true;
  frameElement.dataset.loading='true';
  const loading=document.querySelector('#loading');
  loading.textContent=t('loading');
  loading.hidden=false;
  try { await view.prepare(); }
  finally { loading.hidden=true;launching=false;delete frameElement.dataset.loading; }
  chartInput.cancel();panel=null;warnUntil=0;
  closePicker();ui.clear();landingPreview.clear();previewBoat=null;helpOpen=false;
  if(mode==='campaign')difficulty='normal';
  app.difficulty=difficulty;
  if(mode!=='intercept'&&!params.has('seed'))app.seed=(app.seed*7+13+save.data.plays)%100000;
  app.world=rules.createWorld(mode==='intercept'?1:app.seed,difficulty,{mode, chapter:app.chapter,officer:app.officer,
    rank:save.data.campaign?.ranks[app.officer]});app.mode=mode;
  app.screen='play';app.zoom=1;app.selected=null;app.result=null;feedback=null;lastFocus=lastHover=null;
  frameElement.dataset.screen='play';frameElement.dataset.mode=mode;ground.hidden=false;mapRoot.visible=true;
  view.clear();view.show(app.world,[]);app.speed=game.timeScale=1;
  if(game.paused)game.resume();refreshPlots();refreshBar();renderField('plot-'+firstPlot);
  if(document.hidden)openMenu();
}
function openMenu(){
  if(app.screen!=='play')return;
  chartInput.cancel();ui.close('event');closePicker();game.pause();sound.pauseMusic();app.screen='menu';landingPreview.clear();refreshBar();renderMenu();
}
function closeMenu(){
  if(app.screen!=='menu')return;
  if(helpOpen)screenActions.closeHelp();
  app.screen='play';ui.close('menu');game.resume();refreshBar();if(app.world.campaign?.event)renderIncident();else ui.focus('menu');
}
function finish(world){
  const stars=rules.starsOf(world),intercept=isIntercept(world)?{...world.intercept,held:world.intercept.held.slice()}:null;
  chartInput.cancel();
  let best=false;const c=world.campaign;
  const unlocked=save.data.campaign?.unlocked;
  const kept=intercept!==null||save.update(data=>{best=c?saves.recordCampaign(data,world):saves.recordGame(data,app.difficulty,stars);});
  if(!kept)notice='saveRefused';
  app.result={won:world.state==='won',stars,best,lives:world.lives,wave:world.wave+1,waves:wavesOf(world).length,kills:world.kills,kept,intercept,campaign:c,unlocked:save.data.campaign?.unlocked>unlocked};
  sound.stopMusic();sound(world.state==='won'?'win':'lose');app.screen='end';closePicker();landingPreview.clear();refreshBar();
  game.after(game.reducedMotion ? 0.2 : 1,()=>{say(t(c?(app.result.won?'chapterComplete':'chapterFailed'):intercept?(app.result.won?'interceptWon':'interceptLost'):app.result.won?'won':'lost'));renderEnd();});
}

function updateViewInput(){
  if(app.screen!=='play')return;
  const focused=ui.focused;
  if(focused!==lastFocus){
    lastFocus=focused;
    const p=/^plot-(\d+)$/.exec(focused??'');
    if(p&&!pickerState){app.selected=Number(p[1]);showReachOf(app.selected);}
    if(pickerState&&focused?.startsWith('kind-'))buildPreview(focused.slice(5));
    if(pickerState?.tower&&['upgrade','sell'].includes(focused)){
      const tower=pickerState.tower,level=focused==='upgrade'?tower.level+1:tower.level;
      if(TOWERS[tower.kind].levels[level]){pickerState.stats=towerStats(tower.kind,level);showReachOf(pickerState.plot,tower.kind,level);}
    }
  }
  if(pointerSource!=='mouse'||game.pointer.down)return;
  const pointer=game.pointer,hit=ui.hit(pointer.x-game.screen.x,pointer.y-game.screen.y);
  if(hit!==lastHover){
    lastHover=hit;
    if(pickerState&&hit?.startsWith('kind-'))buildPreview(hit.slice(5));
    else if(!pickerState&&/^plot-\d+$/.test(hit??''))showReachOf(Number(hit.slice(5)));
  }
}
// The two renderers and audio consume events synchronously. Keep a single
// ordered stream across substeps, even at 2x / 3x, without per-step copies.
const events=[];
let sinceBar=0;
function frame(seconds){
  if(!ready||app.screen!=='play'||!app.world)return;
  const world=app.world;
  events.length=0;
  if(world.campaign?.event) return;
  updateViewInput();
  if (held && world.campaign) { view.show(world,events); return; }
  for(let left=seconds;left>1e-6;left-=.05)rules.step(world,Math.min(left,.05),events);
  if(isIntercept(world))landingPreview.update();view.show(world,events);
  for(const event of events){
    if(event.type==='wave')announceWave(event.wave);
    else if(event.type==='event'){chartInput.cancel();closePicker();sound('event');renderIncident();}
    else if(event.type==='delivery'){sound('delivery');showFeedback('guideBarge',{n:event.silver});}
    else if(event.type==='loss'){sound('loss');showFeedback('guideLoss');}
    else if(event.type==='flood'){sound('flood');showFeedback('guideBreach');}
    else if(event.type==='dispatch')sound('dispatch');
    else if(event.type==='leak')say(t('leak',{n:event.lives}));
    else if(event.type==='gate'&&event.open)say(t('gateOpenSay',{gate:t(event.gate?'gateLower':'gateUpper')}));
    else if(event.type==='won'||event.type==='lost')finish(world);
  }
  if(app.screen==='play'){
    const total=wavesOf(world).length,flagship=world.wave===total-1&&(world.queue.some(raider=>raider.kind==='flagship')||world.raiders.some(raider=>raider.kind==='flagship'));
    const preparing=world.state==='ready'||(world.state==='break'&&!world.raiders.length);
    sound.music((world.wave+1)/total,flagship?'boss':preparing?'ready':'battle',world);
  }
  sinceBar+=seconds/Math.max(1,app.speed);
  if(sinceBar>.1||events.length){sinceBar=0;refreshBar();}
}

window.addEventListener('keydown',event=>{
  pointerSource='keyboard';
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  const key=event.key.toLowerCase();
  const handle=fn=>{event.preventDefault();event.stopPropagation();if(!event.repeat)fn();};
  if(app.screen==='title'&&!helpOpen&&!panel&&ui.focused==='campaign'&&key==='enter')
    return handle(()=>startGame('normal','campaign'));
  if(app.screen==='menu'&&key==='p')return handle(closeMenu);
  if(app.screen!=='play'||!app.world)return;
  if (app.world.campaign?.event) return;
  if (held) { if(key==='escape')return handle(chartInput.cancel); return; }
  if(key==='0'||key==='home')return handle(()=>{view.scene?.reset();moveCamera();});
  if(view.scene && ['+','-','='].includes(key))return handle(()=>{ view.scene.zoomAt(key==='-'?.8:1.25);moveCamera(); });
  if(app.world.campaign && ['b','r','d','h'].includes(key))return handle(()=>campaignAction(({b:'dispatch',r:'canal',d:'dock',h:'skill'})[key]));
  if(key==='escape')return handle(()=>pickerState?closePicker(true):openMenu());
  const digit=Number(key);
  if(digit>=1&&digit<=TOWER_KINDS.length&&app.selected!==null&&!app.world.towers[app.selected])return handle(()=>act('build',TOWER_KINDS[digit-1]));
  if(key==='u'&&app.selected!==null)return handle(()=>act('upgrade'));
  if(key==='x'&&app.selected!==null)return handle(()=>act('sell'));
  if(key==='q'||key==='e')return handle(()=>shutGate(key==='q'?0:1));
  if(key==='n'||(key===' '&&!ui.focused))return handle(callWave);
  if(key==='f')return handle(()=>setSpeed(app.speed===3?1:app.speed+1));
  if(key==='p')return handle(openMenu);
  if(key==='enter'&&!ui.focused&&app.selected!==null)return handle(()=>openPicker(app.selected));
},true);
window.addEventListener('blur',()=>{ if(app.screen==='play')openMenu(); });
window.addEventListener('pagehide',event=>{ if(app.screen==='play')openMenu(); if(!event.persisted)view.dispose(); });
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&app.screen==='play')openMenu();});
onLanguage(()=>{
  document.documentElement.lang=getLanguage()==='zh'?'zh-CN':'en';document.title=t('pageTitle');
  game.canvas.setAttribute('aria-label',t('stage'));redrawAll('setting-language');
});
document.documentElement.lang=getLanguage()==='zh'?'zh-CN':'en';document.title=t('pageTitle');
globalThis.egretLaunch?.stage('ui');
// The backdrop is optional. Leave the campaign available even on a failed download.
const backdrop = new Image();
backdrop.src = document.querySelector('link[data-launch-backdrop]').href;
app.backdropMissing = await backdrop.decode().then(() => false, () => true);
ready=true;showTitle();
await ui.titleReady();
game.invalidate();
document.querySelector('#loading').hidden=true;
globalThis.egretLaunch?.ready();
window.canalWatch={app,rules,canal,chart:view,game,ui,semantics,get layout(){return layout;},start:startGame,
  get screen(){return app.screen;},get ready(){return ready;}};

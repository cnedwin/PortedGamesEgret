// 茶马古道：入口。搭起 3D 世界（地形流、天空大气、草木、水、驿站和吊桥）、车队和路上的危险，再在上面铺一层
// 引擎的 2D 界面；游戏在几个状态之间走：标题、开场、驾驶、驿站、扎营、结尾短片、结算。
//
// Tea Horse Road: the entry. It raises the 3D world (the terrain stream, the sky and its atmosphere, plants, water,
// the stations and the rope bridge), the convoy and the dangers of the road, then lays the engine's 2D interface over
// it. The game moves between a few states: the title, the opening, driving, a station, making camp, the closing film,
// and the account of the journey.
import { parseBitmapFont } from '@egret/engine/bitmapfont';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createWorld3DApp, createWorld3DOverlay } from '@egret/engine/webgl2/world3d';
import { browserSaveStorage } from '@egret/engine/web/kit';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { Scene3D, createFollowCamera3D, createPerspectiveCamera3D, createPhysicsWorld3D } from '@egret/engine/world3d';
import { paintGaugeFont } from './art/hudfont.mjs';
import { createSoundscape } from './audio/soundscape.mjs';
import { createCamp, CAMP_PIECES } from './play/camp.mjs';
import { createConvoy } from './play/convoy.mjs';
import { createEffects } from './play/effects.mjs';
import { CONTRACTS, TYRES, canChange, canRepair, driveLeg, trailText, loadStageData, newStage, settle, statusFor, timeLimit } from './play/dispatch.mjs';
import { createLens, VIEWS } from './play/lens.mjs';
import { chooseHaul, driveHaul, haulLine, planHaul, receipt } from './play/haul.mjs';
import { answerCall, relayCue, CALLS } from './play/relay.mjs';
import { pacePedal } from './play/pace.mjs';
import { createDriveInput } from './play/input.mjs';
import { EVENT_LINES, ROAD_LINES, STATION_LINES, ending } from './play/story.mjs';
import { createThreats } from './play/threats.mjs';
import { better, freshJourney, openSave } from './saves.mjs';
import { postcard } from './ui/postcard.mjs';
import { openCard as presentCard } from './ui/card.mjs';
import { cargoNames, tyreNames, routeNames, sealNames, englishCard, englishContract } from './ui/language.mjs';
import { createScreenKit } from './ui/kit.mjs';
import { HUD_SEMANTICS, createHud } from './ui/hud.mjs';
import { createMarkers } from './ui/markers.mjs';
import { filmScreen, openingScreen, titleScreen } from './ui/screens.mjs';
import { TRUCK } from './models/truck.mjs';
import { loadRoadAsset } from './models/road-asset.mjs';
import { createFlora } from './world/flora.mjs';
import { createLand, LAYER } from './world/land.mjs';
import { createLandmarks } from './world/landmarks.mjs';
import { createProgramBatcher, prepareRoadPrograms } from './world/programs.mjs';
import { needsStableWorldCanvas } from './world/presentation.mjs';
import { createRiverbank } from './world/riverbank.mjs';
import { STATIONS, biomeAt, directionAt, nearestRoad, pointAt } from './world/route.mjs';
import { createSky } from './world/sky.mjs';
import { loadPlantModel, preparePlantModel } from './world/vegetation.mjs';
import { createWaters } from './world/water.mjs';

const mark = label => performance.mark?.('tea-' + label);
mark('entry');
const params = new URLSearchParams(location.search),
  frame = document.querySelector('#frame'),
  canvas = document.querySelector('#world'),
  loading = document.querySelector('#loading');
const save = openSave(browserSaveStorage());
const settings = save.data.settings;
const english = (params.get('lang') ?? document.documentElement.lang ?? 'zh').startsWith('en');
const openCard = (game, options) => presentCard(game, english ? englishCard(options) : options);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchScreen = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const loadStage = loading.querySelector('[data-load-stage]');
const waitForPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

// ---- the 3D world -------------------------------------------------------------------------------------------------
const askedQuality = params.get('quality') ?? (settings.quality !== 'auto' ? settings.quality : undefined);
const app = await createWorld3DApp(canvas, { toneMapping: 'aces', exposure: 0.82,
  ...(askedQuality ? { quality: askedQuality } : {}),
  // Keep the chosen quality preset but avoid the blank composited frame after dynamic resizing on mobile WebKit.
  ...(needsStableWorldCanvas(navigator) ? { dynamicResolution: false } : {}),
  onError: (cause) => console.error(cause) });
mark('engine');
globalThis.egretLaunch?.stage('assets');
const scene = new Scene3D();
const camera = createPerspectiveCamera3D({ fov: 58, near: 0.3, far: 9000 });
scene.addChild(camera);
const physics = createPhysicsWorld3D({ gravity: [0, -9.81, 0], fixedStep: 1 / 60, maxSubSteps: 4, solverSteps: 2, iterations: 4 });
const modelUrl = (name) => new URL('../assets/models/' + name + '.glb' + (typeof ROAD_MODEL_REV === 'string' ? '?v=' + ROAD_MODEL_REV : ''), import.meta.url);
const roadAsset = (name) => loadRoadAsset(app.scope, modelUrl(name));
const sceneryReady = Promise.all(Object.entries({
  creek: 'creek-station-hall',
  gorge: 'gorge-station-hall',
  plateau: 'plateau-station-hall',
  stable: 'caravan-stable',
  gate: 'tea-road-paifang',
  tower: 'rope-bridge-tower',
  board: 'rope-bridge-board',
  slate: 'riverbank-slate'
}).map(async ([kind, name]) => [kind, await roadAsset(name)]));
const nearShadows = app.quality === 'low' && params.get('shadows') !== '0' && (!askedQuality || params.has('shadows'));
const sky = app.scope.use(createSky(scene, app.renderer, { quality: app.quality, nearShadows }));
const flora = createFlora(scene, physics, { quality: app.quality });
const plantsReady = Promise.all(Object.entries({
  tea: 'puer-tea-bush',
  pine: 'gorge-pine',
  fir: 'snow-fir',
  broadleaf: 'dian-broadleaf'
}).map(async ([kind, name]) => {
  const url = modelUrl(name);
  try {
    const model = app.scope.use(await loadPlantModel(kind, url));
    flora.setPlantModel(kind, model);
    return [kind, model];
  } catch (cause) {
    console.warn('Optional vegetation model unavailable', url.href, cause);
    return [kind, null];
  }
}));
// Link overlay programs while terrain and models stream. The new overlay
// must not tick the game before its state and semantic projection exist.
let updateOverlay;
const overlayReady = createWorld3DOverlay(canvas, {
  width: 1066, height: 600, fit: 'expand',
  update: seconds => updateOverlay?.(Math.min(seconds, 1 / 20)),
  onError: cause => console.error('ui', cause)
});
const [land, preparedOverlay] = await Promise.all([createLand(scene, physics, {
  quality: app.quality, onTile: flora.onTile, scope: app.scope,
  asset: file => new URL('../assets/terrain/' + file + (typeof TERRAIN_REV === 'string' ? '?v=' + TERRAIN_REV : ''), import.meta.url).href
}), overlayReady]);
mark('terrain');
app.scope.use(land);
// Where a journey begins: the first station, a station of the save, or (for testing) a distance given in the address.
let journey = save.data.journey;
const startS = (station) => STATIONS[station].s + (station === 0 ? 0 : 14);
const beginS = params.has('film') ? STATIONS[3].s - 143 : params.has('s') ? Number(params.get('s')) : startS(journey?.station ?? 0);
const p0 = pointAt(beginS);
let stage = loadStageData(journey?.stage, journey?.station ?? 0, beginS);
let prevKmh = 0, haul;
const roadSample = {};
const pace = pacePedal();

async function prepareRoad([x, , z], radius = 100) {
  const start = performance.now();
  while (!land.readyAround(x, z, radius)) {
    if (land.stream.lastFailure || performance.now() - start > 60000)
      throw new Error('Mountain road unavailable', { cause: land.stream.lastFailure });
    land.update(x, z);
    await new Promise(resolve => setTimeout(resolve, 40));
  }
}
// Start the four nearest tile jobs while halls and the bridge are assembled.
land.update(p0[0], p0[2]);
land.update(p0[0], p0[2]);
const scenery = Object.fromEntries(await sceneryReady);
// Single missing pieces use their built-in replacements silently. Only an entire
// unavailable group warrants asking whether to retry or drive the offline route.
if (!Object.values(scenery).some(Boolean)) await loading.recover(true);
mark('scenery');
globalThis.egretLaunch?.stage('scene');
const landmarks = createLandmarks(scene, physics, {
  quality: app.quality,
  hallModel: scenery.creek,
  stationArt: { gorge: scenery.gorge, plateau: scenery.plateau, gate: scenery.gate, stable: scenery.stable },
  bridgeArt: { tower: scenery.tower, board: scenery.board }
});
createRiverbank(scene, scenery.slate, { quality: app.quality });
const waters = createWaters(scene, { quality: app.quality });

mark('objects');
loadStage.textContent = english ? 'Preparing the mountain road' : '正在铺设山路 · Preparing the mountain road';
await prepareRoad(p0);
mark('roads');
const plantModels = (await plantsReady).filter(([, model]) => model);
const convoy = createConvoy(scene, physics, land.heightAt, { s: beginS, depthAt: waters.depthAt });
mark('convoy');
const effects = createEffects(scene, physics, convoy, { land, water: waters, quality: app.quality });
// Let the 2D title build while the road links. Do not let the first 3D draw claim an unfinished program.
loadStage.textContent = english ? 'Preparing scene lighting' : '正在准备场景光影 · Preparing scene lighting';
const roadProgramsReady = app.backend === 'webgl2' && !params.has('film')
  ? waitForPaint()
    .then(async () => {
      const reflections = app.quality === 'high';
      const prepare = createProgramBatcher(app.renderer, waitForPaint);
      // Seed each culling variant even when the first tile has none of that plant.
      const warmedSides = new Set();
      for (const [, model] of plantModels) {
        if (warmedSides.has(model.material.side)) continue;
        warmedSides.add(model.material.side);
        await preparePlantModel(app.renderer, model, { scene, camera, waters, reflections, prepare });
      }
      await prepareRoadPrograms(app.renderer, scene, camera, waters, { reflections, prepare });
    })
    .catch((cause) => console.warn('Road shader preparation', cause))
  : null;
const events = [];
const threats = createThreats(scene, physics, { convoy, land, flora, effects, events: (name, detail) => events.push([name, detail]) });
const input = createDriveInput({ onError: (cause) => console.warn('input', cause) });
const follow = createFollowCamera3D(camera, convoy.lead.model.root, { distance: 13, height: 2.2, pitch: 0.28, world: physics, mask: LAYER.ground, minDistance: 5, maxDistance: 24 });
const lens = createLens(camera, follow, convoy);
// The camps laid out on earlier journeys stand at their stations.
const camps = landmarks.stations.map((station, i) => createCamp(scene, camera, canvas, { station: station.yard, heightAt: land.heightAt, saved: save.data.camps[station.id] }));

// Sound: water at the ford, under the bridge and at the lake shore.
const waterPlaces = waters.bodies.map((body) => [body.x, body.y + 0.5, body.z]);
const sound = createSoundscape(scene, camera, { waters: waterPlaces, volume: settings.volume / 100, music: settings.music });
sound.attach(convoy);

// ---- the 2D interface over it -------------------------------------------------------------------------------------
// One fixed landscape design. At 844 × 390 its .65 scale matches the former 600-unit short-screen stage.
// The engine extends the stage to the 3D canvas; every screen owns its responsive layout.
const painted = paintGaugeFont(),
  gaugeFont = parseBitmapFont(painted.font);
const ui = { english, game: null, semantics: createUiSemantics(), sound, overlay: null, projection: null, pages: null };
let photo = null,
  hud = null,
  screen = null,
  card = null,
  markers = null;

let sinceSync = 0, lastFocus = '';
mark('overlay');
globalThis.egretLaunch?.stage('ui');
ui.overlay = preparedOverlay;
mark('labels');
ui.game = ui.overlay.game;
ui.pages = [await ui.game.textureFromCanvas(painted.canvas)];
ui.projection = ui.game.scope.use(createBrowserSemantics({
  semantics: ui.semantics, canvas: ui.overlay.canvas, width: ui.game.screen.width, height: ui.game.screen.height,
  label: english ? 'Tea Horse Road' : '茶马古道 · Tea Horse Road', onError: (cause) => console.warn('semantics', cause)
}));
markers = createMarkers(ui.overlay, camera, { sceneCanvas: canvas, english,
  calls: CALLS.map(({ s, min, max }) => {
    const [x, y, z] = pointAt(s), [dx, dz] = directionAt(s);
    return { x: x - dz * 4.5, y: y + 3.3, z: z + dx * 4.5, zh: min + '–' + max };
  }),
  stations: landmarks.stations.map((station, index) => ({ x: station.x, y: station.y, z: station.z, s: STATIONS[index].s, zh: english ? station.english : station.name })),
  followers: convoy.trucks.slice(1).map((truck, i) => ({ node: truck.model.root, zh: english ? ['Drolma', 'Master'][i] : ['卓玛', '老马锅头'][i] }))
});
markers.visible = false;

function syncScreen() {
  // Wait for all screen-owned layout listeners before publishing their new bounds.
  queueMicrotask(() => {
    const { width, height } = ui.game.screen;
    ui.semantics.publish();
    ui.projection.sync({ width, height });
  });
}
ui.game.scope.use({ dispose: ui.game.onScreenChange(syncScreen) });
syncScreen();

// ---- the state of play ----------------------------------------------------------------------------------------------
let state = 'title',
  startupReady = false,
  paused = false,
  pauseCard = null,
  pauseVersion = 0,
  odometer = 0,
  nextStation = 1,
  said = new Set(),
  lineTurn = {},
  orbitAngle = 0,
  campStation = -1;

/** The journey in the save, made fresh or carried on. */
function cargoOf() {
  return convoy.trucks.map((truck) => truck.cargo);
}
function setCargo(list) {
  convoy.trucks.forEach((truck, i) => truck.setCargo(list?.[i] ?? TRUCK.cargoSlots));
}

/** Put the convoy at a station (or at `s`) ready to go, and the world in the state for that point of the road. */
async function restoreConvoy(s) {
  const p = pointAt(s);
  if (!land.readyAround(p[0], p[2], 100)) {
    // Freeze simulation while switching to a distant checkpoint. Otherwise the
    // previous camera evicts our destination and the convoy falls through it.
    state = 'transfer';
    loading.classList.remove('initial', 'gone');
    loadStage.textContent = english ? 'Returning to the post' : '正在驶回驿站 · Returning to the post';
    try {
      await prepareRoad(p);
    } catch (error) {
      console.warn('Station terrain unavailable', error);
      loading.recover();
      return false;
    }
    loading.classList.add('gone');
  }
  placeConvoy(s);
}

function planConsignment() {
  haul = planHaul(stage.station, journey?.haulSeed ?? journey?.startedAt);
  if (!haul) return;
  const [x,y,z] = pointAt(haul.end), [dx,dz] = directionAt(haul.end);
  markers.setDrop([x - dz * 4.5, y + 3.3, z + dx * 4.5]);
}

function takeConsignment(mode) {
  if (state !== 'drive' || paused || !chooseHaul(haul,mode)) return;
  sound.play('arrive', null, { volume: .26 });
  input.rumble(.22, 90);
  updateHud(0);
}

function placeConvoy(s) {
  lens.reset();
  prevKmh = 0;
  pace.clear();
  stage = loadStageData(journey?.stage, journey?.station ?? 0, s);
  planConsignment();
  convoy.setTyres(stage.tyres);
  convoy.lead.model.setOrder(stage.contract);
  convoy.trucks.forEach((truck, i) => convoy.reset(truck, Math.max(2, s - i * 16)));
  const p = pointAt(s);
  land.update(p[0], p[2]);
  threats.reset(s);
  nextStation = STATIONS.findIndex((station) => station.s > s + 20);
  if (nextStation < 0) nextStation = STATIONS.length - 1;
  said = new Set(ROAD_LINES.filter((line) => line.s < s).map((line) => line.s));
}

let pendingHud = null;
function buildHud() {
  if (pendingHud) return pendingHud;
  if (hud) return Promise.resolve(hud);
  pendingHud = buildHudNow().finally(() => { pendingHud = null; });
  return pendingHud;
}

async function buildHudNow() {
  const scope = ui.game.engine.createScope();
  const kit = createScreenKit(ui.game, scope, { semantics: ui.semantics, sound, prefix: 'hud', semanticParent: HUD_SEMANTICS });
  const touch = settings.touch === 'on' || (settings.touch === 'auto' && touchScreen) || params.has('touch');
  let overlay;
  try {
    overlay = await createHud(ui.game, scope, kit, {
      english, font: gaugeFont,
      fontPages: ui.pages,
      stations: STATIONS.map((station) => ({ s: station.s })),
      length: STATIONS[3].s,
      touch,
      controls: input.touch,
      semantics: ui.semantics,
      onPause: () => pause(true),
      onManifest: () => pause(true, true),
      onChoose: takeConsignment,
      onHorn: () => honk(),
      onCamera: () => nextView(),
      onRecover: () => recover()
    });
    overlay.setDriving(state === 'drive' && !paused);
    await updatePlace(overlay);
    updateHud(0, overlay);
  } catch (cause) {
    kit.dispose();
    scope.dispose();
    throw cause;
  }
  overlay.kit = kit;
  overlay.dispose = () => {
    kit.dispose();
    scope.dispose();
    hud = null;
  };
  hud = overlay;
  return hud;
}

async function updatePlace(overlay = hud) {
  if (!overlay) return;
  const leg = biomeAt(convoy.lead.s, [0, 0, 0]),
    names = english ? routeNames : ['滇南茶山', '金沙峡谷', '梅里雪山'],
    i = leg[2] > 0.5 ? 2 : leg[1] > 0.5 ? 1 : 0,
    next = landmarks.stations[nextStation];
  await overlay.setPlace(names[i], english ? next?.english : next?.name, Math.max(0, (next?.s ?? 0) - convoy.lead.s));
}

function updateHud(seconds, overlay = hud, relay = currentCall()) {
  const lead = convoy.lead;
  overlay?.update(seconds, { relay, haul:state==='drive' && !paused ? haul : null, s: lead.s, kmh: Math.abs(lead.vehicle.speed) * 3.6, cargo: convoy.cargo, capacity: convoy.capacity, odometerKm: odometer / 1000, drive: lead.driveState, order: statusFor(stage), pace: pace.target });
}

/** Say a line in the subtitles. */
function say(line, seconds) {
  hud?.say(line, seconds);
}
function sayEvent(kind) {
  const list = EVENT_LINES[kind];
  if (!list) return;
  const turn = (lineTurn[kind] = ((lineTurn[kind] ?? -1) + 1) % list.length);
  say(list[turn], 4);
}

function currentCall() {
  const lead = convoy.lead;
  return relayCue(stage, lead.s, lead.vehicle.speed * 3.6, roadSample.d);
}

function honk() {
  if (state !== 'drive' || paused) return;
  sound.play('horn', convoy.lead.chassis.position, { volume: 0.9 });
  input.rumble(0.3, 150);
  threats.horn();
  const lead = convoy.lead;
  const award = answerCall(stage, lead.s, lead.vehicle.speed * 3.6, roadSample.d);
  if (award) {
    const perfect = award > 2;
    say({ who: 'drolma',
      zh: perfect ? '三处都听见了！到驿一共加赏 10 茶票。' : '后车收到！到驿加赏 2 茶票。',
      en: perfect ? 'All three calls! Ten extra vouchers at the post.' : 'Heard you! Two extra vouchers at the post.'
    }, 2.5);
    sound.play('arrive', null, { volume: 0.35 });
  }
}
function nextView() {
  lens.next();
  say({ zh: VIEWS[lens.view] + '视角', en: ['Chase', 'Cab', 'Trail', 'Panorama'][lens.view] }, 1.5);
}
function recover() {
  if (state !== 'drive') return;
  convoy.recover();
  lens.reset();
  hud?.setUpset(false);
}

// ---- screens --------------------------------------------------------------------------------------------------------
async function closeScreen() {
  const old = screen;
  screen = null;
  old?.dispose();
  card?.close();
  card = null;
}

async function showTitle() {
  await closeScreen();
  lens.reset();
  state = 'title';
  if (reducedMotion) {
    // Resolve the suspension on a fixed clock before displaying a still title.
    // The first draw must not decide the cab height on a slow software GPU.
    for (let i = 0; i < 24; i++) {
      convoy.drive({ steer: 0, throttle: 0, brake: 1, handbrake: true }, 1/60, { followers: false });
      physics.step(1/60);
    }
  }
  paused = false;
  markers.visible = false;
  hud?.dispose();
  sound.setMood(0);
  const j = save.data.journey;
  screen = await titleScreen(ui, {
    journey: j ? { configured: Boolean(j.stage), station: j.station, stationName: english ? landmarks.stations[j.station].english : landmarks.stations[j.station].name, cargoLeft: j.cargo.reduce((a, b) => a + b, 0) } : null,
    best: save.data.best,
    onNew: () => startJourney(true),
    onContinue: () => startJourney(false),
    onSettings: () => startupReady && openSettings(),
    onLanguage: () => {
      if (!startupReady) return;
      const url = new URL(location.href);
      url.searchParams.set('lang', english ? 'zh' : 'en');
      location.assign(url);
    },
    animateIn: startupReady
  });
  if (startupReady) screen.focusFirst();
}

function newDeparture() {
  const value = freshJourney(convoy.trucks.map(() => TRUCK.cargoSlots));
  const seed = params.get('seed');
  if (seed && /^\d{1,10}$/.test(seed)) value.haulSeed = Number(seed) >>> 0;
  return value;
}

async function startJourney(fresh) {
  if (state !== 'title' || !startupReady) return;
  state = 'opening';
  void sound.start();
  if (fresh || !save.data.journey) {
    journey = newDeparture();
    save.update((data) => {
      data.journey = { ...journey };
    });
  } else journey = { ...save.data.journey };
  setCargo(journey.cargo);
  odometer = journey.station ? STATIONS[journey.station].s : 0;
  if (await restoreConvoy(startS(journey.station)) === false) return;
  state = 'opening';
  if (fresh && !params.has('quiet')) {
    await closeScreen();
    await showOpening();
  } else beginDriving();
}

async function showOpening(startAt) {
  screen = await openingScreen(ui, { onDone: () => beginDriving(), startAt });
  screen.focusFirst();
  // Assemble the controls behind the opening cards so Skip can reuse the same HUD.
  void buildHud().catch((cause) => console.warn('Driving HUD preparation', cause));
}

async function beginDriving() {
  // Let a failed speculative build finish cleaning up before retrying the normal path.
  if (pendingHud) await pendingHud.catch(() => {});
  await buildHud();
  await closeScreen();
  state = 'drive';
  paused = false;
  markers.visible = true;
  hud.root.visible = true;
  hud.setDriving(true);
  hud.focusFirst();
  sound.setMood(0);
  if (journey.station > 0 && !params.has('s')) say({ who: 'master', ...STATION_LINES[journey.station] }, 4);

}

// The manifest freezes the clock and retires the current touch gesture exactly
// like Pause. Pick a different consignment only during the first 80 m of a leg.
function manifestRows(resume) {
  const editable = canChange(stage);
  const info = CONTRACTS[stage.contract];
  const fleet = save.data.fleet ?? {};
  const balance = fleet.tickets ?? 0;
  const tyres = stage.tyres;
  const active = (v, label) => (v ? '✓ ' : '') + label;
  const action = (fn) => () => {
    fn();
    convoy.lead.model.setOrder(stage.contract);
    if (!params.has('s')) save.update(data => {
      if (data.journey && data.journey.station === stage.station) {
        // Only persist equipment and contract at the checkpoint. Carrying
        // current seals and condition back would duplicate the stage reward.
        const snapshot = loadStageData(data.journey.stage,stage.station,stage.start);
        snapshot.tyres = stage.tyres;
        snapshot.contract = stage.contract;
        data.journey.stage = snapshot;
      }
    });
    updateHud(0);
    resume();
  };
  return [
    { kind: 'title', zh: '车队货单', en: 'CARAVAN  /  MANIFEST' },
    { kind: 'text', zh: english ? englishContract(stage.contract, timeLimit(stage), info.bonus) : info.label + '  ·  ' + (stage.contract === 'rush' ? timeLimit(stage) + ' 秒内送达' : info.rule) + '  +' + info.bonus + ' 茶票' },
    { kind: 'note', zh: editable ? '出驿 80 米内可换单换胎。过弯控速，车轮尽量留在路面。' : '货单已封签。到下一驿站后可以换单换胎。' },
    ...(editable ? [
      { kind: 'buttons', items: Object.entries(CONTRACTS).map(([id,item]) => ({
        selected: stage.contract === id, icon: 'crate', text: active(stage.contract === id, english ? cargoNames[id] : item.label), onActivate: action(() => { stage.contract = id; })
      })) },
      { kind: 'buttons', items: Object.entries(TYRES).map(([id,label]) => ({
        selected: tyres === id, icon: 'tyre', text: active(tyres === id, english ? tyreNames[id] : label + '胎'), onActivate: action(() => { stage.tyres = id; convoy.setTyres(id); })
      })) }
    ] : [{ kind: 'text', zh: english ? `${tyreNames[tyres]} tyres  ·  ${Math.ceil(stage.condition)}% intact  ·  ${convoy.cargo} bundles` : TYRES[tyres] + '胎  ·  完好度 ' + Math.ceil(stage.condition) + '%  ·  ' + convoy.cargo + ' 捆在车上' }]),
    { kind: 'note', zh: english ? `${balance} vouchers  ·  Seals ${stage.seals.length}/7  ${stage.seals.map(s => sealNames[s]).join(' ')}` : '茶票 ' + balance + '   ·   本程印记 ' + stage.seals.length + '/7    ' + stage.seals.join('  ') },
    { kind: 'button', text: '继续上路', sub: 'Resume', primary: true, onActivate: resume }
  ];
}

function noteDrive(step) {
  const lead = convoy.lead, v = lead.driveState;
  const speed = Math.abs(v.kmh);
  const road = nearestRoad(lead.chassis.position[0], lead.chassis.position[2], roadSample);
  const sample = {
    s: lead.s, kmh: speed, offset: road.d * road.side, slip: v.slip, depth: v.depth,
    hit: (prevKmh - speed) / 3.6
  };
  const event = driveLeg(stage, step, sample);
  const handoff = driveHaul(haul, step, sample);
  if (handoff === 'won') {
    const r = receipt(haul);
    say({ who:'drolma', zh:haulLine(r,false), en:haulLine(r,true) }, 2.8);
    sound.play('arrive', null, { volume:.45 });
    input.rumble(.34, 160);
  } else if (handoff === 'missed') {
    const reason = haul.reason === 'late' ? ['交货超时','Too late'] :
      haul.reason === 'overshot' ? ['错过慢交区','Missed the drop'] : ['货筐颠簸过多','Rough ride'];
    say({ who:'drolma', zh:reason[0]+'，原单照送。', en:reason[1]+'. Main contract unchanged.' }, 2.8);
  }
  prevKmh = speed;
  if (event?.won) {
    say({ zh: '收下「' + event.title + '」路印  ·  到驿加赏 12 茶票', en: 'Road seal earned. +12 vouchers at the next post.' }, 3.2);
    sound.play('arrive', null, { volume: 0.42 });
  } else if (event) {
    say({ zh: '这一段未得路印，货物照常结算。', en: 'Seal missed. Your delivery continues.' }, 2.35);
  }
}

async function postWorkshop(index) {
  card?.close();
  const balance = save.data.fleet?.tickets ?? 0;
  const spent = stage.spent;
  const service = canRepair(stage, balance);
  const next = () => stationCard(index);
  let busy = false;
  const change = (apply) => () => {
    if (busy || state !== 'station') return;
    busy = true;
    apply();
    convoy.setTyres(stage.tyres);
    convoy.lead.model.setOrder(stage.contract);
    journey.stage = { ...stage, seals: [...stage.seals] };
    save.update(data => {
      data.journey = { ...journey };
      data.fleet.tickets = balance - (stage.spent - spent);
    });
    updateHud(0);
    void postWorkshop(index);
  };
  const named = (on,name) => (on ? '✓ ' : '') + name;
  card = await openCard(ui.game, {
    semantics: ui.semantics, sound, name: '驿站整备', cardWidth: 650,
    rows: [
      { kind: 'title', zh: english ? `Workshop  ·  ${balance} vouchers` : '驿站整备  ·  ' + balance + ' 茶票' },
      { kind: 'note', zh: '全路胎适合干路，泥地胎利涉水，雪地胎在冰雪中抓地更稳。' },
      { kind: 'buttons', items: Object.entries(TYRES).map(([id,label]) => ({
        selected: stage.tyres === id, icon: 'tyre', text: named(stage.tyres === id, english ? tyreNames[id] : label + '胎'), onActivate: change(() => { stage.tyres = id; })
      })) },
      { kind: 'text', zh: english ? `Medicine: ${timeLimit(stage)} s  ·  Porcelain: at least 94% intact` : '药材限时 ' + timeLimit(stage) + ' 秒  ·  瓷器完好度 ≥ 94%' },
      { kind: 'buttons', items: Object.entries(CONTRACTS).map(([id,item]) => ({
        selected: stage.contract === id, icon: 'crate', text: named(stage.contract === id, english ? cargoNames[id] : item.label), onActivate: change(() => { stage.contract = id; })
      })) },
      ...(service ? [{ kind: 'button', text: '加固货箱  ·  16 茶票', sub: '+12% condition', onActivate: change(() => {
        if (!canRepair(stage, save.data.fleet?.tickets ?? 0)) return;
        stage.condition = Math.min(100, stage.condition + 12);
        stage.spent += 16;
      }) }] : [{kind:'note',zh: english ? `Condition ${Math.ceil(stage.condition)}%  ·  Repairs cost 16 vouchers` : '货物完好度 ' + Math.ceil(stage.condition) + '%  ·  货物受损后可用 16 茶票加固'}]),
      { kind: 'button', text: '返回驿站', sub: 'Back', primary: true, onActivate: next }
    ]
  });
}

// Photo mode borrows the pause state. No world time, contract time or
// held accelerator survives the transition between control surfaces.
function closePhoto() {
  if (state !== 'photo') return;
  ui.game.pointer.cancelAll('suspended');
  photo?.dispose();
  photo = null;
  lens.reset();
  state = 'drive';
  markers.visible = hud.root.visible = true;
  pause(false);
}

async function openPhoto() {
  if (!paused || state !== 'drive') return;
  const version = ++pauseVersion;
  state = 'photo';
  card?.close();
  pauseCard = card = null;
  markers.visible = hud.root.visible = false;
  lens.reset();
  await Promise.resolve();
  ui.game.pointer.cancelAll('suspended');
  try {
    const made = await postcard(ui, { dusk: sky.dusk, onDone: closePhoto });
    if (state === 'photo' && version === pauseVersion) photo = made;
    else made.dispose();
  } catch (error) {
    closePhoto();
    console.warn('Unable to open camera', error);
  }
}

function pause(on, manifest = false) {
  if (state !== 'drive' || paused === on) return;
  paused = on;
  pace.clear();
  const version = ++pauseVersion;
  hud?.setDriving(!on);
  sound.hush(on);
  if (!on) {
    card?.close();
    pauseCard?.close();
    card = null;
    pauseCard = null;
    hud?.focusFirst();
    return;
  }
  // The engine's managed dialog requires an idle pointer router at mount.
  // Wait for the pause button's own release dispatch, then retire other held fingers.
  Promise.resolve().then(() => {
    if (!paused || pauseVersion !== version) return;
    ui.game.pointer.cancelAll('suspended');
    return openCard(ui.game, {
      semantics: ui.semantics,
      sound,
      name: manifest ? '车队货单' : '暂停',
      cardWidth: manifest ? 650 : 520,
      rows: manifest ? manifestRows(() => pause(false)) : [
        { kind: 'title', zh: '歇一歇', en: 'Paused' },
        { kind: 'button', text: '继续', sub: 'Resume', primary: true, onActivate: () => pause(false) },
        { kind: 'buttons', items: [
          { text: '货单', onActivate: () => { pause(false); pause(true,true); } },
          { text: '摄影', onActivate: openPhoto },
          { text: '设置', onActivate: () => openSettings() }
        ] },
        { kind: 'button', text: '回到上一驿站', sub: 'Back to the last station', onActivate: () => restartFromStation() },
        { kind: 'button', text: '回到标题', sub: 'To the title', onActivate: () => { pause(false); void showTitle(); } }
      ]
    });
  }).then((made) => {
    if (!made) return;
    if (state === 'drive' && paused && pauseVersion === version) card = pauseCard = made;
    else made.close();
  });
}

async function restartFromStation() {
  journey = { ...(save.data.journey ?? journey) };
  setCargo(journey.cargo);
  if (await restoreConvoy(startS(journey.station)) === false) return;
  state = 'drive';
  pause(false);
}

async function openSettings() {
  const previous = card;
  const initialTouch = settings.touch;
  const made = await openCard(ui.game, {
    semantics: ui.semantics,
    sound,
    name: '设置',
    cardWidth: 560,
    rows: [
      { kind: 'title', zh: '设置', en: 'Settings' },
      {
        kind: 'choice',
        text: '画质 · Picture',
        options: [
          ['low', '流畅 Low'],
          ['medium', '均衡 Medium'],
          ['high', '精细 High']
        ],
        selected: app.quality,
        onChange: (quality) => {
          save.update((data) => {
            data.settings.quality = quality;
          });
          settings.quality = quality;
        }
      },
      { kind: 'note', zh: '画质在下次打开时生效 · Applies the next time the page opens' },
      {
        kind: 'slider',
        text: '音量 · Volume',
        min: 0,
        max: 100,
        step: 5,
        value: settings.volume,
        onChange: (value) => {
          settings.volume = value;
          sound.volume = value / 100;
          save.update((data) => {
            data.settings.volume = value;
          });
        }
      },
      {
        kind: 'toggle',
        text: '音乐 · Music',
        checked: settings.music,
        onChange: (on) => {
          settings.music = on;
          sound.music = on;
          save.update((data) => {
            data.settings.music = on;
          });
        }
      },
      {
        kind: 'choice',
        text: '触屏按键 · Touch controls',
        options: [
          ['auto', '自动 Auto'],
          ['on', '显示 On'],
          ['off', '隐藏 Off']
        ],
        selected: settings.touch,
        onChange: (value) => {
          settings.touch = value;
          save.update((data) => {
            data.settings.touch = value;
          });
        }
      },
      { kind: 'button', text: '好', sub: 'Done', primary: true, onActivate: () => made.close() }
    ],
    onClose: () => {
      if (card === made) card = previous;
      previous?.focusFirst?.();
      if (hud && initialTouch !== settings.touch) {
        const wasVisible = hud.root.visible;
        hud.dispose();
        void buildHud().then((overlay) => {
          overlay.root.visible = wasVisible;
          // Reattach the open pause dialog above the newly added controls.
          if (state === 'drive' && paused) {
            pause(false);
            pause(true);
          }
        });
      }
    }
  });
  card = made;
}

// ---- stations and the camp ----------------------------------------------------------------------------------------
async function arrive(index) {
  if (state !== 'drive' || index !== nextStation) return;
  lens.reset();
  state = 'station';
  hud?.setDriving(false);
  ui.game.pointer.cancelAll('suspended');
  const station = landmarks.stations[index];
  sound.play('arrive', null, { volume: 0.9 });
  sound.setMood(0);
  for (const truck of convoy.trucks) {
    truck.vehicle.throttle = 0;
    truck.vehicle.brake = 1;
  }
  const bill = settle(stage, convoy.cargo, journey.stage?.seals?.length ?? 0, haul);
  stage.earned = bill.earned;
  stage = newStage(index, startS(index), stage);
  planConsignment();
  convoy.lead.model.setOrder(stage.contract);
  prevKmh = 0;
  journey = {
    ...journey,
    bill,
    hauls: [...(Array.isArray(journey.hauls) ? journey.hauls : []), bill.haul ?? null].slice(-3),
    stage: { ...stage, seals: [...stage.seals] },
    station: index,
    cargo: cargoOf(),
    seconds: journey.seconds
  };
  save.update((data) => {
    data.journey = { ...journey };
    const fleet = data.fleet ??= { tickets: 0, seals: [] };
    fleet.tickets += bill.reward;
    fleet.seals = [...new Set([...fleet.seals, ...stage.seals])];
  });
  nextStation = Math.min(STATIONS.length - 1, index + 1);
  if (index === STATIONS.length - 1) return finish();
  await updatePlace();
  stationCard(index);
}

async function stationCard(index) {
  const additions = [journey.bill?.relay && ((english ? 'Horn +' : '鸣笛 +') + journey.bill.relay), haulLine(journey.bill?.haul, english)].filter(Boolean);
  const station = landmarks.stations[index],
    line = STATION_LINES[index],
    cargo = convoy.cargo;
  card?.close();
  ui.game.pointer.cancelAll('suspended');
  card = await openCard(ui.game, {
    semantics: ui.semantics,
    sound,
    name: english ? station.english : station.name,
    cardWidth: 560,
    veil: 0.35,
    rows: [
      { kind: 'title', zh: english ? station.english : station.name, en: station.english },
      { kind: 'text', zh: english ? line.en : line.zh },
      { kind: 'text', zh: english ? `${cargo} bundles · +${journey.bill?.reward ?? 0} vouchers · ${journey.bill?.seals ?? 0} seals` : `送到 ${cargo} 捆  ·  进账 ${journey.bill?.reward ?? 0} 茶票  ·  本段路印 ${journey.bill?.seals ?? 0}` },
      ...(additions.length ? [{ kind:'note', zh:(english?'Includes ':'含 ') + additions.join('  /  ') }] : []),
      ...(journey.bill?.trail ? [{kind:'trail',zh:trailText(journey.bill.trail,english),strip:journey.bill.trail.strip,english}] : []),
      { kind: 'note', zh: english ? "Progress saved at this post" : `已存档  ·  Saved    /    ${line.en}` },
      { kind: 'buttons', items: [
        { text: '扎营布置', onActivate: () => makeCamp(index) },
        { text: '整备与接单', onActivate: () => postWorkshop(index) }
      ] },
      { kind: 'button', text: '继续上路', sub: 'On to the next station', primary: true, onActivate: () => leaveStation() }
    ]
  });
}

function leaveStation() {
  card?.close();
  card = null;
  state = 'drive';
  hud?.setDriving(true);
  hud?.focusFirst();
}

async function makeCamp(index) {
  card?.close();
  card = null;
  state = 'camp';
  campStation = index;
  markers.visible = false;
  hud.root.visible = false;
  const camp = camps[index];
  camp.edit();
  let selectedKey = CAMP_PIECES[0].key;
  card = await openCard(ui.game, {
    semantics: ui.semantics,
    sound,
    name: '扎营',
    cardWidth: 470,
    veil: 0,
    top: 20,
    left: 20,
    rows: [
      { kind: 'title', zh: '扎营', en: 'Drag the handles to move or turn a piece' },
      { kind: 'choice', text: '物件 · Piece', options: CAMP_PIECES.map((p) => [p.key, english ? p.en : p.zh]), selected: selectedKey, onChange: (key) => (selectedKey = key) },
      {
        kind: 'buttons',
        items: [
          { text: '放下', name: '放下一件', primary: true, onActivate: () => camp.add(selectedKey) },
          { text: '下一件', name: '选下一件', onActivate: () => camp.selectNext() },
          { text: '拿走', name: '拿走选中的', onActivate: () => camp.removeSelected() }
        ]
      },
      {
        kind: 'choice',
        text: '手柄 · Handles',
        options: [
          ['translate', '移动 Move'],
          ['rotate', '旋转 Turn']
        ],
        selected: 'translate',
        onChange: (mode) => (camp.mode = mode)
      },
      { kind: 'button', text: '保存营地', sub: 'Save the camp', primary: true, onActivate: () => saveCamp(index) }
    ]
  });
}

function saveCamp(index) {
  const camp = camps[index],
    station = landmarks.stations[index];
  const doc = camp.serialize();
  const result = save.update((data) => {
    data.camps[station.id] = doc;
  });
  camp.finish();
  card?.close();
  card = null;
  markers.visible = true;
  hud.root.visible = true;
  lens.reset();
  state = 'station';
  // The save store answers false when the browser refused the write (or the camp was refused).
  if (result === false) say({ who: 'road', zh: '营地没能存下（浏览器拒绝了写入）。', en: 'The camp could not be saved (the browser refused).' }, 5);
  else say({ who: 'drolma', zh: '营地搭好了，下回路过还在。', en: 'Camp is up; it will be here next time.' }, 4);
  stationCard(index);
}

// ---- the end --------------------------------------------------------------------------------------------------------
async function finish() {
  state = 'film';
  markers.visible = false;
  hud?.dispose();
  sound.setMood(-1);
  const delivered = convoy.cargo,
    record = { delivered, seconds: Math.round(journey.seconds), stolen: journey.stolen, recovered: journey.recovered, knocked: journey.knocked };
  save.update((data) => {
    data.best = better(data.best, record);
    data.lastHauls = journey.hauls;
    data.journey = null;
  });
  const media = (file) => new URL('../media/' + file, import.meta.url).href;
  await closeScreen();
  // Without the film on the server, the account of the journey follows at once.
  const present = await fetch(media('ending.mp4'), { method: 'HEAD' }).then((reply) => reply.ok, () => false);
  if (!present) return results(record);
  const film = await filmScreen(ui, {
    film: [
      { src: media('ending.webm'), type: 'video/webm; codecs="vp9"' },
      { src: media('ending.mp4'), type: 'video/mp4; codecs="avc1.42E01E"' }
    ],
    onDone: () => results(record)
  });
  // A film that could not play has already handed over to the account; do not lay it over that.
  if (film.finished) film.dispose();
  else {
    screen = film;
    film.focusFirst();
  }
}

async function results(record) {
  await closeScreen();
  state = 'end';
  sound.setMood(0);
  const story = ending(record.delivered / convoy.capacity);
  const taken = (journey?.hauls ?? []).filter(item => item?.mode);
  const wins = taken.filter(item => item.reward > 0);
  const extra = wins.reduce((sum,item)=>sum+item.reward,0);
  card = await openCard(ui.game, {
    semantics: ui.semantics,
    sound,
    name: english ? story.title.en : story.title.zh,
    cardWidth: 620,
    veil: 0.45,
    rows: [
      { kind: 'title', zh: english ? story.title.en : story.title.zh, en: story.title.en },
      { kind: 'text', zh: english ? `${stage.earned} vouchers · ${Math.ceil(stage.condition)}% intact · ${stage.seals.length}/7 seals` : `本程收入 ${stage.earned} 茶票 · 完好 ${Math.ceil(stage.condition)}% · 路印 ${stage.seals.length}/7` },
      ...(taken.length ? [{kind:'note', zh:english ? 'Pickups '+wins.length+'/'+taken.length+' · +'+extra+' vouchers included' :
        '沿途捎货 '+wins.length+'/'+taken.length+' 单送达 · 本程含加赏 '+extra+' 茶票'}] : []),
      ...story.lines.flatMap((line) => english ? [{ kind: 'text', zh: line.en }] : [
        { kind: 'text', zh: line.zh },
        { kind: 'note', zh: line.en }
      ]),
      { kind: 'note', zh: english ? `${record.delivered}/${convoy.capacity} delivered · ${record.stolen} lost · ${record.recovered} recovered · ${record.knocked} bandits · ${Math.floor(record.seconds / 60)}m ${record.seconds % 60}s` : `送到 ${record.delivered}/${convoy.capacity} 捆 · 被抢 ${record.stolen} · 夺回 ${record.recovered} · 撞倒山匪 ${record.knocked} · 用时 ${Math.floor(record.seconds / 60)} 分 ${record.seconds % 60} 秒` },
      { kind: 'button', text: '回到标题', sub: 'To the title', primary: true, onActivate: () => showTitle() }
    ]
  });
}

// ---- each frame -----------------------------------------------------------------------------------------------------
const biome = [0, 0, 0];
// For pictures of the game: the camera is left where a script puts it.
let freeCamera = false;
let placeTimer = 0,
  dangerWas = false;

function tick(dt) {
  if (filming || state === 'transfer') return;
  const step = Math.min(dt, 1 / 20);
  const still = paused || (reducedMotion && state === 'title');
  const state0 = input.poll(step);
  if (input.pressed('pause')) {
    if (state === 'drive') {
      if (paused && card && card !== pauseCard) card.close();
      else pause(!paused);
    }
    else if (state === 'photo') closePhoto();
    else if (card && (state === 'title' || state === 'end')) card.close();
  }
  if (state === 'drive' && !paused) {
    if (input.pressed('gentle')) takeConsignment('gentle');
    else if (input.pressed('rush')) takeConsignment('rush');
    if (input.pressed('horn')) honk();
    if (input.pressed('camera')) nextView();
    if (input.pressed('recover')) recover();
    const speed = convoy.lead.vehicle.speed;
    let { throttle, brake } = pace.apply(state0, speed);
    // Brake held at a standstill reverses.
    if (state0.brake > 0 && speed < 1 && throttle === 0) {
      throttle = -brake * 0.6;
      brake = 0;
    }
    convoy.drive({ steer: state0.steer, throttle, brake, handbrake: state0.handbrake }, step);
    odometer += Math.abs(speed) * step;
    journey.seconds += step;
    noteDrive(step);
  } else if (!still) convoy.drive({ steer: 0, throttle: 0, brake: 1, handbrake: true }, step, { followers: false });
  if (!still) {
    physics.step(step);
    if (state === 'drive') threats.update(step);
  }
  if (state === 'camp') camps[campStation]?.update();
  // The pad's A (or Enter with nothing focused) takes the main way on: the card's main button, or the screen's.
  if (input.pressed('confirm')) {
    if (card && state !== 'camp') card.confirm();
    else screen?.confirm?.();
  }

  // What happened on the road this frame.
  for (const [name, detail] of events.splice(0)) {
    if (name === 'ambush') {
      sayEvent(detail.zone.kind === 'wolf' ? 'ambushWolf' : 'ambushBandit');
      sound.play(detail.zone.kind === 'wolf' ? 'howl' : 'shout', [detail.zone.x, detail.zone.y + 2, detail.zone.z], { volume: 1 });
    } else if (name === 'grab') {
      journey.stolen++;
      sayEvent('grab');
      sound.play('lost', null, { volume: 0.7 });
    } else if (name === 'recovered') {
      journey.recovered++;
      journey.stolen = Math.max(0, journey.stolen - 1);
      sayEvent('recovered');
    } else if (name === 'knocked') {
      journey.knocked++;
      sayEvent('knocked');
      sound.play('thud', detail.position, { volume: 1 });
      input.rumble(0.8, 200);
    } else if (name === 'yelp') sound.play('yelp', detail.position);
    else if (name === 'bite') sayEvent('bite');
    else if (name === 'scared') sayEvent('scared');
  }

  const lead = convoy.lead,
    pos = lead.chassis.position;
  if (state === 'drive' && !paused) {
    // Lines along the road, and the stations.
    for (const line of ROAD_LINES)
      if (!said.has(line.s) && lead.s > line.s) {
        said.add(line.s);
        say(line, 6);
      }
    const station = STATIONS[nextStation];
    if (station && lead.s > station.s - 6 && Math.hypot(pos[0] - station.x, pos[2] - station.z) < station.radius) void arrive(nextStation);
    hud?.setUpset(convoy.leadUpset);
    if (convoy.leadUpset && !said.has('upset')) {
      said.add('upset');
      sayEvent('upset');
    }
    const danger = threats.danger;
    if (danger !== dangerWas) {
      dangerWas = danger;
      sound.setMood(danger ? 1 : 0);
    }
  }

  land.shade.update(convoy.trucks, !app.renderer.shadowsEnabled);
  land.update(pos[0], pos[2]);
  // The camera: round the first station on the title; behind the lead truck otherwise.
  if (state === 'title' || state === 'opening') {
    // Three-quarter portrait. Keep the near-side headlamp and front axle clear
    // of the title typography, even on the wider iPhone landscape viewport.
    if (!reducedMotion) orbitAngle += step * 0.13;
    const dx = -Math.sin(convoy.heading()), dz = -Math.cos(convoy.heading());
    const title = state === 'title';
    const a = title ? 9.7 + 0.65 * Math.cos(orbitAngle) : 12;
    const lateral = (title ? 7.4 : 7.6) + 1.25 * Math.sin(orbitAngle);
    const x = pos[0] + dx*a + dz*lateral, z = pos[2] + dz*a - dx*lateral;
    const offset = title ? Math.min(7.3, 2.6 * camera.aspect) : 0;
    camera.fov = title ? 42 : 49;
    camera.setPosition(x, Math.max(land.heightAt(x,z)+1.8,pos[1]+1.27 + 0.48*Math.sin(orbitAngle)),z);
    camera.lookAt(pos[0] - dz * offset, pos[1]+1.22, pos[2] + dx * offset);
  } else if (state === 'photo' && photo) {
    photo.update(step);
    const { yaw, pitch, distance } = photo.shot;
    follow.target = lead.model.root;
    follow.height = 1.12;
    follow.yaw = convoy.heading() + yaw;
    follow.distance = distance;
    follow.pitch = pitch;
    camera.fov = 47;
    follow.update(0);
  } else if (state !== 'camp' && !freeCamera) lens.drive(step, state === 'drive');
  flora.update(camera.position[0], camera.position[2]);
  biomeAt(lead.s, biome);
  // The last stretch to the plateau is driven into the evening.
  sky.dusk = photo?.shot.dusk ?? Math.max(0, Math.min(1, (lead.s - (STATIONS[3].s - 700)) / 700)) * 0.75;
  sky.update(camera, pos, biome);
  const elapsed = still ? 0 : step;
  landmarks.update(elapsed, pos);
  effects.update(elapsed, camera, biome);
  waters.update(elapsed, pos);
  sound.update(step, { snow: biome[2] });
  const relay = state === 'drive' ? currentCall() : null;
  if (state === 'drive' || state === 'station') markers.update(nextStation, lead.s, relay?.index,
    haul?.phase==='running' && lead.s >= haul.end-112);
  placeTimer -= step;
  if (placeTimer <= 0) {
    placeTimer = 1;
    if (state === 'drive' && !paused) void updatePlace();
  }
  if (!paused && state !== 'opening' && state !== 'title') updateHud(step, hud, relay);
  input.endFrame();
}

// The interface's own frame: screens that move, and the page's copy of the semantic tree a few times a second.
function uiFrame(seconds) {
  screen?.update?.(seconds);
  const focus = ui.game?.keyboard?.getSnapshot(),
    key = `${focus?.focusedId}|${focus?.focusVisible}`;
  if (key !== lastFocus) {
    lastFocus = key;
    screen?.kit?.repaint();
    card?.repaint();
    if (hud?.root.visible) hud.kit.repaint();
  }
  sinceSync += seconds;
  if (sinceSync > 0.15) {
    sinceSync = 0;
    ui.semantics.publish();
    ui.projection?.sync();
  }
}

function showWorld() {
  return new Promise((resolve) => {
    app.show(scene, camera, {
      onUpdate: (dt) => {
        tick(dt);
        if (app.quality === 'high') waters.beforeRender(app.renderer, scene, camera);
        // Resolve on the first update. The draw finishes in this tick before the title is uncovered.
        resolve();
      }
    });
  });
}

const rotateButton = document.querySelector('#rotate-button'),
  orientation = window.screen.orientation;
if (document.documentElement.requestFullscreen && typeof orientation?.lock === 'function') {
  rotateButton.hidden = false;
  rotateButton.addEventListener('click', async () => {
    const entered = !document.fullscreenElement;
    try {
      if (entered) await document.documentElement.requestFullscreen();
      await orientation.lock('landscape');
    } catch {
      if (entered && document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      document.querySelector('#rotate-help').textContent = english ? 'Unlock screen rotation, then turn your phone.' : '请关闭系统方向锁定，再转动手机。';
    }
  });
}

// A touch grants audio activation on release. Keep listening until the context is running.
function wake() {
  void sound.start().then(() => {
    if (!sound.started) return;
    window.removeEventListener('pointerup', wake, true);
    window.removeEventListener('keydown', wake, true);
  });
}
if (sound.available) {
  window.addEventListener('pointerup', wake, true);
  window.addEventListener('keydown', wake, true);
}

// ---- the closing film, recorded from the game itself (tools/make-ending.mjs) --------------------------------------
let filming = false;
const FILM_SECONDS = 21;
let filmSide;
function filmFrame(t, dt) {
  const plateau = STATIONS[3],
    lead = convoy.lead;
  // The convoy drives itself down to the station's yard and stops there.
  const toGo = plateau.s + 6 - lead.s;
  for (const truck of convoy.trucks) truck.drag = 0;
  const steer = convoy.steerAlong(lead).steer,
    want = Math.max(0, Math.min(9, toGo * 0.35)),
    speed = lead.vehicle.speed;
  convoy.drive({ steer, throttle: Math.max(0, Math.min(1, (want - speed) * 0.5)), brake: speed > want + 1 ? 0.7 : toGo < 2 ? 1 : 0, handbrake: false }, dt);
  physics.step(dt);
  const pos = lead.chassis.position;
  land.shade.update(convoy.trucks, !app.renderer.shadowsEnabled);
  land.update(pos[0], pos[2]);
  // Three shots: a crane down behind the convoy, a low pass beside the road, and a rise over the yard to the peaks.
  const ease = (x) => x * x * (3 - 2 * x),
    [dx, dz] = directionAt(lead.s);
  if (t < 7) {
    const k = ease(t / 7),
      back = 26 - k * 12,
      up = 22 - k * 15;
    camera.setPosition(pos[0] - dx * back + dz * 5, pos[1] + up, pos[2] - dz * back - dx * 5);
    camera.lookAt(pos[0] + dx * 10, pos[1] + 1.5, pos[2] + dz * 10);
  } else if (t < 13) {
    // Low beside the road, ahead of the lead truck, which passes the camera; on whichever side the ground is lower.
    const k = (t - 7) / 6,
      along = 12 - k * 20,
      sideOf = (side) => land.heightAt(pos[0] - dz * side + dx * along, pos[2] + dx * side + dz * along),
      side = filmSide ??= (sideOf(11) < sideOf(-11) ? 11 : -11),
      x = pos[0] - dz * side + dx * along,
      z = pos[2] + dx * side + dz * along;
    camera.setPosition(x, Math.max(land.heightAt(x, z) + 1.6, pos[1] + 0.8), z);
    camera.lookAt(pos[0] + dx * 2, pos[1] + 1.4, pos[2] + dz * 2);
  } else {
    // Over the yard: the trucks at rest by the hall, the camera rising and drawing back toward the peaks.
    const k = ease((t - 13) / (FILM_SECONDS - 13)),
      yard = landmarks.stations[3].yard,
      fx = Math.sin(yard.yaw),
      fz = Math.cos(yard.yaw),
      r = 23 + k * 26;
    camera.setPosition(yard.x + fx * r + fz * 6, yard.y + 4 + k * 20, yard.z + fz * r - fx * 6);
    camera.lookAt(yard.x + fx * (3 - k * 6), yard.y + 1 + k * 2, yard.z + fz * (3 - k * 6));
  }
  flora.update(camera.position[0], camera.position[2]);
  biomeAt(lead.s, biome);
  sky.dusk = 0.9;
  sky.update(camera, pos, biome);
  landmarks.update(dt, pos);
  effects.update(dt, camera, biome);
  waters.update(dt, pos);
  const words = document.querySelector('#film-words');
  if (words) {
    const show = (from, to) => Math.max(0, Math.min(1, (t - from) / 1, (to - t) / 1));
    words.querySelector('.place').style.opacity = show(1.5, 6.5);
    words.querySelector('.title').style.opacity = show(15, FILM_SECONDS + 2);
  }
}

updateOverlay = uiFrame;
const direct = params.has('film') || params.has('s');
await Promise.all([roadProgramsReady, direct ? null : showTitle()]);
mark('title');
// Only the page curtain fades on first entry. Keep the in-game travel transition for later journeys.
if (globalThis.egretLaunch) loading.classList.add('initial');
const worldReady = showWorld();
if (direct) {
  startupReady = true;
  mark('ready');
  loading.classList.add('gone');
}
if (params.has('film')) {
  filming = true;
  hud?.dispose();
  setCargo(convoy.trucks.map(() => TRUCK.cargoSlots));
  // The ground under the convoy has to be in place before the trucks are set down on it.
  const filmStart = STATIONS[3].s - 143;
  await prepareRoad(pointAt(filmStart), 260);
  placeConvoy(filmStart);
  const words = document.createElement('div');
  words.id = 'film-words';
  words.innerHTML = english ? '<p class="place">Plateau Station</p><p class="title">Tea Horse Road</p>' : '<p class="place">高原驿站<span>PLATEAU STATION</span></p><p class="title">茶马古道<span>TEA HORSE ROAD</span></p>';
  frame.append(words);
  ui.overlay.canvas.style.display = 'none';
  window.teaHorseRoadFilm = { seconds: FILM_SECONDS, frame: filmFrame, settle: (seconds) => { for (let t = 0; t < seconds; t += 1 / 30) filmFrame(0, 1 / 30); } };
} else if (params.has('s')) {
  journey = newDeparture();
  journey.station = Math.max(0, STATIONS.findLastIndex((station) => station.s <= beginS));
  placeConvoy(beginS);
  void beginDriving();
} else {
  await worldReady;
  await waitForPaint();
  startupReady = true;
  screen.focusFirst();
  ui.semantics.publish();
  ui.projection.sync();
  mark('ready');
  loading.classList.add('gone');
}

if (direct) await worldReady;
await globalThis.egretLaunch?.ready();
// Match the shared launch signal only after the live scene and controls are both present.
window.egretGame = { get ready() { return startupReady && !globalThis.egretLaunch; } };

// For tests and the curious, from the console.
window.teaHorseRoad = {
  app,
  convoy,
  get haul() { return haul ? { ...haul } : null; },
  get dispatch() { return { ...stage, seals: [...stage.seals] }; },
  get view() { return lens.view; },
  get pace() { return pace.target; },
  get photo() { return photo ? { ...photo.shot } : null; },
  threats,
  effects,
  physics,
  land,
  camera,
  follow,
  camps,
  landmarks,
  save,
  sound,
  ui,
  get state() {
    return state;
  },
  get paused() {
    return paused;
  },
  get card() {
    return card;
  },
  get screen() {
    return screen;
  },
  /** Run the game without drawing, `seconds` long, with these controls held (`auto` steers along the road). */
  sim(seconds, held = {}, auto = false) {
    for (let t = 0; t < seconds; t += 1 / 30) {
      Object.assign(input.touch, held);
      if (auto) input.touch.steer = convoy.steerAlong(convoy.lead).steer;
      tick(1 / 30);
    }
    Object.assign(input.touch, { steer: 0, throttle: 0, brake: 0 });
  },
  place: (s) => placeConvoy(s),
  set freeCamera(on) {
    freeCamera = on;
  },
  hud: () => hud,
  arrive,
  results
};

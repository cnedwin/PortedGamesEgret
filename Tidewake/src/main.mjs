import { outfit, rescueTarget, signOrders, commissionSilver } from './sim/commissions.mjs';
import { embark, reroute, surveyMark, trimPilot } from './sim/crossing.mjs';
import { anchorage, closest, near, salvage } from './sim/roaming.mjs';
import { nearestWreck, recoverWreck, withinReach, RECOVER_RADIUS } from './sim/wrecks.mjs';
import { salvagePilot } from './sim/salvage-pilot.mjs';
import { hail } from './sim/encounters.mjs';
import { race, catchWind, windGauge } from './sim/regatta.mjs';
import { planFinds, updateFinds, claimFind, describeFind } from './sim/discoveries.mjs';
import { setPassage, fraction } from './sim/passage.mjs';
import { commandFleet, finalOpen, appoint, legacyLine, seals } from './sim/legacy.mjs';
import { createShore, stepShore } from './sim/shore.mjs';
import { createShoreView } from './view/shore.mjs';
import { focus, trigger, talentText, surveyRadius, surveySail } from './sim/talents.mjs';
import { nextGoal } from './sim/training.mjs';
import { createEngine } from '@egret/engine';
import { createInputActions } from '@egret/engine/kit';
import { bindBrowserInputActions, browserSaveStorage } from '@egret/engine/web/kit';
import { Scene3D, createPerspectiveCamera3D } from '@egret/engine/world3d';
import {
  createWorld3DHost,
  createWebGL2Renderer3D,
  createWorld3DOverlay,
  createWorld3DView,
  startWorld3DLoop,
} from '@egret/engine/webgl2/world3d';
import { createOcean } from './view/ocean.mjs';
import { prepareSky } from './view/sea-sky.mjs';
import { prepareSailingPrograms, prepareWaterProgram } from './view/sea.mjs';
import { buildDeck, deckPasses, prepareDeckPrograms, createStudy } from './view/duel.mjs';
import { createSound } from './audio.mjs';
import { createInk } from './ink.mjs';
import { deckKeys } from './deck-keys.mjs';
import { boardingTarget, hookRange, hookState, inContact } from './sim/boarding.mjs';
import { clearChannel } from './sim/seamanship.mjs';
import { muster, reefs } from './sim/strait.mjs';
import { bindGunnery } from './gunnery.mjs';
import { helmCaptions, paint } from './screens.mjs';
import { words } from './i18n.mjs';
import { openSave } from './saves.mjs';
import { challenge, assistSail, createVoyage, stepVoyage } from './sim/naval.mjs';
import { createWeather, forecast } from './sim/weather.mjs';
import { createDuel, stepDuel } from './sim/duel.mjs';
import { commissionLocal } from './sim/overseas.mjs';
import { culture } from './sim/cultures.mjs';
import { patrol } from './sim/naval.mjs';
import { beginTraffic, sailTraffic } from './sim/traffic.mjs';
import { applySailing, speedReport } from './sim/sailing.mjs';
import { manifests, commission, offer, settle, hulls, modules } from './sim/career.mjs';

const canvas = document.querySelector('#stage'),
  loading = document.querySelector('#loading');
const params = new URLSearchParams(location.search);
let ready = false,
  failure = '';
globalThis.egretGame = {
  get ready() {
    return ready;
  },
  get error() {
    return failure;
  },
};
function fail(cause) {
  if (failure) return;
  failure = String(cause?.stack ?? cause);
  console.error(failure);
  globalThis.egretLaunch?.fail();
  loading.style.opacity = 1;
  loading.hidden = false;
  loading.style.display = 'grid';
  loading.querySelector('span').textContent = '载入失败，请重新加载 · Reload to retry';
}
const progress = (p) => (loading.querySelector('progress').value = p);
function measure(name, start) {
  try {
    performance.measure?.('Tidewake/' + name, { start });
  } catch {
    // Older User Timing implementations only accept named marks.
  }
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clip = (n) => Math.max(-1, Math.min(1, n));
const binds = {
  up: ['KeyW', 'ArrowUp', 'Pad:up'],
  down: ['KeyS', 'ArrowDown', 'Pad:down'],
  left: ['KeyA', 'ArrowLeft', 'Pad:left'],
  right: ['KeyD', 'ArrowRight', 'Pad:right'],
  port: ['KeyQ', 'Pad:leftShoulder'],
  starboard: ['KeyE', 'Space', 'Pad:rightShoulder'],
  interact: ['KeyF', 'Pad:a'],
  ammo: ['KeyR', 'Pad:x'],
  solid: ['Digit1'],
  grape: ['Digit2'],
  chain: ['Digit3'],
  heavy: ['Digit4'],
  braceLeft: ['KeyJ'],
  braceRight: ['KeyL'],
  braceMode: ['KeyK'],
  pilot: ['KeyP', 'Pad:y'],
  swap: ['KeyC', 'Pad:b'],
  map: ['KeyM', 'Pad:select'],
  collect: ['KeyG', 'Pad:leftTrigger'],
  dock: ['KeyH', 'Pad:rightTrigger'],
  anchor: ['KeyX', 'Pad:leftStickButton'],
  scope: ['KeyN', 'Pad:rightStickButton'],
  back: ['Escape', 'Pad:start'],
  confirm: ['Enter', 'Pad:a'],
};
async function main() {
  globalThis.egretLaunch?.stage('assets');
  const engine = await createEngine({ host: createWorld3DHost(canvas) }),
    scope = engine.createScope();
  const renderer = scope.use(createWebGL2Renderer3D({ canvas, antialias: true, toneMapping: 'aces' }));
  Object.assign(renderer.postProcess, {
    enabled: true,
    fxaa: true,
    saturation: 1.02,
    contrast: 1.04,
    vignette: 0.13,
    bloom: true,
    bloomThreshold: 1.42,
    bloomIntensity: 0.17,
    ssao: false,
  });
  renderer.shadowsEnabled = true;
  const scene = new Scene3D();
  let awaitingPortraits = false;
  let deck,
    deckParts,
    deckLinks,
    fightingAs = -1,
    shoreView,
    island;
  const coastEye = createPerspectiveCamera3D({ fov: 46, near: 0.17, far: 120 });
  const camera = createPerspectiveCamera3D({ fov: 42, near: 0.22, far: 360 });
  const eye = createPerspectiveCamera3D({ fov: 41, near: 0.1, far: 195 });
  scene.addChild(camera);
  globalThis.egretLaunch?.stage('scene');
  progress(28);
  // Without parallel linking the single combined batch below is faster.
  if (renderer.context.getExtension('KHR_parallel_shader_compile')) {
    const waterStart = performance.now();
    // The real scene requests this program again, joining the same link or
    // retrying a failed speculative request with the normal error handler.
    void prepareWaterProgram(renderer).then(
      () => measure('waterProgram', waterStart),
      () => measure('waterProgramRetry', waterStart),
    );
  }
  const overlayStart = performance.now();
  // The overlay multiplies stage units, not CSS pixels. On a narrow phone
  // 2x produced a 3500 x 1080 target for a 873 x 269 viewport. Keep the same
  // budget after rotation. The sea renderer has its own sampling rate.
  const phone = matchMedia('(pointer: coarse)').matches &&
    Math.min(window.screen.width, window.screen.height) < 600;
  const overlayReady = createWorld3DOverlay(canvas, {
    width: 960,
    height: 540,
    portrait: { width: 390, height: 760 },
    fit: 'expand',
    pixelRatio: Math.min(devicePixelRatio || 1, phone ? 1.5 : 2),
    webgl2Sampling: 'hardware',
    renderMode: 'on-demand',
    hover: true,
    onError: fail,
  }).then(layer => {
    measure('overlay', overlayStart);
    return layer;
  });
  const skyStart = performance.now();
  const [overlay, sky] = await Promise.all([overlayReady, prepareSky().then(texture => {
    measure('sky', skyStart);
    return texture;
  })]);
  overlay.canvas.parentElement.style.zIndex = 2;
  scope.use({
    dispose: () => {
      void overlay.dispose();
    },
  });
  const oceanStart = performance.now();
  const ocean = createOcean(scene, overlay.game, sky);
  measure('createOcean', oceanStart);
  const sound = createSound(scope);
  const game = overlay.game;
  let problem = false;
  const store = openSave(browserSaveStorage(), () => {
    problem = true;
  });
  const c = store.data;
  if (!store.loadedVersion && /^en\b/i.test(navigator.language)) c.lang = 'en';
  if (['en', 'zh'].includes(params.get('lang'))) c.lang = params.get('lang');
  document.documentElement.lang = c.lang;
  const L = (cn, en) => (c.lang === 'zh' ? cn : en);
  const actions = createInputActions({
    yardStick: { kind: 'vector', sticks: ['Pad:rightStick'], deadZone: 0.22 },
    ...Object.fromEntries(
      Object.entries(binds).map(([n, keys]) => [n, { bindings: keys.map((k) => (k.includes(':') ? k : 'Key:' + k)) }]),
    ),
  });
  const browser = scope.use(
    bindBrowserInputActions(actions, { keyTarget: window, skipPrevented: true, passKeys: ['Tab', 'F5', 'F11', 'F12'] }),
  );
  const held = new Set(),
    taps = new Set();
  const deckInput = scope.use(deckKeys(actions, taps));
  let shipView,
    snapshot = '',
    worldView,
    fightView,
    clock = 0,
    bank = 0,
    updated = -1,
    lastSize = '',
    frames = 0;
  const notice = (message) => {
    a.notice = message;
    a.noticeUntil = clock + 2.4;
    a.dirty = true;
  };
  let waitForRelease = false, waitForBrace = false;
  let padBrace = 0, stickArmed = true;
  const braceHeld = () => pressed('braceLeft') || pressed('braceRight') || padBrace !== 0;
  function releaseYard() {
    taps.delete('braceMode');
    waitForBrace = braceHeld();
  }
  const straitPort = () => c.port === 3 ? 0 : 3;
  function go(page) {
    if (a.page === 'briefing' && page !== 'sea' && page !== 'briefing') ocean.discardPassage();
    gunnery.cancel();
    if (page === 'sea' || page === 'duel') deckInput.cross();
    if (page === 'shore' || page === 'duel') waitForRelease = actions.pressed('interact');
    if (page === 'briefing') {
      sound.brief(c.lang);
      ui.prepareFaces(true);
      if (c.legacy.captain) ui.prepareCompanions(true);
    }
    if (page === 'captains') a.signFrom = a.page;
    if (page === 'fit' || page === 'sea') a.portPlan = null;
    a.page = page;
    a.inspect = 0;
    a.surveyHull = null;
    a.look = 0;
    a.panorama = true;
    a.epoch++;
    a.focus = -1;
    a.dirty = true;
    a.notice = '';
    held.clear();
    taps.clear();
    releaseYard();
    if (page === 'crew' && a.person === undefined) a.person = 0;
    if (page === 'captains') a.person = c.legacy.captain;

    if (page === 'yard' && a.pageBeforeRig !== true) a.keel = c.line[0];
    a.pageBeforeRig = false;
    if (page === 'sailcloth') a.canvasId = c.rig.fitted[a.keel];
    if (page === 'times') a.racePage = 0;
    if (page === 'market') {
      a.stockPage = 0;
      a.stock = [...new Set([c.port, ...c.cargo.flatMap((n, i) => (n ? [i] : [])), a.dest, ...c.cargo.keys()])];
    }
    if (page === 'globe') {
      a.receipt = '';
      a.place = c.port >= 4 ? c.port : a.dest >= 4 ? a.dest : 4;
    }
    if (page === 'fleets') {
      a.house ??= 0;
      a.bulletin = 0;
    }
    if (page === 'records')
      a.findIndex = Math.max(
        0,
        c.discoveries.found.findIndex((x) => x),
      );
  }
  function personal(event, obj) {
    const t = a.offer.talent;
    if (!trigger(t, event, obj)) return false;
    const info = talentText(t.id, c.lang, t.rank);
    notice(words(c.lang).names[t.id] + '  ·  ' + info.done);
    return true;
  }
  const a = {
    inform: notice,
    companion: c.legacy.captain,
    page: 'home',
    c,
    epoch: 0,
    dirty: true,
    notice: '',
    focus: -1,
    mod: 0,
    portPlan: null,
    person: 0,
    keel: 0,
    dest: c.port >= 4 ? c.port ^ 1 : (c.port + 1) % 4,
    route: 0,
    auto: false,
    v: null,
    duel: null,
    survey: null,
    offer: null,
    ammoIndex: 0,
    contract: 0, station: 0,
    calm: false, lowFlash: false, fixedView: false,
    mouseAim: matchMedia('(pointer: fine)').matches,
    forecast() {
      return forecast(c, a.dest);
    },
    get ammo() {
      return ['solid', 'chain', 'grape', 'heavy'][a.ammoIndex];
    },
    act(fn) {
      sound.set(c.sound);
      fn?.();
      a.dirty = true;
    },
    hold(k, down) {
      if (down) {
        held.add(k);
        taps.add(k);
      } else held.delete(k);
    },
    toggleBrace() {
      if (a.page === 'sea') {
        // Latch short taps until the next simulation step, including on
        // displays whose refresh rate exceeds the fixed physics tick.
        taps.add('braceMode');
        waitForBrace = braceHeld();
      }
    },
    toggleSound() {
      c.sound = !c.sound;
      sound.set(c.sound);
      a.save();
    },
    go,
    save(message) {
      document.documentElement.lang = c.lang;
      store.save(c);
      a.dirty = true;
      if (problem) notice(L('存档不可用，本次只保留在内存中', 'Progress is temporary'));
      else if (message) notice(message);
    },
    appoint() {
      if (!appoint(c, a.person)) return notice(L('需先招募或召回伙伴', 'Recruit or recall this captain'));
      a.companion = c.legacy.captain;
      go(a.signFrom === 'chart' ? 'chart' : 'home');
      a.save(words(c.lang).names[a.person] + L('  ·  接过船舵', ' · Now in command'));
    },
    explore(index) {
      if (index === c.port) return notice(L('从其他港口返航时探索此岛', 'Return from another port to explore'));
      a.dest = index;
      a.route = 1;
      go('chart');
    },
    finale() {
      if (!finalOpen(c)) return notice(legacyLine(c));
      a.route = 2;
      a.dest = c.port ? 0 : 1;
      a.depart(true);
    },
    roam() {
      a.route = 1;
      a.depart(false, true);
    },
    sailStrait(style = 0) {
      a.route = 2;
      a.dest = straitPort();
      a.depart(false, false, style);
    },
    depart(finale = false, roaming = false, strait = null) {
      if (finale && !finalOpen(c)) return;
      awaitingPortraits = strait != null;
      if (!awaitingPortraits && (a.route === 2 || roaming)) {
        ui.prepareFaces();
        if (c.legacy.captain) ui.prepareCompanions();
      }
      const o = (a.offer = offer(c, a.dest, a.route));
      a.v = createVoyage(manifests(c, words(c.lang).ships), o.seed, ['trade', 'explore', 'escort'][a.route]);
      a.v.weather = createWeather(o.seed, strait == null ? a.forecast() : strait === 2 ? 'rain' : 'fair');
      setPassage(a.v, c.port, a.dest);
      if (roaming && !finale) embark(c, a.v, o);
      a.dockOrder = false;
      a.v.requireClear = false;
      a.v.waitForSalvage = true;
      a.recovery = null;
      if (finale) {
        o.finale = true;
        challenge(a.v, c.legacy.victories);
      }
      if (strait != null) o.strait = true;
      beginTraffic(c, o);
      if (!a.route) {
        a.v.race = race(c, o);
        if (!o.roam) o.race = a.v.race;
      }
      if (strait != null) {
        muster(a.v,c.lang,strait);
      } else if (o.raid) patrol(a.v, o.raid, o.world.pirates[o.raid.id][c.lang]);
      commission(c, a.v.ships);
      applySailing(c, a.v.ships);
      commissionLocal(c, a.v.ships);
      commandFleet(c, a.v);
      if (a.v.strait) outfit(a.v, a.station);
      a.auto = false;
      a.hunt = false;
      a.ammoIndex = 0;
      a.duel = null;
      a.survey = a.route === 1 ? surveyMark(a.v, a.dest) : null;
      a.switchTo = null;
      bank = 0;
      go('sea');
      o.talent = focus(c, c.training.away === a.companion ? 0 : a.companion);
      o.finds = planFinds(c, a.dest, a.route, o.talent.id);
      a.spotted = -1;
      if (a.v.strait) notice([
        L('黄昏海峡 · 击退三舰，再循金标入港','Defeat three ships, then follow gold'),
        L('驶向青标 · 12 米内收半帆救人', 'At teal, reef to half inside 12 m'),
        L('穿越暴雨 · 看清岸炮红线后转舵', 'Run the storm · Dodge the red line'),
      ][strait]);
      personal('depart', { voyage: a.v, charted: c.found[a.dest], spice: c.cargo[1] > 0 });
    },
    heading() {
      return a.recovery ?? rescueTarget(a.v) ?? a.v.roam?.target ?? a.survey ?? a.v.goal;
    },
    choose(target) {
      a.recovery = null;
      a.v.roam.target = target;
      a.auto = a.hunt = false;
      go('sea');
      notice(L('已标记 · 自己掌舵或开启领航', 'Marked · Steer or use Pilot'));
    },
    orders() {
      a.list = 0;
      go('scope');
    },
    divert(dest) {
      if (!reroute(c, a.v, a.offer, dest)) return;
      a.recovery = null;
      a.dest = dest;
      a.auto = a.hunt = false;
      a.spotted = a.v.spotted = -1;
      a.survey = a.route === 1 && !a.offer.discovery ? surveyMark(a.v, dest) : null;
      go('sea');
      notice(L('新目的港 · ', 'New course · ') + words(c.lang).ports[dest]);
    },
    anchor() {
      a.recovery = null;
      a.auto = a.hunt = false;
      anchorage(a.v, !a.v.roam.anchored);
    },
    dock() {
      if (rescueTarget(a.v)) return notice(L('先循青标救援商船', 'Rescue the crew at teal first'));
      if (a.v.requireClear && a.nextTarget()) return notice(L('仍有敌舰拦截', 'Clear the remaining enemies'));
      if (near(a.v, a.v.goal, a.v.goal.radius)) a.dockOrder = true;
    },
    salvagePrize(wreck) {
      const v = a.v;
      if (a.page !== 'sea' || !v.wrecks.includes(wreck)) return;
      if (recoverWreck(v, a.offer, wreck)) {
        sound.salvage();
        if (a.recovery) {
          a.recovery = null;
          a.auto = false;
        }
        notice(L('打捞成功 · +' + wreck.silver + ' 银，抵港入账', 'Salvaged · +' + wreck.silver + ' S on docking'));
      } else if (!withinReach(v.ships[v.active], wreck)) {
        if (v.roam?.anchored) anchorage(v, false);
        a.hunt = false;
        a.auto = a.recovery !== wreck;
        a.recovery = a.auto ? wreck : null;
      }
      a.dirty = true;
    },
    nearby() {
      const v = a.v,
        r = v.roam;
      return closest(v, r.sites, 14) ?? closest(v, r.contacts, 30);
    },
    inspectSea(t) {
      if (!t || t.taken) return;
      if (t.merchant && near(a.v, t, 30)) {
        a.visitor = t;
        go('parley');
      } else if (salvage(a.v, t)) {
        notice(
          [
            L('穿鲸石 · +18 银，顺风加速 24 秒', 'Sea arch · +18 S, boost 24s'),
            L('灯塔工坊 · +12 银，全队修帆', 'Light station · +12 S, sails fixed'),
            L('打捞沉船 · 获得 45 银', 'Wreck recovered · +45 S'),
            L('补给湾 · +15 银，船体修复 35', 'Supply bay · +15 S, hull +35'),
          ][t.kind],
        );
      }
    },
    hail(action) {
      if (!hail(a.v, a.visitor, action))
        return notice(L('需有船损或帆损，另备 10 银航次收益', 'Damage and 10 S from this voyage required'));
      if (action === 'raid') {
        a.auto = a.hunt = false;
        go('sea');
        notice(L('对方准备还击！到港声望 −2', 'Hostile! −2 standing on arrival'));
      } else
        notice(
          action === 'greet'
            ? L('商队回礼 · +12 银', 'Merchant gift · +12 S')
            : L('完成补给 · −10 银', 'Resupplied · −10 S'),
        );
    },
    collect() {
      const id = claimFind(a.offer.finds);
      if (id < 0) return;
      a.spotted = a.v.spotted = -1;
      const find = describeFind(id, c.lang);
      notice(find.name + ' · ' + find.treasure);
    },
    leaveShore() {
      if (!a.shore) return;
      if (a.shore.done) a.offer.island = true;
      a.shore = null;
      shoreView.dispose();
      shoreView = null;
      island = null;
      go('sea');
      if (a.offer.island)
        notice(
          (a.dest >= 4 ? words(c.lang).wonders[a.dest] : seals[a.dest][c.lang === 'en' ? 1 : 0]) +
            L('  ·  抵港交付', ' · Deliver at port'),
        );
    },
    abort() {
      a.portPlan = null;
      if (a.shore) a.leaveShore();
      a.visitor = a.foe = null;
      a.duel = a.v = a.survey = a.offer = null;
      go('home');
    },
    course() {
      if (a.page === 'sea') go('course');
      else if (a.page === 'course') go('sea');
    },
    inspectHull(index, side) {
      const ship = a.v.ships[index];
      go('pause');
      const hit = ship.impacts.at(-1);
      a.surveyHull = { index, side: side ?? (hit?.x < 0 ? -1 : 1) };
    },
    pause() {
      if (a.page === 'pause') go(a.duel ? 'duel' : 'sea');
      else if (['sea', 'duel'].includes(a.page)) go('pause');
    },
    nextTarget() {
      return boardingTarget(a.v, a.hunt);
    },
    interact() {
      const fighting = a.v.roam && a.nextTarget();
      if (!fighting && !a.route) {
        if (!windGauge(a.v).open) return;
        const hit = catchWind(a.v);
        notice(
          hit
            ? L('帆满风起！加速 3.5 秒', 'Perfect trim · 3.5s burst')
            : L('错过风口，下个金区再试', 'Missed · try the next gold mark'),
        );
        return;
      }
      const q = a.v.ships[a.v.active];
      if (!fighting && a.survey) {
        const radius = surveyRadius(a.offer.talent),
          limit = surveySail(a.offer.talent);
        if (distance(q, a.survey) > radius || q.sail > limit)
          return notice(
            L('距青标 ' + radius + ' 米内，收帆至 ', 'Within ' + radius + ' m, reef to ') +
              Math.round((limit - 0.01) * 100) +
              '%',
          );
        a.offer.discovery = true;
        if (a.v.roam?.target === a.survey) a.v.roam.target = null;
        a.survey = null;
        if (!personal('survey', a.offer)) notice(words(c.lang).wonders[a.dest] + L('  ·  已落图', '  ·  Surveyed'));
        return;
      }
      if (!fighting && a.route === 1) {
        if (a.offer.island) return notice(L('遗物已收好，驶往金色航标', 'Relic secured · Sail to gold'));
        if (!a.offer.discovery) return;
        island = new Scene3D();
        a.shore = createShore(a.dest, a.offer.talent.id, c.day, c.legacy.captain);
        shoreView = createShoreView(island, a.shore);
        go('shore');
        return;
      }
      if (!fighting && a.route !== 2) return;
      const mark = a.nextTarget();
      if (!mark) return;
      const hook = hookState(a.v.ships[a.v.active], mark, a.v);
      if (hook === 'close' || hook === 'blocked') {
        a.recovery = null;
        a.auto = true;
        a.hunt = mark;
        const range = hookRange(a.v.ships[a.v.active]);
        if (hook === 'blocked') return notice(L('礁石挡钩 · 绕到侧面', 'Reef in the way · Go around'));
        return notice(L('逼近敌舰，' + range + ' 米内接舷', 'Closing in · Board inside ' + range + ' m'));
      }
      if (hook !== 'ready') return notice(L('先用霰弹破帆或重创船体，再逼近', 'Tear sails or damage hull, then close in'));
      a.foe = mark;
      a.recovery = null;
      a.duel = createDuel(1 - a.foe.sailHp);
      a.auto = false;
      a.hunt = false;
      if (a.foe.boss) {
        a.duel.boss = true;
        a.duel.enemyHp += 28;
      }
      prepareDeck(true);
      go('duel');
      personal('duel', a.duel);
    },
    transfer() {
      const v = a.v;
      for (let i = 1; i < c.line.length; i++) {
        const j = (v.active + i) % c.line.length;
        if (v.ships[j].hp > 0) {
          if (a.v.roam?.anchored) anchorage(a.v, false);
          a.switchTo = j;
          a.auto = a.hunt = false;
          a.ammoIndex = 0;
          return;
        }
      }
    },
    pilot() {
      a.recovery = null;
      a.hunt = false;
      if (a.v.roam?.anchored) anchorage(a.v, false);
      a.auto = !a.auto;
    },
    round(index) {
      const count = a.v.ships[a.v.active].mods.includes('heavy') ? 4 : 3;
      if (index >= count) return notice(c.learned[1]
        ? L('返港改装 · 给这艘船装上重炮位', 'Refit this ship in Port → Outfit')
        : L('击沉或夺船，返港领重炮图纸', 'Sink or capture a ship for the gun plan'));
      a.ammoIndex = index ?? (a.ammoIndex + 1) % count;
      a.dirty = true;
    },
    finish(choice) {
      const beforeCrew = c.xp.slice();
      const oldReplies = c.tales.replies.slice(),
        away = c.training.away;
      const wasOpen = !c.tales.ending;
      const o = a.offer,
        r = settle(c, o, choice);
      if (!r) return;
      const w = words(c.lang);
      const report =
        w.ports[c.port] +
        '   +' +
        r.purse +
        L(' 银', ' S') +
        (r.learned !== undefined ? '   ·   ' + w.mods[r.learned] + L('图纸', ' plan') : '') +
        (r.partner >= 0 && beforeCrew[r.partner] < 0 ? '   ·   ' + w.names[r.partner] : '');
      const t = o.talent,
        relic = c.tales.replies.findIndex((v, i) => v && !oldReplies[i]);
      const prizes = r.finds.ids
        .map((id) => describeFind(id, c.lang).name)
        .concat(r.finds.blueprints.map((m) => w.mods[m] + L('图纸', ' plan')));
      if (r.local.letter) prizes.push(culture(c.port, c.lang).ship + L(' · 船图已解锁', ' · Plan unlocked'));
      if (commissionSilver(o)) prizes.push(L('海峡委托 +','Strait +') + commissionSilver(o));
      if (r.premium) prizes.push(L('借风 +', 'Trim +') + r.premium);
      if (r.bounty) prizes.push(L('悬赏 +', 'Bounty +') + r.bounty);
      const progress =
        (prizes.length ? ' · ' + prizes.join(' / ') : '') +
        (t.used ? '  ·  ' + talentText(t.id, c.lang, t.rank).name + L('实践 +1', ' +1') : '') +
        (away >= 0 ? '  ·  ' + w.names[away] + L('出差归来', ' returned') : '');
      c.history = [
        ...c.history,
        r.result,
        report,
        ...prizes,
        ...(t.used ? [w.names[t.id] + L(' · 实践 +1', ' · Practice +1')] : []),
        ...(away >= 0 ? [w.names[away] + L('出差归来', ' returned')] : []),
      ].slice(-8);
      a.dest = c.port >= 4 ? c.port ^ 1 : (c.port + 1) % 4;
      a.abort();
      // A newly earned plan points to a refit, never an automatic purchase.
      if (o.strait) a.portPlan = r.finds.blueprints.includes(1) ? 1 : r.learned ?? r.finds.blueprints[0];
      if (o.finale) {
        go('epilogue');
        a.save();
        return;
      }
      const ready = nextGoal(c, t.id)?.ready;
      const growth =
        relic >= 0
          ? w.names[relic] + L(' 收到专属信物', ' received a keepsake')
          : ready
            ? w.names[t.id] + L(' 可以提升特长 · 前往船员志', ' can advance · Crew')
            : report + progress;
      if (c.port >= 4) {
        a.place = c.port;
        a.receipt = r.result;
        go('region');
        a.save(
          r.local.letter
            ? c.seas.award
              ? L('十二航区通航 · 环球奖章', 'All seas charted')
              : culture(c.port, c.lang).ship + L(' · 船图解锁', ' · Plan unlocked')
            : report,
        );
      } else a.save(wasOpen && c.tales.ending ? r.result : growth);
    },
  };
  // Keep preparation outside startup and skip routes with no boarding.
  // An early grapple consumes the remaining pieces of this same build.
  const parallelDeck = !!renderer.context.getExtension('KHR_parallel_shader_compile');
  function prepareDeck(needed) {
    const id = c.legacy.captain;
    if (id !== fightingAs) {
      fightView?.dispose();
      fightView = null;
      deck = new Scene3D();
      deckLinks = null;
      deckParts = buildDeck(deck, id);
      fightingAs = id;
    }
    if (needed) deckLinks = null;
    if (!deckParts && !deckLinks) return;
    const start = performance.now();
    if (deckLinks) {
      const work = deckLinks;
      do {
        const pass = work.next();
        if (pass.done) {
          deckLinks = null;
          break;
        }
        pass.value.catch(() => {
          if (deckLinks === work) deckLinks = null;
          measure('deckProgramRetry', start);
        });
      } while (performance.now() - start < 1);
      return;
    }
    do {
      const part = deckParts.next();
      if (part.done) {
        fightView = part.value;
        deckParts = null;
        if (!needed && !parallelDeck) deckLinks = deckPasses(renderer, deck);
        if (!needed && parallelDeck) {
          const before = performance.now();
          void prepareDeckPrograms(renderer, deck).then(
            () => measure('deckPrograms', before),
            () => measure('deckProgramRetry', before),
          );
        }
        return;
      }
    } while (needed || performance.now() - start < 1.6);
  }
  const ui = createInk(game, a, fail);
  const gunnery = scope.use(bindGunnery(game, camera, a, ui, overlay.canvas.parentElement));
  const buttons = () => ui.hits.map(({ id, name, x, y, w, h }) => ({ id, name, x, y, w, h }));
  globalThis.tidewake = {
    get helmStatus() {
      const { atlasPages, atlasPending } = game.getLabelStatus();
      return { atlasPages, atlasPending, glyphs: ui.readingsReady };
    },
    get state() {
      return {
        page: a.page,
        dest: a.dest,
        place: a.place,
        frames,
        ready,
        clock,
        buttons: buttons(),
        screen: game.screen,
        log: c,
        sea: a.v,
        surveyHull: a.surveyHull,
        traffic: a.offer?.world,
        raid: a.offer?.raid,
        spotted: a.spotted,
        finds: a.offer?.finds,
        duel: a.duel,
        shore: a.shore,
        finale: !!a.offer?.finale,
        person: a.person,
        talent: a.offer?.talent,
        companion: a.companion,
        notice: a.notice,
        survey: a.survey,
        ammo: a.ammo,
        salvaged: a.offer?.salvaged,
        sight: a.sight,
        gunZoom: a.gunZoom ?? 1,
      };
    },
  };
  function pressed(k) {
    return held.has(k) || taps.has(k) || (Object.hasOwn(binds, k) && deckInput.pressed(k));
  }
  function handle() {
    browser.poll();
    // Use the horizontal throw for fine trim. Require a centred stick
    // between gestures so crossing a diagonal cannot toggle Auto.
    const stick = actions.vector('yardStick');
    const upTrim = stickArmed && stick.y < -0.64 && Math.abs(stick.x) < 0.28;
    padBrace = Math.abs(stick.x) > Math.abs(stick.y) ? stick.x : 0;
    if (!stick.x && !stick.y) stickArmed = true;
    else if (upTrim || padBrace) stickArmed = false;
    if (!actions.pressed('interact')) waitForRelease = false;
    const just = (k) => actions.justPressed(k);
    if (gunnery.cancelOnEscape(just('back'))) return;
    if (a.page === 'duel' || (a.page === 'sea' && !a.sight)) deckInput.latch(a.page === 'duel', waitForRelease);
    if (just('back')) {
      if (['scope', 'parley', 'redirect'].includes(a.page)) go('sea');
      else if (a.page === 'course') a.course();
      else if (a.surveyHull) go('pause');
      else if (['sea', 'duel', 'pause'].includes(a.page)) a.pause();
      else if (a.page === 'shore') a.leaveShore();
      else if (a.page === 'captains' && a.signFrom === 'chart') go('chart');
      else if (a.page === 'training') go('crew');
      else if (!['result', 'lost'].includes(a.page)) go('home');
    } else if ((a.page === 'sea' || a.page === 'course') && just('map')) a.course();
    else if (a.page === 'sea') {
      const prize = just('collect') && nearestWreck(a.v, RECOVER_RADIUS);
      if (a.v.roam && just('anchor')) a.anchor();
      else if (a.v.roam && just('scope')) a.orders();
      else if ((a.v.roam || a.v.wrecks.length) && just('dock')) a.dock();
      else if (prize) a.salvagePrize(prize);
      else if (just('collect') && a.spotted >= 0) a.collect();
      else if (a.v.roam && just('collect')) a.inspectSea(a.nearby());
      else if (just('interact')) a.interact();
      else if (just('ammo')) a.round();
      else if (just('solid')) a.round(0);
      else if (just('grape')) a.round(2);
      else if (just('chain')) a.round(1);
      else if (just('heavy')) a.round(3);
      else if (just('swap')) a.transfer();
      else if (just('pilot')) a.pilot();
      if (a.page === 'sea') {
        if (!waitForBrace) {
          for (const key of ['braceLeft','braceRight']) if (just(key)) taps.add(key);
        }
        if ((just('braceMode') || upTrim) && !braceHeld()) a.toggleBrace();
      }
    } else if (a.page === 'lookout') {
      if (just('confirm')) go('home');
      else if (just('up') || just('down')) {
        a.panorama = just('up');
        a.dirty = true;
      } else if (just('left') || just('right')) {
        a.look = Math.max(-1, Math.min(1, a.look + (just('left') ? -1 : 1)));
        a.dirty = true;
      }
    } else if (a.page !== 'duel' && a.page !== 'shore') {
      const n = ui.hits.length;
      if (n && (just('up') || just('left') || just('right') || just('down'))) {
        const dir = just('up') || just('left') ? -1 : 1;
        a.focus = a.focus < 0 ? (dir === 1 ? 0 : n - 1) : (a.focus + dir + n) % n;
        a.dirty = true;
      }
      if (just('confirm') && n) {
        const hit = ui.hits[a.focus] ?? ui.hits.find((k) => k.id === 'depart') ?? ui.hits[0];
        if (hit.epoch === a.epoch) a.act(hit.run);
      }
    }
  }
  function advance(dt) {
    const x = +pressed('right') - pressed('left'),
      z = +pressed('down') - pressed('up');
    if (a.page === 'shore') {
      stepShore(a.shore, { x, z, interact: !waitForRelease && pressed('interact') }, dt);
      if (a.shore.done) a.leaveShore();
    } else if (a.page === 'duel') {
      const d = a.duel;
      stepDuel(
        d,
        {
          x,
          z,
          attack: pressed('attack') || pressed('starboard'),
          guard: pressed('guard') || pressed('port'),
          dodge: pressed('dodge') || (!waitForRelease && pressed('interact')),
        },
        dt,
      );
      personal('hurt', d);
      for (const e of d.events) if (['parry', 'block', 'hit'].includes(e.type)) sound.clang(e.type === 'parry');
      if (d.status === 'won') {
        a.foe.hp = 0;
        a.foe.speed = 0;
        if (a.foe.raider && a.offer.raid) a.offer.raid.defeated = true;
        if (a.foe.boss) {
          a.offer.flagshipDown = true;
          a.offer.captured = true;
        }
        if (a.foe.role === 'line' && a.v.strait) a.v.strait.capturedLeader = true;
        a.offer.prizes++;
        if (!a.foe.merchant) a.offer.escortDefeats++;
        a.duel = null;
        go('sea');
        notice(L('夺船成功   ·   拖航赏金 +90', 'Prize taken   ·   +90 bounty'));
      } else if (d.status === 'lost') go('lost');
    } else if (a.page === 'sea') {
      const v = a.v,
        q = v.ships[v.active];
      if (waitForBrace && !braceHeld()) waitForBrace = false;
      const mode = taps.has('braceMode');
      const order = {
        brace: mode || waitForBrace ? 0 : (+pressed('braceRight') - pressed('braceLeft')) || padBrace,
        autoTrim: mode && q.trimManual,
        lockTrim: mode && !q.trimManual,
        steer: x,
        sail: -z,
        fire: a.sight ? 0 : +pressed('starboard') - pressed('port'),
        manualShot: a.manualShot,
        ammo: a.ammo,
        switchTo: a.switchTo,
      };
      a.switchTo = null;
      a.manualShot = null;
      order.dock = a.dockOrder;
      a.dockOrder = false;
      if (v.roam) {
        if (v.roam.anchored && (x || z || a.hunt)) anchorage(v, false);
      }
      if (x || ((v.roam || a.recovery) && z)) {
        a.recovery = null;
        a.auto = false;
        a.hunt = false;
      }
      if (v.roam) {
        const turn = trimPilot(v, a.heading(), order, dt, a.auto && !a.hunt);
        if (turn) {
          a.recovery = null;
          a.hunt = a.auto = false;
          if (turn === 'intercept') notice(L('海盗来袭 · 用侧舷对敌开炮', 'Pirates! Bring guns to bear'));
        }
      }
      if (a.hunt && !inContact(v, a.hunt)) a.hunt = a.auto = false;
      const rescue = rescueTarget(v);
      if (a.auto && (a.recovery || (rescue && !a.hunt)) && !v.roam) {
        Object.assign(order, salvagePilot(v, a.recovery ?? rescue));
      } else if (a.auto && (!v.roam || a.hunt)) {
        const target = a.hunt || (a.survey ?? v.goal);
        const err = Math.atan2(target.x - q.x, q.z - target.z) - q.yaw;
        order.steer = clip(2.3 * Math.atan2(Math.sin(err), Math.cos(err)) - 0.75 * q.turnRate);
        if (!z)
          order.sail = assistSail(
            q,
            a.hunt ? 'pursuit' : a.survey ? 'survey' : 'sailing',
            distance(q, target),
            v.weather.reef,
          );
      }
      if(a.auto && !x) clearChannel(v,q,order);
      const crates = v.wrecks.length;
      stepVoyage(v, order, dt);
      if (a.hunt && !inContact(v, a.hunt)) a.auto = a.hunt = false;
      if (v.wrecks.length < crates) notice(L('战利品已沉入海底', 'Unclaimed cargo sank'));
      if (a.recovery && (!v.wrecks.includes(a.recovery) || (!v.roam && q.sail === 0 && near(v, a.recovery, 10)))) {
        a.auto = false;
        a.recovery = null;
      }
      sailTraffic(c, a.offer, v);
      const offTrack = v.roam && Math.abs(q.x * v.goal.z - q.z * v.goal.x) > 90 * v.plan.length;
      const seen = updateFinds(a.offer.finds, offTrack && !a.offer.island ? -1 : fraction(v), !!a.offer.island);
      v.spotted = seen;
      if (seen !== a.spotted) {
        a.spotted = seen;
        a.dirty = true;
      }
      ocean.onEvents(v);
      personal('damage', v.ships[v.active]);
      for (const e of v.events) {
        sound.event(v, e);
        if (e.type === 'rescue') notice(L('船员已救起 · 循金标撤离', 'Crew aboard · Sail for gold'));
        if (e.type === 'sink' && e.enemy) {
          a.offer.kills++;
          if (!v.ships[e.shipIndex].merchant) a.offer.escortDefeats++;
          notice(L('敌舰沉没 · 驶近至 11 米内打捞，限时 10 分钟', 'Ship sunk · Salvage within 11 m · 10 min'));
          if (v.ships[e.shipIndex].raider) a.offer.raid.defeated = true;
          if (v.ships[e.shipIndex].boss) a.offer.flagshipDown = true;
        }
        if (e.type === 'hit' && e.stern && e.sourceIndex === v.active)
          notice(L('纵射命中 · 敌舵受创', 'Stern rake · Rudder hit'));
        if (e.type === 'breach' && c.line.length > 1)
          notice(L('黑帆号装甲已破 · 僚舰可协同击沉', 'Citadel breached · Escorts can finish the job'));
        if (e.type === 'rage') notice(L('黑帆号逼近 · 重炮射程 27 米', 'Black Sail closing · Heavy guns 27 m'));
        if (e.type === 'switch') {
          gunnery.cancel();
          if (a.recovery || a.hunt) a.auto = false;
          a.hunt = false;
          a.recovery = null;
          releaseYard();
          a.ammoIndex = 0;
          if (v.roam) v.roam.anchored = false;
        }
      }
      if (v.status === 'won') {
        if (v.race) v.race.elapsed = v.t;
        signOrders(v, a.offer);
        go('result');
      }
      if (v.status === 'lost') go('lost');
    }
    taps.clear();
  }
  function preview(redraw) {
    if (shipView && !redraw) return shipView;
    const i = ['yard', 'sailcloth'].includes(a.page) ? a.keel : c.line[0],
      s = c.fleet[i];
    const fabric = a.page === 'sailcloth' ? a.canvasId : c.rig.fitted[i];
    const key = [i, c.seas.refits[i], s.deck, s.room, fabric, ...c.cargo, ...c.line, s.tier[4], s.staff[4]].join('/');
    if (key !== snapshot) {
      snapshot = key;
      shipView = createVoyage([{ kind: hulls[i], mods: [modules[s.deck], modules[s.room]] }], 7, 'trade');
      shipView.wind = 0.85;
      const { draft, sailId } = speedReport(c, i, fabric);
      Object.assign(shipView.ships[0], { draft, sailId, livery: c.seas.refits[i] });
    }
    return shipView;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let study,
    poseStudy,
    studying = -1;
  let fleetReady = false, lastSea, firstHelm;
  function frame(seconds) {
    const dt = Math.max(0, Math.min(seconds, 0.1));
    frames++;
    clock += dt;
    handle();
    bank += dt;
    while (bank >= 1 / 60) {
      advance(1 / 60);
      bank -= 1 / 60;
    }
    actions.endFrame();
    // Prioritise assets in order of first use. If the player sails at once,
    // the same builders finish inline and the deck can continue at sea.
    // A new passage is already submitting water, shadows and the helm.
    // Let that frame through before touching the boarding scene.
    const sailing = a.page === 'sea' ? a.v : null;
    let canStageDeck = sailing && sailing === lastSea && (a.route === 2 || sailing.roam);
    lastSea = sailing;
    // Start only after the live harbour is playable. Reuse these invisible
    // hulls on ordinary patrols too. Never hold the chart or the helm open.
    // Seven captions per batch keep the title, orders and helm well below
    // atlas compaction. Wait for both raster lanes before the next batch.
    if (ready && !a.dirty && (a.page === 'home' || a.page === 'briefing') && !ui.pending) {
      ui.warmReadings();
      firstHelm ??= helmCaptions(a, game.screen);
      if (firstHelm.length) for (const row of firstHelm.splice(0, 7)) ui.reserveCaption(...row);
    }
    if (ready && a.page === 'home' && !a.dirty) {
      if (!fleetReady) fleetReady = ocean.prepareStraitFleet(1.6);
      else if (!ui.pending) ocean.prepareDusk();
    }
    if (a.page === 'briefing' && !a.dirty) {
      // Give the first interactive chart frame its own submission.
      // The enemy canvas can consume dozens of short slices on a phone.
      // Advance the coast independently so it never waits for the last sail.
      const scenery = ocean.preparePassage(straitPort(), reefs);
      const skyReady = ocean.prepareDusk();
      fleetReady = ocean.prepareStraitFleet();
      const ships = skyReady && fleetReady;
      canStageDeck = scenery && sound.prepareSea() && ships;
    }
    if (canStageDeck && a.facesStaged && (!c.legacy.captain || a.companionsStaged)) prepareDeck(false);
    const live = a.page === 'sea' || a.page === 'duel' || a.page === 'shore';
    sound.update(a.v, a.page === 'sea', c.lang, a.page === 'briefing');
    // The score needs only its first packets. Never wait on it for more than
    // three seconds of sailing, or block a shot, a grapple or a port receipt.
    if (awaitingPortraits && a.page === 'sea' && !sound.loadingScore(a.v)) {
      awaitingPortraits = false;
      ui.prepareFaces();
      if (c.legacy.captain) ui.prepareCompanions();
      ui.preloadCrew();
    }
    const geometry = game.screen,
      size = geometry.width + '/' + geometry.height;
    if (a.notice && clock >= a.noticeUntil) {
      a.notice = '';
      a.dirty = true;
    }
    const redraw = size !== lastSize || a.dirty || (live && clock - updated > 0.08);
    if (redraw) {
      lastSize = size;
      a.dirty = false;
      updated = clock;
      paint(ui, a, geometry);
    }
    if (a.shore) {
      worldView.scene = island;
      worldView.camera = coastEye;
      coastEye.aspect = canvas.width / canvas.height;
      shoreView.update(a.shore, coastEye, reduced ? 0 : clock);
    } else if (['crew', 'training', 'captains'].includes(a.page) && (a.person === 0 ? a.facesReady : a.companionsReady)) {
      if (studying !== a.person) {
        poseStudy?.dispose();
        study = new Scene3D();
        studying = a.person;
        poseStudy = createStudy(study, createDuel().player, studying);
      }
      worldView.scene = study;
      worldView.camera = eye;
      eye.aspect = canvas.width / canvas.height;
      poseStudy(eye, reduced ? 0 : clock);
      eye.updateProjectionMatrix();
    } else if (a.duel) {
      worldView.scene = deck;
      worldView.camera = eye;
      eye.aspect = canvas.width / canvas.height;
      fightView.update(a.duel, eye);
      eye.updateProjectionMatrix();
    } else {
      worldView.scene = scene;
      worldView.camera = camera;
      camera.aspect = canvas.width / canvas.height;
      const harbor = !a.v;
      ocean.update(clock, dt, harbor ? preview(redraw) : a.v, harbor, harbor ? c.port : a.dest, camera, renderer, {
        ammo: a.ammo,
        survey: a.v && rescueTarget(a.v) ? rescueTarget(a.v) : a.v?.roam ? (a.heading() === a.v.goal ? null : a.heading()) : a.survey,
        reduced,
        lowFlash: a.lowFlash,
        shake: !a.calm,
        fixedView: a.fixedView,
        wide: camera.aspect >= 1.12,
        preview: a.page === 'home',
        lookout: a.page === 'lookout' ? a.look : null,
        panorama: a.panorama,
        surveyHull: a.surveyHull,
        gunneryFrame: a.gunneryFrame,
        refreshSight: gunnery.refresh,
        gunZoom: a.gunZoom ?? 1,
        inspect: a.page === 'yard' ? a.inspect : 0,
      });
    }
    if (!ready && frames > 2 && !ui.pending && !failure) {
      ready = true;
      if (c.sound && !navigator.connection?.saveData) void sound.warmPhrase();
      progress(100);
      loading.style.display = 'none';
      globalThis.egretLaunch?.ready();
      if (problem) notice(L('存档已隔离或无法写入', 'Save unavailable or set aside'));
    }
  }
  function blur() {
    held.clear();
    taps.clear();
    if (a.page === 'sea' || a.page === 'duel') a.pause();
  }
  window.addEventListener('blur', blur);
  scope.use({ dispose: () => window.removeEventListener('blur', blur) });
  globalThis.egretLaunch?.stage('ui');
  progress(81);
  paint(ui, a, game.screen);
  await new Promise((resolve) => setTimeout(resolve, 0));
  // Assemble the real harbour without running controls, advancing time or
  // drawing a mirror yet. The overlay can lay out its text while GL links.
  const harbourStart = performance.now();
  renderer.resizeToDisplaySize(Math.min(devicePixelRatio || 1, 1.65));
  camera.aspect = canvas.width / canvas.height;
  ocean.update(0, 0, preview(true), true, c.port, camera, undefined, {
    reduced,
    wide: camera.aspect >= 1.12,
    preview: true,
  });
  measure('harbour', harbourStart);
  const programsStart = performance.now();
  await prepareSailingPrograms(renderer, scene, camera);
  measure('preparePrograms', programsStart);
  worldView = createWorld3DView(engine, scope, {
    renderer,
    scene,
    camera,
    maxPixelRatio: 1.65,
    onUpdate: frame,
    onFrameTiming(sample) {
      if (sample.id === 1 && sample.outcome === 'rendered') measure('firstSubmission', sample.callbackStartMs);
    },
    onError: fail,
  });
  startWorld3DLoop(engine, fail);
}
main().catch(fail);

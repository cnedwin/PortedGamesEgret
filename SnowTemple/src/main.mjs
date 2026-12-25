// Browser entry for the shared chapter, Egret UI and World3D.
// Snow at the Mountain Temple: a top-down 3D action chapter from Water Margin. Lin Chong, spear in hand,
// goes up through the burnt fodder yard to the Mountain God's temple, where Lu Qian is waiting.
//
// Address options, for looking at one thing at a time:
//   ?auto        a rule-driven player takes the controls
//   ?at=yard | gate | boss | rage     begin further in
//   ?quality=low | mid | high         fix the picture quality for this visit
//   ?models=low | mid | high          fix the model detail for this visit
//   ?characters=original              compare the sculpted fallback bodies
//   ?tier=3      play this visit at a tier of the climb, whatever has been opened
//   ?mode=yard   with ?auto: hold the fodder yard instead of walking the chapter
//   ?seed=7      fix the dice (they are fixed anyway under ?auto)
//   ?lights=direct | tiled   leave fires without light of their own, or give it them, whatever the quality
//   ?noshadows   open with realtime shadows disabled
//   ?debug       show the state panel and the engine's performance readout (F3 toggles them)
import { createEngine } from '@egret/engine';
import { Scene3D, createPerspectiveCamera3D } from '@egret/engine/world3d';
import { createDynamicResolution3D, createWebGL2Renderer3D, createWorld3DHost, createWorld3DStats, createWorld3DView, startWorld3DLoop } from '@egret/engine/webgl2/world3d';
import { createSnowWebAudio } from './web-audio.mjs';
import { DIALOGUE } from './dialogue.mjs';
import { captureTempleLoadout, createTempleReplay } from './chapter.mjs';
import { createHud } from './hud.mjs';
import { createSnowUiHost } from './ui/host.mjs';
import { createSnowBoot } from './ui/boot.mjs';
import { createSnowLocale, normalizeLanguage } from './i18n.mjs';
import { DEFAULT_KEYS } from './input.mjs';
import { createSnowControls } from './web-input.mjs';
import { openSnowPage } from './web-page.mjs';
import { createSnowWebAssets } from './web-assets.mjs';
import { createLessons, createCounterCoach } from './lessons.mjs';
import { openProgress, recordClear, recordStand } from './progress.mjs';
import { openSave } from './saves.mjs';
import { PLACES } from './rules/arena.mjs';
import { closingShot } from './journey/direction.mjs';
import { openJourney } from './journey/ledger.mjs';
import { journeyLine, journeyTrack, journeyPage } from './journey/story.mjs';
import { begin, createGame, quiet, step } from './rules/game.mjs';
import { TIERS, grade, tierName } from './rules/tiers.mjs';
import { AFFIXES } from './rules/yard.mjs';
import { loadModels, loadStockCharacters } from './view/models.mjs';
import { loadCharacterGroup, loadOpeningCharacter } from './view/characters.mjs';
import { loadPropAtlas } from './view/prop-atlas.mjs';
import { createSnowLook } from './view/look.mjs';
import { createView } from './view/view.mjs';
import { useFixedWorldResolution } from './view/canvas-policy.mjs';

const page = openSnowPage(), { params, canvas } = page, status = { frames: 0, error: null };
const traceBoot = params.has('profileStartup');
const markBoot = traceBoot ? (phase, options) => performance.mark('snow.boot.' + phase, options) : () => {};
markBoot('entry');
const assets = createSnowWebAssets(globalThis, undefined, traceBoot ? markBoot : undefined);
const roleLifetime = new AbortController();
page.onClose(() => roleLifetime.abort());
let boot, uiHost, locale;

function fail(cause) {
  globalThis.egretLaunch?.fail();
  status.error = cause;
  const message = /webgl/i.test(String(cause?.message ?? cause))
    ? (locale?.t('这台设备的浏览器不支持本游戏需要的 WebGL 2。请换一台较新的手机或电脑再试。', 'This browser does not support WebGL 2. Please try another device.') ?? '此浏览器不支持 WebGL 2。')
    : String(cause?.message ?? cause);
  if (boot) boot.failure(message, { onRetry: page.reload });
  else page.startupError(message);
  console.error(cause);
}

// Choices and progress are kept by the engine's save store in the page's storage. Where the page has none
// (a private window, a blocked site) they are kept in memory and last for this visit only.
const storage = page.saveStorage(),
  settingsSave = openSave(storage, 'snow-temple-settings', { defaults: () => ({}) });
function loadSettings() {
  const defaults = { quality: 'auto', models: 'auto', particles: 'some', sound: 'on', lang: 'zh', keys: { ...DEFAULT_KEYS } },
    saved = settingsSave.data;
  return { ...defaults, ...saved, lang: normalizeLanguage(params.get('lang'), normalizeLanguage(saved.lang, defaults.lang)), keys: { ...DEFAULT_KEYS, ...(saved.keys ?? {}) }, ...(params.get('quality') ? { quality: params.get('quality') } : {}) };
}
const saveSettings = (settings) => settingsSave.save(settings);

// What each quality level means: drawing scale, shadow map, grass, ambient occlusion.
const LEVELS = {
  low: { ratio: 1, shadows: false, density: 0.35, ssao: false, look: 'low' },
  mid: { ratio: 1.25, shadows: 1024, density: 0.7, ssao: false, look: 'mid' },
  high: { ratio: 1.75, shadows: 2048, density: 1, ssao: true, look: 'high' }
};

async function main() {
  globalThis.egretLaunch?.stage('assets');
  const settings = loadSettings(),
    coarse = page.coarse,
    level = LEVELS[settings.quality] ?? (coarse ? LEVELS.mid : LEVELS.high);
  const requestedDetail = params.get('models') ?? settings.models;
  const detail = ['low', 'mid', 'high'].includes(requestedDetail) ? requestedDetail : coarse ? 'low' : 'high';
  // The selected scene can transfer while the 2D host initializes. Its result is consumed once below.
  const modelLoad = loadModels(assets, detail, undefined, roleLifetime.signal, { mark: markBoot, yieldTask: page.yieldTask });
  void modelLoad.catch(() => {});
  locale = createSnowLocale(settings.lang);
  function syncLanguage() {
    page.describePage(locale.t('风雪山神庙', 'Snow at the Mountain Temple'),
      locale.t('风雪山神庙：俯视角动作游戏。', 'Snow at the Mountain Temple: top-down action game.'),
      locale.lang === 'en' ? 'en' : 'zh-CN');
    uiHost?.syncLocale();
  }
  syncLanguage();
  markBoot('overlay.begin');
  uiHost = await createSnowUiHost(canvas, { locale, page, onError: fail });
  markBoot('overlay.end');
  boot = createSnowBoot(uiHost, { locale, covered: Boolean(globalThis.egretLaunch) });
  // Startup diagnostics can inspect the admitted native retry before World3D exists.
  page.inspect('__snowLoading', { ui: uiHost, status, get active() { return boot.active; } });
  const progress = (k, note) => {
    boot.progress(k, note);
    if (k < 1) globalThis.egretLaunch?.stage('scene', k);
    else globalThis.egretLaunch?.stage('ui', .6);
  };

  globalThis.egretLaunch?.stage('scene');
  progress(0.2, '点灯');
  const engine = await createEngine({ host: createWorld3DHost(canvas) }),
    scope = engine.createScope(),
    renderer = createWebGL2Renderer3D({ canvas, antialias: true, toneMapping: 'aces' });
  scope.use(renderer);
  const scene = new Scene3D(),
    camera = createPerspectiveCamera3D({ fov: 36, near: 0.5, far: 260 });
  scene.addChild(camera);
  const updateLook = createSnowLook(renderer, level.ssao, level.look);
  // The engine now fixes the directional-shadow receiver on Windows WebGL2.
  // Keep a manual switch for an otherwise identical shadows-off diagnostic.
  const shadowDiagnostic = params.has('noshadows');
  renderer.shadowsEnabled = !!level.shadows && !shadowDiagnostic;
  // Past the eight point lights every pixel is lit by, the renderer lights more by screen tile, and only
  // the pixels near them pay. That is where fire on the ground and burning men get their light, and the
  // flashes of a crowded fight; with nothing burning it costs nothing. The lowest quality keeps to the eight.
  const manyLights = { direct: false, tiled: true }[params.get('lights')] ?? level !== LEVELS.low;
  renderer.tiledLights = manyLights;

  progress(0.45, '栽松，铺雪');
  await page.yieldTask();
  const amount = { few: 0.5, some: 1, many: 1.6 }[settings.particles] ?? 1;
  const loadExternal = params.get('characters') !== 'original';
  const roleScope = engine.createScope();
  const characterStatus = { level: detail, phase: loadExternal ? 'opening' : 'disabled', loaded: [], failures: {} };
  status.characters = characterStatus;
  let view, loop;
  scope.use({
    dispose() {
      roleLifetime.abort();
      if (['opening', 'waiting', 'loading'].includes(characterStatus.phase)) characterStatus.phase = 'cancelled';
      try {
        view?.disposeCharacters();
      } finally {
        roleScope.dispose();
      }
    }
  });
  page.onClose(() => {
    loop?.dispose();
    try {
      scope.dispose();
    } finally {
      void uiHost.dispose().catch(console.error);
      void engine.dispose().catch(console.error);
    }
  });

  let stock;
  const loadStock = () => (stock ??= loadStockCharacters(assets, roleLifetime.signal));
  markBoot('hero.begin');
  const opening = (loadExternal ? loadOpeningCharacter(assets, engine, roleScope, detail, roleLifetime.signal) : Promise.resolve(null))
    .then((body) => { markBoot('hero.end'); return body; });
  const firstStock = opening.then(first => first?.hero?.parts ? null : loadStock());
  const [models, loadedAtlas, firstBody, stockBodies] = await Promise.all([
    modelLoad,
    loadPropAtlas(assets, detail, roleLifetime.signal).then((atlas) => { markBoot('atlas.end'); return atlas; }),
    opening,
    firstStock
  ]);
  roleLifetime.signal.throwIfAborted();
  const hero = firstBody?.hero;
  if (hero?.parts) characterStatus.loaded.push('hero');
  else if (hero?.error) characterStatus.failures.hero = hero.error;
  if (stockBodies) {
    if (loadExternal) models.hero = stockBodies.hero;
    else Object.assign(models, stockBodies);
  }
  if (loadExternal) characterStatus.phase = 'waiting';
  const propAtlas = loadedAtlas ? scope.use(loadedAtlas).maps : undefined;
  markBoot('world.begin');
  view = createView(scene, camera, models, {
    detail, characters: hero?.parts ? { hero: hero.parts } : undefined,
    reflect: level === LEVELS.high && !params.has('noreflect'), density: level.density, particles: amount, shadowSize: level.shadows || 1024, propAtlas, manyLights });
  markBoot('world.end');

  let yardReady = !loadExternal, templeReady = !loadExternal;
  async function prepareCharacters(requested, signal) {
    let values = new Map();
    let groupError;
    try {
      const { group } = await loadCharacterGroup(assets, engine, roleScope, detail, signal, {
        requested,
        available: firstBody?.available
      });
      values = new Map((await group.ready).map(({ value }) => [value.kind, value]));
    } catch (cause) {
      groupError = String(cause?.message ?? cause);
    }
    for (const kind of requested) {
      signal.throwIfAborted();
      const { parts, error } = values.get(kind) ?? {};
      let failure = error ?? groupError;
      if (parts) {
        try {
          const programs = [];
          for (const { mesh, material } of parts) {
            for (const item of Array.isArray(material) ? material : [material]) {
              programs.push({ mesh, material: item, fog: Boolean(scene.fog), environment: Boolean(scene.environment),
                receiveShadows: renderer.shadowsEnabled });
              if (renderer.shadowsEnabled) programs.push({ mesh, material: item, pass: 'shadow' });
            }
          }
          await renderer.preparePrograms(programs);
          // New figures share these buffers. Submit them in bounded background slices before the role can spawn.
          await renderer.prepareGeometries(parts.map(part => part.geometry), { budgetMs: 2, maxPerSlice: 2, signal });
          // Give input and presentation a turn between role installations.
          await new Promise(page.nextFrame);
          signal.throwIfAborted();
          view.useCharacterBody(kind, parts);
          characterStatus.loaded.push(kind);
          continue;
        } catch (cause) {
          failure = String(cause?.message ?? cause);
        }
      }
      signal.throwIfAborted();
      characterStatus.failures[kind] = failure ?? 'Character is missing from the character index';
      const fallback = (await loadStock())[kind];
      signal.throwIfAborted();
      if (!fallback) throw Error('Missing stock character: ' + kind);
      models[kind] = fallback;
    }
  }

  async function startBackgroundCharacters() {
    const signal = roleLifetime.signal;
    if (signal.aborted) return;
    characterStatus.phase = 'loading';
    try {
      await prepareCharacters(['blade', 'shield', 'bow'], signal);
      yardReady = true;
      await prepareCharacters(['lu'], signal);
      templeReady = true;
      characterStatus.phase = 'ready';
    } catch (cause) {
      if (signal.aborted) return;
      characterStatus.phase = 'failed';
      characterStatus.failures.group = String(cause?.message ?? cause);
      fail(cause);
    }
  }
  progress(0.9, '请陆虞候入座');
  await page.yieldTask();

  const input = createSnowControls(engine, scope, page, uiHost, settings.keys, fail),
    audio = scope.use(createSnowWebAudio());
  view.onFoley = (event) => audio.play(event);
  audio.setOn(settings.sound === 'on');
  // The pose the title is looked at in. Starting puts the player back at the chapter's entrance.
  const TITLE_POSE = { x: -0.2, z: 24.2, face: -2.65 },
    { progress: saved, save: saveProgress } = openProgress(storage);
  const book = openJourney(storage, params.has('auto'));
  let game = createGame(),
    mode = 'title',
    clock = 0,
    carry = 0,
    pick = -1, // the lesson chosen from an open page, until the rules have taken it
    debug = params.has('debug');
  let displayedLanguage = locale.lang;
  markBoot('hud.begin');
  globalThis.egretLaunch?.stage('ui');
  const hud = await createHud(uiHost, input, settings, {
    locale,
    reload: page.reload,
    motion: page.motion,
    onSettings(next) {
      input.syncBindings();
      saveSettings(next);
      audio.setOn(next.sound === 'on');
      locale.set(next.lang);
      syncLanguage();
      if (displayedLanguage !== locale.lang) {
        displayedLanguage = locale.lang;
        hud.setLanguage();
      }
    },
    onJourney: routeJourney,
    inJourney: () => mode === 'play' && Boolean(game.journey),
    onUiSound: (cue) => audio.playUi(cue),
    onStart: (way) => mode === 'title' && !hud.settingsOpen() && startGame(way === 'yard' ? 'yard' : ''),
    onTier(step) {
      saved.tier = Math.max(1, Math.min(saved.open, saved.tier + step));
      saveProgress();
      hud.entry(saved);
      audio.playUi('select');
    },
    onPick: (index) => (pick = index),
    onReplay: (replay) => mode === 'result' && startGame(replay)
  });
  markBoot('hud.end');
  input.setEnabled(false);
  hud.entry(saved);
  // The engine's readout: frame time, this game's share of it, and what the renderer drew. The numbers are
  // gathered either way; they are shown with the state panel.
  let stats = createWorld3DStats(renderer);
  input.on('any', code => {
    if (coach.phase === 'show' && code === 'KeyH' && !Object.values(input.keys).includes(code)) {
      coach.skip();
      return true;
    }
    if (hud.handleKey(code)) return true;
    if (code !== 'F3' || hud.settingsOpen() || Object.values(input.keys).includes(code)) return false;
    debug = !debug;
    stats.dispose();
    stats = createWorld3DStats(renderer);
    return true;
  });
  const autoPilot = params.has('auto') ? (await import('../test/bot.mjs')).createBot() : null;
  let bot = autoPilot;

  // ---- staged moments -----------------------------------------------------------------------
  const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
    smooth = (k) => k * k * (3 - 2 * k);
  const SHOTS = {
    // Start on Lin Chong's face, orbit outside the spear, then rise into the road camera.
    open: () => (k, { hero }) => {
      const side = 0.50;
      const close = [hero.x - 1.06, 1.62, hero.z - 2.42],
        shoulder = [hero.x - 4.25, 2.21, hero.z + 1.85],
        road = [hero.x - 3.55, 4.85, hero.z + 7.8],
        focus = [hero.x, 1.49, hero.z],
        trail = [hero.x - 0.1, 0.93, hero.z - 2.05];
      return {
        eye: k < side ? lerp3(close, shoulder, smooth(Math.max(0, (k - 0.12) / (side - 0.12)))) : lerp3(shoulder, road, smooth((k - side) / (1 - side))),
        look: lerp3(focus, trail, smooth(Math.max(0, (k - 0.32) / 0.68)))
      };
    },
    // Along the forecourt to Lu Qian.
    meet: () => (k, { boss }) => ({
      eye: lerp3([boss.x + 4.5, 2.9, boss.z + 7.7], [boss.x + 2.4, 2.15, boss.z + 4.3], smooth(Math.min(1, k * 1.24))),
      look: [boss.x, 1.67, boss.z + 0.15]
    }),
    rage: () => (k, g) => ({ eye: [g.boss.x - 3 + k * 2, 2.2 + k, g.boss.z + 6.5], look: [g.boss.x, 1.6, g.boss.z] }),
    end: () => (k, { hero, boss }) => {
      // Shoot from the open side of the courtyard and hold both rivals
      // in the frame before lifting to reveal the temple.
      const side = hero.x > 0 ? -1 : 1;
      const midX = hero.x + Math.max(-1.4, Math.min(1.4, (boss.x - hero.x) * 0.42));
      const midZ = hero.z + Math.max(-1.4, Math.min(1.4, (boss.z - hero.z) * 0.42));
      return {
        eye: lerp3([midX + side * 4.1, 4.2, midZ + 6.7], [midX + side * 8, 16, midZ + 18], smooth(k)),
        look: [midX, 0.95, midZ - smooth(k) * 4.8]
      };
    }
  };
  const LINES = {
    open: [[0.28, 'lin-opening']],
    meet: [[0.08, 'lu-meet'], [3.0, 'lu-demand']],
    rage: [[0.36, 'lu-rage']],
    end: [[0.62, 'lu-end']]
  };
  let pending = [],
    titleCardAt = Infinity,
    veilAt = Infinity,
    pendingHint = null,
    lesson = createLessons({ structured: true }),
    coach = createCounterCoach(),
    summary,
    templeLoadout,
    quickMeet = false;
  const freshSummary = () => ({ time: 0, parries: 0, ripostes: 0, falls: 0, hurts: 0, kills: 0 });
  // A full walk of the chapter by the player's own hands counts for the climb; a look at one part does not.
  let counted = false,
    duelOnly = false;
  const dice = () => (bot || params.get('seed') ? Number(params.get('seed') ?? 7) : (Math.random() * 2 ** 31) | 0);

  // While the postscript is loading the clock keeps drawing the previous
  // frame, but the new encounter cannot advance behind the chapter page.
  let finale;
  function turnPage(name, result) {
    finale = null;
    mode = 'journey';
    input.setEnabled(false);
    pending = [];
    pendingHint = null;
    hud.setMode(mode);
    hud.stage(false);
    hud.clearSpeech();
    hud.clearHint();
    hud.closeChoice();
    hud.clearPickups();
    hud.veil(false);
    audio.stopDialogue();
    return hud.showJourney(journeyPage(book, name, locale.t, result));
  }

  function routeJourney(action, value) {
    if (action === 'title') return toTitle();
    if (action === 'start' || action === 'retry') {
      void depart().catch(cause => {
        console.warn('Journey unavailable', cause);
        view.leaveJourney();
        turnPage('error');
      });
      return;
    }
    if (action === 'open' || action === 'map') {
      view.cine = null;
      audio.setMood('title');
      return turnPage('map');
    }
    if (action === 'ending' || (action === 'next' && book.chapter === 4)) {
      if (book.unlockedHunt) return turnPage('ending');
      return turnPage('map');
    }
    if (action === 'hunt') {
      book.toggleHunt();
      return turnPage('brief');
    }
    if (action === 'vow') book.oath(value);
    if (action === 'next') book.choose(book.chapter + 1);
    if (action === 'select' && !book.choose(value)) return turnPage('map');
    return turnPage('brief');
  }

  async function depart() {
    const chapter = book.chapter;
    audio.start();
    audio.setPaused(false);
    markBoot('chapter' + chapter + '.request');
    await turnPage('loading');
    // Let the native loading surface paint before we touch the scenery.
    await new Promise(done => page.nextFrame(done));
    await page.yieldTask();
    const started = performance.now();
    while (!yardReady || (chapter === 4 && !templeReady)) {
      // The next group can still be receiving data on a slow connection.
      if (roleLifetime.signal.aborted || characterStatus.phase === 'failed' ||
          performance.now() - Math.max(started, assets.lastTransfer) > (assets.recoveryIdleMs ?? 35000)) throw new Error('Cast not ready');
      await new Promise(resolve => page.nextFrame(resolve));
    }
    markBoot('chapter' + chapter + '.build');
    const [{ createJourneyGame }, mounted] = await Promise.all([
      import('./rules/journey.mjs'), view.prepareJourney(chapter)
    ]);
    if (!mounted) throw new Error('Chapter closed');
    markBoot('chapter' + chapter + '.models');
    bot = params.has('auto') ? (await import('../test/journey-bot.mjs')).createJourneyBot({
      letters: params.get('letters') !== '0', eastFirst: params.has('east')
    }) : null;
    game = createJourneyGame(dice(), { chapter, boons: book.boons, vow: book.data.vow, hunt: book.data.hunt, tier: saved.tier });
    summary = freshSummary();
    lesson = createLessons({ structured: true });
    coach = createCounterCoach();
    coach.skip();
    carry = 0;
    slowFor = 1;
    pick = -1;
    titleCardAt = veilAt = Infinity;
    view.resetRound(game);
    view.update(game, [], 0, clock);
    markBoot('chapter' + chapter + '.programs');
    await view.preparePrograms(renderer);
    markBoot('chapter' + chapter + '.prepared');
    // Paint the mounted scene behind the loading page before releasing it.
    await new Promise(done => page.nextFrame(() => page.nextFrame(done)));
    await hud.closeJourney();
    markBoot('chapter' + chapter + '.reveal');
    audio.setMood(journeyTrack(chapter));
    mode = 'play';
    hud.setMode(mode);
    input.setEnabled(true);
    page.focus(canvas);
    // Pull out from a low view of the first landmark to the player's shoulder.
    const shots = camera.aspect < 0.95 ? {
      2: [[-3.4, 2.35, 22.6], [0.43, 1.08, 14.8]],
      3: [[4.7, 4.1, 26], [-3.65, 0.47, 2]],
      4: [[-1.5, 1.95, -14.1], [0.53, 1.36, -32]]
    } : {
      2: [[-3.9, 2.25, 20.8], [0.1, 1.15, 13.1]],
      3: [[6, 4, 20], [-1, 0.4, 2]],
      4: [[-2.2, 1.95, -16.2], [1, 2.1, -32]]
    };
    const [eye, look] = shots[chapter];
    view.stage(2.65, (k, { hero }) => ({
      eye: lerp3(eye, [hero.x - 1.3, 5.5, hero.z + 7.8], smooth(k)),
      look: lerp3(look, [hero.x, 0.92, hero.z - 1.2], smooth(k))
    }), true);
    hud.stage(true);
    hud.say(journeyLine(chapter, 'voice', locale.t), '林冲', 2.6);
  }

  function conclude(won) {
    const score = won ? book.result(game, summary.time) : null;
    audio.setMood(won ? 'end' : 'title');
    audio.playUi(won ? 'confirm' : 'back');
    const record = {
      collected: game.journey.letter, kills: summary.kills, hp: Math.ceil(game.hero.hp),
      time: score?.seconds ?? Math.round(summary.time * 10) / 10, nextBoon: score?.gift, best: score?.best
    };
    if (!won) return turnPage('lost', record);
    finale = { shot: closingShot(game, camera.aspect < 0.95), record };
    slowFor = 1;
    input.setEnabled(false);
    view.stage(2.85, finale.shot.at, true);
    hud.stage(true);
    hud.say(journeyLine(book.chapter, 'farewell', locale.t), '林冲', 2.55);
  }

  function speak(id) {
    const line = DIALOGUE[id];
    hud.say(line.text, line.who, line.seconds + 0.19);
    audio.speak(id);
  }

  function stage(id, time) {
    view.stage(time, SHOTS[id](), id === 'open' || id === 'meet');
    hud.stage(true);
    pending = LINES[id].map(([at, cue]) => ({ at: game.time + at, cue }));
    if (id === 'open') titleCardAt = game.time + 1.15;
  }

  /** Begin a run. `replay` says which: the chapter (again, or a tier higher), the duel alone, or the yard stand. */
  function startGame(replay = '') {
    if (replay === 'title') return toTitle();
    bot = autoPilot;
    quickMeet = duelOnly = replay === 'temple';
    const yard = replay === 'yard' || (!replay && params.get('mode') === 'yard');
    if (replay === 'climb') {
      saved.tier = Math.min(saved.open, game.tier + 1);
      saveProgress();
    }
    const at = replay ? '' : params.get('at');
    // The yard is always held under the first tier's rules, so the farthest wave means the same every time.
    game = quickMeet ? createTempleReplay(templeLoadout, dice()) : createGame(dice(), yard ? { mode: 'yard' } : { tier: Number(params.get('tier')) || saved.tier });
    counted = !quickMeet && !yard && !at && !bot && !params.get('tier');
    pick = -1;
    hud.closeChoice();
    mode = 'play';
    summary = freshSummary();
    if (!quickMeet) templeLoadout = null;
    lesson = createLessons({ structured: true });
    coach = createCounterCoach();
    carry = 0;
    pending = [];
    pendingHint = null;
    titleCardAt = veilAt = Infinity;
    hud.hideResult();
    hud.setMode(mode);
    input.setEnabled(true);
    audio.start();
    audio.stopDialogue();
    if (!yard) audio.prepareDialogue(...(quickMeet ? ['lu-rage', 'lu-end'] : ['lin-opening', 'lin-yard', 'lin-wave']));
    audio.setPaused(false);
    audio.setMood(yard ? 'yard' : quickMeet ? 'gate' : 'title');
    audio.playUi(replay ? 'confirm' : 'start');
    hud.hideTitle();
    hud.stage(false);
    hud.clearSpeech();
    hud.clearPickups();
    hud.clearHint();
    hud.veil(false);
    view.resetRound(game);
    page.focus(canvas);
    if (yard) hud.card('守草料场', '一拨接一拨，倒下为止', 1.8);
    else if (at) {
      jump(at);
      audio.setMood(at === 'yard' ? 'yard' : 'gate');
    }
    else if (!quickMeet) {
      begin(game);
      game.events.forEach(onEvent);
    }
  }

  /** Back to the title, with whatever the last run opened. */
  function toTitle() {
    hud.closeJourney();
    view.leaveJourney();
    bot = autoPilot;
    mode = 'title';
    game = createGame();
    Object.assign(game.hero, TITLE_POSE);
    hud.hideResult();
    hud.setMode(mode);
    input.setEnabled(false);
    hud.stage(false);
    hud.clearSpeech();
    hud.clearPickups();
    hud.clearHint();
    hud.closeChoice();
    hud.veil(false);
    view.resetRound(game);
    hud.entry(saved);
    hud.showTitle();
    audio.stopDialogue();
    audio.setMood('title');
    audio.playUi('back');
  }

  /** The closing sheet: of the chapter with its mark, or of a stand in the yard with the wave reached. */
  function showResult() {
    const yard = game.mode === 'yard';
    mode = 'result';
    input.setEnabled(false);
    hud.setMode(mode);
    hud.clearSpeech();
    hud.clearHint();
    hud.closeChoice();
    hud.veil(false);
    const seconds = Math.floor(summary.time);
    const data = {
      heading: yard ? '守草料场' : '风雪山神庙',
      time: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
      parries: summary.parries, ripostes: summary.ripostes,
      lastName: yard ? '击倒' : '倒地', last: yard ? summary.kills : summary.falls,
      mark: null, news: '', actions: []
    };
    const marked = !yard && !duelOnly;
    if (yard) {
      data.line = `守到第 ${game.wave} 拨`;
      if (!bot && recordStand(saved, game.wave)) data.news = '这是守得最久的一回。';
    } else {
      data.line = game.tier > 1 ? `第一回　完　${tierName(game.tier)}` : '第一回　完';
      const { mark } = grade(summary);
      if (marked) data.mark = mark;
      if (counted) {
        const { improved, opened } = recordClear(saved, game.tier, mark);
        if (opened) data.news = `上面还有一重：${tierName(game.tier + 1)}。${(TIERS[game.tier] ?? { text: '所有人更耐打，下手更重。' }).text}`;
        else if (improved) data.news = '这一重里，这是最好的一回。';
      }
    }
    saveProgress();
    if (marked && counted && saved.open > game.tier) data.actions.push('climb');
    if (!yard && templeLoadout) data.actions.push('temple');
    data.actions.push(yard ? 'yard' : 'chapter', 'title');
    hud.showResult(data);
    audio.gong();
  }
  /** Begin further in, for looking at one part. */
  function jump(at) {
    const hero = game.hero;
    if (at === 'yard') (hero.z = 18), (hero.x = 0);
    else {
      game.foes = game.foes.filter((foe) => foe.kind === 'lu');
      game.party = 1;
      game.stage = 'gate';
      game.bars.gate = false;
      game.checkpoint = 'rest';
      hero.x = 0;
      hero.z = at === 'gate' ? -6 : -20.5;
      hero.will = 100;
      if (at === 'rage') game.boss.hp = game.boss.maxHp * 0.52;
    }
    view.snap(game);
  }

  // Fire, cover and the yard's waves borrow sounds the fight already has.
  const SOUNDS_LIKE = { ignite: { type: 'strike', move: { name: 'fire' } }, scorch: { type: 'hurt', heavy: false }, wave: { type: 'party' }, arrowStuck: { type: 'deflect' } };
  function sound(e) {
    // The finishing volley can outlast the duel. Leave Lu's last words clear.
    if (game.stage === 'done' && (e.type === 'spear' || e.type === 'burst')) return;
    // A burning man is heard when he catches, not at every bite; fire on the ground when it is the enemy's.
    if ((e.type === 'hit' && e.source === 'fire') || (e.type === 'fire' && e.harm !== 'hero')) return;
    if (e.type === 'fire') return audio.play({ ...e, type: 'strike', move: { name: 'fire' } });
    audio.play(SOUNDS_LIKE[e.type] ? { ...e, ...SOUNDS_LIKE[e.type] } : e);
  }

  function onEvent(e) {
    sound(e);
    switch (e.type) {
      case 'journeyWin': return conclude(true);
      case 'journeyFail': return conclude(false);
      case 'journeyLetter':
        hud.note('拾得密信 · 过关留存', 2);
        audio.playUi('confirm');
        return;
      case 'journeyMarker':
        audio.gong();
        return;
      case 'journeyObjective':
        if (e.objective === 'duel') audio.setMood('boss1');
        if (e.objective === 'fury') {
          audio.setMood('boss2');
          hud.note('火阵将落 · 留心脚下', 1);
        }
        return;
    }
    coach.event(e, game.hero.counter > 0);
    const hint = !game.journey && lesson(e, game.hero.counter > 0, hud.hinting() || !!pendingHint);
    if (hint) {
      if (hud.staged) pendingHint = hint;
      else hud.hint(hint.text, hint.action);
    }
    switch (e.type) {
      case 'cine':
        if (e.id === 'rage') audio.setMood('boss2');
        if (e.id === 'meet' && quickMeet) {
          game.cine = 0;
          quickMeet = false;
        } else stage(e.id, e.time);
        break;
      case 'stage':
        audio.setMood(e.stage === 'boss' ? 'boss1' : e.stage === 'done' ? 'end' : e.stage);
        if (e.stage === 'yard') {
          speak('lin-yard');
          audio.prepareDialogue('lin-gate', 'lu-meet', 'lu-demand');
        }
        if (e.stage === 'gate') {
          speak('lin-gate');
          audio.prepareDialogue('lu-rage', 'lu-end');
        }
        if (e.stage === 'boss' && !templeLoadout) templeLoadout = captureTempleLoadout(game);
        break;
      case 'party':
        speak('lin-wave');
        break;
      case 'pickup':
        hud.note(e.note, e.grade);
        if (!hud.flyPickup(e.kind, e.grade, ...view.screen(e.x, 0.5, e.z))) hud.bump();
        break;
      case 'rest':
        hud.note('烤了烤火，伤口不疼了，葫芦也灌满了。', 1);
        break;
      case 'hurt':
      case 'scorch':
        summary.hurts++;
        hud.hurt();
        break;
      case 'death':
        summary.kills++;
        break;
      case 'choice':
        // A page lies open: the fight waits. Keys held stay held, so he walks on when it closes.
        hud.choose(e.options);
        audio.playUi('open');
        break;
      case 'boon':
        hud.closeChoice();
        hud.note(`习得　${e.name}`, 2);
        audio.playUi('confirm');
        break;
      case 'wave':
        hud.card(`第 ${e.wave} 拨`, e.elite ? `头目「${AFFIXES[e.elite].name}」　${AFFIXES[e.elite].text}` : '', 1.5);
        break;
      case 'waveDown':
        hud.note(e.wave % 2 ? '这一拨退了。' : '这一拨退了，地上落下一页枪谱。', 1);
        break;
      case 'over':
        showResult();
        break;
      case 'parry':
        summary.parries++;
        break;
      case 'riposte':
        summary.ripostes++;
        hud.clearHint();
        pendingHint = null;
        break;
      case 'fall':
        summary.falls++;
        hud.card('倒在雪里', game.mode === 'yard' ? `守到第 ${game.wave} 拨` : '', 2.6);
        veilAt = game.time + 1.7;
        break;
      case 'revive':
        veilAt = Infinity;
        view.snap(game);
        hud.veil(false);
        hud.note('在火盆边缓过一口气。', 1);
        audio.setMood(game.stage);
        break;
    }
  }

  // ---- one frame ----------------------------------------------------------------------------
  const STEP = 1 / 60,
    none = [];
  // Step the scale the canvas actually uses. A DPR cap must not absorb early downscales.
  const displayScale = () => Math.min(devicePixelRatio || 1, level.ratio);
  const resolutionPace = (max) => createDynamicResolution3D({
    min: Math.min(0.7, max), max, step: 0.25, lowFps: 42, highFps: 57, downAfter: 2.5, upAfter: 8
  });
  const autoResolution = settings.quality === 'auto' && !useFixedWorldResolution(page.browser);
  let scaleCap = displayScale(), ratio = scaleCap, pace = resolutionPace(scaleCap), slowFor = 0;
  function frame(dt) {
    stats.end();
    stats.begin();
    const nextCap = displayScale();
    if (nextCap !== scaleCap) {
      scaleCap = ratio = nextCap;
      pace = resolutionPace(scaleCap);
    }
    if (autoResolution && mode === 'play') ratio = pace.update(dt);
    status.frames++;
    if (status.frames === 2) {
      audio.prepareDialogue('lin-opening');
      // Release the loading surface only once the native title is ready to operate.
      Promise.resolve(hud.ready()).then(() => boot.finish()).then(() => {
        markBoot('input');
        uiHost.insignia.begin();
        globalThis.egretLaunch?.ready();
        if (params.has('journey')) routeJourney('open');
        else if (params.has('auto') || params.get('at')) startGame();
        if (loadExternal) page.nextFrame(startBackgroundCharacters);
      }).catch(fail);
    }
    dt = Math.min(dt, 0.1);
    clock += dt;
    // Keep the drawing size to the window, at the scale the quality asks for.
    if (renderer.resizeToDisplaySize(ratio)) {
      camera.aspect = canvas.width / canvas.height;
      camera.updateProjectionMatrix();
    }
    let events = none;
    if (status.hold) dt = 0;
    const waiting = mode === 'play' && (
      (!yardReady && (game.stage === 'yard' || (game.stage === 'road' && game.cine <= 0))) ||
      (!templeReady && (game.stage === 'boss' || (game.stage === 'gate' && game.hero.z <= PLACES.gate.z)))
    );
    hud.waitForCharacters(waiting);
    if (waiting) input.sample(game.hero, null);
    const active = mode === 'play' && !hud.settingsOpen() && !waiting;
    audio.setPaused(hud.settingsOpen());
    audio.setListener(game.hero.x, game.hero.z);
    if (active && !(game.journey && hud.staged && view.cine)) {
      if (game.stage !== 'done' && !game.choice && !game.over) summary.time += dt;
      // A moment stretched: a slip past a blade or a riposte slows the fight, not the clock.
      slowFor = game.slow > 0 ? 0.32 : 1;
      carry += dt * slowFor;
      events = [];
      let aim = null;
      if (!bot && carry >= STEP) {
        const pointer = input.pointer;
        if (pointer.seen) aim = view.ground(pointer.x, pointer.y);
      }
      while (carry >= STEP) {
        carry -= STEP;
        view.captureMotion(game);
        const record = bot ? bot(game) : input.sample(game.hero, aim),
          asked = game.cine > 0 ? quiet() : record;
        if (game.choice && !bot) (asked.pick = pick), (pick = -1);
        for (const e of step(game, asked, STEP)) {
          events.push({ ...e });
          onEvent(e);
        }
        coach.step(game, hud.staged || hud.hinting() || !!pendingHint);
        if (mode !== 'play' || finale) break;
      }
      // A page left open with no sheet over it would hold the fight for ever: put the sheet back.
      if (game.choice && !bot && pick < 0 && !hud.choosing()) hud.choose(game.choice.options);
      for (const line of pending) if (!line.said && game.time >= line.at) (line.said = true), speak(line.cue);
      if (game.time >= titleCardAt) {
        titleCardAt = Infinity;
        hud.card('风雪山神庙', '第一回', 1.55);
        audio.gong();
      }
      if (game.time >= veilAt) {
        veilAt = Infinity;
        hud.veil(true);
      }
    }
    stats.lap('rules');
    const fraction = mode === 'play' && !status.hold ? carry / STEP : 1;
    const pictureDt = mode === 'play' ? (active && !game.choice ? dt * slowFor : 0) : dt;
    view.update(finale ? finale.shot.advance(pictureDt) : game, events, pictureDt, clock, fraction, mode === 'title');
    stats.lap('view');
    if (mode === 'play' && active && hud.staged && game.cine <= 0 && !view.cine) {
      hud.stage(false);
      hud.clearSpeech();
      pending = [];
      if (game.stage === 'road') audio.setMood('road');
      if (finale) turnPage('won', finale.record);
      else if (game.stage === 'done' && !game.journey) showResult();
    }
    if (active && pendingHint && !hud.staged) {
      hud.hint(pendingHint.text, pendingHint.action);
      pendingHint = null;
    }
    stats.lap('overlay');
    view.mirror?.(renderer, game);
    stats.lap('reflection');
    if (mode === 'title') titleCamera();
    updateLook(camera, view.fogLights, mode === 'title' || !!view.cine, game.stage === 'boss' && !view.cine, dt);
    hud.setInteractive(mode === 'play' && active && !hud.staged && !hud.choosing());
    hud.combat.coach(coach,game.time);
    hud.update(game, view, dt);
    audio.update();
    stats.lap('present');

    hud.debug(debug ? (locale.lang === 'en' ? `State: ${game.hero.state} | Stage: ${game.stage} | Tier: ${game.tier} | Wave: ${game.wave}\nPosition: ${game.hero.x.toFixed(1)}, ${game.hero.z.toFixed(1)} | Health: ${game.hero.hp | 0} | Resolve: ${game.hero.will | 0}\nFPS: ${stats.fps.toFixed(0)} | Scale: ${ratio.toFixed(2)} | Lights: ${renderer.info.lightsTiled}/${renderer.info.lightsDropped} | Lu Qian: ${game.boss.state} ${game.boss.hp | 0}` : `状态: ${game.hero.state}  关: ${game.stage}  重: ${game.tier}  拨: ${game.wave}  过场: ${game.cine > 0 ? '是' : '否'}  所学: ${game.boons.join(' ') || '无'}\n位置: ${game.hero.x.toFixed(1)}, ${game.hero.z.toFixed(1)}  气血: ${game.hero.hp | 0}  枪意: ${game.hero.will | 0}\n帧率: ${stats.fps.toFixed(0)}  绘制比例: ${ratio.toFixed(2)}  灯: 分块 ${renderer.info.lightsTiled} 弃 ${renderer.info.lightsDropped}  陆谦: ${game.boss.state} ${game.boss.hp | 0}`) : null);
  }
  Object.assign(game.hero, TITLE_POSE);
  function titleCamera() {
    const drift = Math.sin(clock * 0.18) * 0.3;
    if (camera.aspect < 1) {
      camera.setPosition(-1.1 + drift, 3.6, 34);
      camera.lookAt(0, 1.8, 11);
    } else {
      camera.setPosition(-4.4 + drift, 3.15, 32.5);
      camera.lookAt(0.5, 1.7, 10.3);
    }
  }

  function renderFailed(cause) {
    loop?.dispose();
    fail(cause);
  }

  try {
    // Match the title camera and the first visible pose before selecting draws to link.
    renderer.resizeToDisplaySize(displayScale());
    camera.aspect = canvas.width / canvas.height;
    camera.updateProjectionMatrix();
    view.update(game, none, 0, clock);
    titleCamera();
    markBoot('programs.begin');
    await view.preparePrograms(renderer);
    markBoot('programs.end');
  } catch (cause) {
    renderFailed(cause);
    return;
  }
  let firstDraw = true;
  const onFrameTiming = traceBoot ? ({ outcome, callbackEndMs, renderMs }) => {
    if (!firstDraw || outcome !== 'rendered') return;
    firstDraw = false;
    markBoot('firstDraw', { startTime: callbackEndMs, detail: { renderMs } });
  } : undefined;
  createWorld3DView(engine, scope, { renderer, scene, camera, autoResize: false, onUpdate: frame, onError: renderFailed, onFrameTiming });
  // For the console and for automated checks.
  page.inspect('__snow', {
    get game() {
      return game;
    },
    view,
    hud,
    ui: uiHost,
    input,
    settings,
    get mode() { return mode; },
    get bootActive() { return boot?.active ?? false; },
    status,
    renderer,
    get stats() {
      return stats;
    },
    progress: saved,
    places: PLACES,
    /** Play on by `seconds` at once, without waiting for frames; `until` may stop it early. */
    run(seconds, until) {
      for (let i = 0; i < seconds * 60; i++) {
        clock += STEP;
        const asked = game.cine > 0 || !bot ? quiet() : bot(game);
        // With nobody at the controls an open page takes its first lesson.
        if (game.choice) asked.pick = 0;
        const events = step(game, asked, STEP).map((e) => ({ ...e }));
        events.forEach(onEvent);
        coach.step(game, hud.staged || hud.hinting() || !!pendingHint);
        view.captureMotion(game);
        view.update(game, events, STEP, clock);
        if (until?.(game, events)) return true;
      }
      return false;
    }
  });
  progress(1, shadowDiagnostic ? '起风 · 无阴影诊断' : '起风');
  loop = startWorld3DLoop(engine, renderFailed);
}

main().catch((cause) => {
  roleLifetime.abort(cause);
  fail(cause);
});

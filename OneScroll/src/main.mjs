import { english, words } from './language.mjs';
import { watchWalk } from './walk-input.mjs';
import { createGestures } from '@egret/engine/web/gestures';
import { Sprite } from '@egret/engine';
import { createWebGL2Renderer3D, play3dAttached, createCustomPost3D, loadTexture3D } from '@egret/engine/webgl2/world3d';
import {
  canChooseMasterpiece, createExpedition, earnedSeals, evaluateScroll, TRAVELER_NAME,
} from './expedition.mjs';
import { loadAlbum, mergeAlbum, saveAlbum, SEALS } from './scroll-album.mjs';
import { volumeStore, leafTitle, recordVolume, restoreVolume } from './volume.mjs';
import { createScrollWorld } from './world.mjs';
import { createScrollUI, WIDTH, HEIGHT } from './scroll-ui.mjs';
import { addGriddle, createCover } from './scroll-assets.mjs';
import { createScrollProfile } from './scroll-profile.mjs';
import { createSoundscape } from './soundscape.mjs';
import { retryTransfer } from './transfer.mjs';

import { positionCamera, positionPortrait, sceneRatio, groundPoint, createWalkInput, inkStroke, createDragTrace } from './framing.mjs';
import { inkFinish } from './ink-light.mjs';

const parent = document.querySelector('#game');
const loading = document.querySelector('#loading');
// A world asset can fail after the title has replaced the launch cover.
const alternate = globalThis.egretLaunch?.alternate?.(english);
let startupFailed = false;
const testMode = new URLSearchParams(location.search).get('verify') === '1';
const districtNames = { river: '衢州 · 水亭门', huizhou: '徽州 · 印坊', temple: '衢州 · 南孔书屋' };
const sealTitles = Object.fromEntries(SEALS.map(item => [item.id, item.seal]));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

async function start() {
  const renderer = await createWebGL2Renderer3D({
    canvas: document.querySelector('#scene'), antialias: true, shadows: true,
    toneMapping: 'none'
  });
  Object.assign(renderer.postProcess, {
    enabled: true, bloom: true, bloomLevels: 3, bloomThreshold: .73, bloomIntensity: .238,
    fxaa: true, saturation: 1.01, vignette: .19, contrast: 1.046,
    custom: createCustomPost3D({ key: 'xuanzhi', glsl: inkFinish })
  });
  const art = name => new URL('../assets/art/' + name, import.meta.url).href;
  globalThis.egretLaunch?.stage('assets');
  // World textures may fail before the 2D host has even started. Subscribe
  // immediately so the failure is handled even if host creation also fails.
  const texture = (name, options) => retryTransfer(() => loadTexture3D(art(name), options));
  const texturesPromise = Promise.all([
    texture('dawn.jpg', { wrapS: 'clamp', wrapT: 'clamp' }),
    texture('limestone.jpg', { anisotropy: 4 }),
    texture('maple.png', { wrapS: 'clamp', wrapT: 'clamp' }),
    texture('lane-cloth.png', { wrapS: 'clamp', wrapT: 'clamp', flipY: false, anisotropy: 2 })
  ]).catch(fail);
  let world = null;
  let worldWarmed = false;
  let pendingBegin = false;
  let freshVolume = false;
  const expedition = createExpedition();
  const state = expedition.state;
  const storage = browserStorage();
  let album = loadAlbum(storage);
  const volumes = volumeStore(storage);
  let announcedSeals = new Set();
  let lastSeal = null;
  let stampTime = 0;
  let resuming = false;
  const timings = [];
  const soundscape = createSoundscape();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = 'title';
  let journal = false;
  let journalTab = 'notes';
  let portrait = false;
  let closePortrait = false;
  let portraitDolly = 0;
  let initialAngle = 0;
  const sitter = { portrait: true, x: 0, z: 5, district: 'river', moving: false, angle: 0, bridgeProgress: 0, printProgress: 0 };
  let muted = false;
  let district = state.district;
  let transition = 0;
  let targetZoom = 1;
  let zoom = 1;
  let arrival = 0;
  let pinchStart = 1;
  let stroke = 0;
  let motionX = state.x;
  let motionZ = state.z;
  let dragWorld = null;
  let ui;
  let game;
  let cover;
  let griddle = 'waiting';
  let stick;
  const walk = createWalkInput();
  let movementNeedsRelease = false;

  const profile = testMode ? createScrollProfile(renderer, () => (mode === 'title' ? 'title' : portrait ? 'portrait' : district)) : null;

  function playSound(name) {
    soundscape.play(name);
  }

  function syncAlbum(completed = false) {
    const seals = earnedSeals(state);
    for (const id of seals) {
      if (!announcedSeals.has(id)) {
        announcedSeals.add(id);
        lastSeal = id;
        stampTime = 1.65;
      }
    }
    volumes.save(completed ? null : recordVolume(state, volumes.current, lastSeal));
    const evaluation = completed ? evaluateScroll(state) : null;
    album = saveAlbum(storage, mergeAlbum(album, {
      seals,
      ending: completed ? state.ending : null,
      rank: evaluation?.rank ?? null,
      vermilionPrinted: state.vermilionPrinted,
      completed,
    }));
  }

  function showDistrict() {
    // An early resume must still switch the scene after its textures arrive.
    if (!world || district === state.district) return;
    walk.clear();
    district = state.district;
    world.showDistrict(district);
    soundscape.setDistrict(district);
    motionX = state.x;
    motionZ = state.z;
    transition = calm ? 0 : 0.8;
  }

  function loadGriddleWhenReady() {
    if (griddle !== 'waiting' || !world || !game) return;
    griddle = 'loading';
    void addGriddle(game, world).then(() => { griddle = 'ready'; }).catch((error) => {
      griddle = 'fallback';
      if (game.scope.state === 'open') console.warn('Griddle model', error);
    });
  }

  function enterGameView() {
    // A failed download must not erase the previous bookmark.
    if (freshVolume) volumes.save(null);
    mode = 'game';
    if (resuming) {
      showDistrict();
      motionX = state.x;
      motionZ = state.z;
      zoom = 1;
      stampTime = 2;
    }
    transition = calm || resuming ? 0 : .94;
    arrival = calm || resuming ? 0 : 1;
    loadGriddleWhenReady();
  }

  function begin(fresh = false) {
    if (mode === 'game' || pendingBegin || startupFailed) return;
    freshVolume = fresh;
    resuming = !fresh && restoreVolume(expedition, volumes.current);
    lastSeal = fresh ? null : volumes.current?.lastSeal ?? null;
    announcedSeals = new Set(earnedSeals(state));
    profile?.firstTap();
    soundscape.start(district);
    playSound('open');
    if (!world) {
      pendingBegin = true;
      game?.toast(words('正在铺开画卷…'));
      return;
    }
    enterGameView();
  }

  function act() {
    const context = expedition.context();
    if (mode !== 'game' || journal || !context) return;
    walk.clear();
    if (expedition.action()) {
      const cue = context === '落笔' ? 'ink' : state.district !== district ? 'gate' : 'paper';
      playSound(cue);
      syncAlbum(false);
    }
    showDistrict();
  }

  function press() {
    const beforePass = state.printPass;
    const ok = expedition.pressPrint();
    if (!ok) {
      playSound('denied');
      return;
    }
    if (beforePass === 'key') {
      playSound('press');
    } else if (state.panel === null) {
      playSound('stamp');
      transition = calm ? 0 : 0.33;
      if (state.vermilionPrinted) game?.toast(words('三色饾版合璧 · 彩墨生辉'));
    } else {
      playSound('stamp');
      game?.toast(words('花青已合 · 请套印朱砂点景版'));
    }
    syncAlbum(false);
  }

  function restart() {
    expedition.restart();
    announcedSeals = new Set();
    stampTime = 0;
    resuming = false;
    lastSeal = null;
    showDistrict();
    journal = false;
    journalTab = 'notes';
    mode = 'title';
    soundscape.stop();
    transition = 0;
    targetZoom = 1;
    motionX = state.x;
    motionZ = state.z;
  }

  function inspect(active) {
    if (!world) return;
    portrait = active;
    closePortrait = false;
    portraitDolly = 0;
    sitter.angle = initialAngle = active ? .52 : 0;
    journal = false;
    world.showDistrict(active ? 'river' : district);
    transition = calm ? 0 : .44;
  }
  const panel = () => state.ending ? 'complete' : portrait ? 'portrait' : journal ? 'journal' : state.panel;
  const actions = {
    start: () => begin(),
    fresh: () => begin(true),
    sound() {
      muted = !muted;
      soundscape.setMuted(muted);
      game.toast(words(muted ? '声音已关闭' : '声音已打开'));
    },
    journal() {
      if (!state.panel && !portrait) {
        journal = !journal;
        if (journal) journalTab = 'notes';
      }
    },
    journalTab() {
      if (journal) {
        journalTab = journalTab === 'notes' ? 'seals' : 'notes';
        playSound('paper');
      }
    },
    portrait() { if (journal) inspect(true); },
    portraitZoom() { if (portrait) closePortrait = !closePortrait; },
    act,
    rotate(turn) { if (expedition.rotatePrint(turn)) playSound('block'); },
    shift(delta) { if (expedition.shiftPrint(delta)) playSound('block'); },
    press,
    stele(partIndex) {
      const wasRubbed = state.steleRubbed;
      const ok = expedition.rubStele(partIndex);
      playSound(!ok ? 'denied' : state.steleRubbed && !wasRubbed ? 'stamp' : 'press');
      if (ok) syncAlbum(false);
    },
    pigment(kind) {
      const ok = expedition.selectPigment(kind);
      playSound(ok ? 'paper' : 'denied');
    },
    grind() {
      const had = state.hasVermilion;
      const ok = expedition.grindPigment();
      playSound(!ok ? 'denied' : state.hasVermilion && !had ? 'stamp' : 'block');
      if (ok) syncAlbum(false);
    },
    arch(option) {
      const had = state.archStudied;
      const ok = expedition.answerArch(option);
      playSound(!ok ? 'denied' : state.archStudied && !had ? 'stamp' : 'paper');
      if (ok) syncAlbum(false);
    },
    slip(slipId) {
      const had = state.manuscriptCollated;
      const ok = expedition.pickSlip(slipId);
      playSound(!ok ? 'denied' : state.manuscriptCollated && !had ? 'stamp' : 'paper');
      if (ok) syncAlbum(false);
    },
    food() {
      const stage = state.foodStage;
      const changed = expedition.foodAction();
      if (!changed) {
        playSound('denied');
        return;
      }
      playSound(state.foodPerfect ? 'stamp' : (stage === 'ready' || state.foodShared ? 'paper' : 'food'));
      syncAlbum(false);
    },
    retryFood() {
      if (expedition.retryFood()) playSound('food');
    },
    end(choice) {
      if (expedition.chooseEnding(choice)) {
        playSound('finish');
        syncAlbum(true);
      }
    },
    back() { if (portrait) inspect(false); else if (journal) journal = false; else expedition.cancelPanel(); },
    zoom(factor) { targetZoom = clamp(targetZoom * factor, 0.72, 1.7); },
    restart
  };

  function keys() {
    if (game.keys.pressed('m')) { actions.sound(); return; }
    const confirm = game.keys.pressed('e', 'enter', 'space', 'pad:a');
    if (mode === 'title') {
      if (game.keys.pressed('n', 'pad:y')) begin(true);
      else ui.titleInput(confirm);
      return;
    }
    if (game.keys.pressed('escape', 'pad:b')) { actions.back(); return; }
    if (portrait) {
      if (game.keys.pressed('left', 'pad:left')) sitter.angle -= Math.PI / 4;
      if (game.keys.pressed('right', 'pad:right')) sitter.angle += Math.PI / 4;
      if (game.keys.pressed('r')) closePortrait = true;
      if (game.keys.pressed('q')) closePortrait = false;
      if (confirm || game.keys.pressed('j')) actions.back();
      return;
    }
    if (journal) {
      if (game.keys.pressed('left', 'right', 'tab', 'pad:left', 'pad:right')) { actions.journalTab(); return; }
      if (confirm) { actions.portrait(); return; }
    }
    if (game.keys.pressed('j')) actions.journal();
    if (game.keys.pressed('q')) actions.zoom(0.84);
    if (game.keys.pressed('r') && !state.ending) actions.zoom(1.18);
    if (state.panel === 'print') {
      if (game.keys.pressed('left', 'pad:left')) actions.rotate(-1);
      if (game.keys.pressed('right', 'pad:right')) actions.rotate(1);
      if (state.printPass === 'vermilion') {
        if (game.keys.pressed('up', 'a', 'pad:up')) actions.shift(-1);
        if (game.keys.pressed('down', 'd', 'pad:down')) actions.shift(1);
      }
      if (confirm) press();
    } else if (state.panel === 'reflection') {
      if (confirm) actions.back();
    } else if (state.panel === 'stele') {
      if (confirm) actions.stele();
    } else if (state.panel === 'pigment') {
      if (game.keys.pressed('left', 'pad:left')) actions.pigment('azurite');
      else if (game.keys.pressed('right', 'pad:right')) actions.pigment('gamboge');
      else if (confirm) {
        if (state.pigmentChoice !== 'cinnabar') actions.pigment('cinnabar');
        else actions.grind();
      }
    } else if (state.panel === 'arch') {
      if (state.archStudied && confirm) actions.back();
      else if (game.keys.pressed('left', 'pad:left')) actions.arch(0);
      else if (game.keys.pressed('right', 'pad:right')) actions.arch(1);
      else if (confirm) actions.arch(state.archStep === 0 ? 0 : 1);
    } else if (state.panel === 'collate') {
      if (state.manuscriptCollated && confirm) actions.back();
      else if (game.keys.pressed('left', 'pad:left')) actions.slip('block');
      else if (game.keys.pressed('right', 'pad:right')) actions.slip('ginkgo');
      else if (confirm) actions.slip(['ink', 'block', 'ginkgo'][state.collateStep]);
    } else if (state.panel === 'food') {
      if (confirm) actions.food();
    } else if (state.panel === 'ending') {
      if (game.keys.pressed('up', 'pad:up') && canChooseMasterpiece(state)) actions.end('scroll');
      else if (confirm) actions.end('boat');
      else if (game.keys.pressed('right', 'pad:right')) actions.end('artist');
    } else if (state.ending) {
      if (confirm) restart();
    } else if (confirm) act();
  }

  function hint() {
    if (district === 'river') return state.inked ? '踏过栈桥，前往徽州' : '走近岸边的系船石';
    if (district === 'huizhou') return state.printed ? '穿过石坊，前往南孔' : '去印坊，寻花青版';
    return '去书屋，补全游记';
  }

  function panelWords(screen, evaluation) {
    switch (screen) {
      case 'print': return ['饾版套印', state.printPass === 'key'
        ? ['许霁说，先用墨版印下地标轮廓。', '印完底图，再套上花青。']
        : state.printPass === 'color'
          ? ['转动花青木版，对准色版和墨版。', '檐线与塔影重合时压印。']
          : ['徽州辰砂点染晓日、朱灯与秋枫。', '转正版向并校准水平游标后压印。']];
      case 'food': return ['煎毛豆腐', ['等指针入琥珀金边区，趁热翻面。', '双面皆得虎皮金边，可获【知味】印。']];
      case 'ending': return ['南孔夜读', [
        english ? 'Hu Boyang sets the last page in place.' : `${TRAVELER_NAME}把末页放回游记。`,
        state.manuscriptCollated ? '西案校好的三句残文，恰与一路山水相印。' : '渡工记住了路，刻版匠留下了图。',
        state.foodPerfect ? '同行人端来虎皮金边的毛豆腐佐茶。' : (state.foodShared ? '同行人也端来刚才分下的毛豆腐。' : '书屋门口还留着一线暖灯。'),
        canChooseMasterpiece(state) ? '彩墨全齐、残卷归真，你要如何为长卷落款？' : '你想在卷末补上谁的记录？',
      ]];
      case 'complete': return ['墨印徽州', [
        state.ending === 'scroll'
          ? '渡工水路、许霁三色饾版与南孔校书合为一卷。'
          : (state.ending === 'artist' ? '卷末留着刻版匠的底稿。' : '卷末写下渡工口述的旧路。'),
        english ? `Rank: ${words(evaluation.title)}` : `雅集评定：${evaluation.title}。`,
        '那段走过的徽衢烟雨路，终于有了圆满落款。',
      ]];
      case 'journal': return ['游记', []];
      default: return ['', []];
    }
  }

  let attached, frame = 0, titleReady = false;
  const readRatio = () => sceneRatio(parent.clientWidth, parent.clientHeight, matchMedia('(pointer: fine)').matches);
  let ratio = readRatio();
  attached = await play3dAttached({
    parent, width: WIDTH, height: HEIGHT, fit: 'expand', backend: 'webgl2',
    webgl2PageBatching: 'single-page', audio: false,
    ...(profile ? { onFrameTiming: profile.onPlay } : {}),
    arrange() { ratio = readRatio(); ui?.arrangeTitle(); },
    setup(play) {
      game = play;
      dragWorld = game.world.addChild(game.scope.use(new Sprite()));
      dragWorld.hitArea = { x: -WIDTH, y: -HEIGHT / 2, width: WIDTH * 3, height: HEIGHT * 2 };
      dragWorld.touchEnabled = true;
      const traceStroke = createDragTrace();
      if (game.browser.pointer) createGestures({
        engine: game.engine, scope: game.scope, input: game.browser.pointer, target: dragWorld,
        onTap({x,y}) {
          if (mode !== 'game' || panel() || !world || stick.visible) return;
          walk.go(groundPoint(world.camera,game.screen,x,y));
        },
        onDrag(raw) {
          const event = traceStroke({...raw, x:raw.localX, y:raw.localY});
          stroke = 0;
          if (portrait) {
            if (event.phase === 'start') initialAngle = sitter.angle;
            sitter.angle = initialAngle + (event.phase === 'cancel' ? 0 : event.totalX * Math.PI / 180);
            return;
          }
          if (mode !== 'game' || panel()) return;
          const canPaint = expedition.context() === '落笔';
          if (!walk.drag(event, canPaint) || !canPaint || event.phase === 'cancel') return;
          const amount = inkStroke(event);
          // Commit only on lift. A second finger cancels the pending stroke.
          if (event.phase === 'end') {
            if (amount === 1) act();
          } else stroke = amount;
        },
        onPinch(event) {
          walk.clear();
          stroke = 0;
          if (mode !== 'game' || panel()) return;
          if (event.phase === 'start') pinchStart = targetZoom;
          if (event.phase === 'move') targetZoom = clamp(pinchStart * event.scale, 0.72, 1.7);
        }
      });
      globalThis.egretLaunch?.stage('scene');
      cover = createCover(game, WIDTH, HEIGHT);
      ui = createScrollUI(game, actions, leafTitle(volumes.current));
      globalThis.egretLaunch?.stage('ui');
      Promise.all([cover.settled, ui.titleReady]).then(() => { titleReady = true; }).catch(fail);
      game.scope.use(soundscape);
      const stopGesture = () => {
        traceStroke({ phase: 'cancel' });
        stroke = 0;
        movementNeedsRelease = true;
      };
      game.scope.use({ dispose: watchWalk(dragWorld, window, walk, stopGesture) });
      const visibility = () => {
        walk.clear();
        stopGesture();
        soundscape.setMuted(document.hidden || muted);
      };
      document.addEventListener('visibilitychange', visibility);
      game.scope.use({ dispose: () => document.removeEventListener('visibilitychange', visibility) });
      if (document.hidden) visibility();
      stick = game.touchStick({ radius: 49, floating: { area: { x: 0, y: 610, width: 225, height: 232 }, deadZonePx: 8, exclude: () => mode !== 'game' || Boolean(panel()) } });
    },
    world: () => undefined,
    update(dt) {
      if (startupFailed) return;
      frame++;
      // Include the first warm 3D submission. If the cover is unavailable the live scene is the backdrop.
      if (!startupFailed && !loading.hidden && titleReady && renderer.info.frame > 0) {
        loading.hidden = true;
        globalThis.egretLaunch?.ready();
      }
      if (document.hidden) return;
      keys();
      // After the first 3D frame has warmed the material programs there is no
      // reason to keep submitting the whole river behind an opaque cover.
      const covered = Boolean(world) && mode === 'title' && cover.ready && renderer.info.frame > 0;
      if (attached?.view) attached.view.paused = covered;
      if (world && !worldWarmed && titleReady && renderer.info.frame > 0) {
        worldWarmed = true;
        profile?.ready();
        if (testMode && !Object.hasOwn(window, '__scrollReadout')) {
          Object.defineProperty(window, '__scrollReadout', {
            value: () => ({
              ...state, volume: volumes.current, storageReady: volumes.available, stampTime, resuming, seals: earnedSeals(state), evaluation: evaluateScroll(state),
              canMasterpiece: canChooseMasterpiece(state), album, journalTab,
              stroke, zoom, mode, journal, portrait, closePortrait, portraitDolly, portraitAngle: sitter.angle,
              district, context: expedition.context(), witness: [...timings],
              frame, worldFrame: renderer.info.frame, draws: renderer.info.drawCalls, coverReady: cover.ready,
              letteringReady: ui.letteringReady, griddleReady: griddle === 'ready', audio: soundscape.snapshot()
            })
          });
          Object.defineProperty(window, '__scrollProfile', { value: () => profile.snapshot() });
        }
        const warmMore = () => {
          if (game.scope.state !== 'open') return;
          if (world.warmNextDistrict()) setTimeout(warmMore, 75);
        };
        setTimeout(warmMore, 75);
      }
      const screen = panel();
      const walking = mode === 'game' && !screen && Boolean(world);
      const axis = game.keys.axis();
      if (!walking) movementNeedsRelease = Math.hypot(axis.x, axis.y) >= .01;
      else if (Math.hypot(axis.x, axis.y) < 0.01) movementNeedsRelease = false;
      const { x, y } = walking && !movementNeedsRelease ? axis : { x: 0, y: 0 };
      if (!walking || movementNeedsRelease || stick.visible) walk.clear();
      const elapsed = mode === 'game' && world && dt < .35 ? Math.min(dt, .09) : 0;
      expedition.step(elapsed, ...walk.axes(state,x,y));
      if (elapsed) walk.settle(state);
      showDistrict();
      if (walking && state.district === 'huizhou' && volumes.current?.leaf !== 'passage' && expedition.context() === '去南孔') {
        volumes.save(recordVolume(state, volumes.current, lastSeal, true));
      }
      if (resuming && (screen || state.moving || targetZoom !== 1)) stampTime = 0;
      if (walking) stampTime = Math.max(0, stampTime - dt);
      if (mode === 'game' && stampTime <= 0) resuming = false;
      const subject = portrait ? sitter : state;
      let landing;
      if (world) {
        world.bridge(state.bridgeProgress);
        world.printRoute(state.printProgress);
        landing = world.update(calm || mode === 'title' ? 0 : Math.min(dt, .05), subject);
      }
      soundscape.setFocus(Boolean(screen));
      soundscape.update(Math.min(dt, 0.08), walking && state.moving, calm ? undefined : landing);
      const ease = 1 - Math.exp(-dt * 11);
      motionX += (state.x - motionX) * ease;
      motionZ += (state.z - motionZ) * ease;
      const requestedZoom = mode === 'title' ? 0.78 : targetZoom;
      zoom += (requestedZoom - zoom) * ease;
      // Open on the river, then settle behind the traveler. Touch input always
      // takes priority over the short establishing move.
      arrival = Math.max(0, arrival - dt * (state.moving || targetZoom !== 1 ? 4 : .70));
      const glide = arrival * arrival * (3 - 2 * arrival);
      if (world) {
        if (portrait) {
          const target = closePortrait ? 1 : 0;
          portraitDolly += (target - portraitDolly) * (calm ? 1 : 1 - Math.exp(-dt * 10));
          if (Math.abs(portraitDolly - target) < .001) portraitDolly = target;
          positionPortrait(world.camera, sitter, portraitDolly);
        } else {
          positionCamera(world.camera, { x: motionX - .62 * glide, z: motionZ - 2.12 * glide, district }, zoom + .47 * glide);
        }
      }
      if (!walking || state.inked || expedition.context() !== '落笔') stroke = 0;
      if (world && !covered && mode !== 'title') world.reflect(renderer, subject, stroke);
      transition = Math.max(0, transition - dt * 2);
      const seals = earnedSeals(state);
      const evaluation = evaluateScroll(state);
      const [heading, lines] = panelWords(screen, evaluation);
      cover.show(mode === 'title');
      let destination;
      if (walk.target && world) {
        const screen = game.screen;
        const [x,y] = world.camera.worldToScreenPoint([], [walk.target.x,0,walk.target.z]);
        destination = { x:screen.x+(1+x)*screen.width/2, y:screen.y+(1-y)*screen.height/2 };
      }
      ui.draw({
        destination,
        leaf: leafTitle(volumes.current), storageReady: volumes.available, pendingBegin, resuming, stampTime, calm,
        sealName: sealTitles[lastSeal], mode, muted, closePortrait, coverReady: cover.ready, panel: screen, journalTab,
        district: districtNames[district], hint: hint(), context: walking ? expedition.context() : '',
        heading, lines, turn: state.printTurn, printPass: state.printPass, printFeedback: state.printFeedback,
        hasVermilion: state.hasVermilion, vermilionTurn: state.vermilionTurn, vermilionShift: state.vermilionShift,
        vermilionOffset: state.vermilionOffset, vermilionPrinted: state.vermilionPrinted,
        steleWet: state.steleWet, steleParts: state.steleParts, steleRubbed: state.steleRubbed, steleFeedback: state.steleFeedback,
        pigmentChoice: state.pigmentChoice, pigmentGrind: state.pigmentGrind, pigmentFeedback: state.pigmentFeedback,
        archStep: state.archStep, archStudied: state.archStudied, archFeedback: state.archFeedback,
        collateStep: state.collateStep, manuscriptCollated: state.manuscriptCollated, collateFeedback: state.collateFeedback,
        foodStage: state.foodStage, foodProgress: state.foodProgress, foodFeedback: state.foodFeedback,
        foodFirstGolden: state.foodFirstGolden, foodPerfect: state.foodPerfect,
        moving: state.moving, z: state.z, inked: state.inked, printed: state.printed, foodShared: state.foodShared,
        observed: state.observed, offsetTurn: state.offsetTurn, printAttempts: state.printAttempts,
        canMasterpiece: canChooseMasterpiece(state), seals, evaluation, album, ending: state.ending, transition
      });
      if (!walking) stick.visible = false;
      dragWorld.touchEnabled = walking || portrait;
      if (testMode && dt > 0 && timings.length < 1000) timings.push(dt * 1000);
    }
  });

  const textures = await texturesPromise;
  if (!textures || startupFailed || game.scope.state !== 'open') return;
  const [dawn, road, maple, cloth] = textures;
  world = createScrollWorld({ dawn, road, maple, cloth }, { deferInactive: true });
  for (const asset of [dawn, road, maple, cloth, world]) game.scope.use(asset);
  attached.setWorld({
    renderer, scene: world.scene, camera: world.camera,
    get maxPixelRatio() { return ratio; },
    ...(profile ? { onFrameTiming: profile.onWorld } : {})
  });
  if (pendingBegin) {
    pendingBegin = false;
    enterGameView();
  }
}

function fail(error) {
  if (startupFailed) return;
  startupFailed = true;
  globalThis.egretLaunch?.fail();
  loading.hidden = false;
  loading.classList.add('failed');
  loading.textContent = words('游记未能展开。请检查网络和浏览器的 WebGL 2 支持。');
  const retry = document.createElement('button');
  retry.textContent = words('重新加载游记');
  retry.onclick = () => location.reload();
  loading.append(retry);
  if (alternate) loading.append(alternate);
  for (const child of parent.children) if (child !== loading) child.inert = true;
  retry.focus();
  console.error(error);
}
start().catch(fail);

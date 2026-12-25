// 游戏浏览器总入口：初始化白鹭 7.5.0 World3D（WebGL2 / WebGPU 双后端）与 createWorld3DOverlay 原生 2D 战术叠加层，
// 连接存档、语义无障碍投影、键鼠/手柄/触屏动作映射与合成立体声混音器。
// Browser entry: mounts Egret 7.5.0 World3D (WebGL2/WebGPU) + createWorld3DOverlay 2D UI, save store, semantics, input actions and stereo audio.

import { createInputActions } from '@egret/engine/kit';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createWorld3DOverlay } from '@egret/engine/webgl2/world3d';
import { bindBrowserInputActions, browserSaveStorage } from '@egret/engine/web/kit';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { createSound } from './audio/sound.mjs';
import { getLanguage, setLanguage, t } from './i18n.mjs';
import { openSave } from './saves.mjs';
import { endScreen, playScreen, settingsScreen, titleScreen } from './screens.mjs';
import { bindButtonTouches } from './ui/button-touches.mjs';
import { createBattleScene3D } from './view/scene3d.mjs';

globalThis.egretLaunch?.stage('scene');
const params = new URLSearchParams(location.search);
// The recovery URL affects this launch only. Keep the player's saved quality.
const compat = params.get('compat') === '1';
const frameHost = document.querySelector('#frame');
const worldCanvas = document.querySelector('#world');
const SCREENS = { title: titleScreen, play: playScreen, end: endScreen, settings: settingsScreen };

const problems = [];
const save = openSave(browserSaveStorage(), navigator.language?.startsWith('zh') ? 'zh' : 'en', (problem) => problems.push(problem.kind));
const settings = save.data.settings;
setLanguage(params.get('lang') || settings.language);
function syncLanguage() {
  document.documentElement.lang = getLanguage() === 'zh' ? 'zh-CN' : 'en';
  document.title = t('title');
  worldCanvas.setAttribute('aria-label', t('stage'));
  app.overlayCanvas?.setAttribute('aria-label', t('stage'));
}
if (params.get('chassis')) {
  save.update((d) => {
    if (['bulldog', 'mammoth', 'phantom', 'badger'].includes(params.get('chassis'))) {
      d.selectedChassis = params.get('chassis');
    }
  });
}

const actions = createInputActions({
  walkX: { kind: 'axis', negative: ['Key:KeyA', 'Key:ArrowLeft', 'Pad:left'], positive: ['Key:KeyD', 'Key:ArrowRight', 'Pad:right'] },
  walkY: { kind: 'axis', negative: ['Key:KeyW', 'Key:ArrowUp', 'Pad:up'], positive: ['Key:KeyS', 'Key:ArrowDown', 'Pad:down'] },
  confirm: { bindings: ['Key:Enter', 'Pad:a'] },
  back: { bindings: ['Key:Escape', 'Pad:b'] }
});

const freezeTurntable = params.get('freeze') === '1';

const app = {
  game: null,
  overlay: null,
  overlayCanvas: null,
  scene3d: null,
  stage: { width: 960, height: 540 },
  save,
  sound: { play() {}, setOn() {}, setMusicOn() {}, startMusic() {}, stopMusic() {} },
  semantics: createUiSemantics(),
  actions,
  seed: Number(params.get('seed') ?? Date.now() % 100000),
  touch: params.has('touch') || matchMedia('(pointer: coarse)').matches,
  reducedMotion: settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches,
  autoBot: params.get('auto') === '1',
  defaultMode: params.get('mode') ?? 'campaign',
  selectedStage: Number(params.get('stage') ?? save.data.unlockedStage ?? 1),
  notice: null,
  world: null,
  screenName: 'title',
  go(name, nextOptions = {}) {
    going = going.then(() => show(name, nextOptions)).catch((cause) => console.error(cause));
    return going;
  },
  setSetting(key, value) {
    const kept = save.update((data) => {
      data.settings[key] = value;
    });
    if (!kept) app.notice = t('saveRefused');
    semanticsDirty = true;
    if (key === 'sound') app.sound.setOn(value);
    if (key === 'music') app.sound.setMusicOn(value);
    if (key === 'quality') app.scene3d?.setQuality(value);
    if (key === 'reducedMotion') {
      app.reducedMotion = value || matchMedia('(prefers-reduced-motion: reduce)').matches;
      app.scene3d?.setReducedMotion(app.reducedMotion);
    }
  },
  switchLanguage(language = getLanguage() === 'zh' ? 'en' : 'zh') {
    app.setSetting('language', language);
    setLanguage(language);
    syncLanguage();
    return app.go(app.screenName);
  }
};

syncLanguage();
if (problems.some((kind) => kind !== 'write-failed')) app.notice = t('saveReset');

let screen = null;
let currentOptions = {};
let going = Promise.resolve();
let projection = null;
let browserActions = null;

let sinceSync = 0;
let lastFocus = '';
let semanticsDirty = true;
let layoutTimer;

async function show(name, next, resume) {
  clearTimeout(layoutTimer);
  app.touches?.clear();
  const old = screen;
  screen = null;
  old?.dispose();
  app.screenName = name;
  currentOptions = next;
  screen = await SCREENS[name](app, next, resume);
  frameHost.dataset.screen = name;
  semanticsDirty = true;
  app.semantics.publish();
  projection?.sync(app.game.frame);
  semanticsDirty = false;
  screen.focusFirst?.();
}

let padBlocked = false;
function frame(rawSeconds) {
  if (document.hidden) return;
  const seconds = Math.min(rawSeconds, 1 / 20);
  // poll() reads only gamepads. Key and pointer listeners stay connected.
  if (!padBlocked) {
    try {
      browserActions?.poll();
    } catch (error) {
      if (error?.name !== 'SecurityError' && error?.name !== 'NotAllowedError') throw error;
      padBlocked = true;
      actions.releaseAll();
    }
  }
  if (actions.justPressed('back')) {
    screen?.escape?.();
    semanticsDirty = true;
  }
  if (actions.justPressed('confirm') && app.screenName !== 'play') {
    screen?.confirm?.();
    semanticsDirty = true;
  }
  screen?.update?.(seconds);
  app.scene3d?.renderFrame(seconds, app.world, { freezeTurntable, paused: !!screen?.paused });

  const focus = app.game?.keyboard?.getSnapshot();
  const key = `${focus?.focusedId}|${focus?.focusVisible}`;
  if (key !== lastFocus) {
    lastFocus = key;
    screen?.kit?.repaint();
    semanticsDirty = true;
  }
  if (app.screenName === 'play') {
    sinceSync += seconds;
    if (sinceSync > 0.35) {
      sinceSync = 0;
      semanticsDirty = true;
    }
  }
  if (semanticsDirty) {
    semanticsDirty = false;
    app.semantics.publish();
    projection?.sync(app.game.frame);
  }
  actions.endFrame();
}

const progress = document.querySelector('#loading progress');
async function boot() {
  if (progress) progress.value = 2;
  app.scene3d = await createBattleScene3D(worldCanvas, {
    backendName: compat ? 'webgl2' : params.get('backend') ?? 'webgl2',
    quality: compat ? 'low' : params.get('quality') ?? settings.quality ?? 'auto',
    reducedMotion: app.reducedMotion,
    compat,
    onProgress: fraction => globalThis.egretLaunch?.stage('scene', fraction)
  });

  globalThis.egretLaunch?.stage('ui');
  if (progress) progress.value = 3;
  app.overlay = await createWorld3DOverlay(worldCanvas, {
    width: 960,
    height: 540,
    portrait: { width: 390, height: 760 },
    fit: 'expand',
    uiScale: { max: 1.35 },
    blendSpace: 'srgb',
    passThrough: true,
    renderMode: 'on-demand',
    // The overlay has its own context. In recovery, let it try WebGPU first.
    backend: compat ? 'auto' : 'webgl2',
    pixelRatio: compat || app.scene3d.software ? 1 : 2,
    webgl2PageBatching: 'single-page',
    update: frame,
    onError: (cause) => console.error(cause)
  });

  app.game = app.overlay.game;
  app.overlayCanvas = app.overlay.canvas;
  app.overlayCanvas.id = 'stage';
  app.overlayCanvas.tabIndex = 0;
  // Clear CSS sky gradient from #stage so the live 3D World3D canvas underneath shines right through!
  app.overlayCanvas.style.background = 'transparent';

  globalThis.egretLaunch?.stage('ui', 0.35);
  // A WebView can deny audio before the first gesture. Keep the silent
  // controls available instead of leaving the player on the loading screen.
  try {
    app.sound = await createSound(app.game.scope, { on: settings.sound, musicOn: settings.music ?? true });
  } catch (error) {
    console.warn('Audio unavailable', error.code ?? error.name);
  }
  projection = app.game.scope.use(
    createBrowserSemantics({
      semantics: app.semantics,
      canvas: app.overlayCanvas,
      width: app.game.frame.width,
      height: app.game.frame.height,
      label: t('stage'),
      onError: (cause) => console.warn('semantics', cause)
    })
  );
  browserActions = app.game.scope.use(
    bindBrowserInputActions(actions, {
      keyTarget: app.overlayCanvas,
      skipPrevented: true,
      passKeys: ['Tab', 'F5', 'F11', 'F12']
    })
  );
  // Reposition controls without restarting the sector, advancing a paused
  // simulation or resetting a selected vehicle during a browser-bar resize.
  app.touches = app.game.scope.use(bindButtonTouches(app, () => screen?.activeKit ?? screen?.kit));
  function relayout() {
    if (app.touches.holding || screen?.steering) {
      layoutTimer = setTimeout(relayout, 90);
      return;
    }
    going = going.then(() => {
      if (screen) return show(app.screenName, currentOptions, screen.resumeState?.());
    }).catch(cause => console.error(cause));
  }
  app.stage = app.game.screen;
  app.game.onScreenChange(plan => {
    const previous = app.stage;
    app.stage = plan;
    projection?.sync(app.game.frame);
    if (previous.width === plan.width && previous.height === plan.height) return;
    clearTimeout(layoutTimer);
    if ((previous.width > previous.height) !== (plan.width > plan.height)) {
      app.touches.clear();
      screen?.clearInput?.();
    }
    layoutTimer = setTimeout(relayout, 90);
  });
  app.overlayCanvas.addEventListener('pointerdown', () => app.overlayCanvas.focus({ preventScroll: true }));
  app.overlayCanvas.focus({ preventScroll: true });
  document.addEventListener('visibilitychange', () => {
    app.sound.setOn(!document.hidden && save.data.settings.sound);
    app.sound.setMusicOn(!document.hidden && (save.data.settings.music ?? true));
    if (document.hidden && app.screenName === 'play') {
      screen?.pause?.();
    }
  });
}

await boot();
globalThis.egretLaunch?.stage('ui', 0.65);
if (progress) progress.value = 4;
await app.go(params.get('screen') ?? 'title', {
  mode: params.get('mode') ?? 'campaign',
  stage: Number(params.get('stage') ?? save.data.unlockedStage ?? 1),
  trial: Number(params.get('trial') ?? 1)
});

if (!screen) throw new Error('Could not create the initial screen');
document.querySelector('#loading')?.remove();
globalThis.egretLaunch?.ready();
window.egretGame = {
  app,
  get screen() {
    return app.screenName;
  },
  get ready() {
    return screen !== null;
  }
};

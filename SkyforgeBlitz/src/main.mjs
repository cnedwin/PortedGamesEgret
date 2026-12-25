// 页面主入口：启动双后端 World3D（默认 WebGL2，支持 ?backend=webgpu 无缝切换）与透明 2D 原生界面叠加层（createWorld3DOverlay），
// 连接存档、立体声合成混音器、无障碍语义树（createUiSemantics + createBrowserSemantics）、横竖屏自适应与后台可见性监听。

import { createInputActions } from '@egret/engine/kit';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createUiTester } from '@egret/engine/ui/testing';
import { bindBrowserInputActions, browserSaveStorage, prefersReducedMotion, watchReducedMotion } from '@egret/engine/web/kit';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { createSound } from './audio/sound.mjs';
import { getLanguage, setLanguage, t } from './i18n.mjs';
import { openSave } from './saves.mjs';
import { endScreen, playScreen, settingsScreen, setupScreen, titleScreen } from './screens.mjs';
import { createSkyforgeWorld3D } from './view/world-view.mjs';

const params = new URLSearchParams(location.search);
const useWebGPU = params.get('backend') === 'webgpu';
const frameHost = document.querySelector('#frame');
const worldCanvas = document.querySelector('#world');

const SCREENS = {
  title: titleScreen,
  setup: setupScreen,
  play: playScreen,
  end: endScreen,
  settings: settingsScreen
};

const problems = [];
const defaultLang = navigator.language?.startsWith('zh') ? 'zh' : 'en';
const save = openSave(browserSaveStorage(), defaultLang, (problem) => problems.push(problem.kind));
const settings = save.data.settings;
setLanguage(params.get('lang') || settings.language);

function syncDocumentLanguage() {
  const en = getLanguage() === 'en';
  document.documentElement.lang = en ? 'en' : 'zh-CN';
  document.title = t('docTitle');
  worldCanvas?.setAttribute('aria-label', t('stage'));
}
syncDocumentLanguage();

const actions = createInputActions({
  walkX: { kind: 'axis', negative: ['Key:KeyA', 'Key:ArrowLeft', 'Pad:left'], positive: ['Key:KeyD', 'Key:ArrowRight', 'Pad:right'] },
  walkY: { kind: 'axis', negative: ['Key:KeyW', 'Key:ArrowUp', 'Pad:up'], positive: ['Key:KeyS', 'Key:ArrowDown', 'Pad:down'] },
  confirm: { bindings: ['Key:Enter', 'Pad:a'] },
  back: { bindings: ['Key:Escape', 'Pad:b'] }
});

const backend = await (useWebGPU
  ? import('@egret/engine/webgpu/world3d')
  : import('@egret/engine/webgl2/world3d'));

let pendingWorldDraws = 4;

const app = {
  game: null,
  overlay: null,
  renderer: null,
  isSoftware: false,
  worldCanvas,
  worldView: null,
  stage: { width: 1280, height: 720 },
  save,
  sound: { play() {}, playMusic() {}, stopMusic() {}, setOn() {}, setMusicOn() {} },
  semantics: createUiSemantics(),
  tester: null,
  actions,
  seed: Number(params.get('seed') ?? (Date.now() % 100000)),
  touch: params.has('touch') || matchMedia('(pointer: coarse)').matches,
  reducedMotion: settings.reducedMotion || prefersReducedMotion(),
  notice: problems.some((kind) => kind !== 'write-failed') ? t('saveReset') : null,
  match: null,
  dioramaMatch: null,
  aimPreviewState: { visible: false },
  onCombatToast: null,
  screenName: 'title',
  requestWorldDraw(frames = 3) {
    pendingWorldDraws = Math.max(pendingWorldDraws, frames);
  },
  projectWorldToStage(worldX, worldY) {
    if (!app.worldView || !app.overlay) return { x: 640, y: 360, inFront: true };
    const pt = app.worldView.projectWorldToCss(worldX, worldY);
    const box = app.overlay.box;
    const scale = Math.max(0.01, box.scale);
    return {
      x: (pt.x - box.x) / scale,
      y: (pt.y - box.y) / scale,
      inFront: pt.inFront
    };
  },
  go(name, nextOptions = {}) {
    going = going.then(() => show(name, nextOptions)).catch((cause) => console.error(cause));
    return going;
  },
  setSetting(key, value) {
    const kept = save.update((data) => {
      data.settings[key] = value;
    });
    if (!kept) app.notice = t('saveRefused');
    if (key === 'sound') app.sound.setOn(value);
    if (key === 'music') app.sound.setMusicOn(value);
    if (key === 'reducedMotion') app.reducedMotion = value || prefersReducedMotion();
  },
  switchLanguage(language = getLanguage() === 'zh' ? 'en' : 'zh') {
    app.setSetting('language', language);
    setLanguage(language);
    syncDocumentLanguage();
    app.overlay?.canvas?.setAttribute('aria-label', t('stage'));
    return app.go(app.screenName, currentOptions);
  }
};
app.tester = createUiTester({ semantics: app.semantics });

let screen = null;
let going = Promise.resolve();
let projection = null;
let browserActions = null;
let currentOptions = {};

async function show(name, next, resume) {
  const old = screen;
  screen = null;
  old?.dispose?.();
  app.screenName = name;
  currentOptions = next;
  app.requestWorldDraw(4);
  screen = await SCREENS[name](app, next, resume);
  frameHost.dataset.screen = name;
  app.semantics.publish();
  projection?.sync(app.game.frame);
  screen.focusFirst?.();
}

function syncRendererViewport() {
  if (!app.renderer) return;
  const forceHq = params.get('hq') === '1';
  const dpr = (app.isSoftware && !forceHq) ? 0.75 : Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, worldCanvas.clientWidth || window.innerWidth || 960);
  const h = Math.max(1, worldCanvas.clientHeight || window.innerHeight || 540);
  app.renderer.setSize(w, h, dpr);
  app.requestWorldDraw(3);
}

async function mountOverlayStage() {
  // The overlay ratio multiplies stage units, not CSS pixels. On a narrow
  // landscape phone expand can already yield more than 2,300 logical units.
  // Keep the HUD supersampled without allocating a 4,672 × 1,440 surface.
  const smallTouch = app.touch && Math.min(frameHost.clientWidth, frameHost.clientHeight) < 500;
  const pixelRatio = params.get('hq') === '1' ? 2 : app.isSoftware ? 1 : smallTouch ? 1.5 : 2;
  app.overlay = await backend.createWorld3DOverlay(worldCanvas, {
    width: app.stage.width,
    height: app.stage.height,
    portrait: { width: 540, height: 960 },
    fit: 'expand',
    passThrough: true,
    renderMode: 'on-demand',
    pixelRatio,
    blendSpace: 'srgb',
    webgl2PageBatching: 'single-page',
    update: (seconds) => frame(Math.min(seconds, 1 / 20))
  });

  app.game = app.overlay.game;
  app.stage = app.game.screen;
  app.game.onScreenChange(plan => {
    const previous = app.stage;
    app.stage = plan;
    syncRendererViewport();
    projection?.sync(app.game.frame);
    if (plan.width !== previous.width || plan.height !== previous.height) scheduleLayout();
  });
  try {
    app.sound = await createSound(app.game.scope, {
      soundOn: settings.sound && !document.hidden,
      musicOn: settings.music && !document.hidden
    });
  } catch (error) {
    console.warn('Audio unavailable', error.code ?? error.name);
  }

  projection = app.game.scope.use(
    createBrowserSemantics({
      semantics: app.semantics,
      canvas: app.overlay.canvas,
      width: app.stage.width,
      height: app.stage.height,
      label: t('stage'),
      onError: (cause) => console.warn('semantics', cause)
    })
  );

  browserActions = app.game.scope.use(
    bindBrowserInputActions(actions, {
      keyTarget: window,
      skipPrevented: false,
      passKeys: ['Tab', 'F5', 'F11', 'F12']
    })
  );

  app.game.scope.use({
    dispose: watchReducedMotion((sysReduce) => {
      app.reducedMotion = save.data.settings.reducedMotion || sysReduce;
    })
  });

  app.overlay.canvas.tabIndex = 0;
  app.overlay.canvas.addEventListener('pointerdown', () => app.overlay.canvas.focus({ preventScroll: true }));
  app.overlay.canvas.focus({ preventScroll: true });
}

const progress = document.querySelector('#loading progress');
async function boot() {
  globalThis.egretLaunch?.stage('assets');
  if (progress) progress.value = 2;
  const forceHq = params.get('hq') === '1';
  app.renderer = useWebGPU
    ? await backend.createWebGPURenderer3D({ canvas: worldCanvas, antialias: true, toneMapping: 'aces' })
    : backend.createWebGL2Renderer3D({ canvas: worldCanvas, antialias: true, toneMapping: 'aces' });
  app.isSoftware = Boolean(backend.isSoftwareRendered3D?.()) && !forceHq;
  app.renderer.shadowsEnabled = !app.isSoftware;
  syncRendererViewport();

  app.worldView = createSkyforgeWorld3D({
    renderer: app.renderer,
    backend,
    canvas: worldCanvas
  });
  if (app.isSoftware) {
    app.renderer.postProcess.bloomLevels = 2;
    app.renderer.postProcess.fxaa = false;
  }

  globalThis.egretLaunch?.stage('scene');
  if (progress) progress.value = 3;
  await mountOverlayStage();
}

let sinceSync = 0;
let lastFocus = '';
let padBlocked = false;
function frame(seconds) {
  if (!browserActions || document.hidden) return;
  // poll() reads only gamepads. Key and pointer listeners stay connected.
  if (!padBlocked) {
    try {
      browserActions.poll();
    } catch (error) {
      if (error?.name !== 'SecurityError' && error?.name !== 'NotAllowedError') throw error;
      padBlocked = true;
      actions.releaseAll();
    }
  }
  if (actions.justPressed('back')) screen?.escape?.();
  if (actions.justPressed('confirm')) screen?.confirm?.();
  screen?.update?.(seconds);

  const activeMatch = (app.screenName === 'play' || app.screenName === 'end') && app.match
    ? app.match
    : app.dioramaMatch;

  // 在真 GPU 或实机战斗期间每帧全速渲染 3D 世界；在无头 SwiftShader 软件渲染的静态菜单页保留首帧立体实景以稳定 60Hz 菜单帧率
  const shouldDraw3D = !app.isSoftware || app.screenName === 'play' || pendingWorldDraws > 0;
  if (shouldDraw3D) {
    if (pendingWorldDraws > 0) pendingWorldDraws--;
    app.worldView?.stepAndRender({
      rawDt: seconds,
      simDt: seconds,
      match: activeMatch,
      aimPreviewState: app.screenName === 'play' ? app.aimPreviewState : null,
      sound: app.sound,
      reducedMotion: app.reducedMotion,
      onUiToast: app.onCombatToast
    });
  }

  const focus = app.game?.keyboard?.getSnapshot();
  const key = `${focus?.focusedId}|${focus?.focusVisible}`;
  if (key !== lastFocus) {
    lastFocus = key;
    screen?.kit?.repaint();
  }
  sinceSync += seconds;
  if (sinceSync > 0.1) {
    sinceSync = 0;
    app.semantics.publish();
    projection?.sync(app.game.frame);
  }
  actions.endFrame();
}

// 后台切回监听（E3/E4）：隐藏期间静音并冻结时钟，切回后恢复混音与画面刷新
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    app.sound.setOn(false);
    app.sound.setMusicOn(false);
  } else {
    app.sound.setOn(save.data.settings.sound);
    app.sound.setMusicOn(save.data.settings.music);
    app.requestWorldDraw(3);
  }
});

// Reattach controls to the current simulation only after the viewport settles.
// Orientation changes must never roll a new match or replace the audio context.
let layoutTimer;
function scheduleLayout() {
  clearTimeout(layoutTimer);
  layoutTimer = setTimeout(() => {
    going = going.then(() => {
      if (!screen) return;
      const state = screen.resumeState?.();
      return show(app.screenName, currentOptions, state);
    }).catch(cause => console.error(cause));
  }, 90);
}

await boot();
globalThis.egretLaunch?.stage('ui');
if (progress) progress.value = 4;
await app.go(params.get('screen') ?? 'title');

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

import { play } from '@egret/engine/play';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { createRpgFrontEnd } from '../web/jyx2/ui/native/front-end.mjs';
import { createShellWords } from '../web/jyx2/ui/native/words.mjs';
import { palette, skin, startTitle, refitDecorations, finishView, displayFont } from '../web/jyx2/ui/native/theme.mjs';
import { titleBranding as branding, titleHelpSections, titleArt } from "../web/jyx2/ui/native/branding.mjs";
import { readPreferences, writePreferences, visualOptions } from '../web/jyx2/ui/native/preferences.mjs';
import { controller, firstPreparation, onPreparationChange, entering, enterRuntime } from './prepare-journey.mjs';

const holder = document.querySelector('#native-title-holder');
const starting = document.querySelector('#native-starting');
const archive = document.querySelector('#jy-archive');
const folder = document.querySelector('#jy-folder');
const preferences = readPreferences();
const requestedLanguage = new URLSearchParams(location.search).get('lang');
if (requestedLanguage === 'en' || requestedLanguage === 'zh') preferences.language = requestedLanguage;
const words = createShellWords({ language: preferences.language });
document.documentElement.lang = words.language === 'en' ? 'en' : 'zh-Hant';
const semantics = createUiSemantics();
const tr = (zh, en) => words.language === 'en' ? en : zh;
let game, front, projection, completedPack, activePreparation, picking = false, navigating = false;
let dataError = '';
let titleTextReady = false, titleReady = false, checkingFrame = false;
// The shared verification tool must not mistake canvas allocation for a usable title.
globalThis.egretGame = Object.freeze({ get ready() { return titleReady; } });

onPreparationChange(state => {
  dataError = state.error ?? '';
  front?.refresh();
});

function continueToRuntime() {
  if (!completedPack || picking || navigating || !front) return;
  const snapshot = front.stack.snapshot();
  // Do not close settings, guide, or a native file picker while the background work completes.
  if (snapshot.modal || snapshot.waiting.length) return;
  navigating = true;
  enterRuntime(completedPack);
}

async function startPreparation(source, existing) {
  if (activePreparation) return false;
  completedPack = undefined;
  const pending = existing ?? controller.start(source);
  activePreparation = pending;
  try {
    const pack = await pending;
    if (pack) { completedPack = pack; continueToRuntime(); }
    return Boolean(pack);
  } finally {
    if (activePreparation === pending) activePreparation = undefined;
    archive.value = folder.value = '';
    front?.refresh();
  }
}

function selectLocal(input, context) {
  // A valid browser's chooser must be entered while the real activation is still live.
  picking = true;
  controller.cancel();
  input.click();
  context.close();
}

for (const input of [archive, folder]) {
  input.addEventListener('cancel', () => { picking = false; continueToRuntime(); });
  input.addEventListener('change', async () => {
    const source = input === archive ? input.files[0] : Array.from(input.files);
    picking = false;
    if (!source || (Array.isArray(source) && !source.length)) return;
    if (activePreparation) await activePreparation;
    void startPreparation(source);
  });
}

function dataScreen() {
  const heading = tr('遊戲資料', 'Game data');
  return {
    id: 'boot-data', layer: 'modal', open(context) {
      const button = (name, text, color = palette.jade) => ({ type: 'button', name, text, color, width: 'fill', height: 76, size: 20, fontFamily:displayFont });
      const children = [
        { type: 'text', text: heading, width: 'fill', height: 42, bold: true, color: palette.gold, size: 25 },
        { type: 'text', name: 'message', text: tr('選擇合法持有的資料檔案。', 'Select a game data file you are entitled to use.'), width: 'fill', height: 64, size: 18 },
        button('archive', tr('選擇資料壓縮包', 'Choose data archive'),palette.red),
        ...('webkitdirectory' in folder ? [button('folder', tr('選擇資料資料夾', 'Choose data folder'))] : []),
        button('back', tr('返回', 'Back'), palette.card)
      ];
      const description = { label: heading, modal: true, area: 'safe', skin,
        root: { type: 'panel', name:'data-page', anchor: 'center', width: '90%', height: 396, layout: 'column',
          padding: 15, gap: 8, card: true, children } };
      const view = game.show(description, {
        built(v) { finishView(v,description); },
        state: () => controller.state, gamepad: true, initialFocus: 'back', dismiss: () => context.close(), bind: {
          message: { text: () => dataError || tr('選擇合法持有的資料檔案。', 'Select a game data file you are entitled to use.') },
          archive: { tap: () => selectLocal(archive, context) },
          ...('webkitdirectory' in folder ? { folder: { tap: () => selectLocal(folder, context) } } : {}),
          back: { tap: () => context.close() }
        }
      });
      return view;
    }
  };
}

async function boot() {
  globalThis.egretLaunch?.stage('assets');
  game = await startTitle(play, { arrange:refitDecorations, parent: holder, background: palette.night, audio: false, semantics,
    onFrameTiming(sample) {
      if (!titleTextReady || titleReady || checkingFrame || sample.outcome !== 'submitted') return;
      checkingFrame = true;
      void game.browser.host.whenIdle().then(() => requestAnimationFrame(() => {
        titleReady = true;
        starting.hidden = true;
        globalThis.egretLaunch?.ready();
      }), () => { checkingFrame = false; });
    },
    setup(runtime) {
      game = runtime;
      front = createRpgFrontEnd(runtime, {
        state: () => ({ preparation: controller.state, preferences, canContinue: false }), words, branding,
        art: titleArt, helpSections: titleHelpSections,
        onTitlePrepared() { titleTextReady = true; globalThis.egretLaunch?.stage('ui'); },
        visualOptions, onError: error => { dataError = String(error?.message ?? error); },
        actions: {
          applySettings(next) {
            Object.assign(preferences, next);
            const saved = writePreferences(preferences);
            document.documentElement.lang = preferences.language === 'en' ? 'en' : 'zh-Hant';
            const url = new URL(location.href);
            if (url.searchParams.has('lang') && url.searchParams.get('lang') !== preferences.language) {
              url.searchParams.delete('lang');
              history.replaceState(history.state, '', url);
            }
            return { persisted: saved };
          },
          openData: () => front.stack.open(dataScreen()).finally(() => {
            // The screen stack reactivates the title after the modal closes.
            // Restore the named opener once it is eligible again.
            front.getView('title')?.focus('data');
          }),
          retryPreparation: () => startPreparation(),
          cancelPreparation: () => controller.cancel(),
          newGame: () => { continueToRuntime(); },
          continueGame: () => { continueToRuntime(); }
        }
      });
      front.stack.onChange(continueToRuntime);
      globalThis.egretLaunch?.stage('scene');
      void front.openTitle().catch(startupFailed);
      projection = createBrowserSemantics({ semantics, canvas: runtime.canvas,
        width: runtime.browser.frame.width, height: runtime.browser.frame.height, label: branding.name[words.language] });
      const stop = runtime.browser.onScreenChange(() => projection.sync(runtime.browser.frame));
      runtime.scope.use({ dispose() { stop(); projection.dispose(); void front.dispose(); controller.cancel(); } });
      if (new URLSearchParams(location.search).get('qa') === '1') {
        globalThis.__jyNativeQa = { semantics, game: runtime, front, preparation: () => controller.state };
      }
    }
  });
  // Keep an error, import dialog or accessibility focus on the root title usable.
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  void startPreparation(undefined, firstPreparation);
}

function startupFailed(error) {
  globalThis.egretLaunch?.fail();
  starting.hidden = false;
  starting.textContent = tr('遊戲介面無法啟動。請重新載入。', 'The game interface could not start. Please reload.') + ' ' + String(error?.message ?? error);
}
if (!entering) void boot().catch(startupFailed);

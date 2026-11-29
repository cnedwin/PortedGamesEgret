import { browserSaveStorage, prefersReducedMotion, watchReducedMotion } from '@egret/engine/web/kit';

// Browser capabilities that have to be invoked on the document hosting Egret.
export function openSnowPage(page = document, browser = window) {
  const canvas = page.querySelector('#stage');
  const parent = page.querySelector('#game');
  const stopMenu = event => event.preventDefault();
  parent.addEventListener('contextmenu', stopMenu);
  const focus = surface => surface.focus({ preventScroll: true });
  return {
    canvas,
    params: new URLSearchParams(browser.location.search),
    browser: browser.navigator,
    coarse: browser.matchMedia('(pointer: coarse)').matches,
    touch: (browser.navigator.maxTouchPoints ?? 0) > 0,
    focus,
    saveStorage: () => snowSaveStorage(() => browser.localStorage),
    motion: { current: prefersReducedMotion, watch: watchReducedMotion },
    yieldTask: () => new Promise(done => browser.setTimeout(done)),
    reload: () => browser.location.reload(),
    nextFrame: callback => browser.requestAnimationFrame(callback),
    onClose(callback) {
      const close = event => {
        if (event.persisted) return;
        browser.removeEventListener('pagehide', close);
        parent.removeEventListener('contextmenu', stopMenu);
        callback();
      };
      browser.addEventListener('pagehide', close);
    },
    get fullscreen() { return Boolean(page.fullscreenElement); },
    toggleFullscreen() {
      const change = page.fullscreenElement ? page.exitFullscreen?.() : page.documentElement.requestFullscreen?.();
      void change?.catch(() => {});
    },
    onFullscreenChange(callback) {
      page.addEventListener('fullscreenchange', callback);
      return () => page.removeEventListener('fullscreenchange', callback);
    },
    describe(surface, label, language) {
      surface.setAttribute('aria-label', label);
      surface.lang = language;
    },
    describePage(title, label, language) {
      page.documentElement.lang = language;
      page.title = title;
      canvas.setAttribute('aria-label', label);
    },
    startupError(message) {
      const alert = page.querySelector('#error');
      alert.hidden = false;
      alert.textContent = message;
    },
    inspect(name, value) { browser[name] = value; }
  };
}

/** Readable browser storage can still carry an older save when writes exceed quota. */
export function snowSaveStorage(getStorage) {
  const storage = browserSaveStorage();
  if (storage.persistent || !getStorage) return storage;
  try {
    const readable = getStorage();
    if (readable) {
      readable.getItem('');
      return readable;
    }
  } catch {
    // The page cannot read local storage.
  }
  return storage;
}

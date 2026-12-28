import { observeDisplay } from '@egret/engine/display';

// A brush lift delivered after a suspended page must not finish an old
// stroke. Interrupt tap navigation and wait for fresh movement as well.
export function watchWalk(target, browser, walk, stopGesture) {
  const interrupt = () => {
    walk.clear();
    stopGesture();
  };
  const stop = observeDisplay(target, { removedFromStage: interrupt });
  browser.addEventListener('blur', interrupt);
  browser.addEventListener('pagehide', interrupt);
  return () => {
    stop();
    browser.removeEventListener('blur', interrupt);
    browser.removeEventListener('pagehide', interrupt);
  };
}

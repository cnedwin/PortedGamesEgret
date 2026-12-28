import { observeDisplay } from '@egret/engine/display';

// A held charge belongs to both the aiming surface and the fire button.
// Cancel before a stale key-up can fire after a redraw or context recovery.
export function watchAim(surface, fire, worldCanvas, overlayCanvas, cancel) {
  const life = new AbortController();
  const options = { signal: life.signal };
  for (const node of [surface, fire]) observeDisplay(node, { removedFromStage: cancel }, options);
  for (const canvas of [worldCanvas, overlayCanvas]) canvas.addEventListener('webglcontextlost', cancel, options);
  window.addEventListener('blur', cancel, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); }, options);
  return { dispose: () => life.abort() };
}

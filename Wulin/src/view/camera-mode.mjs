// Command mode always leaves the building under the finger. Scenic mode has
// its own label choice, so returning to work never loses the original one.
export function seatCamera(ui, reducedMotion=false) {
  const scenic=ui.page==='seat' && ui.commandCollapsed;
  const tags=scenic ? !!ui.scenicTags : ui.tags!==false;
  return {
    tags,
    drift:scenic && !ui.sheet && !tags && !reducedMotion ? 0.02 : 0,
  };
}

/** End the last invisible fraction of camera easing. Otherwise the projected
 * names and the entire foreground stay invalidated long after travel ends. */
export function approachHeight(current,target,dt) {
  return Math.abs(target-current)<0.001 ? target : current+(target-current)*Math.min(1,dt*5);
}

// The seat and map have room for denser paving and roof edges on small,
// high-DPI displays. Explicit quality settings and the arena keep their budgets.
export function sceneRatio(quality, override, autoPhone, w, h) {
  if (quality==='high') return 1.5;
  if (quality!=='low') return 1;
  if (override!==undefined) return override;
  if (!autoPhone || !(w>0 && h>0)) return 1;
  return Math.max(1,Math.min(1.5,Math.floor(4*Math.sqrt(960000/(w*h)))/4));
}

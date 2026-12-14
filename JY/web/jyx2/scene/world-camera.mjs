// A distance multiplier below one moves the lens towards the traveller.
export const worldCameraStops = Object.freeze({ near: .67, middle: 1, far: 1.42 });
const { near, middle, far } = worldCameraStops;
const clampRange = value => Math.max(near, Math.min(far, value));
const follow = (from, to, seconds, rate) => {
  const remaining = (from - to) * Math.exp(-seconds * rate);
  return Math.abs(remaining) < .0001 ? to : to + remaining;
};

export function createWorldCameraMotion() {
  let target = middle, last;
  const pose = { x: 0, height: 0, z: 0, range: middle };
  return {
    get target() { return target; },
    setRange(value) {
      if (!Number.isFinite(value) || value <= 0) return;
      target = clampRange(value);
    },
    // At an intermediate wheel or pinch distance go to the next stop in
    // the requested direction. A second quick press uses the pending stop.
    step(outward) {
      target = outward ? (target < middle - .001 ? middle : far)
        : (target > middle + .001 ? middle : near);
    },
    sample(x, height, z, elapsedMs, reduce) {
      const dt = (elapsedMs - last) / 1000;
      last = elapsedMs;
      // Never pan across unloaded ground after a transfer or a long pause.
      if (reduce || !(dt >= 0 && dt < .5) || Math.hypot(x - pose.x, z - pose.z) > 4) {
        Object.assign(pose, { x, height, z, range: target });
      } else {
        pose.x = follow(pose.x, x, dt, 13);
        pose.z = follow(pose.z, z, dt, 13);
        pose.height = follow(pose.height, height, dt, 7);
        pose.range = follow(pose.range, target, dt, 12);
      }
      return pose;
    }
  };
}

// Keep the compass bearing fixed across all stops. Portrait expands the
// vertical field of view gradually so the hero still has a readable scale.
export function placeWorldCamera(camera, { x, height, z, range }, aspect) {
  camera.aspect = aspect;
  const vertical = Math.min(1.84, Math.sqrt(Math.max(1, 1.6 / aspect)));
  camera.fov = 360 / Math.PI * Math.atan(Math.tan(39 * Math.PI / 360) * vertical);
  const rise = range * (9.9 + (range - near) * 4.9);
  // In portrait the hint and both thumbs sit below the traveller. Keep
  // room under their boots, while landscape leaves space over the ridges.
  const lead = range * (.29 * Math.max(0, Math.min(1, (aspect - .76) / .84)) - .018);
  camera.setPosition(x + 11.2 * range, height + rise, z + 16.3 * range)
    .lookAt(x - 11.2 * lead, height + .6, z - 16.3 * lead);
  camera.updateViewMatrices();
}

// The route is a 2D overlay. A raised marker projected over a crest can
// point at the back of a different slope. Aim just inside the surface to
// absorb float32 round-off at shared triangle vertices. The nearest actual
// ground hit still wins, even when it hides the requested tile entirely.
export function projectWorldTile(camera, projected, x, height, z) {
  camera.worldToScreenPoint(projected, [x, height - .003, z]);
  if (!(projected[2] >= -1 && projected[2] <= 1)) return;
  return [(projected[0] + 1) / 2, (1 - projected[1]) / 2];
}

// Only the full-screen map surface is directly attached to the Play UI
// layer. Buttons, scroll views, the stick and modal shields own other hits.
export function bindWorldCameraInput(game, surface, motion, enabled, changed) {
  const { pointer, stage } = game.browser;
  const touches = new Map();
  const uiTouches = new Set();
  const blocked = new WeakSet();
  let span;
  function ground(target) {
    if (!enabled() || target?.parent !== game.ui) return false;
    const area = target.hitArea, screen = game.screen;
    return area?.width === screen.width && area.height === screen.height &&
      area.x === screen.x && area.y === screen.y;
  }
  function distance() {
    const [a, b] = touches.values();
    return Math.max(12, Math.hypot(a.x - b.x, a.y - b.y));
  }
  function blockWalks() {
    for (const session of touches.keys()) blocked.add(session);
  }
  function afterZoom(before) {
    if (before === motion.target) return;
    // A stationary press would otherwise walk to the new tile under it.
    blockWalks();
    changed();
  }
  function zoom(factor) {
    const before = motion.target;
    motion.setRange(before * factor);
    afterZoom(before);
  }
  function reset() {
    blockWalks();
    touches.clear();
    uiTouches.clear();
    span = undefined;
  }
  // Egret emits tap before the terminal contact notification. Consume only
  // the sessions that zoomed or dragged, including the stationary finger.
  const offTap = stage.on(pointer.events.tap, event => {
    if (blocked.has(event.payload.session)) event.stopImmediatePropagation();
  }, { capture: true });
  const offContact = pointer.observe(({ kind, contact, target }) => {
    const { session, globalX: x, globalY: y } = contact;
    if (kind === 'begin') {
      const touch = session.pointerType === 'touch';
      // A finger beginning on a control belongs to it throughout the
      // gesture. Suppress the map tap in either order, never the UI tap.
      if (!ground(target)) {
        if (touch && enabled()) {
          uiTouches.add(session);
          blockWalks();
          span = undefined;
        }
        return;
      }
      const scale = surface.clientWidth / game.screen.width;
      touches.set(session, { x, y, startX: x, startY: y, touch, scale });
      if (touches.size < 2 && !uiTouches.size) return;
      blockWalks();
      span = !uiTouches.size && touches.size === 2 && [...touches.values()].every(p => p.touch)
        ? distance() : undefined;
      return;
    }
    if (kind !== 'move') {
      uiTouches.delete(session);
      if (touches.delete(session)) span = undefined;
      return;
    }
    const point = touches.get(session);
    if (!point) return;
    if (!enabled()) { reset(); return; }
    point.x = x;
    point.y = y;
    if (Math.hypot(x - point.startX, y - point.startY) * point.scale > 8) blocked.add(session);
    if (span !== undefined) {
      const next = distance();
      zoom(span / next);
      span = next;
    }
  });
  function wheel(event) {
    if (!Number.isFinite(event.deltaY) || !event.deltaY || !enabled()) return;
    const at = game.browser.toStage(event.clientX, event.clientY);
    if (!ground(stage.hitTest(at.x, at.y))) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? surface.clientHeight : 1;
    const delta = event.deltaY * unit * (event.ctrlKey ? .009 : .00165);
    zoom(Math.exp(Math.max(-.42, Math.min(.42, delta))));
  }
  function keyDown(event) {
    const { key } = event;
    if (key !== '+' && key !== '-' && key !== '0') return;
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey ||
        event.metaKey || event.altKey || (event.shiftKey && key !== '+')) return;
    const page = surface.ownerDocument;
    if (event.target !== surface || surface.isContentEditable || page.activeElement !== surface ||
        page.visibilityState !== 'visible' || !page.hasFocus() || game.paused || !enabled()) return;
    const { width, height } = game.screen;
    if (!ground(stage.hitTest(width / 2, height / 2))) return;
    event.preventDefault();
    const before = motion.target;
    if (key === '0') motion.setRange(middle);
    else motion.step(key === '-');
    afterZoom(before);
  }
  surface.addEventListener('wheel', wheel, { passive: false });
  surface.addEventListener('keydown', keyDown);
  return { reset, dispose() {
    reset();
    offContact();
    offTap();
    surface.removeEventListener('wheel', wheel);
    surface.removeEventListener('keydown', keyDown);
  } };
}

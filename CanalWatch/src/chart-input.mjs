// The chart, including the transparent plot targets and sluice handles, has a single
// gesture owner. Every other button (and every keyboard activation) remains a play view.
export function connectChart({ canvas, layout, hit, active, scene, preview, release, tap, changed, source }) {
  const fingers = new Map();
  const location = event => {
    const r = canvas.getBoundingClientRect(), stage = layout();
    return { x: (event.clientX - r.left) * stage.width / r.width, y: (event.clientY - r.top) * stage.height / r.height };
  };
  const isHandle = name => /^(gate-[01]|bypass)$/.test(name);
  const isMap = name => !name || /^plot-\d+$/.test(name);
  const block = event => { event.preventDefault(); event.stopPropagation(); };
  const consume = () => {
    for (const finger of fingers.values()) finger.moved = true;
    preview(null);
  };
  function cancel() {
    consume();
    for (const id of fingers.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    fingers.clear();
  }
  function down(event) {
    if (event.target !== canvas) return;
    source(event.pointerType);
    if (!active() || event.button !== 0) return;
    const p = location(event), name = hit(p);
    if (!fingers.size && !isMap(name) && !isHandle(name)) return;
    block(event);
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { ...p, name, moved: false, cx: event.clientX, cy: event.clientY });
    if (fingers.size > 1) consume();
    else if (isHandle(name)) preview(name);
  }
  function move(event) {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    block(event);
    const point = location(event), camera = scene();
    if (!active()) return cancel();
    if (isHandle(finger.name)) {
      if (hit(point) !== finger.name && !finger.moved) consume();
      return;
    }
    if (!finger.moved && Math.hypot(event.clientX - finger.cx, event.clientY - finger.cy) < 8) return;
    finger.moved = true;
    if (camera) {
      const dx = point.x - finger.x, dy = point.y - finger.y;
      if (fingers.size === 1) camera.pan(dx, dy);
      else if (fingers.size === 2) {
        const other = [...fingers.values()].find(item => item !== finger);
        if (!isMap(other.name)) return;
        const before = Math.hypot(finger.x - other.x, finger.y - other.y);
        const after = Math.hypot(point.x - other.x, point.y - other.y);
        if (Math.min(before, after) > 5) {
          camera.zoomAt(after / before, (finger.x + other.x) / 2, (finger.y + other.y) / 2);
          camera.pan(dx / 2, dy / 2);
        }
      }
      changed();
    }
    Object.assign(finger, point);
  }
  function end(event) {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    block(event);
    fingers.delete(event.pointerId);
    const p = location(event);
    const valid = active() && event.type === 'pointerup' && !finger.moved && hit(p) === finger.name;
    if (isHandle(finger.name)) {
      preview(null);
      if (valid) release(finger.name);
    } else if (valid && Math.hypot(event.clientX - finger.cx, event.clientY - finger.cy) < 8) tap(finger.name, p);
  }
  function wheel(event) {
    const camera = scene();
    if (!active() || !camera || event.target !== canvas) return;
    const p = location(event);
    if (!isMap(hit(p))) return;
    block(event);
    const unit = event.deltaMode === 0 ? 1 : event.deltaMode === 1 ? 15 : 120;
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY))
      camera.pan(-unit * (event.deltaX || event.deltaY), 0);
    else camera.zoomAt(Math.exp(-Math.max(-220, Math.min(220, unit * event.deltaY)) * .002), p.x, p.y);
    changed();
  }
  const listeners = { pointerdown: down, pointermove: move, pointerup: end, pointercancel: end, lostpointercapture: end, wheel };
  for (const [name, fn] of Object.entries(listeners))
    window.addEventListener(name, fn, { capture: true, passive: false });
  return { cancel };
}
